import { q } from "@/lib/server/db";
import { body, ip, limit, route, str } from "@/lib/server/http";
import { sendCode } from "@/lib/server/otp";

/** { identifier }: emails a reset code to the account's registered address */
export const POST = route(async (req: Request) => {
  const id = str((await body(req)).identifier, "email or username").toLowerCase();
  limit(`reset:${id}`, 5, 60 * 60_000);
  limit(`reset-ip:${ip(req)}`, 30, 60 * 60_000);
  const [u] = await q<{ email: string }>(
    "SELECT email FROM users WHERE (email=$1 OR username=$1) AND verified_at IS NOT NULL AND suspended_at IS NULL",
    [id],
  );
  // Same answer whether or not the account exists, so this can't be used to find accounts
  if (u) await sendCode(u.email, null, "reset");
});
