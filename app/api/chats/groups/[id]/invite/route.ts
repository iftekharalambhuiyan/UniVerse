import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { uuid } from "@/lib/server/items";
import { emitUserUpdate } from "@/lib/server/realtime";

type Ctx = { params: Promise<{ id: string }> };

/** Invites additional members to an existing chat group (accepted members can invite) */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  uuid(id);
  const u = await me(req);
  const [group] = await q<{ id: string; name: string }>(
    `SELECT g.id, g.name
     FROM chat_groups g
     JOIN chat_group_members cm ON cm.group_id=g.id AND cm.user_id=$2 AND cm.status='accepted'
     WHERE g.id=$1`,
    [id, u.id],
  );
  if (!group) fail(403, "You are not a member of this group.");

  const b = await body(req);
  const rawMembers = Array.isArray(b.members) ? b.members : [];
  const usernames = [
    ...new Set(
      rawMembers
        .map((x) => String(x).trim().toLowerCase())
        .filter((x) => x && x !== u.username.toLowerCase()),
    ),
  ].slice(0, 25);

  if (!usernames.length) fail(400, "Select at least one person to invite.");

  const users = await q<{ id: string; username: string }>(
    "SELECT id, username FROM users WHERE lower(username) = ANY($1) AND suspended_at IS NULL",
    [usernames],
  );

  let invitedCount = 0;
  for (const member of users) {
    const existing = await q<{ status: string }>(
      "SELECT status FROM chat_group_members WHERE group_id=$1 AND user_id=$2",
      [group.id, member.id],
    );
    if (existing[0]?.status === "accepted" || existing[0]?.status === "pending") continue;

    // Allow re-inviting someone who previously declined
    await q(
      `INSERT INTO chat_group_members (group_id, user_id, status, invited_by)
       VALUES ($1, $2, 'pending', $3)
       ON CONFLICT (group_id, user_id)
       DO UPDATE SET status='pending', invited_by=$3, created_at=now()`,
      [group.id, member.id, u.id],
    );
    await q(
      `INSERT INTO notifications (user_id, kind, actor_username, title, href)
       VALUES ($1, 'group_invite', $2, $3, $4)`,
      [
        member.id,
        u.username,
        `${u.name} invited you to join "${group.name}"`,
        `/chat?invite=${group.id}`,
      ],
    );
    emitUserUpdate(member.id);
    invitedCount++;
  }

  const allAccepted = await q<{ user_id: string }>(
    "SELECT user_id FROM chat_group_members WHERE group_id=$1 AND status='accepted'",
    [group.id],
  );
  for (const m of allAccepted) emitUserUpdate(m.user_id);
  emitUserUpdate(u.id);
  return { ok: true, invited: invitedCount };
});
