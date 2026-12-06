import { q } from "@/lib/server/db";
import { body, ip, limit, route, str } from "@/lib/server/http";
import { sendCode } from "@/lib/server/otp";

export const POST = route(async (req: Request) => {
  const email = str((await body(req)).email, "email").toLowerCase();
  limit(`code:${email}`, 5, 60 * 60_000);
  limit(`code-ip:${ip(req)}`, 30, 60 * 60_000);
  // same answer whether or not the address exists, so this can't be used to find accounts
  const [u] = await q("SELECT 1 FROM users WHERE email=$1 AND verified_at IS NULL", [email]);
  if (u) await sendCode(email);
});
