import { after } from "next/server";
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
  if (!u) return;
  // per account too, so asking by email and by username doesn't double the emails
  // silently skipped, not a 429: an error here would reveal that the account exists
  try {
    limit(`reset-acct:${u.email}`, 5, 60 * 60_000);
  } catch {
    return;
  }
  // Sent after the reply, and failures only logged: the answer and its timing are the same with or without an account
  after(() => sendCode(u.email, null, "reset").catch((e) => console.error("[reset] send failed:", e)));
});
