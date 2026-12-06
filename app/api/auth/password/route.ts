import type { NextRequest } from "next/server";
import { MIN_PASSWORD } from "@/lib/auth";
import { q } from "@/lib/server/db";
import { body, checkPassword, fail, hashPassword, limit, me, route, startSession, str } from "@/lib/server/http";

/** { current, next }: changes the password, signs out every other device, and keeps this one signed in */
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  limit(`pw:${u.id}`, 5, 15 * 60_000);
  const b = await body(req);
  const next = str(b.next, "new password", 200);
  if (next.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters.`);
  const [row] = await q<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=$1", [u.id]);
  if (!(await checkPassword(str(b.current, "current password", 200), row.password_hash))) fail(403, "Your current password is wrong.");
  if (next === b.current) fail(400, "Choose a password you haven't used here.");
  await q("UPDATE users SET password_hash=$2 WHERE id=$1", [u.id, await hashPassword(next)]);
  await q("DELETE FROM sessions WHERE user_id=$1", [u.id]);
  return startSession(u.id);
});
