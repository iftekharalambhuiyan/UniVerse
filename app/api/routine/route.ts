import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Your connections with their class routines (only people you are connected to; those with no routine have an empty list) */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  return q(
    `SELECT u.username, u.name, u.profile->>'avatarV' AS "avatarV", COALESCE(u.profile->'routine', '[]'::jsonb) AS routine
     FROM connections c JOIN users u ON u.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
     WHERE $1 IN (c.requester_id, c.addressee_id) AND c.status='accepted' ORDER BY u.name`,
    [id],
  );
});
