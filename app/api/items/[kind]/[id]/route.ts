import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { data, kind, uuid } from "@/lib/server/items";

type Ctx = { params: Promise<{ kind: string; id: string }> };

async function own(req: NextRequest, { params }: Ctx) {
  const { kind: k, id } = await params;
  kind(k);
  uuid(id);
  return { id, k, u: await me(req) };
}

/** Owner edits: the given fields are merged into the post (for example { resolved: true }) */
export const PATCH = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, k, u } = await own(req, ctx);
  const [row] = await q(
    `UPDATE items SET data = data || $4::jsonb WHERE id=$1 AND kind=$2 AND owner_id=$3 RETURNING id, data`,
    [id, k, u.id, JSON.stringify(data((await body(req)).data))],
  );
  return row ?? fail(404, "Not found.");
});

export const DELETE = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, k, u } = await own(req, ctx);
  const rows = await q("DELETE FROM items WHERE id=$1 AND kind=$2 AND owner_id=$3 RETURNING id", [id, k, u.id]);
  if (!rows.length) fail(404, "Not found.");
});
