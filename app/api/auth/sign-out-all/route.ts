import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route, signedOut } from "@/lib/server/http";

// Other devices can still use an access token they already have for up to 15 minutes.
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  await q("DELETE FROM sessions WHERE user_id=$1", [u.id]);
  return signedOut();
});
