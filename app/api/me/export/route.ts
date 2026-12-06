import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";

/** Everything stored about you, as one JSON download. Files (photo, CV) are listed, not embedded. */
export const GET = route(async (req: NextRequest) => {
  const u = await me(req);
  const [messages, items, files, connections] = await Promise.all([
    q(`SELECT m.id, m.body, m.created_at AS "createdAt", s.username AS "from", r.username AS "to"
       FROM messages m JOIN users s ON s.id=m.sender_id JOIN users r ON r.id=m.recipient_id
       WHERE $1 IN (m.sender_id, m.recipient_id) ORDER BY m.id`, [u.id]),
    q(`SELECT kind, data, created_at AS "createdAt" FROM items WHERE owner_id=$1 ORDER BY created_at`, [u.id]),
    q(`SELECT kind, mime, length(data) AS bytes FROM files WHERE owner_id=$1`, [u.id]),
    q(`SELECT s.username AS requester, r.username AS addressee, c.status FROM connections c
       JOIN users s ON s.id=c.requester_id JOIN users r ON r.id=c.addressee_id WHERE $1 IN (c.requester_id, c.addressee_id)`, [u.id]),
  ]);
  return new Response(JSON.stringify({ account: u, messages, items, files, connections }, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${u.username}-universe-data.json"` },
  });
});
