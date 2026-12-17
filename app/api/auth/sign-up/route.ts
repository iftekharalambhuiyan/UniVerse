import { allUniversities } from "@/components/landing/universities";
import { EMAIL, GENDERS, MIN_PASSWORD, USERNAME } from "@/lib/auth";
import { q } from "@/lib/server/db";
import { body, fail, hashPassword, ip, limit, route, str } from "@/lib/server/http";
import { sendCode } from "@/lib/server/otp";

const ALLOWED_EMAIL_DOMAINS = ["bracu.ac.bd", "buet.ac.bd", "du.ac.bd"];

export const POST = route(async (req: Request) => {
  limit(`up-ip:${ip(req)}`, 20, 60 * 60_000);
  const b = await body(req);
  const email = str(b.email, "email").toLowerCase();
  limit(`up:${email}`, 5, 60 * 60_000);
  const username = str(b.username, "username");
  const gender = str(b.gender, "gender", 30);
  const university = str(b.university, "university");
  const password = str(b.password, "password", 200);
  if (!EMAIL.test(email)) fail(400, "Enter a valid email address.");
  if (!USERNAME.test(username)) fail(400, "Use 3 to 20 lowercase letters, numbers, dots or underscores.");
  if (!(GENDERS as readonly string[]).includes(gender)) fail(400, "Choose your gender.");
  if (password.length < MIN_PASSWORD) fail(400, `Use at least ${MIN_PASSWORD} characters.`);
  const web = allUniversities.find((u) => u.short === university)?.web || fail(400, "Choose your university.");
  const domain = email.split("@")[1];
  const matchesAllowed = ALLOWED_EMAIL_DOMAINS.some(
    (d) => domain === d || domain.endsWith(`.${d}`),
  );
  if (domain !== web && !domain.endsWith(`.${web}`) && !matchesAllowed) {
    fail(400, `Use your ${university} email address (@${web}).`);
  }

  const name = str(b.name, "name", 100);
  const department = str(b.department, "department");
  const year = str(b.year, "year", 50);

  // Only verified accounts live in users; stage registration in otp_codes until the OTP is confirmed
  await q("DELETE FROM users WHERE verified_at IS NULL AND (email=$1 OR username=$2)", [email, username]);
  const [existing] = await q("SELECT 1 FROM users WHERE email=$1 OR username=$2 LIMIT 1", [email, username]);
  if (existing) fail(409, "That email or username is already taken.");

  await sendCode(email, {
    email,
    username,
    name,
    university,
    department,
    year,
    passwordHash: await hashPassword(password),
    gender,
  });
});
