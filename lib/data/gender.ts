// Genders for the seeded demo students, by first name. Real sign-ups pick their own gender.
const FEMALE = new Set([
  "Ayesha", "Farhana", "Ishrat", "Lamia", "Maliha", "Nadia", "Nafisa", "Nusrat",
  "Priyanka", "Raisa", "Sadia", "Samira", "Sumaiya", "Tasnim",
]);
const MALE = new Set([
  "Arif", "Fahim", "Farhan", "Imran", "Joy", "Mahin", "Mahir", "Mehedi", "Nabil", "Rafi",
  "Rakib", "Rifat", "Ruhul", "Sabbir", "Shuvo", "Tanvir", "Tanzim", "Tarek", "Tariqul",
]);

/** shortcut: first-name lookup for demo data only, unknown names fall back to "Prefer not to say" */
export function genderOfName(name: string): "Male" | "Female" | "Prefer not to say" {
  const first = name.trim().split(/\s+/)[0] ?? "";
  return FEMALE.has(first) ? "Female" : MALE.has(first) ? "Male" : "Prefer not to say";
}
