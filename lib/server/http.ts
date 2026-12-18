import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import type { NextRequest } from "next/server";
import { q, withDbScope } from "./db";

// The frontend (lib/auth.ts) reads the reason from `detail`, like FastAPI.
class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const fail = (status: number, message: string): never => {
  throw new ApiError(status, message);
};

/** Wraps a handler: ApiError becomes {detail}, anything else a 500 */
export const route =
  <A extends unknown[]>(fn: (...a: A) => Promise<unknown>) =>
  async (...a: A) =>
    withDbScope(async () => {
      try {
        const out = await fn(...a);
        return out instanceof Response ? out : Response.json(out ?? { ok: true });
      } catch (e) {
        const digest = (e as { digest?: string } | null)?.digest;
        if (typeof digest === "string" && digest.startsWith("NEXT_")) throw e;
        if (e instanceof ApiError) return Response.json({ detail: e.message }, { status: e.status });
        console.error(e);
        return Response.json({ detail: "Something went wrong. Try again." }, { status: 500 });
      }
    });

export async function body(req: Request): Promise<Record<string, unknown>> {
  const b = await req.json().catch(() => null);
  return b && typeof b === "object" && !Array.isArray(b) ? b : fail(400, "Send a JSON object.");
}

export const str = (v: unknown, name: string, max = 200) =>
  typeof v === "string" && v.trim() && v.length <= max ? v.trim() : fail(400, `Check ${name}.`);

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export const hashPassword = (pw: string) =>
  new Promise<string>((ok, no) => {
    const salt = randomBytes(16);
    scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(`${salt.toString("hex")}:${k.toString("hex")}`)));
  });

export const checkPassword = (pw: string, stored: string) =>
  new Promise<boolean>((ok, no) => {
    const [salt, key] = stored.split(":");
    scrypt(pw, Buffer.from(salt, "hex"), 64, (e, k) => (e ? no(e) : ok(timingSafeEqual(k, Buffer.from(key, "hex")))));
  });

export const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");
export const hashCode = sha;

// Access token: a 15-minute JWT (HS256) in an httpOnly cookie. Refresh token: a random 7-day value whose hash is
// kept in the `sessions` table, swapped for a new one on every use; only /api/auth/* ever receives it.
const ACCESS = "universe_access";
const REFRESH = "universe_refresh";
const ACCESS_SECONDS = 15 * 60;
const REFRESH_DAYS = 7;
const secret = () => {
  const k = process.env.JWT_SECRET;
  if (!k || k.length < 32) throw new Error("Set JWT_SECRET to at least 32 random characters.");
  return new TextEncoder().encode(k);
};
const cookie = (name: string, value: string, path: string, seconds: number) =>
  `${name}=${value}; HttpOnly; SameSite=Lax; Path=${path}; Max-Age=${seconds}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

/** Signs the user in: a new refresh token row, plus both cookies on the response */
export async function startSession(userId: string, extraBody?: Record<string, unknown>) {
  const refresh = randomBytes(32).toString("hex");
  await q("INSERT INTO sessions VALUES ($1,$2, now() + $3 * interval '1 day')", [sha(refresh), userId, REFRESH_DAYS]);
  const access = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_SECONDS}s`)
    .sign(secret());
  const h = new Headers();
  h.append("Set-Cookie", cookie(ACCESS, access, "/", ACCESS_SECONDS));
  h.append("Set-Cookie", cookie(REFRESH, refresh, "/api/auth", REFRESH_DAYS * 86400));
  return Response.json(extraBody ? { ok: true, ...extraBody } : { ok: true }, { headers: h });
}

/** Swaps a valid refresh token for a new pair. The old one is deleted in the same statement, so it works once. */
export async function refreshSession(req: NextRequest) {
  const t = req.cookies.get(REFRESH)?.value;
  const [row] = t
    ? await q<{ user_id: string }>("DELETE FROM sessions WHERE token_hash=$1 AND expires_at>now() RETURNING user_id", [sha(t)])
    : [];
  return row ? startSession(row.user_id) : fail(401, "Sign in again.");
}

/** A response that clears both cookies */
export function signedOut() {
  const h = new Headers();
  h.append("Set-Cookie", cookie(ACCESS, "", "/", 0));
  h.append("Set-Cookie", cookie(REFRESH, "", "/api/auth", 0));
  return Response.json({ ok: true }, { headers: h });
}

export async function endSession(req: NextRequest) {
  const t = req.cookies.get(REFRESH)?.value;
  if (t) await q("DELETE FROM sessions WHERE token_hash=$1", [sha(t)]);
  return signedOut();
}

export type User = {
  id: string; email: string; username: string; name: string;
  university: string; department: string; year: string; settings: Record<string, unknown>; profile: Record<string, unknown>;
};

/** The signed-in user. A signed, unexpired access token is enough to prove who it is; the row gives the current profile. */
export async function me(req: NextRequest): Promise<User> {
  const t = req.cookies.get(ACCESS)?.value;
  const id = t ? await jwtVerify(t, secret(), { algorithms: ["HS256"] }).then((r) => r.payload.sub, () => undefined) : undefined;
  const [u] = id
    ? await q<User>("SELECT id,email,username,name,university,department,year,settings,profile FROM users WHERE id=$1 AND suspended_at IS NULL", [id])
    : [];
  return u ?? fail(401, "Sign in first.");
}

/** Configured administrator usernames (comma separated; none in production unless ADMIN_USERNAMES is set) */
export function adminUsernames(): string[] {
  const raw = process.env.ADMIN_USERNAMES ?? (process.env.NODE_ENV === "production" ? "" : "tanvir_01");
  return raw.toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
}

/** True if `username` is on the ADMIN_USERNAMES list (comma separated; none in production unless set) */
export function isAdminUsername(username: string): boolean {
  return adminUsernames().includes(username.toLowerCase());
}

/** Signed-in user who is on the ADMIN_USERNAMES list (comma separated; none in production unless set) */
export async function admin(req: NextRequest): Promise<User> {
  const u = await me(req);
  return isAdminUsername(u.username) ? u : fail(403, "Admins only.");
}

// shortcut: counters live in this server process, so each instance counts alone and a restart clears them;
// move them to the database or Redis before running more than one instance.
const hits = new Map<string, { n: number; until: number }>();
/** Throws 429 once `key` has been used `max` times within `ms` */
export function limit(key: string, max: number, ms: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.until < now) {
    if (hits.size > 10_000) hits.clear();
    hits.set(key, { n: 1, until: now + ms });
  } else if (++h.n > max) fail(429, "Too many tries. Wait a few minutes and try again.");
}

// x-forwarded-for is only trustworthy behind a proxy that sets it; the per-account keys do not depend on it
export const ip = (req: Request) => {
  const raw =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "";
  if (!raw) return "local";
  if (raw === "::1") return "127.0.0.1";
  return raw.startsWith("::ffff:") ? raw.slice(7) : raw;
};
