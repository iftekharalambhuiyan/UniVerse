import { INTEREST_OPTIONS } from "../profile-options";

// Demo-only profile fill-ins for seeded students: deterministic per username, so reseeding gives the same people.
const DISTRICTS = [
  "Dhaka", "Dhaka", "Dhaka", "Chattogram", "Chattogram", "Rajshahi", "Khulna", "Sylhet", "Barishal", "Rangpur",
  "Mymensingh", "Cumilla", "Bogura", "Gazipur", "Narayanganj", "Jashore", "Cox's Bazar", "Tangail", "Pabna", "Noakhali",
];
const SKILL_POOLS: [RegExp, string[]][] = [
  [/computer|software|information|ict|cse|swe/i, ["Python", "JavaScript", "React", "C++", "SQL", "Git", "Machine learning", "Java"]],
  [/electr|eee|ece|mechanical|civil|architecture|engineering/i, ["Arduino", "MATLAB", "AutoCAD", "SolidWorks", "Circuit design", "Embedded systems"]],
  [/./, ["Excel", "Public speaking", "Research writing", "Content writing", "Data analysis", "Teaching"]],
];

function hash(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
const pick = <T>(list: T[], seed: string, n: number): T[] => {
  const out: T[] = [];
  for (let i = 0; out.length < n && i < list.length * 3; i++) {
    const v = list[(hash(seed) + i * 7) % list.length];
    if (!out.includes(v)) out.push(v);
  }
  return out;
};

export const demoDistrict = (username: string) => DISTRICTS[hash(username) % DISTRICTS.length];
export const demoInterests = (username: string) => pick(INTEREST_OPTIONS, username, 2 + (hash(username) % 2));
export const demoSkills = (username: string, department: string) =>
  pick((SKILL_POOLS.find(([re]) => re.test(department)) ?? SKILL_POOLS[2])[1], username + "s", 3);
