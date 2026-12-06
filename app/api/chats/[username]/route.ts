import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route, str, type User } from "@/lib/server/http";
import { visibleTo } from "@/lib/server/visibility";

type Ctx = { params: Promise<{ username: string }> };

/** A verified student you may talk to: one whose profile you can see, or one you already have messages with */
async function person(username: string, viewer: User) {
  const [p] = await q<{ id: string; open: boolean; reachable: boolean }>(
    `SELECT id, username, name, university, department, year, COALESCE(settings->>'allowMessages','true') <> 'false' AS open,
            (${visibleTo("u", 2, 3, 4)} OR EXISTS (SELECT 1 FROM messages m
               WHERE (m.sender_id=u.id AND m.recipient_id=$2) OR (m.sender_id=$2 AND m.recipient_id=u.id))) AS reachable
     FROM users u WHERE username=$1 AND verified_at IS NOT NULL`,
    [username, viewer.id, viewer.university, viewer.department],
  );
  return p?.reachable ? p : fail(404, "No such student.");
}

/** The conversation, oldest first: the last 100 messages, or only those after ?after=<id> (for polling). Opening it marks theirs as read. */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  const id = viewer.id;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `open` and `reachable` only matter when sending
  const { id: other, open: _open, reachable: _r, ...who } = await person((await params).username, viewer);
  const after = Number(req.nextUrl.searchParams.get("after")) || 0;
  await q("UPDATE messages SET read_at=now() WHERE sender_id=$1 AND recipient_id=$2 AND read_at IS NULL", [other, id]);
  const messages = await q(
    `SELECT * FROM (
       SELECT id, sender_id = $1 AS mine, body, created_at AS "createdAt" FROM messages
       WHERE ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) AND id > $3
       ORDER BY id DESC LIMIT 100) m ORDER BY id`,
    [id, other, after],
  );
  return { person: who, messages };
});

// shortcut: any verified student can message any other; once connections are stored on the server (they are still
// in the browser), require an accepted connection here.
/** { body }: sends a message */
export const POST = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  const id = viewer.id;
  limit(`msg:${id}`, 30, 60_000);
  const { id: to, open } = await person((await params).username, viewer);
  if (to === id) fail(400, "That's you.");
  if (!open) fail(403, "This student isn't accepting messages.");
  const [m] = await q(
    `INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1,$2,$3)
     RETURNING id, true AS mine, body, created_at AS "createdAt"`,
    [id, to, str((await body(req)).body, "message", 2000)],
  );
  return Response.json(m, { status: 201 });
});
