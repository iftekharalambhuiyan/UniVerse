import type { NextRequest } from "next/server";
import { q, tx } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { uuid } from "@/lib/server/items";
import { emitUserUpdate } from "@/lib/server/realtime";

/** Invitations for you to moderate a space, newest first */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  return q(
    `SELECT s.id AS "spaceId", s.name AS "spaceName", b.username, b.name, b.university, b.profile->>'avatarV' AS "avatarV", i.created_at AS "createdAt"
     FROM space_mod_invites i JOIN spaces s ON s.id=i.space_id JOIN users b ON b.id=i.invited_by
     WHERE i.user_id=$1 ORDER BY i.created_at DESC`,
    [id],
  );
});

/** { spaceId, action: accept | decline }: accepting makes you a moderator (and a member, if you weren't one) */
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  const b = await body(req);
  const spaceId = uuid(String(b.spaceId ?? ""));
  const action = b.action === "accept" || b.action === "decline" ? b.action : fail(400, "Choose accept or decline.");
  const inviter = await tx(async (run) => {
    const [inv] = await run<{ invited_by: string; name: string; valid: boolean }>(
      `DELETE FROM space_mod_invites i USING spaces s WHERE i.space_id=$1 AND i.user_id=$2 AND s.id=i.space_id
       RETURNING i.invited_by, s.name,
         (NOT s.official AND (s.scope <> 'university' OR s.university = $3)
          AND EXISTS (SELECT 1 FROM space_members a WHERE a.space_id=s.id AND a.user_id=i.invited_by AND a.role='admin' AND a.status='active')) AS valid`,
      [spaceId, u.id, u.university],
    );
    if (!inv) fail(404, "Invite not found or already handled.");
    // the invite is gone either way; it only counts while its sender is still this space's admin
    if (action === "accept" && !inv.valid) return null;
    if (action === "accept") {
      await run(
        `INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1,$2,'moderator','active')
         ON CONFLICT (space_id, user_id) DO UPDATE SET status='active',
           role = CASE WHEN space_members.role='admin' THEN 'admin' ELSE 'moderator' END`,
        [spaceId, u.id],
      );
      await run(
        `INSERT INTO notifications (user_id, kind, actor_username, title, href) VALUES ($1, 'space_mod_accepted', $2, $3, $4)`,
        [inv.invited_by, u.username, `${u.name} is now a moderator of "${inv.name}"`, `/spaces/${spaceId}`],
      );
    }
    return inv.invited_by;
  });
  if (!inviter) return fail(410, "This invite is no longer valid.");
  emitUserUpdate(inviter);
  emitUserUpdate(u.id);
  return { status: action === "accept" ? "moderator" : "declined" };
});
