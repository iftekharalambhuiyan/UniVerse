import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, me, route } from "@/lib/server/http";
import { connected } from "@/lib/server/notes";

/** A post's picture, if the post is yours or by someone you are connected to */
export const GET = route(async (req: NextRequest, { params }: { params: Promise<{ iid: string }> }) => {
  const { iid } = await params;
  const u = await me(req);
  const [img] = /^[0-9a-f-]{36}$/i.test(iid)
    ? await q<{ data: Buffer }>(
        `SELECT i.data FROM post_images i JOIN posts p ON p.id=i.post_id
         WHERE i.id=$1 AND (p.author_id=$2 OR ${connected("$2", "p.author_id")})`,
        [iid, u.id],
      )
    : [];
  if (!img) fail(404, "Not found.");
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(img.data.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=86400, immutable", // a picture never changes once posted
    },
  });
});
