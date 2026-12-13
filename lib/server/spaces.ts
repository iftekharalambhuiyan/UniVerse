import { q } from "./db";
import { fail } from "./http";

export type Role = "admin" | "moderator" | "member";
const ID = /^[0-9a-f-]{36}$/i;

/** The space, or 404; and your active role in it (null if you are not in it, or only asked) */
export async function space(id: string, userId: string) {
  const [s] = ID.test(id)
    ? await q<{ id: string; name: string; scope: string; university: string | null; official: boolean; kind: string; authority: string | null; role: Role | null; status: string | null }>(
        `SELECT s.id, s.name, s.scope, s.university, s.official, s.kind, s.authority, m.role, m.status FROM spaces s
         LEFT JOIN space_members m ON m.space_id=s.id AND m.user_id=$2 WHERE s.id=$1`,
        [id, userId],
      )
    : [];
  if (!s) fail(404, "Not found.");
  return { ...s, role: s.status === "active" ? s.role : null };
}

/** Admins and moderators decide who joins */
export const isMod = (role: Role | null) => role === "admin" || role === "moderator";
