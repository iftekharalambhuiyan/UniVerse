import type { NextRequest } from "next/server";
import { q } from "./db";
import { fail, limit, me } from "./http";

// shortcut: files are stored in Postgres (bytea), fine for a few MB each; move to object storage (S3, Supabase Storage)
// when there are many users, and scan CVs for malware.
export const KINDS = {
  avatar: { max: 2 * 1024 * 1024, label: "photo", types: ["image/png", "image/jpeg", "image/webp"] },
  idcard: { max: 5 * 1024 * 1024, label: "ID card", types: ["image/png", "image/jpeg", "image/webp"] },
  idcardback: { max: 5 * 1024 * 1024, label: "ID card back", types: ["image/png", "image/jpeg", "image/webp"] },
  cv: { max: 5 * 1024 * 1024, label: "CV", types: ["application/pdf"] },
} as const;
export type FileKind = keyof typeof KINDS;

/** The real type, from the file's first bytes: what the browser says it is, is not trusted. SVG is never accepted. */
export function sniff(b: Buffer) {
  const at = (i: number, s: string) => b.subarray(i, i + s.length).toString("latin1") === s;
  if (b.length > 12 && b[0] === 0x89 && at(1, "PNG\r\n\x1a\n")) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (at(0, "%PDF-")) return "application/pdf";
  return null;
}

export const baseName = (n: string) => n.replace(/^.*[\\/]/, "").replace(/[\u0000-\u001f<>"]/g, "").slice(0, 80) || "cv.pdf";

/** Stores the uploaded `file` field as the signed-in user's avatar or CV, replacing the old one */
export async function saveUpload(req: NextRequest, kind: FileKind) {
  const u = await me(req);
  const rule = KINDS[kind];
  limit(`upload:${u.id}`, 20, 60 * 60_000);
  // refuse before reading the body when the declared size is already too big
  if (Number(req.headers.get("content-length") ?? 0) > rule.max + 4096) fail(413, `The ${rule.label} is too big (max ${rule.max / 1048576} MB).`);
  const form = await req.formData().catch(() => fail(400, "Send the file as a form upload."));
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) fail(400, `Choose a ${rule.label} to upload.`);
  const f = file as File;
  if (f.size > rule.max) fail(413, `The ${rule.label} is too big (max ${rule.max / 1048576} MB).`);
  const data = Buffer.from(await f.arrayBuffer());
  const mime = sniff(data);
  if (!mime || !(rule.types as readonly string[]).includes(mime))
    fail(415, kind === "cv" ? "Upload your CV as a PDF." : "Upload a PNG, JPEG or WebP photo.");
  await q(
    `INSERT INTO files (owner_id, kind, mime, data) VALUES ($1,$2,$3,$4)
     ON CONFLICT (owner_id, kind) DO UPDATE SET mime=$3, data=$4, created_at=now()`,
    [u.id, kind, mime, data],
  );
  const patch =
    kind === "avatar"
      ? { avatarV: Date.now() }
      : kind === "idcard"
        ? { idCardV: Date.now() }
        : kind === "idcardback"
          ? { idCardBackV: Date.now() }
        : { cvName: baseName(f.name), cvSize: data.length, cvV: Date.now() };
  const [row] = await q<{ profile: unknown }>("UPDATE users SET profile = profile || $2::jsonb WHERE id=$1 RETURNING profile", [u.id, JSON.stringify(patch)]);
  return row.profile;
}

export async function removeUpload(req: NextRequest, kind: FileKind) {
  const u = await me(req);
  await q("DELETE FROM files WHERE owner_id=$1 AND kind=$2", [u.id, kind]);
  const keys =
    kind === "avatar"
      ? ["avatarV"]
      : kind === "idcard"
        ? ["idCardV"]
        : kind === "idcardback"
          ? ["idCardBackV"]
        : ["cvName", "cvSize", "cvV"];
  const [row] = await q<{ profile: unknown }>(`UPDATE users SET profile = profile - $2::text[] WHERE id=$1 RETURNING profile`, [u.id, keys]);
  return row.profile;
}
