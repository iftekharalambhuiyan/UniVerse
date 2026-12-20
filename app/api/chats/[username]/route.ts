import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, limit, me, route, str, type User } from "@/lib/server/http";
import { emitUserUpdate, isTyping, setTyping } from "@/lib/server/realtime";

type Ctx = { params: Promise<{ username: string }> };

/** Any verified, non-suspended student you may talk to */
async function person(username: string, _viewer: User) {
  void _viewer;
  const [p] = await q<{ id: string; open: boolean }>(
    `SELECT id, username, name, university, department, year, profile->>'avatarV' AS "avatarV", COALESCE(settings->>'allowMessages','true') <> 'false' AS open
     FROM users u WHERE LOWER(username)=LOWER($1) AND verified_at IS NOT NULL AND suspended_at IS NULL`,
    [username],
  );
  return p ?? fail(404, "No such student.");
}

/** The conversation, oldest first: the last 100 messages, or only those after ?after=<id> (for polling). Opening it marks theirs as read. */
export const GET = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  const id = viewer.id;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `open` only matters when sending
  const { id: other, open: _open, ...who } = await person((await params).username, viewer);
  const after = Number(req.nextUrl.searchParams.get("after")) || 0;
  await q("UPDATE messages SET read_at=now() WHERE sender_id=$1 AND recipient_id=$2 AND read_at IS NULL", [other, id]);
  const messages = await q(
    `SELECT * FROM (
       SELECT id, sender_id = $1 AS mine, body, created_at AS "createdAt" FROM messages
       WHERE ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) AND id > $3
       ORDER BY id DESC LIMIT 100) m ORDER BY id`,
    [id, other, after],
  );
  return { person: who, messages, typing: isTyping(other, id) };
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
  setTyping(id, to, false);
  emitUserUpdate(id);
  emitUserUpdate(to);
  return Response.json(m, { status: 201 });
});

/** I'm typing to this person: they see "typing…" for a few seconds */
export const PUT = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  limit(`typing:${viewer.id}`, 60, 60_000);
  const { id: to, open } = await person((await params).username, viewer);
  if (to === viewer.id) fail(400, "That's you.");
  if (!open) fail(403, "This student isn't accepting messages.");
  setTyping(viewer.id, to);
  return { ok: true };
});

/** Deletes (unsends) one of your own messages in this conversation: ?id=<messageId> */
export const DELETE = route(async (req: NextRequest, { params }: Ctx) => {
  const viewer = await me(req);
  const id = viewer.id;
  const { id: other } = await person((await params).username, viewer);
  const rawId = req.nextUrl.searchParams.get("id");
  const messageId = Number(rawId);
  if (!Number.isInteger(messageId) || messageId <= 0) fail(400, "Invalid message id.");
  const rows = await q<{ id: number }>(
    "DELETE FROM messages WHERE id=$1 AND sender_id=$2 AND recipient_id=$3 RETURNING id",
    [messageId, id, other],
  );
  if (!rows.length) fail(404, "Message not found or not yours.");
  emitUserUpdate(id);
  emitUserUpdate(other);
  return { ok: true, id: messageId };
});
