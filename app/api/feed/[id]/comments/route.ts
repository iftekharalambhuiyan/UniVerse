import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, limit, me, route, str } from "@/lib/server/http";
import { visiblePost } from "@/lib/server/feed";

const WHO = "u.username, u.name, u.profile->>'avatarV' AS \"avatarV\"";
type Ctx = { params: Promise<{ id: string }> };

/** The comments on a post you can see, oldest first */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const u = await me(req);
  await visiblePost(id, u.id);
  return q(
    `SELECT c.id, c.body, c.created_at AS "createdAt", ${WHO} FROM post_comments c JOIN users u ON u.id=c.author_id
     WHERE c.post_id=$1 ORDER BY c.created_at, c.id LIMIT 200`,
    [id],
  );
});

/** { body }: a comment on a post you can see */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const u = await me(req);
  await visiblePost(id, u.id);
  limit(`comment:${u.id}`, 60, 60 * 60_000);
  const [c] = await q(
    `WITH c AS (INSERT INTO post_comments (post_id, author_id, body) VALUES ($1,$2,$3) RETURNING id, body, created_at, author_id)
     SELECT c.id, c.body, c.created_at AS "createdAt", ${WHO} FROM c JOIN users u ON u.id=c.author_id`,
    [id, u.id, str((await body(req)).body, "comment", 1000)],
  );
  return c;
});
