// Canonical platform seed & fallback datasets shared between PostgreSQL seeding and demo mode.

export const JOB_TYPES = ["All", "Full-time", "Part-time", "Remote"] as const;
export type JobType = Exclude<(typeof JOB_TYPES)[number], "All">;

export type JobListing = {
  id: string;
  title: string;
  company: string;
  type: JobType;
  location: string;
  salary: string;
  skills: string[];
  posted: string;
  description: string;
  details?: {
    responsibilities: string[];
    requirements: string[];
    benefits: string[];
    hours: string;
    apply: string;
  };
};

export const INITIAL_JOBS: JobListing[] = [
  {
    id: "j1",
    title: "Junior Frontend Developer",
    company: "KiteWorks Tech (Sample)",
    type: "Full-time",
    location: "Mohakhali, Dhaka",
    salary: "৳35,000 – ৳45,000 / mo",
    skills: ["React", "TypeScript", "Tailwind CSS"],
    posted: "2 h ago",
    description:
      "Build responsive web interfaces for fintech and e-commerce clients. Final-year students and fresh graduates welcome.",
    details: {
      responsibilities: [
        "Turn Figma designs into responsive, accessible React interfaces",
        "Work with backend engineers to wire screens to REST APIs",
        "Review pull requests and fix bugs reported by the QA team",
        "Join client demos and write down what the client asks for",
      ],
      requirements: [
        "Comfortable with React, TypeScript and modern CSS",
        "Final-year student or fresh graduate in CSE, EEE or a related field",
        "A project, repository or portfolio you can show us",
        "Clear written English for team updates",
      ],
      benefits: [
        "Mentorship from a senior engineer for the first 6 months",
        "Festival bonuses and a yearly performance review",
        "Laptop provided, flexible start for those still finishing exams",
      ],
      hours: "Full-time, Sunday to Thursday, 9:30 to 18:00",
      apply: "Apply with your profile and a link to your best project. The team replies within a week.",
    },
  },
  {
    id: "j2",
    title: "Academic Content & Q&A Associate",
    company: "Pathshala Digital (Sample)",
    type: "Part-time",
    location: "Banani, Dhaka (Hybrid)",
    salary: "৳14,000 / mo",
    skills: ["Physics", "Mathematics", "Bangla typing"],
    posted: "5 h ago",
    description:
      "15–20 hours/week flexible around class schedules. Review HSC & admission problem sets and record short walkthroughs.",
    details: {
      responsibilities: [
        "Check HSC and admission problem sets for correct answers and clear steps",
        "Record short walkthrough videos in Bangla for the app",
        "Answer student questions in the Q&A section within a day",
        "Flag mistakes in existing lessons so they can be fixed",
      ],
      requirements: [
        "Strong in Physics or Mathematics at HSC level or above",
        "Can type Bangla quickly and explain things simply",
        "Available 15 to 20 hours a week, around your classes",
        "A quiet place to record audio",
      ],
      benefits: [
        "Flexible hours that move with your exam schedule",
        "Recording equipment support when needed",
        "Reference letter after 6 months of good work",
      ],
      hours: "Part-time, 15 to 20 hours a week, hybrid from Banani",
      apply: "Apply with your profile and tell us which subjects you are strongest in.",
    },
  },
  {
    id: "j3",
    title: "Remote UI/UX Design Intern",
    company: "Sohopathi Labs (Sample)",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳18,000 / mo",
    skills: ["Figma", "Prototyping", "Design systems"],
    posted: "Yesterday",
    description:
      "Work directly with the product design team on mobile learning flows. Portfolio or Figma link required.",
    details: {
      responsibilities: [
        "Design mobile screens and flows for learning features in Figma",
        "Test prototypes with students and write down what they struggled with",
        "Help maintain the shared design system and its components",
        "Present your work in the weekly design review",
      ],
      requirements: [
        "A portfolio or Figma link with at least two projects",
        "Understands layouts, spacing, type and basic accessibility",
        "Can take feedback and iterate quickly",
        "Reliable internet for calls and screen sharing",
      ],
      benefits: [
        "Remote, with a 3 to 6 month internship contract",
        "Direct feedback from the product design team",
        "Certificate and a reference letter at the end",
      ],
      hours: "Remote, around 25 hours a week, async with two calls a week",
      apply: "Apply with your profile and add your portfolio or Figma link in the note.",
    },
  },
  {
    id: "j4",
    title: "Undergraduate Research Assistant (NLP)",
    company: "Campus Vision Research Lab (Sample)",
    type: "Part-time",
    location: "Polashi, Dhaka",
    salary: "৳12,000 / mo",
    skills: ["Python", "PyTorch", "Bangla NLP"],
    posted: "Yesterday",
    description:
      "Assist with dataset curation and fine-tuning Bangla language models. 12 hours/week; ideal for 3rd/4th year students.",
    details: {
      responsibilities: [
        "Collect, clean and label Bangla text datasets",
        "Fine-tune and evaluate language models with the lab's PhD students",
        "Run experiments and keep a clear record of the results",
        "Help write up findings for lab meetings and papers",
      ],
      requirements: [
        "3rd or 4th year student with solid Python",
        "Some experience with PyTorch and Hugging Face tools",
        "Good Bangla reading and writing",
        "Curiosity and the patience to run careful experiments",
      ],
      benefits: [
        "Work with lab researchers and the chance to be named in papers",
        "Access to the lab's GPU machines",
        "Strong reference for graduate school applications",
      ],
      hours: "Part-time, 12 hours a week on campus",
      apply: "Apply with your profile and a short note on a project you have done in machine learning.",
    },
  },
  {
    id: "j5",
    title: "Data Analyst Trainee",
    company: "BazaarFlow BD (Sample)",
    type: "Full-time",
    location: "Tejgaon, Dhaka",
    salary: "৳32,000 / mo",
    skills: ["SQL", "Excel", "Python"],
    posted: "2 days ago",
    description:
      "Support supply-chain and merchant analytics dashboards. Strong spreadsheet and SQL fundamentals required.",
    details: {
      responsibilities: [
        "Build and update dashboards for supply chain and merchant performance",
        "Write SQL queries to answer questions from the operations team",
        "Clean data in spreadsheets and Python before it is reported",
        "Explain the numbers to people who are not analysts",
      ],
      requirements: [
        "Strong SQL and spreadsheet fundamentals",
        "Basic Python for cleaning data is a plus",
        "A degree in a quantitative field or about to finish one",
        "Pays attention to detail and double-checks numbers",
      ],
      benefits: [
        "3 month training, then a full-time role for good performers",
        "Learning budget for courses",
        "Lunch and transport support at the Tejgaon office",
      ],
      hours: "Full-time, Sunday to Thursday, Tejgaon office",
      apply: "Apply with your profile and a sample of analysis you have done, even from coursework.",
    },
  },
  {
    id: "j6",
    title: "Remote Technical Writer (Docs & Guides)",
    company: "DocuCraft Labs (Sample)",
    type: "Remote",
    location: "Remote · Sylhet / Nationwide",
    salary: "৳20,000 / mo",
    skills: ["Technical writing", "JavaScript", "WordPress"],
    posted: "3 days ago",
    description:
      "Write developer tutorials and product documentation for global SaaS users. Async schedule.",
    details: {
      responsibilities: [
        "Write developer tutorials, how-to guides and API documentation",
        "Try the product yourself and note anything confusing",
        "Keep documentation up to date as releases ship",
        "Work with engineers to check code samples run",
      ],
      requirements: [
        "Clear, plain technical writing in English",
        "Reads JavaScript well enough to follow code samples",
        "Can publish through WordPress or a similar tool",
        "Works well without supervision on an async schedule",
      ],
      benefits: [
        "Fully remote, work from anywhere in Bangladesh",
        "Paid per month with a review after 3 months",
        "Your articles are published under your name",
      ],
      hours: "Remote, flexible, about 20 hours a week",
      apply: "Apply with your profile and a link to something you have written.",
    },
  },
  {
    id: "j7",
    title: "Campus Growth & Community Lead",
    company: "Dhaka Campus Collective (Sample)",
    type: "Part-time",
    location: "Campus-based (DU / NSU / BRACU)",
    salary: "৳10,000 + bonus",
    skills: ["Communication", "Event ops", "Marketing"],
    posted: "4 days ago",
    description:
      "Coordinate student ambassador activations and campus events across Dhaka universities.",
    details: {
      responsibilities: [
        "Run student ambassador activations at DU, NSU and BRACU",
        "Plan campus events and handle the small logistics",
        "Recruit and guide a group of student ambassadors",
        "Report weekly on sign-ups and what worked",
      ],
      requirements: [
        "Currently enrolled at a Dhaka university",
        "Confident speaking with groups of students",
        "Experience organising a club, event or fest",
        "Available a few evenings and weekends each month",
      ],
      benefits: [
        "Monthly pay plus a bonus when targets are met",
        "Reference letter and certificate",
        "Tickets and swag for the events you run",
      ],
      hours: "Part-time, about 15 hours a week, campus-based",
      apply: "Apply with your profile and tell us about an event you have organised.",
    },
  },
  {
    id: "j8",
    title: "Backend Engineering Intern (Go / Node)",
    company: "SwiftCart Tech (Sample)",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳22,000 / mo",
    skills: ["Node.js", "PostgreSQL", "REST APIs"],
    posted: "5 days ago",
    description:
      "3-month paid remote internship with potential full-time conversion upon graduation.",
    details: {
      responsibilities: [
        "Build and fix backend services in Node.js or Go",
        "Write and tune PostgreSQL queries for orders and inventory",
        "Add REST API endpoints with tests",
        "Take part in code review and weekly planning",
      ],
      requirements: [
        "Comfortable with Node.js or Go and basic SQL",
        "Understands how REST APIs work",
        "Can use Git and write small tests",
        "Able to commit to 3 full months",
      ],
      benefits: [
        "Paid remote internship",
        "Possible full-time job at the end, based on how it goes",
        "A mentor on the engineering team",
      ],
      hours: "Remote, full-time hours for 3 months",
      apply: "Apply with your profile and a link to your GitHub.",
    },
  },
];

export const DEADLINE_CATEGORIES = [
  "All",
  "Academic",
  "Fees & Admin",
  "Coursework",
  "Campus & Events",
] as const;
export type DeadlineCategory = Exclude<(typeof DEADLINE_CATEGORIES)[number], "All">;

export type DeadlineItem = {
  id: string;
  date: string;
  inDays: number;
  title: string;
  category: DeadlineCategory;
  source: string;
  notes: string;
};

export const INITIAL_DEADLINES: DeadlineItem[] = [
  {
    id: "dl1",
    date: "12 Dec",
    inDays: 4,
    title: "Course registration closes",
    category: "Academic",
    source: "Registrar",
    notes: "Finalize add/drop selections with your advisor before 5:00 pm.",
  },
  {
    id: "dl2",
    date: "18 Dec",
    inDays: 10,
    title: "Tuition fee, second instalment",
    category: "Fees & Admin",
    source: "Accounts office",
    notes: "Pay via bank portal or campus booth to avoid late fine.",
  },
  {
    id: "dl3",
    date: "20 Dec",
    inDays: 12,
    title: "CSE 205 Lab Report 4 submission",
    category: "Coursework",
    source: "CSE 205",
    notes: "Upload zipped code and PDF report on the course portal.",
  },
  {
    id: "dl4",
    date: "26 Dec",
    inDays: 18,
    title: "Merit scholarship renewal form",
    category: "Fees & Admin",
    source: "Student welfare",
    notes: "Attach last semester transcript printout and hall clearance.",
  },
  {
    id: "dl5",
    date: "2 Jan",
    inDays: 25,
    title: "Inter-university Hackathon team registration",
    category: "Campus & Events",
    source: "CS Club",
    notes: "Teams of 2–4 verified students; abstract due at midnight.",
  },
  {
    id: "dl6",
    date: "5 Jan",
    inDays: 28,
    title: "Term final exam form",
    category: "Academic",
    source: "Controller of exams",
    notes: "Verify your registered course list and exam seat clearance.",
  },
];

export type IdVerification = {
  id: string;
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  studentIdNo: string;
  submittedAt: string;
  note: string;
  status: "pending" | "approved" | "rejected";
};

export type ModerationItem = {
  id: string;
  module: "Feed" | "Marketplace" | "Accommodation" | "Lost & Found" | "Job Board";
  title: string;
  author: string;
  university: string;
  reason: string;
  flagged: boolean;
  status: "active" | "approved" | "removed";
  createdAt: string;
};

export type AuditEntry = {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
};

export const INITIAL_VERIFICATIONS: IdVerification[] = [
  {
    id: "ver-1",
    name: "Farhana Yasmin",
    username: "farhana.y",
    university: "NU",
    department: "Computer Science",
    year: "3rd year",
    studentIdNo: "NU-2022-4189",
    submittedAt: "18 min ago",
    note: "National University student without institutional email; uploaded front/back ID scan.",
    status: "pending",
  },
  {
    id: "ver-2",
    name: "Tariqul Islam",
    username: "tariq_ruet",
    university: "RUET",
    department: "Electrical & Electronic Engineering",
    year: "2nd year",
    studentIdNo: "2201045",
    submittedAt: "1 h ago",
    note: "RUET ID card verified against department roll sheet.",
    status: "pending",
  },
  {
    id: "ver-3",
    name: "Mehedi Hasan",
    username: "mehedi.ku",
    university: "KU",
    department: "Mathematics",
    year: "4th year",
    studentIdNo: "211208",
    submittedAt: "3 h ago",
    note: "Khulna University student ID card.",
    status: "pending",
  },
  {
    id: "ver-4",
    name: "Samira Chowdhury",
    username: "samira.c",
    university: "CUET",
    department: "Civil Engineering",
    year: "2nd year",
    studentIdNo: "2201112",
    submittedAt: "Yesterday",
    note: "Verified via university portal screenshot + ID.",
    status: "approved",
  },
];

export const INITIAL_MODERATION: ModerationItem[] = [
  {
    id: "mod-1",
    module: "Marketplace",
    title: "Casio fx-991EX calculator — ৳1,200",
    author: "Nabil Karim",
    university: "BUET",
    reason: "Reported: duplicate price inquiry in comments",
    flagged: true,
    status: "active",
    createdAt: "25 min ago",
  },
  {
    id: "mod-2",
    module: "Accommodation",
    title: "Single seat near Polashi Gate — ৳4,500/mo",
    author: "Tanvir Ahmed",
    university: "BUET",
    reason: "Auto-check: external phone number detected in description",
    flagged: true,
    status: "active",
    createdAt: "1 h ago",
  },
  {
    id: "mod-3",
    module: "Feed",
    title: "Looking for 2 teammates for ICPC Dhaka Regional",
    author: "Nafisa Rahman",
    university: "BUET",
    reason: "Routine post check",
    flagged: false,
    status: "approved",
    createdAt: "3 h ago",
  },
  {
    id: "mod-4",
    module: "Lost & Found",
    title: "Student ID card — Central library, 3rd floor",
    author: "Rafi Hasan",
    university: "BUET",
    reason: "Contains ID photo — verify personal info is blurred",
    flagged: true,
    status: "active",
    createdAt: "4 h ago",
  },
  {
    id: "mod-5",
    module: "Job Board",
    title: "Junior Frontend Developer · KiteWorks Tech (Sample)",
    author: "Sample Employer",
    university: "All",
    reason: "Employer badge verification check",
    flagged: false,
    status: "approved",
    createdAt: "Yesterday",
  },
];

export const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: "aud-1",
    actor: "Admin",
    action: "Approved ID verification",
    target: "Samira Chowdhury (CUET)",
    time: "Yesterday",
  },
  {
    id: "aud-2",
    actor: "Admin",
    action: "Verified Official Space",
    target: "BUET CSE Department",
    time: "2 days ago",
  },
  {
    id: "aud-3",
    actor: "Admin",
    action: "Approved listing",
    target: "Junior Frontend Developer (Sample)",
    time: "2 days ago",
  },
];

