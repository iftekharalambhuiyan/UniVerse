import { q } from "./db";
import { fail } from "./http";
import { connected } from "./notes";

/** A post you may see: yours, or by someone you are connected to. 404 otherwise, so nothing shows whether it exists. */
export async function visiblePost(id: string, userId: string) {
  const [p] = /^[0-9a-f-]{36}$/i.test(id)
    ? await q<{ author_id: string }>(
        `SELECT p.author_id FROM posts p WHERE p.id=$1 AND (p.author_id=$2 OR ${connected("$2", "p.author_id")})`,
        [id, userId],
      )
    : [];
  return p ?? fail(404, "Not found.");
}

/**
 * A picture ready to store: the real type is checked from its first bytes (not what the browser says), it is turned
 * upright, shrunk to at most 1600 px on the long side and saved as JPEG (which also drops EXIF data such as GPS position).
 */
export async function prepareImage(raw: Buffer) {
  const { default: sharp } = await import("sharp");
  const { sniff } = await import("./files");
  const type = sniff(raw);
  if (type !== "image/jpeg" && type !== "image/png" && type !== "image/webp") fail(415, "Use PNG, JPEG or WebP pictures.");
  const { data, info } = await sharp(raw, { limitInputPixels: 60_000_000 })
    .rotate()
    .flatten({ background: "#ffffff" })
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer({ resolveWithObject: true })
    .catch(() => fail(400, "That picture could not be read."));
  return { data, width: info.width, height: info.height };
}
