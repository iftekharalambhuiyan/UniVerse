import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, me, route } from "@/lib/server/http";
import { uuid } from "@/lib/server/items";

type Ctx = { params: Promise<{ id: string }> };

/** Serves an uploaded item picture to signed-in students. */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  await me(req);
  const id = uuid((await params).id);
  const [row] = await q<{ data: Buffer }>(
    `SELECT data FROM item_images WHERE id = $1`,
    [id],
  );
  if (!row) fail(404, "Not found.");
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(row.data.length),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
});
