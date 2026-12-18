import { MIN_PASSWORD } from "@/lib/auth";
import { q } from "@/lib/server/db";
import { body, fail, hashPassword, ip, limit, route, str } from "@/lib/server/http";
import { checkCode } from "@/lib/server/otp";

/** { identifier, code, password }: sets a new password and signs the account out everywhere */
export const POST = route(async (req: Request) => {
  limit(`reset-confirm-ip:${ip(req)}`, 60, 15 * 60_000);
  const b = await body(req);
  const id = str(b.identifier, "email or username").toLowerCase();
  const password = str(b.password, "new password", 200);
  if (password.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters.`);
  const [u] = await q<{ id: string; email: string }>(
    "SELECT id, email FROM users WHERE (email=$1 OR username=$1) AND verified_at IS NOT NULL AND suspended_at IS NULL",
    [id],
  );
  if (!u) fail(400, "That code has expired. Request a new one.");
  // checkCode counts tries (5 per code) and deletes the code once it's used
  await checkCode(u!.email, str(b.code, "code", 6));
  await q("UPDATE users SET password_hash=$2 WHERE id=$1", [u!.id, await hashPassword(password)]);
  await q("DELETE FROM sessions WHERE user_id=$1", [u!.id]);
});
