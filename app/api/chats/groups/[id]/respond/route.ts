import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { uuid } from "@/lib/server/items";
import { emitUserUpdate } from "@/lib/server/realtime";

type Ctx = { params: Promise<{ id: string }> };

/** Accept or decline a chat group invitation */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  uuid(id);
  const u = await me(req);
  const b = await body(req);
  const action = b.action === "accept" ? "accept" : b.action === "decline" ? "decline" : fail(400, "Choose accept or decline.");

  const [membership] = await q<{ group_id: string; name: string; owner_id: string }>(
    `SELECT cm.group_id, g.name, g.owner_id
     FROM chat_group_members cm JOIN chat_groups g ON g.id=cm.group_id
     WHERE cm.group_id=$1 AND cm.user_id=$2 AND cm.status='pending'`,
    [id, u.id],
  );
  if (!membership) fail(404, "Invite not found or already handled.");

  const nextStatus = action === "accept" ? "accepted" : "declined";
  await q(
    "UPDATE chat_group_members SET status=$3 WHERE group_id=$1 AND user_id=$2",
    [id, u.id, nextStatus],
  );
  await q(
    "UPDATE notifications SET read_at=COALESCE(read_at, now()) WHERE user_id=$1 AND href=$2",
    [u.id, `/chat?invite=${id}`],
  );

  if (action === "accept") {
    await q(
      `INSERT INTO notifications (user_id, kind, actor_username, title, href)
       VALUES ($1, 'group_joined', $2, $3, $4)`,
      [membership.owner_id, u.username, `${u.name} joined "${membership.name}"`, `/chat?group=${id}`],
    );
    emitUserUpdate(membership.owner_id);
  }
  const allAccepted = await q<{ user_id: string }>(
    "SELECT user_id FROM chat_group_members WHERE group_id=$1 AND status='accepted'",
    [id],
  );
  for (const m of allAccepted) emitUserUpdate(m.user_id);
  emitUserUpdate(membership.owner_id);
  emitUserUpdate(u.id);
  return { status: nextStatus, groupId: id, groupName: membership.name };
});
