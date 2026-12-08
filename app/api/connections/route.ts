import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route, str } from "@/lib/server/http";
import { emitUserUpdate } from "@/lib/server/realtime";

const PERSON = "u.username, u.name, u.university, u.department, u.year, u.profile->>'avatarV' AS \"avatarV\"";

async function other(username: unknown) {
  const [o] = await q<{ id: string }>(
    "SELECT id FROM users WHERE LOWER(username)=LOWER($1) AND verified_at IS NOT NULL AND suspended_at IS NULL",
    [str(username, "username")],
  );
  return o?.id ?? fail(404, "No such student.");
}

/** { connections, incoming, sent }: the people behind each, as in the Find Peers page */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const rows = await q<{ rel: string }>(
    `SELECT CASE WHEN c.status='accepted' THEN 'connections' WHEN c.addressee_id=$1 THEN 'incoming' ELSE 'sent' END AS rel, ${PERSON}
     FROM connections c JOIN users u ON u.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
     WHERE $1 IN (c.requester_id, c.addressee_id) ORDER BY c.created_at DESC`,
    [id],
  );
  const by = (r: string) => rows.filter((x) => x.rel === r);
  return { connections: by("connections"), incoming: by("incoming"), sent: by("sent") };
});

/** { username }: asks to connect; if they already asked you, it connects you both */
export const POST = route(async (req: NextRequest) => {
  const { id, name, username } = await me(req);
  const to = await other((await body(req)).username);
  if (to === id) fail(400, "That's you.");
  const accepted = await q(
    "UPDATE connections SET status='accepted' WHERE requester_id=$1 AND addressee_id=$2 AND status='pending' RETURNING 1",
    [to, id],
  );
  if (accepted.length) {
    await q(
      `INSERT INTO notifications (user_id, kind, actor_username, title, href)
       VALUES ($1, 'connection_accepted', $2, $3, '/connections')`,
      [to, username, `${name} accepted your connection request`],
    );
  } else {
    await q(
      `INSERT INTO connections (requester_id, addressee_id)
       SELECT $1,$2 WHERE NOT EXISTS (SELECT 1 FROM connections WHERE requester_id=$2 AND addressee_id=$1)
       ON CONFLICT DO NOTHING`,
      [id, to],
    );
  }
  emitUserUpdate(id);
  emitUserUpdate(to);
  return { ok: true, status: accepted.length ? "accepted" : "pending" };
});

/** ?username=: declines a request, cancels one you sent, or removes a connection */
export const DELETE = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const o = await other(req.nextUrl.searchParams.get("username"));
  await q(
    "DELETE FROM connections WHERE (requester_id=$1 AND addressee_id=$2) OR (requester_id=$2 AND addressee_id=$1)",
    [id, o],
  );
  emitUserUpdate(id);
  emitUserUpdate(o);
});
