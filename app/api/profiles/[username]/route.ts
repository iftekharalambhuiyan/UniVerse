import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { fail, me, route } from "@/lib/server/http";
import { visibleTo } from "@/lib/server/visibility";

type Row = { username: string; name: string; university: string; department: string; year: string; profile: Record<string, unknown> };

/** A student's profile as another student sees it. The CV link appears only if they share it (always for yourself). */
export const GET = route(async (req: NextRequest, { params }: { params: Promise<{ username: string }> }) => {
  const viewer = await me(req);
  const { username } = await params;
  const [u] = await q<Row & { id: string }>(
    `SELECT id, username, name, university, department, year, profile FROM users u
     WHERE username=$1 AND verified_at IS NOT NULL AND ${visibleTo("u", 2, 3, 4)}`,
    [username, viewer.id, viewer.university, viewer.department],
  );
  if (!u) fail(404, "No such student.");
  const { avatarV, cvName, cvSize, cvV, cvPublic, ...shown } = u.profile as Record<string, unknown>;
  const file = (kind: string, v: unknown) => `/files/${encodeURIComponent(u.username)}/${kind}?v=${v}`;
  return {
    username: u.username, name: u.name, university: u.university, department: u.department, year: u.year,
    ...shown,
    avatarUrl: avatarV ? file("avatar", avatarV) : null,
    cv: cvName && (cvPublic || u.id === viewer.id) ? { url: file("cv", cvV), name: cvName, size: cvSize } : null,
  };
});
