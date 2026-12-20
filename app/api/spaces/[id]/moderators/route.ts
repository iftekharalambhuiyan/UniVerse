import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route, str } from "@/lib/server/http";
import { emitUserUpdate } from "@/lib/server/realtime";
import { space } from "@/lib/server/spaces";

type Ctx = { params: Promise<{ id: string }> };

/** The admin's connections, each with where they stand in this space: moderator, invited, or free to invite */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const s = await space((await params).id, u.id);
  if (s.role !== "admin") fail(404, "Not found.");
  return q(
    `SELECT o.username, o.name, o.university, o.profile->>'avatarV' AS "avatarV",
       CASE WHEN m.role IN ('admin','moderator') AND m.status='active' THEN 'moderator'
            WHEN i.user_id IS NOT NULL THEN 'invited' ELSE 'none' END AS state
     FROM connections c JOIN users o ON o.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
     LEFT JOIN space_members m ON m.space_id=$2 AND m.user_id=o.id
     LEFT JOIN space_mod_invites i ON i.space_id=$2 AND i.user_id=o.id
     WHERE $1 IN (c.requester_id, c.addressee_id) AND c.status='accepted' AND o.suspended_at IS NULL
       AND ($3::text IS NULL OR o.university=$3)
     ORDER BY o.name`,
    [u.id, s.id, s.scope === "university" ? s.university : null],
  );
});

/** { username }: the admin invites one of their connections to moderate a student space */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const s = await space((await params).id, u.id);
  if (s.role !== "admin") fail(403, "Only the space admin can add moderators.");
  if (s.official) fail(400, "Official spaces don't take moderators from students.");
  limit(`mod-invite:${u.id}`, 30, 60 * 60_000);
  const username = str((await body(req)).username, "username", 40);
  const [t] = await q<{ id: string; university: string; role: string | null; status: string | null }>(
    `SELECT o.id, o.university, m.role, m.status FROM users o
     JOIN connections c ON c.status='accepted' AND ((c.requester_id=$1 AND c.addressee_id=o.id) OR (c.addressee_id=$1 AND c.requester_id=o.id))
     LEFT JOIN space_members m ON m.space_id=$3 AND m.user_id=o.id
     WHERE LOWER(o.username)=LOWER($2) AND o.suspended_at IS NULL`,
    [u.id, username, s.id],
  );
  if (!t) fail(404, "You can only invite your connections.");
  if (s.scope === "university" && t.university !== s.university) fail(400, `This space is only for ${s.university} students.`);
  if (t.status === "active" && t.role !== "member") fail(409, "They already moderate this space.");
  const [added] = await q(
    "INSERT INTO space_mod_invites (space_id, user_id, invited_by) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING 1",
    [s.id, t.id, u.id],
  );
  if (!added) fail(409, "You already invited them.");
  await q(
    `INSERT INTO notifications (user_id, kind, actor_username, title, href) VALUES ($1, 'space_mod_invite', $2, $3, '/peers?tab=requests')`,
    [t.id, u.username, `${u.name} invited you to moderate "${s.name}"`],
  );
  emitUserUpdate(t.id);
  return { ok: true };
});
