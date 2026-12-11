import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route } from "@/lib/server/http";
import { data, kind, uuid, response, TO_OWNER } from "@/lib/server/items";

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
    `SELECT r.type, r.data, r.created_at AS "createdAt", p.name, p.username, p.university
     FROM responses r JOIN users p ON p.id=r.user_id
     WHERE r.item_id=$1 AND r.type = ANY($2) ORDER BY r.created_at`,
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
});

/** ?type=save takes the response back */
export const DELETE = route(async (req: NextRequest, ctx: Ctx) => {
  const { id, u } = await target(req, ctx);
  await q("DELETE FROM responses WHERE item_id=$1 AND user_id=$2 AND type=$3", [
    id, u.id, response(req.nextUrl.searchParams.get("type")),
  ]);
});
