import { randomBytes, scrypt } from "node:crypto";
import type { Pool } from "pg";
import { extraUniversities } from "../../components/landing/ugc-universities";
import { demoDistrict, demoInterests, demoSkills } from "../data/demo-profile";
import { seedUuid } from "./seed-all";

// Demo students and one official space for every university from the UGC list that has none yet.
// Names, departments and years are made up and deterministic, so re-running adds nothing new.
const MALE = ["Rakib", "Sabbir", "Imran", "Mehedi", "Tanvir", "Nabil", "Arif", "Fahim", "Shuvo", "Rifat", "Mahin", "Tanzim", "Joy", "Rafi", "Ruhul"];
const FEMALE = ["Ayesha", "Nusrat", "Sadia", "Tasnim", "Maliha", "Samira", "Lamia", "Raisa", "Sumaiya", "Priyanka", "Ishrat", "Nadia", "Farhana", "Nafisa"];
const LAST = ["Ahmed", "Hossain", "Rahman", "Islam", "Khan", "Chowdhury", "Akter", "Begum", "Sarker", "Mondal", "Uddin", "Karim", "Mia", "Das", "Siddique", "Roy"];
const DEPTS = [
  "Computer Science and Engineering (CSE)", "Electrical and Electronic Engineering (EEE)", "Business Administration (BBA)",
  "Civil Engineering (CE)", "Software Engineering (SWE)", "English", "Economics", "Pharmacy", "Law", "Accounting and Information Systems",
];
const SPECIAL: [RegExp, string[]][] = [
  [/medical|health/i, ["Public Health", "Pharmacy", "Biochemistry and Molecular Biology"]],
  [/agricultur/i, ["Agriculture", "Fisheries", "Veterinary Science"]],
  [/science and technology|engineering|technology/i, ["Computer Science and Engineering (CSE)", "Electrical and Electronic Engineering (EEE)", "Civil Engineering (CE)", "Software Engineering (SWE)"]],
  [/business|management/i, ["Business Administration (BBA)", "Finance", "Marketing", "Accounting and Information Systems"]],
];
const YEARS = ["1st year", "2nd year", "3rd year", "4th year"];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0);
const hashPassword = (pw: string) =>
  new Promise<string>((ok, no) => {
    const salt = randomBytes(16);
    scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(`${salt.toString("hex")}:${k.toString("hex")}`)));
  });

export const STUDENTS_PER_UNIVERSITY = 3;

export function studentsFor(u: { short: string; name: string }) {
  const depts = SPECIAL.find(([re]) => re.test(u.name))?.[1] ?? DEPTS;
  return Array.from({ length: STUDENTS_PER_UNIVERSITY }, (_, i) => {
    const h = hash(`${u.short}:${i}`);
    const female = (h + i) % 2 === 1;
    const first = (female ? FEMALE : MALE)[h % (female ? FEMALE.length : MALE.length)];
    const last = LAST[(h >>> 3) % LAST.length];
    const username = `${first}.${u.short}${i + 1}`.toLowerCase().slice(0, 20);
    return { username, name: `${first} ${last}`, gender: female ? "Female" : "Male", department: depts[(h >>> 5) % depts.length], year: YEARS[(h >>> 7) % YEARS.length] };
  });
}

/** Adds the demo data; with dryRun it only reports what would be added */
export async function seedUniversities(pool: Pool, dryRun = false) {
  const pass = await hashPassword("1234");
  const [{ id: officialId }] = (await pool.query<{ id: string }>("SELECT id FROM users WHERE username='universe_official'")).rows;
  const done = { users: 0, spaces: 0, posts: 0, members: 0 };
  for (const u of extraUniversities) {
    const people = studentsFor(u);
    const spaceName = `${u.name} Official`.length <= 60 ? `${u.name} Official` : `${u.short} Official`; // spaces.name is capped at 60 characters
    const [existing] = (await pool.query<{ id: string }>("SELECT id FROM spaces WHERE lower(name)=lower($1)", [spaceName])).rows;
    let spaceId = existing?.id ?? seedUuid(`space:ugc:${u.short}`);
    if (!existing) done.spaces++;
    const ids: string[] = [];
    for (const p of people) {
      const [found] = (await pool.query<{ id: string }>("SELECT id FROM users WHERE username=$1", [p.username])).rows;
      if (found) { ids.push(found.id); continue; }
      done.users++;
      if (dryRun) continue;
      const profile = JSON.stringify({
        gender: p.gender,
        hometown: demoDistrict(p.username),
        interests: demoInterests(p.username),
        skills: demoSkills(p.username, p.department),
        headline: `${p.year} student at ${u.short}`,
      });
      const { rows } = await pool.query<{ id: string }>(
        `INSERT INTO users (email, username, name, university, department, year, password_hash, verified_at, settings, profile)
         VALUES ($1, $2, $3, $4, $5, $6, $7, now(), '{"visibility":"everyone"}', $8::jsonb) ON CONFLICT DO NOTHING RETURNING id`,
        [`${p.username}@demo.invalid`, p.username, p.name, u.short, p.department, p.year, pass, profile],
      );
      if (rows[0]) ids.push(rows[0].id);
    }
    if (dryRun) continue;
    if (!existing) {
      const { rows } = await pool.query<{ id: string }>(
        `INSERT INTO spaces (id, name, description, kind, scope, university, official, authority, base_members, created_by)
         VALUES ($1, $2, $3, 'official', 'university', $4, true, 'University', $5, $6) ON CONFLICT (lower(name)) DO NOTHING RETURNING id`,
        [spaceId, spaceName, `Notices, admission and exam updates from ${u.name}.`, u.short, 40 + (hash(u.short) % 560), officialId],
      );
      if (rows[0]) spaceId = rows[0].id;
      const r = await pool.query(
        `INSERT INTO items (id, kind, owner_id, university, data, created_at) VALUES ($1, 'spaces', $2, $3, $4::jsonb, now() - interval '2 days') ON CONFLICT (id) DO NOTHING`,
        [
          seedUuid(`spacepost:ugc:${u.short}`), officialId, u.short,
          JSON.stringify({
            id: `ugc-${u.short}`, spaceId, scope: "University", kind: "Notice", from: spaceName, spaceName, official: true,
            authority: "University", university: u.short, title: `Welcome to ${u.name} on UniVerse`,
            body: "Follow this space for official notices, class updates and exam schedules.", time: "2 days ago",
          }),
        ],
      );
      done.posts += r.rowCount ?? 0;
    }
    for (const id of ids) {
      const r = await pool.query(`INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1, $2, 'member', 'active') ON CONFLICT DO NOTHING`, [spaceId, id]);
      done.members += r.rowCount ?? 0;
    }
  }
  return done;
}
