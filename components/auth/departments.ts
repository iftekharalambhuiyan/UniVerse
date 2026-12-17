// Common departments at Bangladeshi universities, grouped by faculty for the sign-up dropdown.
// "Other" covers anything missing; the profile page can take a free-text name later.
const byFaculty = [
  {
    title: "Engineering",
    options: [
      "Computer Science and Engineering (CSE)",
      "Electrical and Electronic Engineering (EEE)",
      "Electronics and Communication Engineering (ECE)",
      "Software Engineering (SWE)",
      "Information and Communication Technology (ICT)",
      "Civil Engineering (CE)",
      "Mechanical Engineering (ME)",
      "Industrial and Production Engineering (IPE)",
      "Chemical Engineering (ChE)",
      "Materials and Metallurgical Engineering (MME)",
      "Textile Engineering (TE)",
      "Biomedical Engineering (BME)",
      "Naval Architecture and Marine Engineering (NAME)",
      "Architecture",
      "Urban and Regional Planning (URP)",
    ],
  },
  {
    title: "Science",
    options: [
      "Physics",
      "Chemistry",
      "Mathematics",
      "Statistics",
      "Applied Mathematics",
      "Geography and Environment",
      "Environmental Science",
      "Geology",
    ],
  },
  {
    title: "Life sciences and health",
    options: [
      "Pharmacy",
      "Biochemistry and Molecular Biology",
      "Microbiology",
      "Genetic Engineering and Biotechnology",
      "Botany",
      "Zoology",
      "Agriculture",
      "Fisheries",
      "Veterinary Science",
      "Food Engineering and Technology",
      "Public Health",
    ],
  },
  {
    title: "Business",
    options: [
      "Business Administration (BBA)",
      "Accounting and Information Systems",
      "Finance",
      "Marketing",
      "Management",
      "Management Information Systems (MIS)",
      "International Business",
      "Banking and Insurance",
    ],
  },
  {
    title: "Arts, social sciences and law",
    options: [
      "Economics",
      "English",
      "Bangla",
      "Law",
      "Sociology",
      "Anthropology",
      "Political Science",
      "International Relations",
      "Public Administration",
      "Development Studies",
      "Mass Communication and Journalism",
      "Psychology",
      "History",
      "Philosophy",
      "Islamic Studies",
      "Fine Arts",
      "Education",
    ],
  },
  { title: "Not listed", options: ["Other"] },
];

export const departments = byFaculty.map(({ title, options }) => ({
  type: "section" as const,
  title,
  options: options.map((value) => ({ value, label: value })),
}));

export const YEARS = [
  "1st year",
  "2nd year",
  "3rd year",
  "4th year",
  "5th year",
  "Master's",
  "PhD",
  "Alumni",
];

/** Display name without the trailing short form: "Computer Science and Engineering (CSE)" -> "Computer Science and Engineering" */
export const deptName = (d: string) => d.replace(/\s*\([^)]*\)\s*$/, "");

const ALIASES: Record<string, string> = {
  "electrical & electronic engineering": "EEE",
  mechanical: "ME",
  civil: "CE",
};

/** One name per department: "CSE" and "Computer Science and Engineering (CSE)" both become the dropdown's full option */
export function canonicalDept(d: string) {
  const key = deptName(d).trim().toLowerCase();
  const abbr = (ALIASES[key] ?? d).trim().toLowerCase();
  const all = byFaculty.flatMap((g) => g.options);
  return (
    all.find((o) => {
      const m = o.match(/\(([^)]*)\)\s*$/);
      return (m && m[1].toLowerCase() === abbr) || deptName(o).toLowerCase() === key;
    }) ?? d
  );
}

/** Current term from today's date, using the usual Bangladeshi trimester split: Spring Jan-Apr, Summer May-Aug, Fall Sep-Dec */
export function currentSemester(now = new Date()) {
  const m = now.getMonth();
  return `${m < 4 ? "Spring" : m < 8 ? "Summer" : "Fall"} ${now.getFullYear()}`;
}
