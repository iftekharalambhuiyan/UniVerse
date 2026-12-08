import { q } from "@/lib/server/db";
import { body, fail, ip, limit, route, startSession, str } from "@/lib/server/http";
import { checkCode } from "@/lib/server/otp";
import { emitBroadcastUpdate } from "@/lib/server/realtime";

export const POST = route(async (req: Request) => {
  limit(`verify-ip:${ip(req)}`, 60, 15 * 60_000);
  const b = await body(req);
  const email = str(b.email, "email").toLowerCase();
  await checkCode(email, str(b.code, "code", 6));
  const [u] = await q<{ id: string }>("UPDATE users SET verified_at=now() WHERE email=$1 RETURNING id", [email]);
  if (!u) fail(400, "No account for that email.");
  emitBroadcastUpdate();
  return startSession(u.id);
});
