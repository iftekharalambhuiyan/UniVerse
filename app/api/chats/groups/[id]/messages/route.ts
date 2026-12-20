import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route, str } from "@/lib/server/http";
import { uuid } from "@/lib/server/items";
import { emitUserUpdate } from "@/lib/server/realtime";

type Ctx = { params: Promise<{ id: string }> };

async function requireMember(groupId: string, userId: string) {
  uuid(groupId);
  const [g] = await q<{ id: string; name: string }>(
    `SELECT g.id, g.name
     FROM chat_groups g
     JOIN chat_group_members cm ON cm.group_id=g.id AND cm.user_id=$2 AND cm.status='accepted'
     WHERE g.id=$1`,
    [groupId, userId],
  );
  if (!g) fail(403, "You are not a member of this group.");
  return g;
}

/** Reads messages and accepted members of a chat group */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const u = await me(req);
  const group = await requireMember(id, u.id);
  const messages = await q(
    `SELECT m.id, m.body, m.created_at AS "createdAt",
            su.username AS "senderUsername", su.name AS "senderName", su.profile->>'avatarV' AS "senderAvatarV",
            m.sender_id = $2 AS mine
     FROM chat_group_messages m
     JOIN users su ON su.id=m.sender_id
     WHERE m.group_id=$1
     ORDER BY m.id ASC LIMIT 200`,
    [id, u.id],
  );
  const allMembers = await q<{
    username: string;
    name: string;
    university: string;
    status: "accepted" | "pending" | "declined";
  }>(
    `SELECT mu.username, mu.name, mu.university, cm.status
     FROM chat_group_members cm JOIN users mu ON mu.id=cm.user_id
     WHERE cm.group_id=$1
     ORDER BY cm.created_at ASC`,
    [id],
  );
  const members = allMembers.filter((m) => m.status === "accepted");
  const counts = {
    accepted: members.length,
    pending: allMembers.filter((m) => m.status === "pending").length,
    declined: allMembers.filter((m) => m.status === "declined").length,
  };
  return { group, members, allMembers, counts, messages };
});

/** Sends a message to a chat group (accepted members only) */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const u = await me(req);
  await requireMember(id, u.id);
  const b = await body(req);
  const text = str(b.body, "message", 2000);
  const [msg] = await q(
    `INSERT INTO chat_group_messages (group_id, sender_id, body)
     VALUES ($1, $2, $3)
     RETURNING id, body, created_at AS "createdAt"`,
    [id, u.id, text],
  );
  const members = await q<{ user_id: string }>(
    "SELECT user_id FROM chat_group_members WHERE group_id=$1 AND status='accepted'",
    [id],
  );
  for (const m of members) emitUserUpdate(m.user_id);
  return { ...msg, senderUsername: u.username, senderName: u.name, mine: true };
});

/** Deletes (unsends) one of your own messages in this chat group: ?id=<messageId> */
export const DELETE = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const u = await me(req);
  await requireMember(id, u.id);
  const rawId = req.nextUrl.searchParams.get("id");
  const messageId = Number(rawId);
  if (!Number.isInteger(messageId) || messageId <= 0) fail(400, "Invalid message id.");
  const rows = await q<{ id: number }>(
    "DELETE FROM chat_group_messages WHERE id=$1 AND group_id=$2 AND sender_id=$3 RETURNING id",
    [messageId, id, u.id],
  );
  if (!rows.length) fail(404, "Message not found or not yours.");
  const members = await q<{ user_id: string }>(
    "SELECT user_id FROM chat_group_members WHERE group_id=$1 AND status='accepted'",
    [id],
  );
  for (const m of members) emitUserUpdate(m.user_id);
  return { ok: true, id: messageId };
});
