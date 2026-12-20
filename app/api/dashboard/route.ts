import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/**
 * Home's four cards in one query, all about the signed-in student, so a new account starts empty:
 * posts from spaces you've joined, your own upcoming deadlines, your recent notes,
 * and the newest marketplace listings from students at every university (not your own).
 */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const [row] = await q(
    `SELECT
       (SELECT count(*)::int FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
        WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')) AS "noteCount",
       COALESCE((SELECT json_agg(x.data || jsonb_build_object('_createdAt', x.created_at, 'spaceAvatar', x.avatar, 'spaceUniversity', x.university) ORDER BY x.created_at DESC)
                 FROM (SELECT i.data, i.created_at, s.avatar, s.university FROM items i
                       LEFT JOIN spaces s ON s.id::text = i.data->>'spaceId'
                       WHERE i.kind='spaces' AND i.data->>'spaceId' IN
                         (SELECT space_id::text FROM space_members WHERE user_id=$1 AND status='active')
                       ORDER BY i.created_at DESC LIMIT 3) x), '[]'::json) AS spaces,
       COALESCE((SELECT json_agg(x.data ORDER BY (x.data->>'inDays')::int)
                 FROM (SELECT data FROM items
                       WHERE kind='deadlines' AND owner_id=$1 AND (data->>'inDays')::int >= 0
                       ORDER BY (data->>'inDays')::int LIMIT 3) x), '[]'::json) AS deadlines,
       COALESCE((SELECT json_agg(json_build_object('id', x.id, 'name', x.name, 'kind', x.kind, 'updatedAt', x.updated_at) ORDER BY x.updated_at DESC)
                 FROM (SELECT n.id, n.name, n.kind, n.updated_at FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
                       WHERE w.owner_id=$1 AND n.kind IN ('note','pdf','image')
                       ORDER BY n.updated_at DESC LIMIT 3) x), '[]'::json) AS notes,
       COALESCE((SELECT json_agg(x.data || jsonb_build_object('_createdAt', x.created_at) ORDER BY x.created_at DESC)
                 FROM (SELECT i.data, i.created_at FROM items i
                       WHERE i.kind='marketplace' AND i.owner_id<>$1
                       ORDER BY i.created_at DESC LIMIT 3) x), '[]'::json) AS marketplace`,
    [id],
  );
  return row;
});
