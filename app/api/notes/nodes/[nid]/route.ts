import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route, str } from "@/lib/server/http";
import { childrenOf, node } from "@/lib/server/notes";

type Ctx = { params: Promise<{ nid: string }> };

/** A note (with its text), or the contents of a folder, if it is yours or shared with you */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  const n = await node(nid, u.id);
  return {
    id: n.id, kind: n.kind, name: n.name, mine: n.mine,
    body: n.kind === "note" ? n.body : undefined,
    items: n.kind === "folder" ? await childrenOf(n.workspace_id, n.id, n.mine) : undefined,
  };
});

/** { name?, body? }: rename, or change a note's text (owner only) */
export const PATCH = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  const n = await node(nid, u.id, true);
  const b = await body(req);
  const name = b.name === undefined ? n.name : str(b.name, "name", 120);
  let text = n.body;
  if (b.body !== undefined) {
    if (n.kind !== "note") fail(400, "Only notes have text.");
    text = typeof b.body === "string" && b.body.length <= 50000 ? b.body : fail(400, "Check the note text.");
  }
  const [row] = await q(
    `UPDATE note_nodes SET name=$2, body=$3, updated_at=now() WHERE id=$1 RETURNING id, kind, name, size, updated_at AS updated`,
    [nid, name, text],
  );
  return row;
});

/** Deletes it, and everything inside a folder (owner only) */
export const DELETE = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  await node(nid, u.id, true);
  await q("DELETE FROM note_nodes WHERE id=$1", [nid]);
});
