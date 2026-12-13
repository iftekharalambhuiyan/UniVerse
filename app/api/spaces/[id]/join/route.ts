import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, limit, me, route } from "@/lib/server/http";
import { space } from "@/lib/server/spaces";
import { isOwnOfficialSpace } from "@/components/dashboard/spaces-store";

type Ctx = { params: Promise<{ id: string }> };

/** Ask to join. Nobody is added until an admin or moderator of the space approves */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const s = await space((await params).id, u.id);
  if (s.scope === "university" && s.university !== u.university) fail(404, "Not found.");
  limit(`space-join:${u.id}`, 30, 60 * 60_000);
  if (isOwnOfficialSpace(s, u)) fail(400, "This is your own university's official space, so there is nothing to request.");
  if (s.status) fail(409, s.status === "active" ? "You are already in this space." : "You already asked to join.");
  await q("INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1,$2,'member','pending') ON CONFLICT DO NOTHING", [s.id, u.id]);
  return { status: "pending" };
});

/** Withdraw your request, or leave (the last admin cannot leave) */
export const DELETE = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const s = await space((await params).id, u.id);
  if (s.role === "admin") {
    const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM space_members WHERE space_id=$1 AND role='admin' AND status='active'", [s.id]);
    if (n < 2) fail(400, "You are the only admin. Make someone else an admin first.");
  }
  await q("DELETE FROM space_members WHERE space_id=$1 AND user_id=$2", [s.id, u.id]);
});
