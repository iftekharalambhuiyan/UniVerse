import { q } from "@/lib/server/db";
import { body, fail, ip, limit, route, startSession, str } from "@/lib/server/http";
import { checkCode } from "@/lib/server/otp";
import { emitBroadcastUpdate } from "@/lib/server/realtime";

export const POST = route(async (req: Request) => {
  limit(`verify-ip:${ip(req)}`, 60, 15 * 60_000);
  const b = await body(req);
  const email = str(b.email, "email").toLowerCase();
  const pending = await checkCode(email, str(b.code, "code", 6), "verify");
  let u: { id: string } | undefined;
  if (pending) {
    try {
      [u] = await q<{ id: string }>(
        `INSERT INTO users (email, username, name, university, department, year, password_hash, verified_at, profile)
         VALUES ($1, $2, $3, $4, $5, $6, $7, now(), jsonb_build_object('gender', $8::text))
         RETURNING id`,
        [
          pending.email,
          pending.username,
          pending.name,
          pending.university,
          pending.department,
          pending.year,
          pending.passwordHash,
          pending.gender,
        ],
      );
    } catch (e) {
      if ((e as { code?: string }).code === "23505") {
        fail(409, "That email or username is already taken.");
      }
      throw e;
    }
  } else {
    // only unverified accounts: a verify code never signs in an account that is already verified
    [u] = await q<{ id: string }>("UPDATE users SET verified_at=now() WHERE email=$1 AND verified_at IS NULL RETURNING id", [email]);
  }
  if (!u) fail(400, "No account for that email.");
  emitBroadcastUpdate();
  return startSession(u.id);
});
