import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { isMod, space } from "@/lib/server/spaces";
import { data, kind } from "@/lib/server/items";

type Ctx = { params: Promise<{ kind: string }> };

/** Newest 200 posts of one kind. ?university=BUET narrows it; `mine` and `responded` are about the signed-in user */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const k = kind((await params).kind);
  const uni = req.nextUrl.searchParams.get("university");
  return q(
    `SELECT i.id, i.data, i.university, i.created_at AS "createdAt", o.username AS owner, o.name AS "ownerName",
            i.owner_id = $2 AS mine,
            COALESCE((SELECT array_agg(type) FROM responses r WHERE r.item_id=i.id AND r.user_id=$2), '{}') AS responded,
            CASE WHEN i.owner_id = $2 THEN (
              SELECT count(*)::int FROM responses r
              WHERE r.item_id=i.id AND r.type='join' AND COALESCE(r.data->>'status','pending')='pending'
            ) ELSE 0 END AS "requestCount",
            (SELECT COALESCE(r.data->>'status','pending') FROM responses r WHERE r.item_id=i.id AND r.user_id=$2 AND r.type='join' LIMIT 1) AS "myJoinStatus"
     FROM items i JOIN users o ON o.id=i.owner_id
     WHERE i.kind=$1 AND ($3::text IS NULL OR i.university=$3)
     ORDER BY i.created_at DESC LIMIT 200`,
    [k, u.id, uni],
  );
});

// The poster's university comes from their account, never from the request.
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const u = await me(req);
  const k = kind((await params).kind);
  const d = data((await body(req)).data);
  if (k === "spaces") {
    const sp = await space(String((d as { spaceId?: unknown }).spaceId ?? ""), u.id);
    if (sp.official) fail(403, "Students can't post in official spaces.");
    if (!sp.role) fail(403, "Join this space to post in it.");
    // Server-owned facts: the client can't claim another space, author, university or badge
    // Only admins/moderators can post Notices (announcements); everyone else posts plain Posts
    const kindOk = isMod(sp.role) && d.kind === "Notice" ? "Notice" : "Post";
    Object.assign(d, { kind: kindOk, spaceId: sp.id, spaceName: sp.name, official: false, authority: sp.authority ?? undefined, from: u.name, university: sp.university ?? u.university });
  }
  const [row] = await q(
    `INSERT INTO items (kind, owner_id, university, data) VALUES ($1,$2,$3,$4)
     RETURNING id, data, university, created_at AS "createdAt"`,
    [k, u.id, u.university, JSON.stringify(d)],
  );
  return Response.json({ ...row, owner: u.username, ownerName: u.name, mine: true, responded: [] }, { status: 201 });
});
