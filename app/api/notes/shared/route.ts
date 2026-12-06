import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";
import { connected, ITEM } from "@/lib/server/notes";

/**
 * By default, what your connections have shared with you, newest first (only from people you are still connected to).
 * With ?by=you, what you have shared, with who it went to.
 */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  if (new URL(req.url).searchParams.get("by") === "you")
    return q(
      `SELECT ${ITEM},
         (SELECT json_agg(json_build_object('username', u.username, 'name', u.name, 'avatarV', u.profile->>'avatarV') ORDER BY u.name)
          FROM note_shares s JOIN users u ON u.id=s.user_id WHERE s.node_id=n.id AND ${connected("w.owner_id", "u.id")}) AS people
       FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
       WHERE w.owner_id=$1 AND EXISTS (SELECT 1 FROM note_shares s WHERE s.node_id=n.id) ORDER BY n.updated_at DESC`,
      [id],
    );
  return q(
    `SELECT n.id, n.kind, n.name, n.size, n.updated_at AS updated, 0 AS shares,
            o.username, o.name AS owner, o.profile->>'avatarV' AS "avatarV"
     FROM note_shares s JOIN note_nodes n ON n.id=s.node_id JOIN workspaces w ON w.id=n.workspace_id JOIN users o ON o.id=w.owner_id
     WHERE s.user_id=$1 AND ${connected("$1", "o.id")} ORDER BY s.created_at DESC`,
    [id],
  );
});
