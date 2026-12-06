import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { data } from "@/lib/server/items";
import { cleanProfile } from "@/lib/server/profile";
import { body, checkPassword, fail, me, route, signedOut, str } from "@/lib/server/http";

export const GET = route(async (req: NextRequest) => me(req));

/** Update name, department, year, or merge preferences into settings */
export const PATCH = route(async (req: NextRequest) => {
  const u = await me(req);
  const b = await body(req);
  const settings = b.settings === undefined ? {} : data(b.settings, "settings");
  const [row] = await q(
    `UPDATE users SET name=$2, department=$3, year=$4, settings = settings || $5::jsonb, profile = profile || $6::jsonb WHERE id=$1
     RETURNING id,email,username,name,university,department,year,settings,profile`,
    [
      u.id,
      b.name === undefined ? u.name : str(b.name, "name", 100),
      b.department === undefined ? u.department : str(b.department, "department"),
      b.year === undefined ? u.year : str(b.year, "year", 50),
      JSON.stringify(settings),
      JSON.stringify(b.profile === undefined ? {} : cleanProfile(b.profile)),
    ],
  );
  return row;
});

/** { password }: deletes the account and everything it owns (posts, messages, files, connections) */
export const DELETE = route(async (req: NextRequest) => {
  const u = await me(req);
  const [row] = await q<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=$1", [u.id]);
  if (!(await checkPassword(str((await body(req)).password, "password"), row.password_hash))) fail(403, "That password is wrong.");
  await q("DELETE FROM users WHERE id=$1", [u.id]);
  return signedOut();
});
