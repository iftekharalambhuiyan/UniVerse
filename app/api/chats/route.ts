import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Everyone you have messaged or who messaged you, newest conversation first, with the last message and unread count */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  return q(
    `SELECT p.username, p.name, p.university, p.department, p.year, p.profile->>'avatarV' AS "avatarV",
            l.body AS "lastBody", l.created_at AS "lastAt", l.sender_id = $1 AS "lastMine",
            (SELECT count(*)::int FROM messages m WHERE m.sender_id=p.id AND m.recipient_id=$1 AND m.read_at IS NULL) AS unread
     FROM (SELECT DISTINCT CASE WHEN sender_id=$1 THEN recipient_id ELSE sender_id END AS other
           FROM messages WHERE $1 IN (sender_id, recipient_id)) c
     JOIN users p ON p.id = c.other
     JOIN LATERAL (SELECT body, created_at, sender_id FROM messages m
                   WHERE (sender_id=$1 AND recipient_id=p.id) OR (sender_id=p.id AND recipient_id=$1)
                   ORDER BY id DESC LIMIT 1) l ON true
     ORDER BY l.created_at DESC`,
    [id],
  );
});
