// Shared types, demo data, and storage helpers for Spaces and per-space announcements.

export type Space = {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  kind: string;
  scope: string;
  university: string | null;
  official?: boolean;
  authority?: "University" | "Department" | "Club";
  role: "admin" | "moderator" | "member" | null;
  status: "pending" | "active" | null;
  members: number;
  pending: number | null;
};

export type SpaceScope = "University" | "Department" | "Batch";
export type SpacePostKind = "Post" | "Notice" | "Class update" | "Event" | "Resource";

export type SpacePost = {
  id: string;
  spaceId?: string;
  scope: SpaceScope;
  kind: SpacePostKind;
  from: string;
  spaceName: string;
  official: boolean;
  authority?: "University" | "Department" | "Club";
  university: string | null;
  title: string;
  body: string;
  time: string;
  _createdAt?: string;
};

const DEMO_SPACES_KEY = "universe:demo-spaces-v4";

export const INITIAL_DEMO_SPACES: Space[] = [
  // Official Spaces — Internal (University / Department / Club authorities)
  {
    id: "ds-off-1",
    name: "BUET Registrar & Academic Office",
    description: "Official academic calendars, registration windows, exam schedules, and fee notices.",
    avatar: "/logos/buet.webp",
    kind: "official",
    scope: "university",
    university: "BUET",
    official: true,
    authority: "University",
    role: "member",
    status: "active",
    members: 1420,
    pending: null,
  },
  {
    id: "ds-off-2",
    name: "BUET CSE Department",
    description: "Departmental notices, lab schedules, thesis deadlines, and faculty announcements.",
    avatar: "/logos/buet.webp",
    kind: "official",
    scope: "university",
    university: "BUET",
    official: true,
    authority: "Department",
    role: "member",
    status: "active",
    members: 640,
    pending: null,
  },
  {
    id: "ds-off-club-1",
    name: "BUET Robotics Society",
    description: "Official campus robotics club — autonomous rovers, PCB workshops, and national contest teams.",
    avatar: "/marketplace/electronics.jpg",
    kind: "club",
    scope: "university",
    university: "BUET",
    official: true,
    authority: "Club",
    role: "member",
    status: "active",
    members: 310,
    pending: null,
  },
  // Official Spaces — External
  {
    id: "ds-off-3",
    name: "University of Dhaka Academic Portal",
    description: "Official notices, seminar schedules, and central library updates from DU authorities.",
    avatar: "/logos/du.webp",
    kind: "official",
    scope: "university",
    university: "DU",
    official: true,
    authority: "University",
    role: null,
    status: null,
    members: 2150,
    pending: null,
  },
  {
    id: "ds-off-4",
    name: "Bangladesh Inter-University Olympiad Board",
    description: "Official national contest circulars, ICPC/NCPC qualifiers, and inter-campus schedules.",
    avatar: "/marketplace/stationery.jpg",
    kind: "official",
    scope: "cross",
    university: null,
    official: true,
    authority: "Club",
    role: null,
    status: null,
    members: 980,
    pending: null,
  },
  // Unofficial Spaces — Internal (Created by students)
  {
    id: "ds-stu-1",
    name: "BUET '22 CSE Study & Notes Circle",
    description: "Student-run peer study group for sharing term-final question banks, lab tips, and class notes.",
    avatar: "/marketplace/books.jpg",
    kind: "group",
    scope: "university",
    university: "BUET",
    official: false,
    role: "member",
    status: "active",
    members: 148,
    pending: null,
  },
  {
    id: "ds-stu-2",
    name: "BUET Hall & Commute Carpool Hub",
    description: "Created by students for coordinating daily campus rides, shared rickshaws, and hall updates.",
    avatar: "/marketplace/sports-cycles.jpg",
    kind: "community",
    scope: "university",
    university: "BUET",
    official: false,
    role: null,
    status: null,
    members: 92,
    pending: null,
  },
  // Unofficial Spaces — External (Created by students)
  {
    id: "ds-stu-3",
    name: "Bangladesh Competitive Programming Circle",
    description: "Student-led ICPC regional prep, weekly virtual contests, and editorials shared across campuses.",
    avatar: "/marketplace/lab-tools.jpg",
    kind: "group",
    scope: "cross",
    university: null,
    official: false,
    role: null,
    status: null,
    members: 412,
    pending: null,
  },
  {
    id: "ds-stu-4",
    name: "Dhaka University Research & Data Guild",
    description: "Student-organized peer reviews for undergraduate theses, Stata/R/Python clinics, and study jams.",
    avatar: "/logos/du.webp",
    kind: "group",
    scope: "university",
    university: "DU",
    official: false,
    role: null,
    status: null,
    members: 96,
    pending: null,
  },
  {
    id: "ds-stu-5",
    name: "Campus Founders & Startup Network",
    description: "Student builders finding technical and business co-founders, pitch practice, and internship leads.",
    avatar: "/marketplace/furniture.jpg",
    kind: "community",
    scope: "cross",
    university: null,
    official: false,
    role: null,
    status: null,
    members: 238,
    pending: null,
  },
];

export const INITIAL_SPACE_POSTS: SpacePost[] = [
  {
    id: "sp1",
    spaceId: "ds-off-2",
    scope: "Department",
    kind: "Notice",
    from: "BUET CSE Department",
    spaceName: "BUET CSE Department",
    official: true,
    authority: "Department",
    university: "BUET",
    title: "CSE 205 class test moved to Thursday, 10:00 in Room 302",
    body: "Bring your scientific calculator (non-programmable). Syllabus covers chapters 1 to 4.",
    time: "35 min ago",
  },
  {
    id: "sp3",
    spaceId: "ds-stu-1",
    scope: "Batch",
    kind: "Class update",
    from: "BUET '22 CSE Study & Notes Circle",
    spaceName: "BUET '22 CSE Study & Notes Circle",
    official: false,
    university: "BUET",
    title: "Lab report 4 is due Sunday. Submit on the course page, not by email",
    body: "Zip your source code and PDF report together using your student ID as the filename.",
    time: "Yesterday",
  },
  {
    id: "sp4",
    spaceId: "ds-off-2",
    scope: "Department",
    kind: "Event",
    from: "BUET CSE Department",
    spaceName: "BUET CSE Department",
    official: true,
    authority: "Department",
    university: "BUET",
    title: "Industry talk on cloud careers, Friday 3 pm, ECE auditorium",
    body: "Alumni engineers from Dhaka and Singapore will share internship prep tips and Q&A.",
    time: "2 days ago",
  },
  {
    id: "sp5",
    spaceId: "ds-off-1",
    scope: "University",
    kind: "Notice",
    from: "BUET Registrar & Academic Office",
    spaceName: "BUET Registrar & Academic Office",
    official: true,
    authority: "University",
    university: "BUET",
    title: "Library extended hours start next Monday (open until 10:30 pm)",
    body: "Reading rooms on floors 2 and 3 remain open for exam prep. Carry your student ID card.",
    time: "3 days ago",
  },
  {
    id: "sp6",
    spaceId: "ds-stu-1",
    scope: "Batch",
    kind: "Resource",
    from: "Rafi Hasan",
    spaceName: "BUET '22 CSE Study & Notes Circle",
    official: false,
    university: "BUET",
    title: "Past 5 years of EEE & CSE term final question bank",
    body: "Organized by course code and semester with marking schemes where available.",
    time: "4 days ago",
  },
  {
    id: "sp7",
    spaceId: "ds-off-club-1",
    scope: "University",
    kind: "Event",
    from: "BUET Robotics Society",
    spaceName: "BUET Robotics Society",
    official: true,
    authority: "Club",
    university: "BUET",
    title: "Intro to PCB design & KiCad workshop — Saturday 4 pm",
    body: "Official club workshop open to all batches. Bring a laptop with KiCad 8 installed; starter templates provided.",
    time: "5 days ago",
  },
  {
    id: "sp8",
    spaceId: "ds-off-1",
    scope: "University",
    kind: "Notice",
    from: "BUET Registrar & Academic Office",
    spaceName: "BUET Registrar & Academic Office",
    official: true,
    authority: "University",
    university: "BUET",
    title: "Term final course registration window closes next Wednesday",
    body: "Verify your credit load and advisor approval on the portal before 5:00 pm.",
    time: "6 days ago",
  },
  {
    id: "sp9",
    spaceId: "ds-off-3",
    scope: "University",
    kind: "Notice",
    from: "University of Dhaka Academic Portal",
    spaceName: "University of Dhaka Academic Portal",
    official: true,
    authority: "University",
    university: "DU",
    title: "Central Library research carrel booking opens for Spring semester",
    body: "Final-year thesis students can reserve silent study booths through the DU portal.",
    time: "4 days ago",
  },
  {
    id: "sp10",
    spaceId: "ds-off-4",
    scope: "University",
    kind: "Event",
    from: "Bangladesh Inter-University Olympiad Board",
    spaceName: "Bangladesh Inter-University Olympiad Board",
    official: true,
    authority: "Club",
    university: null,
    title: "NCPC Preliminary registration & mock contest schedule announced",
    body: "University teams of 3 must confirm coach verification before the cutoff date.",
    time: "3 days ago",
  },
  {
    id: "sp11",
    spaceId: "ds-stu-2",
    scope: "University",
    kind: "Class update",
    from: "Tanvir Ahmed",
    spaceName: "BUET Hall & Commute Carpool Hub",
    official: false,
    university: "BUET",
    title: "Morning Uttara → Palashi shared ride group (7:45 am departure)",
    body: "3 seats open on weekdays for the 8:00 am slot. Drop a message if you want to join.",
    time: "1 day ago",
  },
  {
    id: "sp12",
    spaceId: "ds-stu-3",
    scope: "University",
    kind: "Resource",
    from: "Nadia Karim",
    spaceName: "Bangladesh Competitive Programming Circle",
    official: false,
    university: null,
    title: "Weekly Div.2 virtual contest + editorial discussion tonight at 9 pm",
    body: "We'll walk through problems C, D, and E on voice after the 2-hour round.",
    time: "18 hours ago",
  },
  {
    id: "sp13",
    spaceId: "ds-stu-4",
    scope: "Department",
    kind: "Resource",
    from: "Sadia Islam",
    spaceName: "Dhaka University Research & Data Guild",
    official: false,
    university: "DU",
    title: "Annotated Stata & R starter scripts for econometrics term papers",
    body: "Includes panel regression templates and clean LaTeX table export helpers.",
    time: "2 days ago",
  },
  {
    id: "sp14",
    spaceId: "ds-stu-5",
    scope: "University",
    kind: "Event",
    from: "Mahir Chowdhury",
    spaceName: "Campus Founders & Startup Network",
    official: false,
    university: null,
    title: "Weekend pitch teardown & co-founder mixer (Dhaka + remote)",
    body: "Bring a 3-minute deck or just come to meet student engineers and designers.",
    time: "2 days ago",
  },
];

export const readDemoSpaces = (): Space[] => {
  if (typeof window === "undefined") return INITIAL_DEMO_SPACES;
  try {
    const raw = localStorage.getItem(DEMO_SPACES_KEY);
    return raw ? (JSON.parse(raw) as Space[]) : INITIAL_DEMO_SPACES;
  } catch {
    return INITIAL_DEMO_SPACES;
  }
};

export const writeDemoSpaces = (next: Space[]) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_SPACES_KEY, JSON.stringify(next));
  } catch {}
};

/** An official space of your own university, and for a department space your own department: you are part of it already, so there is nothing to ask for */
export function isOwnOfficialSpace(
  s: { official?: boolean; kind: string; university: string | null; authority?: string | null; name: string },
  me: { university: string; department: string },
) {
  if (!(s.official || s.kind === "official") || s.university !== me.university) return false;
  if (s.authority !== "Department") return s.authority === "University";
  const full = me.department.replace(/\s*\([^)]*\)\s*$/, "").toLowerCase();
  const abbr = me.department.match(/\(([^)]+)\)\s*$/)?.[1]?.toLowerCase();
  const name = s.name.toLowerCase();
  // plain string comparison: the department is free text from the profile, so it never goes into a regular expression
  return (full.length > 0 && name.includes(full)) || (abbr ? name.split(/[^a-z0-9]+/).includes(abbr) : false);
}

export const isOfficialSpace = (s: Pick<Space, "official" | "kind">) =>
  Boolean(s.official || s.kind === "official");

