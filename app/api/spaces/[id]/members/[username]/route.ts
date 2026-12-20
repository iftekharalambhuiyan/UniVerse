import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { isMod, space, type Role } from "@/lib/server/spaces";

/** { action }: approve or decline a request, remove a member (moderators and admins), demote a moderator (admins). Moderators join by accepting an invite: /api/spaces/[id]/moderators */
export const PATCH = route(async (req: NextRequest, { params }: { params: Promise<{ id: string; username: string }> }) => {
  const { id, username } = await params;
  const u = await me(req);
  const s = await space(id, u.id);
  if (!isMod(s.role)) fail(404, "Not found.");
  const action = (await body(req)).action;
  const [t] = await q<{ id: string; role: Role; status: string }>(
    "SELECT u.id, m.role, m.status FROM space_members m JOIN users u ON u.id=m.user_id WHERE m.space_id=$1 AND u.username=$2",
    [s.id, username],
  );
  if (!t) fail(404, "Not found.");
  const where = [s.id, t.id];
  if (action === "approve" || action === "decline") {
    if (t.status !== "pending") fail(400, "That person is not waiting for approval.");
    if (action === "approve") await q("UPDATE space_members SET status='active' WHERE space_id=$1 AND user_id=$2", where);
    else await q("DELETE FROM space_members WHERE space_id=$1 AND user_id=$2", where);
  } else if (action === "remove") {
    if (t.status !== "active" || t.id === u.id) fail(400, "You cannot remove that member.");
    if (t.role === "admin" || (t.role === "moderator" && s.role !== "admin")) fail(403, "Only an admin can remove a moderator or admin.");
    await q("DELETE FROM space_members WHERE space_id=$1 AND user_id=$2", where);
    await q("DELETE FROM space_mod_invites WHERE space_id=$1 AND user_id=$2", where);
  } else if (action === "demote") {
    if (s.role !== "admin") fail(403, "Only an admin can change roles.");
    if (t.status !== "active" || t.role !== "moderator") fail(400, "You cannot change that role.");
    await q("UPDATE space_members SET role='member' WHERE space_id=$1 AND user_id=$2", where);
  } else fail(400, "Check action.");
});
