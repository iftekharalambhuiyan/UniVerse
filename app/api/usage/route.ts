import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route, str } from "@/lib/server/http";

/** Records that the signed-in student opened a tool (feeds the admin Tools Insights) */
export const POST = route(async (req: NextRequest) => {
  const { id } = await me(req);
  limit(`usage:${id}`, 60, 60_000);
  const tool = str((await body(req)).tool, "tool", 60);
  if (!/^[a-z0-9-]+$/.test(tool)) fail(400, "Unknown tool.");
  await q("INSERT INTO tool_opens (user_id, tool) VALUES ($1, $2)", [id, tool]);
  return { ok: true };
});
