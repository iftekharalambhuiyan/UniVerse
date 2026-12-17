import { q } from "@/lib/server/db";
import { body, ip, limit, route, str } from "@/lib/server/http";
import { sendCode } from "@/lib/server/otp";

export const POST = route(async (req: Request) => {
  const email = str((await body(req)).email, "email").toLowerCase();
  limit(`code:${email}`, 5, 60 * 60_000);
  limit(`code-ip:${ip(req)}`, 30, 60 * 60_000);
  // same answer whether or not a pending registration exists, so this can't be used to find accounts
  const [pending] = await q(
    `SELECT 1 FROM otp_codes WHERE email=$1 AND pending IS NOT NULL
     UNION ALL
     SELECT 1 FROM users WHERE email=$1 AND verified_at IS NULL
     LIMIT 1`,
    [email],
  );
  if (pending) await sendCode(email);
});
