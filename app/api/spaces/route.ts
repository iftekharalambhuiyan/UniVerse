import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route, str } from "@/lib/server/http";
import { SPACE_KINDS } from "@/lib/space-options";

/** Spaces you can see: open to everyone, or only to your university. `?q=` searches name and description */
export const GET = route(async (req: NextRequest) => {
  const u = await me(req);
  const text = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80).toLowerCase();
  return q(
    `SELECT s.id, s.name, s.description, s.kind, s.scope, s.university, s.official, s.authority, s.avatar, m.role, m.status,
       (s.base_members + (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='active'))::int AS members,
       CASE WHEN m.status='active' AND m.role IN ('admin','moderator')
         THEN (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='pending') END AS pending
     FROM spaces s LEFT JOIN space_members m ON m.space_id=s.id AND m.user_id=$1
     WHERE (s.scope='cross' OR s.university=$2) AND ($3='' OR position($3 in lower(s.name || ' ' || s.description))>0)
     ORDER BY members DESC, s.name LIMIT 100`,
    [u.id, u.university, text],
  );
});

/** { name, description, kind, scope }: a new space; you become its admin */
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  limit(`space:${u.id}`, 5, 24 * 60 * 60_000);
  const b = await body(req);
  const name = str(b.name, "name", 60);
  if (name.length < 3) fail(400, "Check name.");
  const description = typeof b.description === "string" && b.description.trim().length <= 500 ? b.description.trim() : fail(400, "Check description.");
  const kind = SPACE_KINDS.find((k) => k.value === b.kind)?.value ?? fail(400, "Check kind.");
  const scope = b.scope === "university" || b.scope === "cross" ? b.scope : fail(400, "Check who can join.");
  const [s] = await q<{ id: string }>(
    `INSERT INTO spaces (name, description, kind, scope, university, created_by) VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT DO NOTHING RETURNING id`,
    [name, description, kind, scope, scope === "university" ? u.university : null, u.id],
  );
  if (!s) fail(409, "A space with that name already exists.");
  await q("INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1,$2,'admin','active')", [s.id, u.id]);
  return s;
});
