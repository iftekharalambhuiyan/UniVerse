import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Deletes your own comment */
export const DELETE = route(async (req: NextRequest, { params }: { params: Promise<{ cid: string }> }) => {
  const { cid } = await params;
  const u = await me(req);
  if (/^[0-9a-f-]{36}$/i.test(cid)) await q("DELETE FROM post_comments WHERE id=$1 AND author_id=$2", [cid, u.id]);
});
