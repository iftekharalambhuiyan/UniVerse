import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, me, route } from "@/lib/server/http";
import { node } from "@/lib/server/notes";

type Ctx = { params: Promise<{ nid: string }> };

/** The PDF or photo itself, if it is yours or shared with you */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  const n = await node(nid, u.id);
  if (n.kind !== "pdf" && n.kind !== "image") fail(404, "Not found.");
  const [f] = await q<{ data: Buffer }>("SELECT data FROM note_nodes WHERE id=$1", [nid]);
  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": n.mime || (n.kind === "pdf" ? "application/pdf" : "application/octet-stream"),
      "Content-Length": String(f.data.length),
      "Content-Disposition": `inline; filename="${n.name.replace(/[^\w. -]/g, "_")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
});
