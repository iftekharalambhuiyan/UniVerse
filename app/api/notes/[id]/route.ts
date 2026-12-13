import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { baseName, sniff } from "@/lib/server/files";
import { body, fail, limit, me, route, str } from "@/lib/server/http";
import { childrenOf, node } from "@/lib/server/notes";

type Ctx = { params: Promise<{ id: string }> };
const FILE_MAX = 10 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

async function mine(req: NextRequest, id: string) {
  const u = await me(req);
  const [w] = /^[0-9a-f-]{36}$/i.test(id) ? await q<{ name: string }>("SELECT name FROM workspaces WHERE id=$1 AND owner_id=$2", [id, u.id]) : [];
  return w ? { u, w } : fail(404, "Not found.");
}

/** The top level of one of your workspaces */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const { w } = await mine(req, id);
  return { name: w.name, items: await childrenOf(id, null, true) };
});

/** Deletes the workspace and everything in it */
export const DELETE = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  await mine(req, id);
  await q("DELETE FROM workspaces WHERE id=$1", [id]);
});

/**
 * A new folder or note, as JSON { kind, name, body?, parent? }, or a PDF as a form upload (fields file, parent?).
 * The parent, when given, must be one of your folders in this workspace.
 */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const { id } = await params;
  const { u } = await mine(req, id);
  limit(`notes:${u.id}`, 300, 60 * 60_000);
  const isForm = (req.headers.get("content-type") ?? "").startsWith("multipart/");
  let kind = "pdf";
  let mime: string | null = null;
  let name = "";
  let text = "";
  let parent: unknown = null;
  let file: Buffer | null = null;
  if (isForm) {
    limit(`notes-upload:${u.id}`, 30, 60 * 60_000);
    if (Number(req.headers.get("content-length") ?? 0) > FILE_MAX + 8192) fail(413, "That file is too big (max 10 MB).");
    const form = await req.formData().catch(() => fail(400, "Send the file as a form upload."));
    const f = form.get("file");
    if (!(f instanceof File) || f.size === 0) fail(400, "Choose a PDF or photo to upload.");
    if ((f as File).size > FILE_MAX) fail(413, "That file is too big (max 10 MB).");
    file = Buffer.from(await (f as File).arrayBuffer());
    const detected = sniff(file);
    if (detected === "application/pdf") {
      kind = "pdf";
      mime = "application/pdf";
    } else if (detected && ALLOWED_IMAGE_MIMES.has(detected)) {
      kind = "image";
      mime = detected;
    } else {
      fail(415, "Upload a PDF or PNG, JPEG, or WebP photo.");
    }
    name = baseName((f as File).name);
    parent = form.get("parent") || null;
  } else {
    const b = await body(req);
    kind = b.kind === "folder" || b.kind === "note" ? b.kind : fail(400, "Check kind.");
    name = str(b.name, "name", 120);
    if (b.body !== undefined) text = typeof b.body === "string" && b.body.length <= 50000 ? b.body : fail(400, "Check the note text.");
    parent = b.parent ?? null;
  }
  if (parent !== null) {
    const p = typeof parent === "string" ? await node(parent, u.id, true) : fail(400, "Check parent.");
    if (p.workspace_id !== id || p.kind !== "folder") fail(400, "That is not one of your folders here.");
  }
  const [row] = await q(
    `INSERT INTO note_nodes (workspace_id, parent_id, kind, name, body, mime, data, size) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, kind, name, size, updated_at AS updated, 0 AS shares`,
    [id, parent, kind, name, text, mime, file, file?.length ?? null],
  );
  return row;
});
