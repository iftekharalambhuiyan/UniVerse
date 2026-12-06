import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { connected, node } from "@/lib/server/notes";

type Ctx = { params: Promise<{ nid: string }> };

/** Usernames this note, folder or PDF is shared with (owner only) */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  await node(nid, u.id, true);
  const rows = await q<{ username: string }>("SELECT u.username FROM note_shares s JOIN users u ON u.id=s.user_id WHERE s.node_id=$1", [nid]);
  return { usernames: rows.map((r) => r.username) };
});

/** { usernames }: the full list to share with, replacing the old one. Only your connections; a folder shares everything inside it. */
export const PUT = route(async (req: NextRequest, { params }: Ctx) => {
  const { nid } = await params;
  const u = await me(req);
  await node(nid, u.id, true);
  const raw = (await body(req)).usernames;
  if (!Array.isArray(raw) || raw.length > 200 || raw.some((x) => typeof x !== "string")) fail(400, "Check usernames.");
  const names = [...new Set(raw as string[])];
  const people = await q<{ id: string }>(`SELECT u.id FROM users u WHERE u.username = ANY($1) AND ${connected("$2", "u.id")}`, [names, u.id]);
  if (people.length !== names.length) fail(400, "You can only share with your connections.");
  const ids = people.map((p) => p.id);
  await q("DELETE FROM note_shares WHERE node_id=$1 AND NOT (user_id = ANY($2::uuid[]))", [nid, ids]);
  if (ids.length) await q("INSERT INTO note_shares (node_id, user_id) SELECT $1, unnest($2::uuid[]) ON CONFLICT DO NOTHING", [nid, ids]);
  return { usernames: names };
});
