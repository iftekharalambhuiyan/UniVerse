import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { KINDS, type FileKind } from "@/lib/server/files";
import { fail, isAdminUsername, me, route } from "@/lib/server/http";
import { visibleTo } from "@/lib/server/visibility";

type Ctx = { params: Promise<{ username: string; kind: string }> };

/** A student's photo (any signed-in student) or CV (the owner, or anyone once they chose to share it) */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  const { username, kind } = await params;
  if (!(kind in KINDS)) fail(404, "Not found.");
  const [f] = await q<{ mime: string; data: Buffer; owner_id: string; shared: boolean }>(
    `SELECT f.mime, f.data, f.owner_id, COALESCE((u.profile->>'cvPublic')::boolean, false) AS shared
     FROM files f JOIN users u ON u.id=f.owner_id WHERE u.username=$1 AND f.kind=$2 AND ${visibleTo("u", 3, 4, 5)}`,
    [username, kind as FileKind, viewer.id, viewer.university, viewer.department],
  );
  // 404 for a private CV or someone else's ID card too, so it does not show that one exists
  if (
    !f ||
    (kind === "cv" && f.owner_id !== viewer.id && !f.shared) ||
    ((kind === "idcard" || kind === "idcardback") && f.owner_id !== viewer.id && !isAdminUsername(viewer.username))
  )
    fail(404, "Not found.");
  const inline = req.nextUrl.searchParams.get("inline") === "1";
  const headers: Record<string, string> = {
    "Content-Type": f.mime,
    "Content-Length": String(f.data.length),
    "Content-Disposition":
      kind === "cv"
        ? `${inline ? "inline" : "attachment"}; filename="${username}-cv.pdf"`
        : "inline",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=3600", // the URL carries ?v=, so a new upload is a new URL
  };
  if (!inline) headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
  return new Response(new Uint8Array(f.data), { headers });
});
