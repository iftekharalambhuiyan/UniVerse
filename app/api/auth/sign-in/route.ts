import { q } from "@/lib/server/db";
import { body, checkPassword, fail, hashPassword, ip, isAdminUsername, limit, route, startSession, str } from "@/lib/server/http";

// checked against when the account does not exist, so unknown and known users take the same time
const DUMMY = hashPassword("no such account");

export const POST = route(async (req: Request) => {
  const b = await body(req);
  const id = str(b.identifier, "email or username").toLowerCase();
  const portal = b.portal === "admin" ? "admin" : "student";
  limit(`in:${id}`, 10, 15 * 60_000);
  limit(`in-ip:${ip(req)}`, 100, 15 * 60_000);
  const [u] = await q<{
    id: string;
    email: string;
    username: string;
    name: string;
    university: string;
    department: string;
    year: string;
    settings: Record<string, unknown>;
    profile: Record<string, unknown>;
    password_hash: string;
    verified_at: string | null;
    suspended_at: string | null;
  }>(
    "SELECT id,email,username,name,university,department,year,settings,profile,password_hash,verified_at,suspended_at FROM users WHERE email=$1 OR username=$1",
    [id],
  );
  // one message for unknown user and wrong password
  if (!(await checkPassword(str(b.password, "password"), u?.password_hash ?? (await DUMMY))) || !u)
    fail(401, "Wrong email, username or password.");
  if (!u.verified_at) fail(403, "Verify your university email first.");
  if (portal === "student" && isAdminUsername(u.username)) {
    fail(403, "Admin accounts cannot sign in as a student. Use “Sign in as admin”.");
  }
  if (portal === "admin" && !isAdminUsername(u.username)) {
    fail(403, "Only admin accounts can sign in here.");
  }
  if (u.suspended_at) {
    if (isAdminUsername(u.username)) {
      await q("UPDATE users SET suspended_at = NULL WHERE id=$1", [u.id]);
    } else {
      fail(403, "Your account is currently suspended.");
    }
  }
  return startSession(u.id, {
    me: {
      username: u.username,
      email: u.email,
      name: u.name,
      university: u.university,
      department: u.department,
      year: u.year,
      settings: u.settings,
      profile: u.profile,
    },
  });
});
