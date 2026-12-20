import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route } from "@/lib/server/http";
import { visiblePost } from "@/lib/server/feed";
import { REPORT_REASONS } from "@/lib/report-options";

/** { reason, details? }: reports someone else's feed post to the admins (once per post per student) */
export const POST = route(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const u = await me(req);
  const p = await visiblePost(id, u.id);
  if (p.author_id === u.id) fail(400, "You can't report your own post.");
  limit(`report:${u.id}`, 20, 60 * 60_000);
  const b = await body(req);
  const reason = REPORT_REASONS.find((r) => r === b.reason) ?? fail(400, "Choose a reason.");
  const details = typeof b.details === "string" && b.details.trim().length <= 500 ? b.details.trim() : fail(400, "Keep the details under 500 characters.");
  const [added] = await q(
    "INSERT INTO post_reports (post_id, reporter_id, reason, details) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING 1",
    [id, u.id, reason, details],
  );
  if (!added) fail(409, "You already reported this post.");
  return { ok: true };
});
