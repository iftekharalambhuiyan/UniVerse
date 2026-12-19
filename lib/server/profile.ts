import { fail } from "./http";

import { DAYS, LOOKING_FOR } from "@/lib/profile-options";

const text = (v: unknown, key: string, max: number) =>
  typeof v === "string" && v.trim().length <= max && !/[\u0000-\u0008\u000b-\u001f]/.test(v) ? v.trim() : fail(400, `Check ${key}.`);

/** A short list of short, distinct words: skills, interests, languages */
function list(v: unknown, key: string, maxItems: number, maxLen: number, allowed?: string[]) {
  if (!Array.isArray(v) || v.length > maxItems) fail(400, `Check ${key}.`);
  const out: string[] = [];
  for (const x of v as unknown[]) {
    const s = text(x, key, maxLen);
    if (!s || (allowed && !allowed.includes(s))) fail(400, `Check ${key}.`);
    if (!out.some((o) => o.toLowerCase() === s.toLowerCase())) out.push(s);
  }
  return out;
}

/** The weekly class slots: day, start and end as HH:MM (end after start), course name, optional room */
function routine(v: unknown) {
  if (!Array.isArray(v) || v.length > 70) fail(400, "Check routine.");
  return (v as Record<string, unknown>[]).map((x) => {
    const day = typeof x?.day === "string" && DAYS.includes(x.day) ? x.day : fail(400, "Check routine day.");
    const time = (t: unknown) => (typeof t === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t) ? t : fail(400, "Check routine time."));
    const start = time(x.start);
    const end = time(x.end);
    if (end <= start) fail(400, "A class must end after it starts.");
    if (start < "08:00" || end > "17:00") fail(400, "Classes must be between 8:00 AM and 5:00 PM.");
    const course = text(x.course, "course", 60);
    if (!course) fail(400, "Name the course.");
    return { id: text(x.id, "routine id", 20), day, start, end, course, room: text(x.room ?? "", "room", 30) };
  });
}

/** Links must be https; an empty string clears the link */
function link(v: unknown, key: string, host?: string) {
  const s = text(v, key, 200);
  if (!s) return "";
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" || (host && u.hostname !== host && !u.hostname.endsWith(`.${host}`))) throw 0;
    return u.toString();
  } catch {
    return fail(400, `Check ${key}: use a full https:// link${host ? ` to ${host}` : ""}.`);
  }
}

/** Only these keys are ever taken from the client; avatarV, cvName and cvSize are set by the upload routes */
export function cleanProfile(raw: unknown) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return fail(400, "Check profile.");
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  const rules: Record<string, (v: unknown) => unknown> = {
    headline: (v) => text(v, "headline", 120),
    bio: (v) => text(v, "about", 500),
    hometown: (v) => text(v, "hometown", 60),
    skills: (v) => list(v, "skills", 20, 30),
    interests: (v) => list(v, "interests", 10, 30),
    languages: (v) => list(v, "languages", 8, 30),
    lookingFor: (v) => list(v, "looking for", LOOKING_FOR.length, 30, LOOKING_FOR),
    github: (v) => link(v, "GitHub", "github.com"),
    linkedin: (v) => link(v, "LinkedIn", "linkedin.com"),
    portfolio: (v) => link(v, "portfolio"),
    routine,
    cvPublic: (v) => (typeof v === "boolean" ? v : fail(400, "Check CV visibility.")),
    supporterBadge: (v) => (typeof v === "boolean" ? v : fail(400, "Check supporter badge.")),
  };
  for (const k of Object.keys(rules)) if (k in r) out[k] = rules[k](r[k]);
  return out;
}
