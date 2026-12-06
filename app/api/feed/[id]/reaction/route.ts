import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { REACTIONS } from "@/lib/feed-options";
import { body, fail, limit, me, route } from "@/lib/server/http";
import { visiblePost } from "@/lib/server/feed";

/** { kind }: your one reaction to the post, or { kind: null } to take it back */
export const PUT = route(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const u = await me(req);
  await visiblePost(id, u.id);
  limit(`react:${u.id}`, 300, 60 * 60_000);
  const { kind } = await body(req);
  if (kind === null) await q("DELETE FROM post_reactions WHERE post_id=$1 AND user_id=$2", [id, u.id]);
  else if (REACTIONS.some((r) => r.kind === kind))
    await q(
      "INSERT INTO post_reactions (post_id, user_id, kind) VALUES ($1,$2,$3) ON CONFLICT (post_id, user_id) DO UPDATE SET kind=$3",
      [id, u.id, kind],
    );
  else fail(400, "Check kind.");
});
