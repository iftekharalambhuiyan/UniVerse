import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Deletes your own post, with its reactions and comments */
export const DELETE = route(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const u = await me(req);
  // not-a-uuid and someone else's post both match nothing
  if (/^[0-9a-f-]{36}$/i.test(id)) await q("DELETE FROM posts WHERE id=$1 AND author_id=$2", [id, u.id]);
});
