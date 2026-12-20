import type { NextRequest } from "next/server";
import { q, withDbScope, withRealtimeDb } from "@/lib/server/db";
import { me } from "@/lib/server/http";
import { subscribeUserEvents } from "@/lib/server/realtime";

type RawConnRow = {
  rel: "connections" | "incoming" | "sent";
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  avatarV: string | null;
};

type SnapshotRow = {
  peersCount: number;
  noteCount: number;
  unreadChats: number;
  connections: RawConnRow[] | null;
  notifications: unknown[] | null;
  itemsSig: Record<string, string> | null;
};

function groupConnections(rows: RawConnRow[] | null) {
  const list = rows ?? [];
  const pick = (rel: RawConnRow["rel"]) =>
    list
      .filter((r) => r.rel === rel)
      .map((r) => ({
        username: r.username,
        name: r.name,
        university: r.university,
        department: r.department,
        year: r.year,
        avatarV: r.avatarV,
      }));
  return {
    connections: pick("connections"),
    incoming: pick("incoming"),
    sent: pick("sent"),
  };
}

const SNAPSHOT_SQL = `SELECT
  (SELECT count(*)::int FROM users WHERE verified_at IS NOT NULL AND suspended_at IS NULL AND id<>$1 AND username<>'universe_official') AS "peersCount",
  (SELECT count(*)::int FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')) AS "noteCount",
  (SELECT count(*)::int FROM messages WHERE recipient_id=$1 AND read_at IS NULL) AS "unreadChats",
  (SELECT json_agg(t ORDER BY t.created_at DESC) FROM (
    SELECT CASE WHEN c.status='accepted' THEN 'connections' WHEN c.addressee_id=$1 THEN 'incoming' ELSE 'sent' END AS rel,
           p.username, p.name, p.university, p.department, p.year, p.profile->>'avatarV' AS "avatarV", c.created_at
    FROM connections c JOIN users p ON p.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
    WHERE $1 IN (c.requester_id, c.addressee_id)
  ) t) AS connections,
  (SELECT json_agg(t ORDER BY t."createdAt" DESC) FROM (
    SELECT id, kind, actor_username AS "actorUsername", title, href, read_at AS "readAt", created_at AS "createdAt"
    FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 25
  ) t) AS notifications,
  (SELECT json_object_agg(kind, sig) FROM (
    SELECT kind, count(*)::text || ':' || COALESCE(extract(epoch from max(created_at))::text, '0') AS sig
    FROM items GROUP BY kind
  ) s) AS "itemsSig"`;

function toPayload(row: SnapshotRow) {
  return {
    peersCount: row.peersCount,
    noteCount: row.noteCount,
    unreadChats: row.unreadChats,
    connections: groupConnections(row.connections),
    notifications: row.notifications ?? [],
    itemsSig: row.itemsSig ?? {},
  };
}

export async function GET(req: NextRequest) {
  let user: Awaited<ReturnType<typeof me>>;
  try {
    user = await withDbScope(() => me(req));
  } catch {
    return Response.json({ detail: "Sign in first." }, { status: 401 });
  }

  // Lightweight one-shot poll mode: avoids holding serverless functions & DB connections open
  if (req.nextUrl.searchParams.get("poll") === "1") {
    const [row] = await withDbScope(() => q<SnapshotRow>(SNAPSHOT_SQL, [user.id]));
    if (!row) {
      return Response.json({ detail: "No data." }, { status: 204 });
    }
    return Response.json(toPayload(row), {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      let wake: (() => void) | null = null;
      const signalWake = () => {
        if (wake) {
          const fn = wake;
          wake = null;
          fn();
        }
      };

      const onAbort = () => {
        closed = true;
        signalWake();
      };
      req.signal.addEventListener("abort", onAbort);
      const unsub = subscribeUserEvents(user.id, signalWake);

      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      try {
        await withRealtimeDb(async (run) => {
          let lastJson = "";
          let lastKeepalive = Date.now();
          const deadline = Date.now() + 50_000;

          while (!closed && Date.now() < deadline) {
            const [row] = await run<SnapshotRow>(SNAPSHOT_SQL, [user.id]);

            if (row) {
              const payload = toPayload(row);
              const serialized = JSON.stringify(payload);
              if (serialized !== lastJson) {
                lastJson = serialized;
                send("sync", payload);
                lastKeepalive = Date.now();
              } else if (Date.now() - lastKeepalive > 15_000) {
                try {
                  controller.enqueue(encoder.encode(": keepalive\n\n"));
                  lastKeepalive = Date.now();
                } catch {
                  closed = true;
                }
              }
            }

            if (closed || Date.now() >= deadline) break;
            await new Promise<void>((resolve) => {
              const timer = setTimeout(() => {
                wake = null;
                resolve();
              }, 10_000);
              wake = () => {
                clearTimeout(timer);
                resolve();
              };
            });
          }
        });
      } catch {
        // stream closed or transient query abort
      } finally {
        unsub();
        req.signal.removeEventListener("abort", onAbort);
        if (!closed) {
          try {
            controller.close();
          } catch {}
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

