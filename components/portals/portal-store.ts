"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { JobType } from "@/lib/data/platform-data";

export type PortalAccount = {
  mode: "student" | "recruiter" | "advertiser";
  name: string;
  email: string;
  organization: string;
  industryOrCategory: string;
  website: string;
  location: string;
  size?: string;
};

export type RecruitAudience = {
  university: string;
  department: string;
  year: string;
  skills: string[];
};

export type RecruitJob = {
  id: string;
  title: string;
  company: string;
  type: JobType;
  location: string;
  salary: string;
  description: string;
  skills: string[];
  durationDays: number;
  fee: number;
  audience: RecruitAudience;
  views: number;
  status: "Active" | "Closed";
  approvalStatus?: "pending_approval" | "approved" | "rejected";
  paymentStatus?: "unpaid" | "paid";
  createdAt: string;
  viewsByUni: [string, number][];
  viewsByDept: [string, number][];
  viewsByYear: [string, number][];
};

export type RecruitApplicationStatus = "applied" | "shortlisted" | "hired" | "declined";

export type RecruitApplication = {
  id: string;
  jobId: string;
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  skills: string[];
  note: string;
  status: RecruitApplicationStatus;
  appliedAt: string;
};

export const RECRUIT_DURATIONS = [
  { days: 7, fee: 500, label: "7 days" },
  { days: 14, fee: 900, label: "14 days" },
  { days: 30, fee: 1500, label: "30 days" },
  { days: 60, fee: 2500, label: "60 days" },
] as const;

export const AD_BASE_FEE = 300;
export const AD_CPC = 5;
export const AD_CLICK_CAPS = [100, 250, 500] as const;

export type AdAudience = {
  university: string;
  department: string;
  year: string;
  interests: string[];
};

export const AD_CATEGORIES = [
  "Food & Café",
  "Workshops & Courses",
  "Events & Fests",
  "Tech & Gadgets",
  "Books & Stationery",
  "Fashion & Lifestyle",
  "Fitness & Health",
  "Travel & Housing",
  "Local Services",
] as const;

export type AdCategory = (typeof AD_CATEGORIES)[number] | "Nearby café" | "Campus workshop";

export type PortalAd = {
  id: string;
  sponsor: string;
  category: AdCategory;
  headline: string;
  details: string;
  ctaLabel: string;
  baseFee: number;
  cpc: number;
  maxClicks: number;
  impressions: number;
  clicks: number;
  status: "Active" | "Paused";
  approvalStatus?: "pending_approval" | "approved" | "rejected";
  paymentStatus?: "unpaid" | "paid";
  audience: AdAudience;
  createdAt: string;
  viewsByUni: [string, number][];
  viewsByDept: [string, number][];
  viewsByYear: [string, number][];
};

type PortalState = {
  recruiterAccount: PortalAccount | null;
  advertiserAccount: PortalAccount | null;
  jobs: RecruitJob[];
  applications: RecruitApplication[];
  ads: PortalAd[];
};

const STORAGE_KEY = "universe:portals:v1";
const CHANGED_EVENT = "universe:portals-changed";

function initialPortalState(): PortalState {
  const seedCreated = "2026-12-18T09:00:00.000Z";
  return {
    recruiterAccount: null,
    advertiserAccount: null,
    jobs: [
      {
        id: "rec-job-1",
        title: "Frontend Engineering Intern",
        company: "DhakaLab Systems",
        type: "Part-time",
        location: "Banani, Dhaka (Hybrid)",
        salary: "৳18,000 / mo",
        description: "Build React and TypeScript interfaces with the core product team. 18 hrs/week.",
        skills: ["React", "TypeScript", "Tailwind CSS"],
        durationDays: 30,
        fee: 1500,
        audience: {
          university: "All",
          department: "Computer Science and Engineering (CSE)",
          year: "3rd year",
          skills: ["React", "TypeScript"],
        },
        views: 284,
        status: "Active",
        approvalStatus: "approved",
        paymentStatus: "paid",
        createdAt: seedCreated,
        viewsByUni: [
          ["BUET", 112],
          ["DU", 78],
          ["NSU", 54],
          ["BRACU", 40],
        ],
        viewsByDept: [
          ["CSE", 168],
          ["IIT / SWE", 72],
          ["EEE", 44],
        ],
        viewsByYear: [
          ["3rd year", 136],
          ["4th year", 102],
          ["2nd year", 46],
        ],
      },
      {
        id: "rec-job-2",
        title: "Junior Data & Research Analyst",
        company: "Bengal Insights",
        type: "Remote",
        location: "Remote · Bangladesh",
        salary: "৳22,000 / mo",
        description: "Clean survey datasets, write SQL queries and prepare weekly campus reports.",
        skills: ["Python", "SQL", "Excel"],
        durationDays: 14,
        fee: 900,
        audience: {
          university: "All",
          department: "All",
          year: "All",
          skills: ["Python", "SQL"],
        },
        views: 162,
        status: "Active",
        approvalStatus: "approved",
        paymentStatus: "paid",
        createdAt: seedCreated,
        viewsByUni: [
          ["DU", 64],
          ["NSU", 48],
          ["EWU", 30],
          ["BUET", 20],
        ],
        viewsByDept: [
          ["Statistics / Economics", 74],
          ["CSE", 52],
          ["BBA", 36],
        ],
        viewsByYear: [
          ["4th year", 82],
          ["3rd year", 54],
          ["Master's", 26],
        ],
      },
    ],
    applications: [
      {
        id: "rec-app-1",
        jobId: "rec-job-1",
        name: "Nafisa Rahman",
        username: "nafisa.r",
        university: "BUET",
        department: "CSE",
        year: "3rd year",
        skills: ["React", "TypeScript", "Figma"],
        note: "Shipped two student web apps in Next.js and TypeScript; available 20 hrs/week.",
        status: "shortlisted",
        appliedAt: "2026-12-18T11:30:00.000Z",
      },
      {
        id: "rec-app-2",
        jobId: "rec-job-1",
        name: "Tahmidul Karim",
        username: "tahmid.k",
        university: "DU",
        department: "IIT",
        year: "4th year",
        skills: ["Next.js", "Tailwind CSS", "PostgreSQL"],
        note: "Built accessible dashboards and REST APIs for our department portal.",
        status: "applied",
        appliedAt: "2026-12-18T14:15:00.000Z",
      },
      {
        id: "rec-app-3",
        jobId: "rec-job-2",
        name: "Sadia Islam",
        username: "sadia.islam",
        university: "DU",
        department: "Economics",
        year: "4th year",
        skills: ["Python", "SQL", "Statistics"],
        note: "Thesis work on urban transit data using Python and PostgreSQL.",
        status: "applied",
        appliedAt: "2026-12-18T16:00:00.000Z",
      },
    ],
    ads: [
      {
        id: "port-ad-1",
        sponsor: "Chayer Adda Café & Study Lounge",
        category: "Food & Café",
        headline: "Quiet study tables, fast Wi-Fi & 15% student discount with campus ID",
        details: "2 min from gate. Filter coffee and power outlets at every booth.",
        ctaLabel: "View offer",
        baseFee: AD_BASE_FEE,
        cpc: AD_CPC,
        maxClicks: 250,
        impressions: 640,
        clicks: 42,
        status: "Active",
        approvalStatus: "approved",
        paymentStatus: "paid",
        audience: {
          university: "All",
          department: "All",
          year: "All",
          interests: ["Coffee", "Study spots"],
        },
        createdAt: seedCreated,
        viewsByUni: [
          ["BUET", 260],
          ["DU", 190],
          ["NSU", 110],
          ["BRACU", 80],
        ],
        viewsByDept: [
          ["CSE", 290],
          ["EEE", 180],
          ["BBA", 170],
        ],
        viewsByYear: [
          ["2nd year", 220],
          ["3rd year", 210],
          ["1st year", 120],
          ["4th year", 90],
        ],
      },
    ],
  };
}

function readRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseState(raw: string | null): PortalState {
  const base = initialPortalState();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<PortalState>;
    return {
      recruiterAccount: parsed.recruiterAccount ?? null,
      advertiserAccount: parsed.advertiserAccount ?? null,
      jobs: Array.isArray(parsed.jobs) && parsed.jobs.length ? parsed.jobs : base.jobs,
      applications: Array.isArray(parsed.applications) ? parsed.applications : base.applications,
      ads: Array.isArray(parsed.ads) && parsed.ads.length ? parsed.ads : base.ads,
    };
  } catch {
    return base;
  }
}

function writeState(next: PortalState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    dispatchEvent(new Event(CHANGED_EVENT));
  } catch {}
}

const subscribe = (cb: () => void) => {
  addEventListener(CHANGED_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(CHANGED_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function usePortalStore() {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw() ?? "__init__",
    () => "__init__",
  );
  const state = useMemo(
    () => parseState(raw === "__init__" ? null : raw),
    [raw],
  );

  const update = (updater: (prev: PortalState) => PortalState) => {
    const cur = parseState(readRaw());
    const next = updater(cur);
    writeState(next);
    return next;
  };

  const setRecruiterAccount = (account: PortalAccount | null) => {
    update((s) => ({ ...s, recruiterAccount: account }));
  };

  const postRecruitJob = (input: {
    title: string;
    company: string;
    type: JobType;
    location: string;
    salary: string;
    description: string;
    skills: string[];
    durationDays: number;
    fee: number;
    audience: RecruitAudience;
  }) => {
    const uni = input.audience.university === "All" ? "BUET" : input.audience.university;
    const dept = input.audience.department === "All" ? "CSE" : input.audience.department;
    const yr = input.audience.year === "All" ? "3rd year" : input.audience.year;
    const job: RecruitJob = {
      id: `rec-job-${Date.now()}`,
      title: input.title.trim(),
      company: input.company.trim(),
      type: input.type,
      location: input.location.trim(),
      salary: input.salary.trim(),
      description: input.description.trim(),
      skills: input.skills,
      durationDays: input.durationDays,
      fee: input.fee,
      audience: input.audience,
      views: 0,
      status: "Closed",
      approvalStatus: "pending_approval",
      paymentStatus: "unpaid",
      createdAt: new Date().toISOString(),
      viewsByUni: [[uni, 1]],
      viewsByDept: [[dept, 1]],
      viewsByYear: [[yr, 1]],
    };
    update((s) => ({ ...s, jobs: [job, ...s.jobs] }));
    return job;
  };

  const toggleJobStatus = (jobId: string) => {
    update((s) => ({
      ...s,
      jobs: s.jobs.map((j) =>
        j.id === jobId ? { ...j, status: j.status === "Active" ? "Closed" : "Active" } : j,
      ),
    }));
  };

  const setApplicationStatus = (appId: string, status: RecruitApplicationStatus) => {
    update((s) => ({
      ...s,
      applications: s.applications.map((a) => (a.id === appId ? { ...a, status } : a)),
    }));
  };

  const setAdvertiserAccount = (account: PortalAccount | null) => {
    update((s) => ({ ...s, advertiserAccount: account }));
  };

  const postPortalAd = (input: {
    sponsor: string;
    category: AdCategory;
    headline: string;
    details: string;
    ctaLabel: string;
    maxClicks: number;
    audience: AdAudience;
  }) => {
    const uni = input.audience.university === "All" ? "BUET" : input.audience.university;
    const dept = input.audience.department === "All" ? "CSE" : input.audience.department;
    const yr = input.audience.year === "All" ? "2nd year" : input.audience.year;
    const ad: PortalAd = {
      id: `port-ad-${Date.now()}`,
      sponsor: input.sponsor.trim(),
      category: input.category,
      headline: input.headline.trim(),
      details: input.details.trim(),
      ctaLabel: input.ctaLabel.trim() || "View offer",
      baseFee: AD_BASE_FEE,
      cpc: AD_CPC,
      maxClicks: Math.max(10, Math.round(input.maxClicks)),
      impressions: 0,
      clicks: 0,
      status: "Paused",
      approvalStatus: "pending_approval",
      paymentStatus: "unpaid",
      audience: input.audience,
      createdAt: new Date().toISOString(),
      viewsByUni: [[uni, 1]],
      viewsByDept: [[dept, 1]],
      viewsByYear: [[yr, 1]],
    };
    update((s) => ({ ...s, ads: [ad, ...s.ads] }));
    return ad;
  };

  const toggleAdStatus = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.map((a) =>
        a.id === adId ? { ...a, status: a.status === "Active" ? "Paused" : "Active" } : a,
      ),
    }));
  };

  const updateAdClickCap = (adId: string, maxClicks: number) => {
    const cap = Math.max(10, Math.round(maxClicks));
    update((s) => ({
      ...s,
      ads: s.ads.map((a) => (a.id === adId ? { ...a, maxClicks: cap } : a)),
    }));
  };

  const recordAdClick = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.map((a) =>
        a.id === adId && a.status === "Active" && a.clicks < a.maxClicks
          ? { ...a, clicks: a.clicks + 1 }
          : a,
      ),
    }));
  };

  const approveRecruitJob = (jobId: string) => {
    update((s) => ({
      ...s,
      jobs: s.jobs.map((j) =>
        j.id === jobId ? { ...j, approvalStatus: "approved" } : j,
      ),
    }));
  };

  const rejectRecruitJob = (jobId: string) => {
    update((s) => ({
      ...s,
      jobs: s.jobs.map((j) =>
        j.id === jobId ? { ...j, approvalStatus: "rejected", status: "Closed" } : j,
      ),
    }));
  };

  const payRecruitJob = (jobId: string) => {
    update((s) => ({
      ...s,
      jobs: s.jobs.map((j) =>
        j.id === jobId && (j.approvalStatus ?? "approved") === "approved"
          ? { ...j, paymentStatus: "paid", status: "Active" }
          : j,
      ),
    }));
  };

  const removeRecruitJob = (jobId: string) => {
    update((s) => ({
      ...s,
      jobs: s.jobs.filter((j) => j.id !== jobId),
      applications: s.applications.filter((a) => a.jobId !== jobId),
    }));
  };

  const approvePortalAd = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.map((a) =>
        a.id === adId ? { ...a, approvalStatus: "approved" } : a,
      ),
    }));
  };

  const rejectPortalAd = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.map((a) =>
        a.id === adId ? { ...a, approvalStatus: "rejected", status: "Paused" } : a,
      ),
    }));
  };

  const payPortalAd = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.map((a) =>
        a.id === adId && (a.approvalStatus ?? "approved") === "approved"
          ? { ...a, paymentStatus: "paid", status: "Active" }
          : a,
      ),
    }));
  };

  const removePortalAd = (adId: string) => {
    update((s) => ({
      ...s,
      ads: s.ads.filter((a) => a.id !== adId),
    }));
  };

  return {
    state,
    setRecruiterAccount,
    postRecruitJob,
    toggleJobStatus,
    approveRecruitJob,
    rejectRecruitJob,
    payRecruitJob,
    removeRecruitJob,
    setApplicationStatus,
    setAdvertiserAccount,
    postPortalAd,
    toggleAdStatus,
    approvePortalAd,
    rejectPortalAd,
    payPortalAd,
    removePortalAd,
    updateAdClickCap,
    recordAdClick,
  };
}
