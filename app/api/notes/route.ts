import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, limit, me, route, str } from "@/lib/server/http";

/** Your workspaces */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  return q("SELECT id, name FROM workspaces WHERE owner_id=$1 ORDER BY created_at", [id]);
});

/** { name }: a new workspace */
export const POST = route(async (req: NextRequest) => {
  const { id } = await me(req);
  limit(`workspace:${id}`, 20, 60 * 60_000);
  const [w] = await q("INSERT INTO workspaces (owner_id, name) VALUES ($1,$2) RETURNING id, name", [id, str((await body(req)).name, "name", 60)]);
  return w;
});
