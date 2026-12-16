import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route } from "@/lib/server/http";
import { prepareImage } from "@/lib/server/feed";
import { connected } from "@/lib/server/notes";

const PAGE = 10;
const MAX_IMAGES = 4;
const MAX_IMAGE = 8 * 1024 * 1024;

/**
 * Posts by you and the people you are connected to, newest first, a page at a time.
 * ?before=<cursor> continues from the cursor the last page returned as `next` (null at the end).
 */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const raw = new URL(req.url).searchParams.get("before");
  const before = raw && /^[0-9]+$/.test(raw) ? raw : null;
  const rows = await q<{ seq: string }>(
    `SELECT p.seq, p.id, p.body, p.created_at AS "createdAt", u.username, u.name, u.profile->>'avatarV' AS "avatarV", u.university,
       (SELECT json_agg(json_build_object('id', i.id, 'w', i.width, 'h', i.height) ORDER BY i.position) FROM post_images i WHERE i.post_id=p.id) AS images,
       (SELECT json_object_agg(kind, n) FROM (SELECT kind, count(*)::int AS n FROM post_reactions WHERE post_id=p.id GROUP BY kind) r) AS reactions,
       (SELECT kind FROM post_reactions WHERE post_id=p.id AND user_id=$1) AS mine,
       (SELECT json_object_agg(option_index, n) FROM (SELECT option_index, count(*)::int AS n FROM post_poll_votes WHERE post_id=p.id GROUP BY option_index) pv) AS "pollVotes",
       (SELECT option_index FROM post_poll_votes WHERE post_id=p.id AND user_id=$1) AS "myPollVote",
       (SELECT count(*)::int FROM post_comments WHERE post_id=p.id) AS comments
     FROM posts p JOIN users u ON u.id=p.author_id
     WHERE (p.author_id=$1 OR ${connected("$1", "p.author_id")}) AND ($2::bigint IS NULL OR p.seq < $2::bigint)
     ORDER BY p.seq DESC LIMIT ${PAGE + 1}`,
    [id, before],
  );
  const posts = rows.slice(0, PAGE).map(({ seq, ...p }) => { void seq; return p; });
  return { posts, next: rows.length > PAGE ? rows[PAGE - 1].seq : null };
});

/**
 * A new post, shown to you and your connections. As JSON { body }, or as a form upload (fields body and up to 4 images,
 * each at most 8 MB). It needs text or at least one picture.
 */
export const POST = route(async (req: NextRequest) => {
  const { id } = await me(req);
  limit(`post:${id}`, 30, 60 * 60_000);
  let text = "";
  const pictures: Buffer[] = [];
  if ((req.headers.get("content-type") ?? "").startsWith("multipart/")) {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_IMAGES * MAX_IMAGE + 65536) fail(413, "Those pictures are too big (max 8 MB each).");
    const form = await req.formData().catch(() => fail(400, "Send the post as a form upload."));
    text = String(form.get("body") ?? "").trim();
    const files = form.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    if (files.length > MAX_IMAGES) fail(400, `Add up to ${MAX_IMAGES} pictures.`);
    if (files.some((f) => f.size > MAX_IMAGE)) fail(413, "A picture is too big (max 8 MB each).");
    limit(`post-images:${id}`, 60, 60 * 60_000);
    for (const f of files) pictures.push(Buffer.from(await f.arrayBuffer()));
  } else text = String((await body(req)).body ?? "").trim();
  if (text.length > 2000) fail(400, "Check post.");
  if (!text && pictures.length === 0) fail(400, "Write something or add a picture.");
  const ready = await Promise.all(pictures.map(prepareImage)); // checked and shrunk before anything is saved
  const [p] = await q<{ id: string }>(`INSERT INTO posts (author_id, body) VALUES ($1,$2) RETURNING id, body, created_at AS "createdAt"`, [id, text]);
  try {
    for (const [i, img] of ready.entries())
      await q("INSERT INTO post_images (post_id, position, data, width, height) VALUES ($1,$2,$3,$4,$5)", [p.id, i, img.data, img.width, img.height]);
  } catch (e) {
    await q("DELETE FROM posts WHERE id=$1", [p.id]); // no half-saved post
    throw e;
  }
  return p;
});
