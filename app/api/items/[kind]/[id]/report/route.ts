import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route } from "@/lib/server/http";
import { kind, uuid } from "@/lib/server/items";
import { REPORT_REASONS } from "@/lib/report-options";

type Ctx = { params: Promise<{ kind: string; id: string }> };

/** { reason, details? }: reports someone else's post to the admins (once per post per student) */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const p = await params;
  const k = kind(p.kind);
  const id = uuid(p.id);
  limit(`report:${u.id}`, 20, 60 * 60_000);
  const b = await body(req);
  const reason = REPORT_REASONS.find((r) => r === b.reason) ?? fail(400, "Choose a reason.");
  const details = typeof b.details === "string" && b.details.trim().length <= 500 ? b.details.trim() : fail(400, "Keep the details under 500 characters.");
  const [item] = await q<{ owner_id: string }>("SELECT owner_id FROM items WHERE id=$1 AND kind=$2", [id, k]);
  if (!item) fail(404, "Not found.");
  if (item.owner_id === u.id) fail(400, "You can't report your own post.");
  const [added] = await q(
    "INSERT INTO item_reports (item_id, reporter_id, reason, details) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING 1",
    [id, u.id, reason, details],
  );
  if (!added) fail(409, "You already reported this post.");
  return { ok: true };
});
