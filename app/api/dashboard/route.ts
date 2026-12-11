import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Single-query dashboard summary payload so Home avoids firing multiple parallel DB Lambdas */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const [row] = await q(
    `SELECT
       (SELECT count(*)::int FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
        WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')) AS "noteCount",
       COALESCE((SELECT json_agg(data ORDER BY created_at DESC)
                 FROM (SELECT data, created_at FROM items WHERE kind='spaces' ORDER BY created_at DESC LIMIT 3) s), '[]'::json) AS spaces,
       COALESCE((SELECT json_agg(data ORDER BY (data->>'inDays')::int ASC)
                 FROM (SELECT data FROM items WHERE kind='deadlines' ORDER BY (data->>'inDays')::int ASC LIMIT 3) d), '[]'::json) AS deadlines,
       COALESCE((SELECT json_agg(data ORDER BY created_at DESC)
                 FROM (SELECT data, created_at FROM items WHERE kind='commute-groups' ORDER BY created_at DESC LIMIT 2) c), '[]'::json) AS "commuteGroups",
       COALESCE((SELECT json_agg(data ORDER BY created_at DESC)
                 FROM (SELECT data, created_at FROM items WHERE kind='marketplace' ORDER BY created_at DESC LIMIT 2) m), '[]'::json) AS marketplace`,
    [id],
  );
  return row;
});

