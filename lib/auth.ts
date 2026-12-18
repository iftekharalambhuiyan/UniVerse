// Auth against the FastAPI backend, which sets httpOnly session cookies.
// Sign-up takes the profile and a password, then proves the university email with a 6-digit code
// (POST /auth/otp/verify); sign-in is email or username plus password.
// With no NEXT_PUBLIC_API_URL the pages run as a demo: nothing is sent, any code or password works.
const RAW_API = process.env.NEXT_PUBLIC_API_URL;
const getAuthApi = () =>
  typeof window !== "undefined" && RAW_API && /^https?:\/\/[^/]+\.vercel\.app\/api\/?$/i.test(RAW_API)
    ? "/api"
    : RAW_API;

export const isDemo = !RAW_API;

/** Show the demo account box on sign-in. Set NEXT_PUBLIC_DEMO_LOGIN=1 to keep it with an API connected; the server then
 *  creates that account in the database (see lib/server/db.ts), so leave it unset in production. */
export const hasDemoLogin = isDemo || process.env.NEXT_PUBLIC_DEMO_LOGIN === "1";

/** Shown on the sign-in page in demo mode, one click fills them. A test account only: demo sign-in accepts any
 *  details, and with an API connected the box is hidden. It matches the dashboard's sample profile. */
export const DEMO_LOGIN = {
  identifier: "tanvir_01",
  password: "universe-demo",
};

export const GENDERS = ["Male", "Female", "Other", "Prefer not to say"] as const;
export type Gender = (typeof GENDERS)[number];

export type Profile = {
  name: string;
  username: string;
  gender: string;
  university: string;
  email: string;
  department: string;
  year: string;
  password: string;
};

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const USERNAME = /^[a-z0-9_.]{3,20}$/;
export const MIN_PASSWORD = 8;

/** Field errors for the sign-up form; an empty object means it can be sent */
export function checkProfile(p: Profile & { confirm: string }) {
  const e: Partial<Record<keyof Profile | "confirm", string>> = {};
  if (p.name.trim().length < 2) e.name = "Enter your full name.";
  if (!USERNAME.test(p.username))
    e.username = "Use 3 to 20 lowercase letters, numbers, dots or underscores.";
  if (!p.gender) e.gender = "Choose your gender.";
  if (!p.university) e.university = "Choose your university.";
  if (!EMAIL.test(p.email.trim())) e.email = "Enter a valid email address.";
  if (!p.department.trim()) e.department = "Choose your department.";
  if (!p.year) e.year = "Choose your year of study.";
  if (p.password.length < MIN_PASSWORD)
    e.password = `Use at least ${MIN_PASSWORD} characters.`;
  if (p.confirm !== p.password) e.confirm = "The passwords don't match.";
  return e;
}

async function post<T = unknown>(path: string, body: Record<string, string>): Promise<T> {
  const base = getAuthApi();
  if (!base) return undefined as T;
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // FastAPI puts the reason in `detail`
    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : "Something went wrong. Try again.",
    );
  }
  return data as T;
}

/** Creates the account and emails a code to the university address */
export const signUp = (profile: Profile) => post("/auth/sign-up", profile);

export const requestCode = (email: string) =>
  post("/auth/otp/request", { email });

export const verifyCode = (email: string, code: string) =>
  post("/auth/otp/verify", { email, code });

/** Emails a password-reset code to the account's registered address (same reply if there is no account) */
export const requestReset = (identifier: string) => post("/auth/reset/request", { identifier });

export const confirmReset = (identifier: string, code: string, password: string) =>
  post("/auth/reset/confirm", { identifier, code, password });

/** identifier is an email address or a username */
export const signIn = (
  identifier: string,
  password: string,
  portal: "student" | "admin" = "student",
) => post("/auth/sign-in", { identifier, password, portal });
