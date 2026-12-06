import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** How many notes and PDFs you have across your workspaces (folders not counted) */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const [r] = await q<{ n: number }>(
    "SELECT count(*)::int AS n FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')",
    [id],
  );
  return r;
});
