import { q } from "./db";
import { fail, hashCode, newCode } from "./http";

// shortcut: no email provider yet, so the code is printed in the server log outside production; send it by email before launch.
// Failed tries carry over a resend until the code row expires, so resending never gives more than 5 guesses per 10 minutes.
export async function sendCode(email: string) {
  const code = newCode();
  const sent = await q(
    `INSERT INTO otp_codes VALUES ($1,$2,0, now() + interval '10 minutes')
     ON CONFLICT (email) DO UPDATE SET code_hash=$2, expires_at=now() + interval '10 minutes',
       attempts = CASE WHEN otp_codes.expires_at < now() THEN 0 ELSE otp_codes.attempts END
     WHERE otp_codes.attempts < 5 OR otp_codes.expires_at < now() RETURNING 1`,
    [email, hashCode(code)],
  );
  if (!sent.length) fail(429, "Too many wrong codes. Try again in 10 minutes.");
  if (process.env.NODE_ENV !== "production") console.log(`[otp] ${email}: ${code}`);
}

export async function checkCode(email: string, code: string) {
  const [o] = await q<{ code_hash: string; attempts: number; ok: boolean }>(
    "UPDATE otp_codes SET attempts=attempts+1 WHERE email=$1 RETURNING code_hash, attempts, expires_at>now() AS ok",
    [email],
  );
  if (!o || !o.ok || o.attempts > 5) fail(400, "That code has expired. Request a new one.");
  if (o.code_hash !== hashCode(code)) fail(400, "That code is wrong.");
  await q("DELETE FROM otp_codes WHERE email=$1", [email]);
}
