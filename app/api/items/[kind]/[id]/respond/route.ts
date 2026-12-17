import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { data, kind, uuid, response, TO_OWNER } from "@/lib/server/items";
import { emitUserUpdate } from "@/lib/server/realtime";

type Ctx = { params: Promise<{ kind: string; id: string }> };

async function target(req: NextRequest, { params }: Ctx) {
  const { kind: k, id } = await params;
  kind(k);
  uuid(id);
  const [item] = await q<{ owner_id: string; data: Record<string, unknown> }>(
    "SELECT owner_id, data FROM items WHERE id=$1 AND kind=$2",
    [id, k],
  );
  return { id, itemKind: k, item: item ?? fail(404, "Not found."), u: await me(req) };
}

/** Everyone who applied, asked, joined or replied: only the post's owner can read it */
export const GET = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, item, u } = await target(req, ctx);
  if (item.owner_id !== u.id) fail(403, "Only the poster can see this.");
  return q(
    `SELECT r.type, r.data, r.created_at AS "createdAt", p.name, p.username, p.university, p.profile->>'avatarV' AS "avatarV"
     FROM responses r JOIN users p ON p.id=r.user_id
     WHERE r.item_id=$1 AND r.type = ANY($2) ORDER BY r.created_at DESC`,
    [id, TO_OWNER],
  );
});

/** { type, data? }: applies, asks, joins, replies, or marks helpful/saved/done. Sending it again updates it. */
export const POST = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, itemKind, item, u } = await target(req, ctx);
  const b = await body(req);
  const type = response(b.type);
  if (TO_OWNER.includes(type) && item.owner_id === u.id) fail(400, "That's your own post.");
  if ((itemKind === "commute-groups" || itemKind === "commute-rides" || itemKind === "rides") && type === "join") {
    const allowed = String(item.data?.gender ?? "Anyone");
    const userGender = String(u.profile?.gender ?? "").trim().toLowerCase();
    if (allowed === "Female only" && userGender !== "female") {
      fail(403, "This commute is female only.");
    }
    if (allowed === "Male only" && userGender !== "male") {
      fail(403, "This commute is male only.");
    }
  }
  await q(
    `INSERT INTO responses (item_id,user_id,type,data) VALUES ($1,$2,$3,$4)
     ON CONFLICT (item_id,user_id,type) DO UPDATE SET data=$4`,
    [id, u.id, type, JSON.stringify(b.data === undefined ? {} : data(b.data))],
  );

  if ((itemKind === "commute-groups" || itemKind === "commute-rides" || itemKind === "rides") && type === "join") {
    const from = String(item.data?.from ?? "origin");
    const to = String(item.data?.to ?? "destination");
    const href = `/commute?joinKind=${encodeURIComponent(itemKind)}&itemId=${encodeURIComponent(id)}&requester=${encodeURIComponent(u.username)}`;
    await q(
      `INSERT INTO notifications (user_id, kind, actor_username, title, href)
       VALUES ($1, 'commute_join', $2, $3, $4)`,
      [
        item.owner_id,
        u.username,
        `${u.name} requested to join your ride (${from} → ${to}).`,
        href,
      ],
    );
    emitUserUpdate(item.owner_id);
  }
});

/** ?type=save takes the response back */
export const DELETE = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, u } = await target(req, ctx);
  await q("DELETE FROM responses WHERE item_id=$1 AND user_id=$2 AND type=$3", [
    id, u.id, response(req.nextUrl.searchParams.get("type")),
  ]);
});

/** Owner accepts or declines a join request: { username, status: "accepted" | "declined" } */
export const PATCH = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, itemKind, item, u } = await target(req, ctx);
  if (item.owner_id !== u.id) fail(403, "Only the poster can manage requests.");
  const b = await body(req);
  const username = typeof b.username === "string" ? b.username.trim() : "";
  const status = b.status === "accepted" || b.status === "declined" ? b.status : fail(400, "Check status.");
  if (!username) fail(400, "Missing username.");

  const [requester] = await q<{ id: string; name: string }>(
    "SELECT id, name FROM users WHERE username=$1",
    [username],
  );
  if (!requester) fail(404, "No such student.");

  const [existing] = await q<{ data: Record<string, unknown> }>(
    "SELECT data FROM responses WHERE item_id=$1 AND user_id=$2 AND type='join'",
    [id, requester.id],
  );
  if (!existing) fail(404, "Request not found.");

  const prevStatus = String(existing.data?.status ?? "pending");
  await q(
    "UPDATE responses SET data = COALESCE(data, '{}'::jsonb) || $3::jsonb WHERE item_id=$1 AND user_id=$2 AND type='join'",
    [id, requester.id, JSON.stringify({ status })],
  );

  if (status === "accepted" && prevStatus !== "accepted") {
    const nextData = { ...item.data };
    const seatsLeft = Number(nextData.seatsLeft ?? 0);
    if (Number.isFinite(seatsLeft) && seatsLeft > 0) {
      nextData.seatsLeft = seatsLeft - 1;
    }
    if (itemKind === "commute-groups") {
      const members = Array.isArray(nextData.members) ? (nextData.members as string[]) : [];
      if (!members.includes(requester.name)) {
        nextData.members = [...members, requester.name];
      }
    }
    await q("UPDATE items SET data=$2::jsonb WHERE id=$1", [id, JSON.stringify(nextData)]);
  }

  const from = String(item.data?.from ?? "origin");
  const to = String(item.data?.to ?? "destination");
  await q(
    `INSERT INTO notifications (user_id, kind, actor_username, title, href)
     VALUES ($1, 'commute_request', $2, $3, '/commute')`,
    [
      requester.id,
      u.username,
      status === "accepted"
        ? `${u.name} accepted your ride request (${from} → ${to}).`
        : `${u.name} declined your ride request (${from} → ${to}).`,
    ],
  );
  await q(
    `UPDATE notifications SET read_at=COALESCE(read_at, now())
     WHERE user_id=$1 AND kind='commute_join' AND actor_username=$2 AND href LIKE $3`,
    [u.id, username, `%itemId=${encodeURIComponent(id)}%`],
  );
  emitUserUpdate(u.id);
  emitUserUpdate(requester.id);

  return { status };
});
