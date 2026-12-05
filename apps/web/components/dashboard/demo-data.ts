// Sample content for the dashboard until the API exists. Everything here is made up for the demo,
// and the page says so with a banner (see isDemo in lib/auth.ts).

export type DemoProfile = {
  name: string;
  username: string;
  university: string; // short name, as in components/landing/universities.ts
  department: string;
  year: string;
};

/** Used when nobody has signed up in this browser session */
export const sampleProfile: DemoProfile = {
  name: "Tanvir Ahmed",
  username: "tanvir_01",
  university: "BUET",
  department: "Computer Science and Engineering (CSE)",
  year: "2nd year",
};

export const spacePosts = [
  {
    from: "Department office",
    official: true,
    kind: "Notice",
    title: "CSE 205 class test moved to Thursday, 10:00 in Room 302",
    time: "35 min ago",
  },
  {
    from: "Nafisa Rahman",
    official: false,
    kind: "Notes",
    title: "Shared lecture notes for Data Structures, weeks 6 to 8",
    time: "2 h ago",
  },
  {
    from: "Class representative",
    official: false,
    kind: "Class update",
    title:
      "Lab report 4 is due Sunday. Submit on the course page, not by email",
    time: "Yesterday",
  },
  {
    from: "Department office",
    official: true,
    kind: "Notice",
    title: "Industry talk on cloud careers, Friday 3 pm, ECE auditorium",
    time: "2 days ago",
  },
];

export const commuteGroups = [
  {
    route: "Mirpur 10 to campus",
    when: "Tomorrow, 8:10",
    seats: "2 of 4 seats left",
    members: ["Rafi Hasan", "Sadia Islam"],
    status: "confirmed" as const,
  },
  {
    route: "Campus to Uttara Sector 7",
    when: "Thursday, 17:30",
    seats: "1 of 3 seats left",
    members: ["Mahin Chowdhury"],
    status: "forming" as const,
  },
];

export const peerRequests = [
  {
    id: "byte",
    team: "Team Byte",
    from: "NSU",
    need: "Frontend developer for a hackathon at NSU Tech Fest",
    skills: ["React", "Figma"],
  },
  {
    id: "solar",
    team: "Solar Sprint",
    from: "BUET",
    need: "Someone for embedded work on a solar car project",
    skills: ["C", "Arduino"],
  },
];

export const deadlines = [
  { date: "12 Dec", title: "Course registration closes", inDays: 4 },
  { date: "18 Dec", title: "Tuition fee, second instalment", inDays: 10 },
  { date: "5 Jan", title: "Term final exam form", inDays: 28 },
];

export const marketItems = [
  {
    title: "Casio fx-991EX calculator",
    price: "৳1,200",
    where: "BUET",
    time: "2 h ago",
  },
  {
    title: "Engineering Mechanics, Hibbeler (14th ed.)",
    price: "৳450",
    where: "DU",
    time: "5 h ago",
  },
  {
    title: "Arduino Uno starter kit",
    price: "৳900",
    where: "BUET",
    time: "Yesterday",
  },
];

export const rooms = [
  {
    title: "Seat in a shared flat, Palashi",
    price: "৳4,500 / month",
    detail: "5 min walk to campus · visible to BUET and DU students",
  },
  {
    title: "Single room, Azimpur",
    price: "৳7,000 / month",
    detail: "Female students only · visible to BUET students",
  },
];

export const dishariSuggestions = [
  "What happens if I miss the course registration deadline?",
  "How many credits can I take in one term?",
  "How do I apply for a semester drop?",
];
