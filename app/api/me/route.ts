import type { NextRequest } from "next/server";
import { q, tx } from "@/lib/server/db";
import { data } from "@/lib/server/items";
import { cleanProfile } from "@/lib/server/profile";
import {
  body,
  checkPassword,
  fail,
  isAdminUsername,
  limit,
  me,
  route,
  signedOut,
  str,
} from "@/lib/server/http";
import { USERNAME } from "@/lib/auth";

/** Checks a requested username and returns it, or undefined if it is unchanged */
async function newUsername(raw: unknown, current: string, userId: string) {
  if (raw === undefined) return undefined;
  const username = str(raw, "username", 20).trim().toLowerCase();
  if (username === current) return undefined;
  if (!USERNAME.test(username))
    fail(400, "Use 3 to 20 lowercase letters, numbers, dots or underscores.");
  // admin and platform names are reserved so nobody can pose as staff
  if (isAdminUsername(username) || /^(universe|admin)/.test(username))
    fail(409, "That username is taken.");
  limit(`username:${userId}`, 3, 24 * 60 * 60_000);
  const [taken] = await q("SELECT 1 FROM users WHERE username=$1 AND id<>$2", [
    username,
    userId,
  ]);
  if (taken) fail(409, "That username is taken.");
  return username;
}

export const GET = route(async (req: NextRequest) => {
  const u = await me(req);
  return { ...u, isAdmin: isAdminUsername(u.username) };
});

/** Update name, username, department, year, or merge preferences into settings */
export const PATCH = route(async (req: NextRequest) => {
  const u = await me(req);
  const b = await body(req);
  const settings = b.settings === undefined ? {} : data(b.settings, "settings");
  const username = await newUsername(b.username, u.username, u.id);
  // one transaction: the old name stays held by this row until the references are rewritten, so nobody can claim it in between
  const row = await tx(async (run) => {
    const [row] = await run(
      `UPDATE users SET name=$2, department=$3, year=$4, settings = settings || $5::jsonb, profile = profile || $6::jsonb,
            username = COALESCE($7, username) WHERE id=$1
     RETURNING id,email,username,name,university,department,year,settings,profile`,
      [
        u.id,
        b.name === undefined ? u.name : str(b.name, "name", 100),
        b.department === undefined
          ? u.department
          : str(b.department, "department"),
        b.year === undefined ? u.year : str(b.year, "year", 50),
        JSON.stringify(settings),
        JSON.stringify(b.profile === undefined ? {} : cleanProfile(b.profile)),
        username ?? null,
      ],
    );
    if (username) {
      // the few places that keep a username as text rather than the user id
      await run(
        `UPDATE notifications SET actor_username=$2, href=replace(href, 'requester=' || $1, 'requester=' || $2) WHERE actor_username=$1`,
        [u.username, username],
      );
      await run("UPDATE id_verifications SET username=$2 WHERE username=$1", [
        u.username,
        username,
      ]);
    }
    return row;
  }).catch((e: { code?: string }) =>
    e.code === "23505"
      ? fail(409, "That username is taken.")
      : Promise.reject(e),
  );
  return row;
});

/** { password }: deletes the account and everything it owns (posts, messages, files, connections) */
export const DELETE = route(async (req: NextRequest) => {
  const u = await me(req);
  const [row] = await q<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id=$1",
    [u.id],
  );
  if (
    !(await checkPassword(
      str((await body(req)).password, "password"),
      row.password_hash,
    ))
  )
    fail(403, "That password is wrong.");
  await q("DELETE FROM users WHERE id=$1", [u.id]);
  return signedOut();
});
