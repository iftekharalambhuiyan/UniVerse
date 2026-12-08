import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, me, route } from "@/lib/server/http";
import { emitUserUpdate } from "@/lib/server/realtime";

export type NotificationRow = {
  id: string;
  kind: string;
  actorUsername: string | null;
  title: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

/** Latest notifications for the signed-in student */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  return q<NotificationRow>(
    `SELECT id, kind, actor_username AS "actorUsername", title, href, read_at AS "readAt", created_at AS "createdAt"
     FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 25`,
    [id],
  );
});

/** Marks one ({ id }) or all notifications as read */
export const POST = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const b = await body(req).catch(() => ({} as Record<string, unknown>));
  const nid = typeof b.id === "string" && b.id ? b.id : null;
  if (nid) {
    await q(
      "UPDATE notifications SET read_at=COALESCE(read_at, now()) WHERE user_id=$1 AND id=$2",
      [id, nid],
    );
  } else {
    await q(
      "UPDATE notifications SET read_at=now() WHERE user_id=$1 AND read_at IS NULL",
      [id],
    );
  }
  emitUserUpdate(id);
});

