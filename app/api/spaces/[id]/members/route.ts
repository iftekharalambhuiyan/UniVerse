import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, me, route } from "@/lib/server/http";
import { isMod, space } from "@/lib/server/spaces";

/** Members of a space you are in; admins and moderators also get the people waiting for approval */
export const GET = route(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const u = await me(req);
  const s = await space((await params).id, u.id);
  if (!s.role) fail(404, "Not found.");
  return q(
    `SELECT u.username, u.name, u.university, u.profile->>'avatarV' AS "avatarV", m.role, m.status
     FROM space_members m JOIN users u ON u.id=m.user_id
     WHERE m.space_id=$1 AND ($2 OR m.status='active')
     ORDER BY (m.status='pending') DESC, (m.role='admin') DESC, (m.role='moderator') DESC, u.name LIMIT 500`,
    [s.id, isMod(s.role)],
  );
});
