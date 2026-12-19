"use client";

import { useMemo, useSyncExternalStore } from "react";
import { isDemo } from "@/lib/auth";
import { sampleProfile } from "@/components/dashboard/demo-data";
import type { JobListing, JobType } from "@/lib/data/platform-data";
import type { Listing, Product } from "@/components/dashboard/samples";

export type PanelId = "hiring" | "promotions" | "support";
export type PromoTab = "boost" | "ad";
export type BoostSection = "marketplace" | "accommodation" | "jobs";
export type ApplicantStatus = "applied" | "shortlisted" | "hired";
export type SupportFrequency = "once" | "monthly";

export type DemoApplicant = {
  id: string;
  name: string;
  university: string;
  department: string;
  note: string;
  skills: string[];
  status: ApplicantStatus;
  hiredAt?: string;
};

export type DemoVacancy = {
  id: string;
  title: string;
  company: string;
  type: JobType;
  location: string;
  salary: string;
  description: string;
  skills: string[];
  posted: string;
  createdAt: string;
  isSeed?: boolean;
  applicants: DemoApplicant[];
};

export type DemoInvoice = {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  company: string;
  applicantId: string;
  applicantName: string;
  amount: number;
  createdAt: string;
};

export type DemoBoost = {
  key: string; // `${section}:${itemId}`
  section: BoostSection;
  itemId: string;
  title: string;
  subtitle: string;
  price: number;
  days: number;
  views: number;
  clicks: number;
  boostedAt: string;
  expiresAt: string;
};

export const BOOST_OPTIONS = [
  { days: 3, price: 99, label: "3 days" },
  { days: 7, price: 199, label: "7 days" },
] as const;

export type DemoCampusAd = {
  id: string;
  sponsor: string;
  category: "Nearby café" | "Campus workshop";
  headline: string;
  details: string;
  campus: string;
  ctaLabel: string;
  packageLabel: string;
  price: number;
  status: "active" | "paused";
  views: number;
  clicks: number;
  createdAt: string;
};

export type DemoSupportState = {
  contributed: boolean;
  frequency: SupportFrequency;
  amount: number;
  activeMonthly: boolean;
  showBadge: boolean;
  lastContributedAt: string | null;
};

export type MonetizationDemoState = {
  hiringFee: number;
  vacancies: DemoVacancy[];
  invoices: DemoInvoice[];
  boostPrice: number;
  adPrice: number;
  boosts: Record<string, DemoBoost>;
  removedSeeds: string[];
  campaigns: DemoCampusAd[];
  support: DemoSupportState;
};

export const SEED_MARKET_ID = "demo-boost-market-1";
export const SEED_ACCOM_ID = "demo-boost-accom-1";
export const SEED_JOB_ID = "demo-boost-job-1";

export function makeSeedProduct(ownerName: string, ownerUsername: string, university: string): Product & { _owner: string; _seedBoost?: boolean } {
  return {
    id: SEED_MARKET_ID,
    title: "TI-84 Plus CE Graphing Calculator",
    category: "Electronics",
    price: 3800,
    condition: "Like new",
    university: university || "BUET",
    by: ownerName || sampleProfile.name,
    _owner: ownerUsername || sampleProfile.username,
    posted: 3,
    description: "Clean screen, USB charging cable included. Great for calculus, linear algebra and circuits labs.",
    negotiable: true,
    image: "/marketplace/calculator.jpg",
    _seedBoost: true,
  };
}

export function makeSeedAccommodation(ownerName: string, ownerUsername: string, university: string): Listing & { _owner: string; _seedBoost?: boolean } {
  return {
    id: SEED_ACCOM_ID,
    type: "Seat",
    title: "Quiet study seat 4 min from campus gate",
    area: "Palashi",
    rent: 4800,
    for: "Anyone",
    near: university || "BUET",
    distance: "4 min walk",
    amenities: ["Wi-Fi", "Study desk", "Filtered water"],
    by: ownerName || sampleProfile.name,
    _owner: ownerUsername || sampleProfile.username,
    time: "4 h ago",
    details: "Bright 2-person room with balcony, reliable fiber internet and optional meal plan.",
    image: "/accommodation/seat.jpg",
    images: ["/accommodation/seat.jpg", "/accommodation/study-desk.jpg"],
    _seedBoost: true,
  };
}

export function makeSeedJob(university: string): JobListing & { _mine?: boolean; _seedBoost?: boolean } {
  return {
    id: SEED_JOB_ID,
    title: "Campus Research & Peer Workshop Lead",
    company: "UniVerse Campus Lab",
    type: "Part-time",
    location: `${university || "Dhaka"} · Hybrid`,
    salary: "৳10,000 / mo",
    skills: ["Research", "Workshops", "Communication"],
    posted: "3 h ago",
    description: "Host 2 peer study workshops a month and gather student feedback on new academic tools.",
    _mine: true,
    _seedBoost: true,
  };
}

export function createInitialMonetizationState(): MonetizationDemoState {
  const now = "2026-12-17T10:00:00.000Z";
  return {
    hiringFee: 1500,
    vacancies: [
      {
        id: "demo-vac-1",
        title: "Frontend & Product Engineering Intern",
        company: "DhakaLab Systems",
        type: "Part-time",
        location: "Banani, Dhaka (Hybrid)",
        salary: "৳18,000 / mo",
        description:
          "Build student-facing web components with React and TypeScript. 18 hours/week, flexible around midterms.",
        skills: ["React", "TypeScript", "Tailwind CSS"],
        posted: "2 days ago",
        createdAt: now,
        isSeed: true,
        applicants: [
          {
            id: "demo-app-1",
            name: "Nafisa Rahman",
            university: "BUET",
            department: "CSE · 3rd year",
            note: "Led UI work on our campus routine builder and shipped two React + TypeScript dashboards.",
            skills: ["React", "TypeScript", "Figma"],
            status: "applied",
          },
          {
            id: "demo-app-2",
            name: "Tahmidul Karim",
            university: "DU",
            department: "IIT · 4th year",
            note: "Built accessible Next.js tools with PostgreSQL; available 20 hrs/week starting Sunday.",
            skills: ["Next.js", "PostgreSQL", "Tailwind CSS"],
            status: "applied",
          },
        ],
      },
    ],
    invoices: [],
    boostPrice: 99,
    adPrice: 500,
    boosts: {},
    removedSeeds: [],
    campaigns: [],
    support: {
      contributed: false,
      frequency: "once",
      amount: 250,
      activeMonthly: false,
      showBadge: false,
      lastContributedAt: null,
    },
  };
}

const CHANGED_EVENT = "universe:monetization-changed";
const PREFIX = "universe:monetization-demo";

export function getAccountScope(): string {
  if (typeof window === "undefined") return sampleProfile.username;
  if (!isDemo) {
    try {
      const rawMe = localStorage.getItem("universe:me");
      if (rawMe) {
        const parsed = JSON.parse(rawMe) as { username?: string };
        if (parsed.username) return parsed.username.toLowerCase();
      }
    } catch {}
  }
  try {
    const rawProf = localStorage.getItem("universe:profile") ?? sessionStorage.getItem("universe:profile");
    if (rawProf) {
      const parsed = JSON.parse(rawProf) as { username?: string };
      if (parsed.username) return parsed.username.toLowerCase();
    }
  } catch {}
  return sampleProfile.username.toLowerCase();
}

const storageKeyFor = (scope: string) => `${PREFIX}:${scope}`;

function readRawForScope(scope: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(storageKeyFor(scope));
  } catch {
    return null;
  }
}

function parseState(raw: string | null): MonetizationDemoState {
  const base = createInitialMonetizationState();
  if (!raw) return base;
  try {
    const parsed = JSON.parse(raw) as Partial<MonetizationDemoState>;
    return {
      ...base,
      ...parsed,
      vacancies: Array.isArray(parsed.vacancies) && parsed.vacancies.length ? parsed.vacancies : base.vacancies,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      boosts: parsed.boosts && typeof parsed.boosts === "object" ? parsed.boosts : {},
      removedSeeds: Array.isArray(parsed.removedSeeds) ? parsed.removedSeeds : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      support: parsed.support ? { ...base.support, ...parsed.support } : base.support,
    };
  } catch {
    return base;
  }
}

function writeStateForScope(scope: string, next: MonetizationDemoState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKeyFor(scope), JSON.stringify(next));
    dispatchEvent(new Event(CHANGED_EVENT));
  } catch {}
}

const subscribe = (cb: () => void) => {
  addEventListener(CHANGED_EVENT, cb);
  addEventListener("storage", cb);
  addEventListener("universe:profile", cb);
  return () => {
    removeEventListener(CHANGED_EVENT, cb);
    removeEventListener("storage", cb);
    removeEventListener("universe:profile", cb);
  };
};

export function useMonetizationDemo() {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      const scope = getAccountScope();
      return `${scope}::${readRawForScope(scope) ?? "__init__"}`;
    },
    () => `${sampleProfile.username}::__init__`,
  );

  const sep = snapshot.indexOf("::");
  const scope = sep >= 0 ? snapshot.slice(0, sep) : sampleProfile.username;
  const rawPart = sep >= 0 ? snapshot.slice(sep + 2) : "__init__";

  const state = useMemo(
    () => parseState(rawPart === "__init__" ? null : rawPart),
    [rawPart],
  );

  const update = (updater: (prev: MonetizationDemoState) => MonetizationDemoState) => {
    const currentScope = getAccountScope();
    const cur = parseState(readRawForScope(currentScope));
    const next = updater(cur);
    writeStateForScope(currentScope, next);
    return next;
  };

  const resetDemo = () => {
    const currentScope = getAccountScope();
    const fresh = createInitialMonetizationState();
    writeStateForScope(currentScope, fresh);
  };

  const setHiringFee = (fee: number) => {
    const clean = Math.max(1, Math.round(fee));
    update((s) => ({ ...s, hiringFee: clean }));
  };

  const postLocalVacancy = (input: {
    title: string;
    company: string;
    type: JobType;
    location: string;
    salary: string;
    description: string;
    skills: string[];
  }) => {
    const id = `demo-vac-${Date.now()}`;
    const vacancy: DemoVacancy = {
      id,
      title: input.title.trim(),
      company: input.company.trim(),
      type: input.type,
      location: input.location.trim(),
      salary: input.salary.trim(),
      description: input.description.trim(),
      skills: input.skills,
      posted: "Just now",
      createdAt: new Date().toISOString(),
      isSeed: false,
      applicants: [],
    };
    update((s) => ({ ...s, vacancies: [vacancy, ...s.vacancies] }));
    return vacancy;
  };

  const setApplicantStatus = (vacancyId: string, applicantId: string, status: Exclude<ApplicantStatus, "hired">) => {
    update((s) => ({
      ...s,
      vacancies: s.vacancies.map((v) =>
        v.id !== vacancyId
          ? v
          : {
              ...v,
              applicants: v.applicants.map((a) =>
                a.id !== applicantId || a.status === "hired" ? a : { ...a, status },
              ),
            },
      ),
    }));
  };

  const confirmHire = (
    vacancyId: string,
    applicantId: string,
    feeAmount: number,
  ): { ok: true; invoice: DemoInvoice } | { ok: false; duplicate: boolean } => {
    const currentScope = getAccountScope();
    const cur = parseState(readRawForScope(currentScope));
    const vacancy = cur.vacancies.find((v) => v.id === vacancyId);
    const applicant = vacancy?.applicants.find((a) => a.id === applicantId);
    if (!vacancy || !applicant) return { ok: false, duplicate: false };

    const alreadyInvoiced = cur.invoices.some(
      (inv) => inv.vacancyId === vacancyId && inv.applicantId === applicantId,
    );
    if (applicant.status === "hired" || alreadyInvoiced) {
      return { ok: false, duplicate: true };
    }

    const now = new Date().toISOString();
    const invoice: DemoInvoice = {
      id: `INV-${String(cur.invoices.length + 1).padStart(3, "0")}`,
      vacancyId: vacancy.id,
      vacancyTitle: vacancy.title,
      company: vacancy.company,
      applicantId: applicant.id,
      applicantName: applicant.name,
      amount: Math.max(1, Math.round(feeAmount)),
      createdAt: now,
    };

    writeStateForScope(currentScope, {
      ...cur,
      vacancies: cur.vacancies.map((v) =>
        v.id !== vacancyId
          ? v
          : {
              ...v,
              applicants: v.applicants.map((a) =>
                a.id !== applicantId ? a : { ...a, status: "hired", hiredAt: now },
              ),
            },
      ),
      invoices: [invoice, ...cur.invoices],
    });
    return { ok: true, invoice };
  };

  const setBoostPrice = (price: number) => {
    update((s) => ({ ...s, boostPrice: Math.max(1, Math.round(price)) }));
  };

  const setAdPrice = (price: number) => {
    update((s) => ({ ...s, adPrice: Math.max(1, Math.round(price)) }));
  };

  const confirmBoost = (input: {
    section: BoostSection;
    itemId: string;
    title: string;
    subtitle: string;
    price: number;
    days?: number;
  }) => {
    const key = `${input.section}:${input.itemId}`;
    const days = input.days ?? 3;
    const nowMs = Date.now();
    const boost: DemoBoost = {
      key,
      section: input.section,
      itemId: input.itemId,
      title: input.title,
      subtitle: input.subtitle,
      price: Math.max(1, Math.round(input.price)),
      days,
      views: 0,
      clicks: 0,
      boostedAt: new Date(nowMs).toISOString(),
      expiresAt: new Date(nowMs + days * 24 * 3_600_000).toISOString(),
    };
    update((s) => ({
      ...s,
      boostPrice: boost.price,
      boosts: { ...s.boosts, [key]: boost },
    }));
    return boost;
  };

  const removeBoost = (section: BoostSection, itemId: string) => {
    const key = `${section}:${itemId}`;
    update((s) => {
      const next = { ...s.boosts };
      delete next[key];
      return { ...s, boosts: next };
    });
  };

  const removeSeedListing = (seedId: string, section: BoostSection) => {
    update((s) => {
      const nextBoosts = { ...s.boosts };
      delete nextBoosts[`${section}:${seedId}`];
      return {
        ...s,
        removedSeeds: s.removedSeeds.includes(seedId) ? s.removedSeeds : [...s.removedSeeds, seedId],
        boosts: nextBoosts,
      };
    });
  };

  const removeLocalVacancy = (vacancyId: string) => {
    update((s) => {
      const nextBoosts = { ...s.boosts };
      delete nextBoosts[`jobs:${vacancyId}`];
      return {
        ...s,
        vacancies: s.vacancies.filter((v) => v.id !== vacancyId),
        boosts: nextBoosts,
      };
    });
  };

  const confirmCampaign = (input: {
    sponsor: string;
    category: "Nearby café" | "Campus workshop";
    headline: string;
    details: string;
    campus: string;
    ctaLabel: string;
    packageLabel: string;
    price: number;
  }) => {
    const campaign: DemoCampusAd = {
      id: `ad-${Date.now()}`,
      sponsor: input.sponsor.trim(),
      category: input.category,
      headline: input.headline.trim(),
      details: input.details.trim(),
      campus: input.campus.trim() || "All campuses",
      ctaLabel: input.ctaLabel.trim() || "View campus offer",
      packageLabel: input.packageLabel,
      price: Math.max(1, Math.round(input.price)),
      status: "active",
      views: 142,
      clicks: 14,
      createdAt: new Date().toISOString(),
    };
    update((s) => ({
      ...s,
      adPrice: campaign.price,
      campaigns: [campaign, ...s.campaigns],
    }));
    return campaign;
  };

  const toggleCampaignStatus = (id: string) => {
    update((s) => ({
      ...s,
      campaigns: s.campaigns.map((c) =>
        c.id !== id ? c : { ...c, status: c.status === "active" ? "paused" : "active" },
      ),
    }));
  };

  const confirmSupport = (input: {
    frequency: SupportFrequency;
    amount: number;
    showBadge: boolean;
  }) => {
    const cleanAmount = Math.max(1, Math.round(input.amount));
    update((s) => ({
      ...s,
      support: {
        contributed: true,
        frequency: input.frequency,
        amount: cleanAmount,
        activeMonthly: input.frequency === "monthly",
        showBadge: input.showBadge,
        lastContributedAt: new Date().toISOString(),
      },
    }));
  };

  const setSupporterBadgeVisible = (showBadge: boolean) => {
    update((s) => ({
      ...s,
      support: { ...s.support, showBadge },
    }));
  };

  const stopMonthlySupport = () => {
    update((s) => ({
      ...s,
      support: { ...s.support, activeMonthly: false },
    }));
  };

  const recordBoostViews = (section: BoostSection, itemIds: string[]) => {
    if (!itemIds.length) return;
    const currentScope = getAccountScope();
    const cur = parseState(readRawForScope(currentScope));
    let changed = false;
    const nextBoosts = { ...cur.boosts };
    const nowMs = Date.now();
    for (const itemId of itemIds) {
      const key = `${section}:${itemId}`;
      const existing = nextBoosts[key];
      if (!existing) continue;
      const expMs = existing.expiresAt
        ? new Date(existing.expiresAt).getTime()
        : new Date(existing.boostedAt).getTime() + existing.days * 86_400_000;
      if (expMs <= nowMs) continue;
      nextBoosts[key] = { ...existing, views: (existing.views ?? 0) + 1 };
      changed = true;
    }
    if (changed) writeStateForScope(currentScope, { ...cur, boosts: nextBoosts });
  };

  const recordBoostClick = (section: BoostSection, itemId: string) => {
    const key = `${section}:${itemId}`;
    const currentScope = getAccountScope();
    const cur = parseState(readRawForScope(currentScope));
    const existing = cur.boosts[key];
    if (!existing) return;
    const expMs = existing.expiresAt
      ? new Date(existing.expiresAt).getTime()
      : new Date(existing.boostedAt).getTime() + existing.days * 86_400_000;
    if (expMs <= Date.now()) return;
    writeStateForScope(currentScope, {
      ...cur,
      boosts: {
        ...cur.boosts,
        [key]: { ...existing, clicks: (existing.clicks ?? 0) + 1 },
      },
    });
  };

  const isBoostActive = (b: DemoBoost | null | undefined) => {
    if (!b) return false;
    if (typeof window === "undefined") return true;
    const expMs = b.expiresAt
      ? new Date(b.expiresAt).getTime()
      : new Date(b.boostedAt).getTime() + b.days * 86_400_000;
    return expMs > Date.now();
  };

  const isBoosted = (section: BoostSection, itemId: string) =>
    isBoostActive(state.boosts[`${section}:${itemId}`]);

  const getBoost = (section: BoostSection, itemId: string): DemoBoost | null => {
    const b = state.boosts[`${section}:${itemId}`];
    return isBoostActive(b) ? b : null;
  };

const DEMO_SUPPORTERS = new Set(["nafisa.r", "sadia.islam", "mahin_c"]);

  const isUserSupporter = (username?: string | null): boolean => {
    if (!username) return false;
    const normalized = username.toLowerCase();
    if (typeof window === "undefined") return DEMO_SUPPORTERS.has(normalized);
    if (normalized === scope) {
      return state.support.contributed && state.support.showBadge;
    }
    const raw = readRawForScope(normalized);
    if (raw) {
      const parsed = parseState(raw);
      return parsed.support.contributed && parsed.support.showBadge;
    }
    return DEMO_SUPPORTERS.has(normalized);
  };

  return {
    scope,
    state,
    isBoosted,
    getBoost,
    isUserSupporter,
    recordBoostViews,
    recordBoostClick,
    resetDemo,
    setHiringFee,
    postLocalVacancy,
    setApplicantStatus,
    confirmHire,
    setBoostPrice,
    setAdPrice,
    confirmBoost,
    removeBoost,
    removeSeedListing,
    removeLocalVacancy,
    confirmCampaign,
    toggleCampaignStatus,
    confirmSupport,
    setSupporterBadgeVisible,
    stopMonthlySupport,
  };
}

/** Sort matching items so promoted ones appear once near the top while preserving original relative order */
export function sortWithBoost<T extends { id: string }>(
  items: T[],
  isBoosted: (id: string) => boolean,
): T[] {
  const boosted: T[] = [];
  const regular: T[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    if (isBoosted(item.id)) boosted.push(item);
    else regular.push(item);
  }
  return [...boosted, ...regular];
}
