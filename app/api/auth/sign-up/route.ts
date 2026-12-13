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

  // an unverified attempt can be retried; a verified account can't be taken over
  await q("DELETE FROM users WHERE verified_at IS NULL AND (email=$1 OR username=$2)", [email, username]);
  try {
    await q(
      "INSERT INTO users (email,username,name,university,department,year,password_hash,profile) VALUES ($1,$2,$3,$4,$5,$6,$7,jsonb_build_object('gender',$8::text))",
      [email, username, str(b.name, "name", 100), university, str(b.department, "department"), str(b.year, "year", 50), await hashPassword(password), gender],
    );
  } catch (e) {
    if ((e as { code?: string }).code === "23505") fail(409, "That email or username is already taken.");
    throw e;
  }
  await sendCode(email);
});
