import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { prepareImage } from "@/lib/server/feed";
import { fail, limit, me, route } from "@/lib/server/http";

const MAX_IMAGE = 8 * 1024 * 1024;

/** Uploads a single picture for an Accommodation, Marketplace, or Lost & Found post. */
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  limit(`item-image:${u.id}`, 30, 60 * 60_000);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_IMAGE + 8192) {
    fail(413, "That picture is too big (max 8 MB).");
  }
  const form = await req.formData().catch(() => fail(400, "Send the picture as a form upload."));
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail(400, "Choose a picture to upload.");
  const f = file as File;
  if (f.size > MAX_IMAGE) fail(413, "That picture is too big (max 8 MB).");
  const prepared = await prepareImage(Buffer.from(await f.arrayBuffer()));
  const [row] = await q<{ id: string }>(
    `INSERT INTO item_images (owner_id, data, width, height) VALUES ($1, $2, $3, $4) RETURNING id`,
    [u.id, prepared.data, prepared.width, prepared.height],
  );
  return Response.json(
    { id: row.id, url: `/api/items/images/${row.id}` },
    { status: 201 },
  );
});
