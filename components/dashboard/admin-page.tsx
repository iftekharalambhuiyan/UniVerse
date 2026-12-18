"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Building2,
  Check,
  CheckCircle2,
  Download,
  Filter,
  Flag,
  FolderKanban,
  GraduationCap,
  Heart,
  LayoutGrid,
  Link2,
  MapPin,
  MessageSquare,
  Newspaper,
  PieChart,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import { allUniversities } from "@/components/landing/universities";
import { UniMark } from "@/components/landing/uni-mark";
import { placeOf } from "@/components/landing/uni-places";
import { AppFrame } from "@/components/dashboard/app-frame";
import {
  Chips,
  Empty,
  Meta,
  PageLoader,
  SearchBox,
  formatRelativeTime,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useMe } from "@/components/dashboard/use-me";
import { useStored } from "@/components/dashboard/local-store";
import {
  readDemoSpaces,
  writeDemoSpaces,
  isOfficialSpace,
  type Space,
} from "@/components/dashboard/spaces-store";
import { lostFoundAll, productsAll, students } from "@/components/dashboard/samples";
import { api, ApiFail } from "@/lib/api";
import { readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { fileAvatarUrl, photoOf } from "@/lib/people";
import {
  INITIAL_AUDIT,
  INITIAL_MODERATION,
  INITIAL_VERIFICATIONS,
  type AuditEntry,
  type IdVerification,
  type ModerationItem,
} from "@/lib/data/platform-data";
import { canonicalDept, deptName } from "@/components/auth/departments";
import { genderOfName } from "@/lib/data/gender";

type AdminTab = "overview" | "students" | "moderation" | "audit" | "verifications" | "content" | "spaces" | "users";

type AdminUser = {
  id: string;
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  avatar: string;
  gender: string;
  skills: string[];
  interests: string[];
  district: string;
  suspended: boolean;
  verified?: boolean;
  isAdmin?: boolean;
  isStaff?: boolean;
};

type AdminUserStats = {
  totalAccounts: number;
  activeAccounts: number;
  suspendedAccounts: number;
  staffAccounts: number;
  studentAccounts: number;
  verifiedStudents: number;
};

type AdminApiResponse = {
  currentAdmin?: { username: string; name: string };
  verifications: IdVerification[];
  moderation: ModerationItem[];
  audit: AuditEntry[];
  spaces: Space[];
  users: {
    username: string;
    name: string;
    university: string;
    department: string;
    year: string;
    verified?: boolean;
    avatarV: string | null;
    gender: string | null;
    skills?: string[] | null;
    interests?: string[] | null;
    hometown?: string | null;
    suspended: boolean;
    isAdmin?: boolean;
    isStaff?: boolean;
  }[];
  byKind: Record<string, number>;
  counts?: { posts: number; connections: number; messages: number; workspaces: number };
  userStats?: AdminUserStats;
};

const isStaffAccount = (u: { department?: string | null; year?: string | null; university?: string | null }) => {
  const dept = (u.department ?? "").trim().toLowerCase();
  const year = (u.year ?? "").trim().toLowerCase();
  const uni = (u.university ?? "").trim().toLowerCase();
  return dept === "administration" || year === "staff" || uni === "universe" || uni === "staff";
};

const VERIFY_FILTERS = ["Pending", "Approved", "Rejected", "All"] as const;
const USER_FILTERS = ["All", "Active", "Suspended"] as const;
const SPACE_FILTERS = ["All", "Official", "Regular"] as const;

const CONTENT_STATUS_FILTERS = ["All", "Flagged", "Approved"] as const;
const CONTENT_MODULES = [
  "All",
  "Feed",
  "Marketplace",
  "Accommodation",
  "Lost & Found",
  "Job Board",
] as const;

const ADMIN_TABS: readonly AdminTab[] = [
  "overview",
  "students",
  "moderation",
  "audit",
  "verifications",
  "content",
  "spaces",
  "users",
];

type VerifyFilter = (typeof VERIFY_FILTERS)[number];
type UserFilter = (typeof USER_FILTERS)[number];
type SpaceFilter = (typeof SPACE_FILTERS)[number];
type ContentStatusFilter = (typeof CONTENT_STATUS_FILTERS)[number];
type ContentModuleFilter = (typeof CONTENT_MODULES)[number];

type AdminRouteState = {
  tab: AdminTab;
  verifyFilter: VerifyFilter;
  contentStatus: ContentStatusFilter;
  contentModule: ContentModuleFilter;
  spaceFilter: SpaceFilter;
  userFilter: UserFilter;
};

const MODULE_SLUG: Record<ContentModuleFilter, string> = {
  All: "all",
  Feed: "feed",
  Marketplace: "marketplace",
  Accommodation: "accommodation",
  "Lost & Found": "lost-found",
  "Job Board": "job-board",
};

const pickOne = <T extends string>(raw: string | null, options: readonly T[], fallback: T): T => {
  if (!raw) return fallback;
  const norm = raw.trim().toLowerCase();
  return options.find((o) => o.toLowerCase() === norm) ?? fallback;
};

const pickModule = (raw: string | null): ContentModuleFilter => {
  if (!raw) return "All";
  const norm = raw.trim().toLowerCase();
  const entry = (Object.entries(MODULE_SLUG) as [ContentModuleFilter, string][]).find(
    ([label, slug]) => slug === norm || label.toLowerCase() === norm,
  );
  return entry ? entry[0] : "All";
};

function parseAdminUrl(search: string): AdminRouteState {
  const sp = new URLSearchParams(search);
  const tab = pickOne(sp.get("tab"), ADMIN_TABS, "overview");
  const status = sp.get("status");
  return {
    tab,
    verifyFilter: tab === "verifications" ? pickOne(status, VERIFY_FILTERS, "Pending") : "Pending",
    contentStatus: tab === "content" ? pickOne(status, CONTENT_STATUS_FILTERS, "All") : "All",
    contentModule: tab === "content" ? pickModule(sp.get("module")) : "All",
    spaceFilter: tab === "spaces" ? pickOne(status, SPACE_FILTERS, "All") : "All",
    userFilter: tab === "users" ? pickOne(status, USER_FILTERS, "All") : "All",
  };
}

function buildAdminUrl(state: AdminRouteState): string {
  const sp = new URLSearchParams();
  if (state.tab !== "overview") sp.set("tab", state.tab);
  if (state.tab === "verifications") {
    sp.set("status", state.verifyFilter.toLowerCase());
  } else if (state.tab === "content") {
    if (state.contentStatus !== "All") sp.set("status", state.contentStatus.toLowerCase());
    if (state.contentModule !== "All") sp.set("module", MODULE_SLUG[state.contentModule]);
  } else if (state.tab === "spaces" && state.spaceFilter !== "All") {
    sp.set("status", state.spaceFilter.toLowerCase());
  } else if (state.tab === "users" && state.userFilter !== "All") {
    sp.set("status", state.userFilter.toLowerCase());
  }
  const qs = sp.toString();
  return qs ? `/admin?${qs}` : "/admin";
}

const ADMIN_NAMES: Record<AdminTab, string> = {
  overview: "Overview",
  students: "Student Insights",
  moderation: "Moderation Insights",
  audit: "Audit Log",
  verifications: "ID Verifications",
  content: "Content Queue",
  spaces: "Spaces Governance",
  users: "Users & Access",
};

type DetailRow = { key: string; title: string; sub: string; keywords?: string; avatar?: string; logo?: string; facets?: Record<string, string> };

/** Pop-up list behind an Overview box, with search */
function DetailDialog({ title, rows, onClose }: { title: string; rows: DetailRow[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<Record<string, string>>({});
  const facetNames = [...new Set(rows.flatMap((r) => Object.keys(r.facets ?? {})))];
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      (!needle || `${r.title} ${r.sub} ${r.keywords ?? ""}`.toLowerCase().includes(needle)) &&
      facetNames.every((f) => !pick[f] || r.facets?.[f] === pick[f]),
  );
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={560}>
      <DialogHeader title={`${title} · ${shown.length}${shown.length === rows.length ? "" : ` of ${rows.length}`}`} onOpenChange={(o) => !o && onClose()} />
      <div className="flex flex-col gap-3 pt-4">
        <SearchBox label={`Search ${title.toLowerCase()}`} placeholder="Search…" value={q} onChange={setQ} />
        {facetNames.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {facetNames.map((f) => (
              <select
                key={f}
                aria-label={`Filter by ${f.toLowerCase()}`}
                value={pick[f] ?? ""}
                onChange={(e) => setPick((p) => ({ ...p, [f]: e.target.value }))}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] text-primary"
              >
                <option value="" className="bg-surface text-primary">{`All ${f.toLowerCase()}s`.replace("citys", "cities")}</option>
                {[...new Set(rows.map((r) => r.facets?.[f]).filter((x): x is string => !!x))].sort().map((o) => (
                  <option key={o} value={o} className="bg-surface text-primary">{o}</option>
                ))}
              </select>
            ))}
          </div>
        )}
        <div className="slim-scroll flex max-h-[calc(55vh/var(--ui-zoom,1))] flex-col divide-y divide-border overflow-y-auto overscroll-contain">
          {shown.length === 0 ? (
            <Text type="supporting" color="secondary">
              {q.trim() ? `Nothing matches "${q.trim()}".` : "No items match the selected filters."}
            </Text>
          ) : (
            shown.map((r) => (
              <div key={r.key} className="flex items-center gap-3 py-2.5">
                {r.logo && <UniMark short={r.logo} className="size-10 shrink-0 rounded-full p-1" />}
                {r.avatar !== undefined && <Avatar name={r.title} src={r.avatar || undefined} size="md" />}
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-primary">{r.title}</div>
                  <Meta>{r.sub}</Meta>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
}

const exactTimestamp = (iso?: string, fallback = "") => {
  if (!iso) return fallback;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? fallback
    : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
};

type ConfirmAction = {
  title: string;
  body: string;
  confirmLabel: string;
  variant?: "primary" | "destructive";
  run: () => Promise<void>;
};

const ADMIN_TITLES: Record<AdminTab, string> = {
  overview: "Platform health at a glance.",
  students: "Who is on the platform.",
  moderation: "ID reviews and flagged content.",
  audit: "Every admin action, newest first.",
  verifications: "Review student ID submissions.",
  content: "Moderate flagged posts and listings.",
  spaces: "Official and regular spaces.",
  users: "Accounts and access.",
};

/** A fixed-height dashboard card: title row, then content that fills the rest */
function Panel({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card padding={5} width="100%" className="h-full min-h-0">
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span className="text-[15px] font-semibold text-primary">{title}</span>
          {aside}
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </Card>
  );
}

type Slice = { label: string; value: number; color: string };

/** Ring chart from plain SVG strokes; slices share one 100-unit circumference */
function Donut({ slices, centre, caption, stacked }: { slices: Slice[]; centre: string; caption: string; stacked?: boolean }) {
  const total = slices.reduce((n, x) => n + x.value, 0);
  let acc = 0;
  return (
    <div className="flex h-full flex-wrap items-center justify-center gap-4 py-1">
      <div className={`relative shrink-0 ${stacked ? "size-32" : "size-32"}`}>
        <svg viewBox="0 0 36 36" className="size-full -rotate-90" role="img" aria-label={caption}>
          <circle cx="18" cy="18" r="15.915" fill="none" stroke="currentColor" strokeWidth="4" className="text-border/60" />
          {total > 0 &&
            slices.map((x) => {
              const len = (x.value / total) * 100;
              const el = (
                <circle
                  key={x.label}
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke={x.color}
                  strokeWidth="4"
                  strokeDasharray={`${len} ${100 - len}`}
                  strokeDashoffset={-acc}
                />
              );
              acc += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[22px] font-semibold leading-none text-primary">{centre}</div>
            <div className="mt-1 text-[11px] text-secondary">{caption}</div>
          </div>
        </div>
      </div>
      <div className="flex min-w-32 flex-1 flex-col gap-1.5">
        {slices.map((x) => (
          <div key={x.label} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-secondary">
              <span className="size-2.5 rounded-full" style={{ background: x.color }} />
              {x.label}
            </span>
            <span className="font-medium text-primary">{x.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function BarList({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <VStack gap={2}>
      {rows.map(([label, n]) => (
        <div key={label} className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-3 text-[13px]">
            <span title={label} className="min-w-0 flex-1 break-words font-medium leading-snug text-primary">{label}</span>
            <span className="shrink-0 tabular-nums text-secondary">{n}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-wash">
            <div className="h-full rounded-full bg-accent-bg" style={{ width: `${Math.round((n / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </VStack>
  );
}

/** Half-ring gauge for a 0-100 value */
function Gauge({ pct, small, emptyLabel }: { pct: number; small?: boolean; emptyLabel?: string }) {
  if (small) {
    if (emptyLabel) {
      return <span className="text-[15px] font-semibold leading-none text-secondary">{emptyLabel}</span>;
    }
    return (
      <div className="flex items-center gap-2">
        <span className="text-[20px] font-semibold leading-none text-primary">{pct}%</span>
        <svg viewBox="0 0 36 20" className="h-4 w-7 shrink-0" role="img" aria-label={`${pct}%`}>
          <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-border/60" />
          <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
        </svg>
      </div>
    );
  }
  return (
    <div className="relative h-14 w-24 shrink-0 overflow-hidden">
      <svg viewBox="0 0 36 20" className="w-full" role="img" aria-label={`${pct}%`}>
        <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-border/60" />
        <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <span className="absolute inset-x-0 bottom-0 text-center text-[18px] font-semibold leading-none text-primary">{pct}%</span>
    </div>
  );
}

/** One segmented horizontal bar with a legend */
function StackBar({ title, slices }: { title: string; slices: Slice[] }) {
  const total = slices.reduce((n, x) => n + x.value, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-primary">{title}</span>
        <Meta>{total} total</Meta>
      </div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-wash">
        {slices.map((x) => (
          <div key={x.label} title={`${x.label}: ${x.value}`} style={{ width: `${total ? (x.value / total) * 100 : 0}%`, background: x.color }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {slices.map((x) => (
          <span key={x.label} className="flex items-center gap-1.5 text-[12px] text-secondary">
            <span className="size-2 rounded-full" style={{ background: x.color }} />
            {x.label} <span className="font-medium text-primary">{x.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Vertical column chart */
function Columns({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <div className="flex h-full min-h-44 items-end gap-2 sm:gap-3">
      {rows.map(([label, n]) => (
        <div key={label} title={`${label}: ${n}`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[12px] font-medium tabular-nums text-primary">{n}</span>
          <div className="flex h-32 w-full items-end">
            {n === 0 ? (
              <div className="h-0.5 w-full rounded-full bg-border/70" />
            ) : (
              <div
                className="w-full rounded-t-lg bg-accent-bg transition-[height]"
                style={{ height: `${Math.max(4, Math.round((n / max) * 100))}%` }}
              />
            )}
          </div>
          <span className="w-full break-words text-center text-[11px] leading-tight text-secondary">
            {label.replace(" year", "")}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Numbered ranking with a share-of-top pill */
function Ranked({ rows, of }: { rows: [string, number][]; of: number }) {
  const total = of || 1;
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <ol className="flex flex-col divide-y divide-border">
      {rows.map(([label, n], i) => (
        <li key={label} className="flex items-center gap-3 py-2 text-[13px] first:pt-0 last:pb-0">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-wash text-[11px] font-semibold text-secondary">{i + 1}</span>
          <span title={label} className="min-w-0 flex-1 break-words font-medium leading-snug text-primary">{label}</span>
          <span className="shrink-0 tabular-nums text-secondary">{n}</span>
          <Badge label={`${Math.round((n / total) * 100)}%`} />
        </li>
      ))}
    </ol>
  );
}

/** Tapering funnel: each step's width is its share of the first step */
function Funnel({ steps }: { steps: [string, number][] }) {
  const top = Math.max(1, steps[0]?.[1] ?? 1);
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      {steps.map(([label, n], i) => (
        <div
          key={label}
          className="flex h-9 min-w-36 items-center justify-between gap-2 rounded-lg px-3 text-[13px] text-white"
          style={{ width: `${Math.max(36, (n / top) * 100)}%`, background: ["#3b82f6", "#6366f1", "#10b981"][i % 3] }}
        >
          <span className="font-medium">{label}</span>
          <span className="font-semibold tabular-nums">{n}</span>
        </div>
      ))}
    </div>
  );
}

/** 10 x 5 waffle: each square is a slice of the queue, coloured per module */
const WAFFLE = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4"];
function Waffle({ rows }: { rows: [string, number][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  if (total === 0) return <Meta>Nothing in the queue.</Meta>;
  const cells = rows.flatMap(([, n], i) => Array.from({ length: Math.max(1, Math.round((n / total) * 50)) }, () => i)).slice(0, 50);
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="grid grid-cols-10 gap-1">
        {cells.map((c, i) => (
          <span key={i} className="size-3.5 rounded-[4px]" style={{ background: WAFFLE[c % WAFFLE.length] }} />
        ))}
      </div>
      <div className="flex min-w-32 flex-1 flex-col gap-1.5">
        {rows.map(([label, n], i) => (
          <span key={label} className="flex items-center justify-between gap-3 text-[13px] text-secondary">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-[3px]" style={{ background: WAFFLE[i % WAFFLE.length] }} />
              {label}
            </span>
            <span className="font-medium text-primary">{n}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

const tally = (xs: string[], top = 6): [string, number][] => {
  const m = new Map<string, number>();
  for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, top);
};

export function AdminPage() {
  const showToast = useToast();
  const me = useMe();
  const initialRoute = useMemo<AdminRouteState>(
    () => (typeof window === "undefined" ? parseAdminUrl("") : parseAdminUrl(window.location.search)),
    [],
  );
  const [tab, setTab] = useState<AdminTab>(initialRoute.tab);
  const [detail, setDetail] = useState<string | null>(null);
  useEffect(() => {
    document.title = `${ADMIN_NAMES[tab]} · Admin · UniVerse BD`;
  }, [tab]);
  const [verifications, setVerifications] = useStored<IdVerification[]>(
    "admin-verifications-v1",
    INITIAL_VERIFICATIONS,
  );
  const [modItems, setModItems] = useStored<ModerationItem[]>(
    "admin-moderation-v1",
    INITIAL_MODERATION,
  );
  const [suspended, setSuspended] = useStored<string[]>("admin-suspended-v1", []);
  const [audit, setAudit] = useStored<AuditEntry[]>("admin-audit-v1", INITIAL_AUDIT);
  const [spaces, setSpaces] = useState<Space[]>(() => readDemoSpaces());
  const cachedAdmin = isDemo ? null : readCache<AdminApiResponse>("admin");
  const [apiUsers, setApiUsers] = useState<AdminUser[] | null>(() =>
    cachedAdmin
      ? cachedAdmin.users.map((u) => ({
          id: u.username,
          username: u.username,
          name: u.name,
          university: u.university,
          department: u.department,
          year: u.year,
          avatar: fileAvatarUrl(u.username, u.avatarV) ?? photoOf(u.name) ?? "",
          gender: u.gender ?? "",
          skills: u.skills ?? [],
          interests: u.interests ?? [],
          district: u.hometown ?? "",
          suspended: u.suspended,
          verified: u.verified,
          isAdmin: u.isAdmin,
          isStaff: u.isStaff ?? isStaffAccount(u),
        }))
      : null,
  );
  const [byKind, setByKind] = useState<Record<string, number>>(() => cachedAdmin?.byKind ?? {});
  const [activity, setActivity] = useState<AdminApiResponse["counts"]>(() => cachedAdmin?.counts);
  const [userStats, setUserStats] = useState<AdminUserStats | undefined>(() => cachedAdmin?.userStats);
  const [contentStatus, setContentStatus] = useState<ContentStatusFilter>(initialRoute.contentStatus);
  const [contentModule, setContentModule] = useState<ContentModuleFilter>(initialRoute.contentModule);
  const [contentQ, setContentQ] = useState("");
  const [userQ, setUserQ] = useState("");
  const [spaceQ, setSpaceQ] = useState("");
  const [auditQ, setAuditQ] = useState("");
  const [verifyFilter, setVerifyFilter] = useState<VerifyFilter>(initialRoute.verifyFilter);
  const [verifyQ, setVerifyQ] = useState("");
  const [userFilter, setUserFilter] = useState<UserFilter>(initialRoute.userFilter);
  const [spaceFilter, setSpaceFilter] = useState<SpaceFilter>(initialRoute.spaceFilter);
  const [accessState, setAccessState] = useState<"checking" | "allowed" | "denied">(() =>
    isDemo ? "allowed" : "checking",
  );
  const [accessError, setAccessError] = useState<{ status: number; message: string } | null>(null);
  const [currentAdmin, setCurrentAdmin] = useState<{ username: string; name: string } | undefined>(
    () => cachedAdmin?.currentAdmin,
  );
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const loadAdmin = useCallback(async () => {
    if (isDemo) return;
    try {
      const d = await api<AdminApiResponse>("/admin");
      writeCache("admin", d);
      setAccessError(null);
      setAccessState("allowed");
      if (d.currentAdmin) setCurrentAdmin(d.currentAdmin);
      setVerifications(d.verifications);
      setModItems(d.moderation);
      setAudit(d.audit);
      setSpaces(d.spaces);
      setByKind(d.byKind);
      setActivity(d.counts);
      setUserStats(d.userStats);
      setApiUsers(
        d.users.map((u) => ({
          id: u.username,
          username: u.username,
          name: u.name,
          university: u.university,
          department: u.department,
          year: u.year,
          avatar: fileAvatarUrl(u.username, u.avatarV) ?? photoOf(u.name) ?? "",
          gender: u.gender ?? "",
          skills: u.skills ?? [],
          interests: u.interests ?? [],
          district: u.hometown ?? "",
          suspended: u.suspended,
          verified: u.verified,
          isAdmin: u.isAdmin,
          isStaff: u.isStaff ?? isStaffAccount(u),
        })),
      );
      setSuspended(d.users.filter((u) => u.suspended).map((u) => u.username));
    } catch (err: unknown) {
      if (err instanceof ApiFail && (err.status === 401 || err.status === 403)) {
        try {
          sessionStorage.removeItem("universe:swr:v1:admin");
        } catch {}
        setApiUsers(null);
        setAccessError({
          status: err.status,
          message:
            err.status === 401
              ? "Please sign in with an authorized administrator account to access the Admin Panel."
              : "Access restricted. Your account does not have administrator permissions to view this page.",
        });
        setAccessState("denied");
        return;
      }
      setAccessError({
        status: err instanceof ApiFail ? err.status : 500,
        message:
          err instanceof Error && err.message
            ? err.message
            : "Could not verify administrator permissions. Please try again.",
      });
      setAccessState("denied");
    }
  }, [setVerifications, setModItems, setAudit, setSuspended]);

  useEffect(() => {
    if (!isDemo) void loadAdmin();
  }, [loadAdmin]);

  const currentRouteState = useCallback(
    (overrides: Partial<AdminRouteState> = {}): AdminRouteState => ({
      tab,
      verifyFilter,
      contentStatus,
      contentModule,
      spaceFilter,
      userFilter,
      ...overrides,
    }),
    [tab, verifyFilter, contentStatus, contentModule, spaceFilter, userFilter],
  );

  const pushRoute = useCallback((next: AdminRouteState) => {
    if (typeof window === "undefined") return;
    const url = buildAdminUrl(next);
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState(null, "", url);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseAdminUrl(window.location.search);
      setTab(parsed.tab);
      if (parsed.tab === "verifications") setVerifyFilter(parsed.verifyFilter);
      if (parsed.tab === "content") {
        setContentStatus(parsed.contentStatus);
        setContentModule(parsed.contentModule);
      }
      if (parsed.tab === "spaces") setSpaceFilter(parsed.spaceFilter);
      if (parsed.tab === "users") setUserFilter(parsed.userFilter);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigateTab = useCallback(
    (nextTab: AdminTab) => {
      setTab(nextTab);
      pushRoute(currentRouteState({ tab: nextTab }));
    },
    [currentRouteState, pushRoute],
  );

  const openShortcut = useCallback(
    (
      nextTab: AdminTab,
      opts: Partial<Omit<AdminRouteState, "tab">> & { clearSearch?: boolean } = {},
    ) => {
      setTab(nextTab);
      if (opts.verifyFilter !== undefined) setVerifyFilter(opts.verifyFilter);
      if (opts.contentStatus !== undefined) setContentStatus(opts.contentStatus);
      if (opts.contentModule !== undefined) setContentModule(opts.contentModule);
      if (opts.spaceFilter !== undefined) setSpaceFilter(opts.spaceFilter);
      if (opts.userFilter !== undefined) setUserFilter(opts.userFilter);
      if (opts.clearSearch !== false) {
        if (nextTab === "verifications") setVerifyQ("");
        if (nextTab === "content") setContentQ("");
        if (nextTab === "spaces") setSpaceQ("");
        if (nextTab === "users") setUserQ("");
        if (nextTab === "audit") setAuditQ("");
      }
      pushRoute(currentRouteState({ tab: nextTab, ...opts }));
    },
    [currentRouteState, pushRoute],
  );

  const adminUsers: AdminUser[] = useMemo(
    () =>
      isDemo
        ? students.map((s) => ({
            id: s.id,
            username: s.username,
            name: s.name,
            university: s.university,
            department: s.department,
            year: s.year,
            avatar: s.avatar,
            gender: genderOfName(s.name),
            skills: s.skills ?? [],
            interests: [],
            district: "",
            suspended: suspended.includes(s.username),
            verified: true,
            isStaff: isStaffAccount(s),
          }))
        : (apiUsers ?? []),
    [apiUsers, suspended],
  );

  const studentUsers = useMemo(() => adminUsers.filter((u) => !u.isStaff), [adminUsers]);
  const verifiedStudents = useMemo(
    () => studentUsers.filter((u) => u.verified !== false && !suspended.includes(u.username)),
    [studentUsers, suspended],
  );
  const verifiedStudentTotal = isDemo
    ? verifiedStudents.length
    : (userStats?.verifiedStudents ?? verifiedStudents.length);

  const activeAdminUsername = currentAdmin?.username ?? me?.username;
  const activeAdminName = currentAdmin?.name ?? me?.name ?? "Admin";

  const logAction = (action: string, target: string) => {
    setAudit((prev) => [
      { id: `aud-${Date.now()}`, actor: activeAdminName, action, target, time: "Just now", createdAt: new Date().toISOString() },
      ...prev.slice(0, 49),
    ]);
  };

  const pendingVerifications = verifications.filter((v) => v.status === "pending");
  const flaggedItems = modItems.filter((m) => m.flagged && m.status === "active");
  const officialSpaces = spaces.filter(isOfficialSpace);
  const regularSpaces = spaces.filter((s) => !isOfficialSpace(s));
  const queueTotal = pendingVerifications.length + flaggedItems.length;

  const countBy = (list: AdminUser[], keyOf: (u: AdminUser) => string) => {
    const m = new Map<string, number>();
    for (const u of list) m.set(keyOf(u), (m.get(keyOf(u)) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const detailRows = (kind: string): DetailRow[] => {
    switch (kind) {
      case "Verified students":
        return verifiedStudents.map((u) => ({ key: u.id, title: u.name, avatar: u.avatar, sub: `${u.university} · ${deptName(canonicalDept(u.department))} · ${u.year}` }));
      case "Active spaces":
        return spaces.map((s) => ({ key: s.id, title: s.name, sub: `${isOfficialSpace(s) ? "Official" : "Regular"} · ${s.members} follower${s.members === 1 ? "" : "s"}` }));
      case "Campus listings":
        return modItems.map((m) => ({ key: m.id, title: m.title, sub: `${m.module} · ${m.author} · ${m.university}` }));
      case "Moderation queue":
        return [
          ...pendingVerifications.map((v) => ({ key: v.id, title: v.name, sub: `ID verification · ${v.university}` })),
          ...flaggedItems.map((m) => ({ key: m.id, title: m.title, sub: `Flagged ${m.module} · ${m.reason}` })),
        ];
      case "Universities":
        return countBy(studentUsers, (u) => u.university).map(([n, c]) => {
          const info = allUniversities.find((x) => x.short === n);
          const place = placeOf(n);
          return {
            key: n,
            logo: n,
            title: info?.name ?? n,
            sub: `${n} · ${place ? `${place.district}, ${place.division}` : "Location unknown"} · ${c} student${c === 1 ? "" : "s"}`,
            facets: { Type: info?.kind ?? "Other", Division: place?.division ?? "Unknown", District: place?.district ?? "Unknown" },
          };
        });
      case "Departments":
        return countBy(studentUsers, (u) => canonicalDept(u.department)).map(([canon, c]) => {
          const abbr = canon.match(/\(([^)]+)\)/)?.[1];
          return {
            key: canon,
            title: deptName(canon),
            sub: `${abbr ? `${abbr} · ` : ""}${c} student${c === 1 ? "" : "s"}`,
            keywords: canon,
          };
        });
      default:
        return [];
    }
  };
  const openable = new Set(["Verified students", "Active spaces", "Campus listings", "Moderation queue", "Universities", "Departments"]);

  const uniStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of studentUsers) {
      counts.set(s.university, (counts.get(s.university) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([uni, count]) => ({ uni, count }))
      .sort((a, b) => b.count - a.count);
  }, [studentUsers]);

  const yearStats = useMemo(() => {
    const baseOrder = ["1st year", "2nd year", "3rd year", "4th year", "Master's", "Alumni"];
    const counts = new Map<string, number>(baseOrder.map((y) => [y, 0]));
    for (const u of studentUsers) {
      const y = (u.year ?? "").trim() || "Unknown";
      counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => {
      const ia = baseOrder.indexOf(a[0]);
      const ib = baseOrder.indexOf(b[0]);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      if (a[0] === "Unknown") return 1;
      if (b[0] === "Unknown") return -1;
      return a[0].localeCompare(b[0]);
    });
  }, [studentUsers]);
  const deptStats = useMemo(() => tally(studentUsers.map((u) => deptName(canonicalDept(u.department))), 5), [studentUsers]);
  const skillStats = useMemo(() => tally(studentUsers.flatMap((u) => u.skills), 5), [studentUsers]);
  const interestStats = useMemo(() => tally(studentUsers.flatMap((u) => u.interests), 5), [studentUsers]);
  const districtStats = useMemo(() => tally(studentUsers.map((u) => u.district), 5), [studentUsers]);
  const withDistrictCount = useMemo(() => studentUsers.filter((u) => u.district.trim()).length, [studentUsers]);
  const genderStats = useMemo(() => {
    const n = (g: string) => studentUsers.filter((u) => u.gender === g).length;
    const known = n("Male") + n("Female") + n("Other") + n("Prefer not to say");
    return [
      { label: "Male", value: n("Male"), color: "#3b82f6" },
      { label: "Female", value: n("Female"), color: "#ec4899" },
      { label: "Other", value: n("Other"), color: "#8b5cf6" },
      { label: "Prefer not to say", value: n("Prefer not to say"), color: "#94a3b8" },
      { label: "Not provided", value: studentUsers.length - known, color: "#475569" },
    ].filter((x) => x.value > 0);
  }, [studentUsers]);
  const decided = verifications.filter((v) => v.status !== "pending").length;
  const approvedN = verifications.filter((v) => v.status === "approved").length;
  const avgFollowers = spaces.length ? Math.round(spaces.reduce((n, x) => n + (x.members ?? 0), 0) / spaces.length) : 0;


  const runMutation = async (
    key: string,
    payload: Record<string, unknown>,
    onDemo: () => void,
    successMsg: string,
  ): Promise<boolean> => {
    if (busyKey !== null) return false;
    setBusyKey(key);
    try {
      if (isDemo) {
        onDemo();
      } else {
        await api("/admin", { method: "POST", body: payload });
        await loadAdmin();
      }
      showToast({ body: successMsg });
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message || "Action failed. Please try again." });
      return false;
    } finally {
      setBusyKey(null);
    }
  };

  const reviewVerification = (v: IdVerification, status: "approved" | "rejected") => {
    void runMutation(
      `verify:${v.id}`,
      { action: "verify", id: v.id, decision: status },
      () => {
        setVerifications((prev) => prev.map((x) => (x.id === v.id ? { ...x, status } : x)));
        logAction(
          status === "approved" ? "Approved ID verification" : "Rejected ID verification",
          `${v.name} (${v.university})`,
        );
      },
      `${v.name} ${status === "approved" ? "approved and verified" : "rejected"}.`,
    );
  };

  const moderateItem = (item: ModerationItem, status: "approved" | "removed") => {
    void runMutation(
      `mod:${item.id}`,
      { action: "moderate", id: item.id, decision: status },
      () => {
        setModItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status, flagged: false } : x)));
        logAction(status === "approved" ? "Cleared flagged content" : `Removed ${item.module} item`, item.title);
      },
      status === "approved" ? "Marked safe and cleared." : "Removed from platform.",
    );
  };

  const toggleSpaceOfficial = (s: Space) => {
    const nextOfficial = !isOfficialSpace(s);
    setConfirmAction({
      title: nextOfficial ? `Verify ${s.name} as Official?` : `Move ${s.name} to Regular?`,
      body: nextOfficial
        ? "This adds the Official badge and restricts posting to space moderators."
        : "This removes the Official badge from the space.",
      confirmLabel: nextOfficial ? "Verify Official" : "Set Regular",
      variant: "primary",
      run: async () => {
        const ok = await runMutation(
          `space:${s.id}`,
          { action: "toggle_space_official", id: s.id },
          () => {
            const next = spaces.map((x) =>
              x.id === s.id
                ? { ...x, official: nextOfficial, authority: nextOfficial ? (x.authority ?? "Club") : undefined }
                : x,
            );
            setSpaces(next);
            writeDemoSpaces(next);
            logAction(nextOfficial ? "Marked space as Official" : "Moved space to Regular", s.name);
          },
          `${s.name} is now ${nextOfficial ? "an Official Space" : "a Regular Space"}.`,
        );
        if (ok) setConfirmAction(null);
      },
    });
  };

  const deleteSpace = (s: Space) => {
    setConfirmAction({
      title: `Delete ${s.name}?`,
      body: "This permanently removes the space and its posts.",
      confirmLabel: "Delete space",
      variant: "destructive",
      run: async () => {
        const ok = await runMutation(
          `space:${s.id}`,
          { action: "delete_space", id: s.id },
          () => {
            const next = spaces.filter((x) => x.id !== s.id);
            setSpaces(next);
            writeDemoSpaces(next);
            logAction("Deleted space", s.name);
          },
          `Removed ${s.name}.`,
        );
        if (ok) setConfirmAction(null);
      },
    });
  };

  const toggleSuspend = (s: AdminUser) => {
    const isSelf = Boolean(activeAdminUsername && s.username.toLowerCase() === activeAdminUsername.toLowerCase());
    if (s.isAdmin || isSelf) {
      showToast({
        body: isSelf
          ? "You cannot suspend your own administrator account."
          : "Administrator accounts cannot be suspended.",
      });
      return;
    }
    const isSusp = suspended.includes(s.username);
    setConfirmAction({
      title: isSusp ? `Reinstate ${s.name}?` : `Suspend ${s.name}?`,
      body: isSusp
        ? `@${s.username} will regain access to UniVerse.`
        : `@${s.username} will be signed out and blocked from posting until reinstated.`,
      confirmLabel: isSusp ? "Reinstate" : "Suspend",
      variant: isSusp ? "primary" : "destructive",
      run: async () => {
        const ok = await runMutation(
          `suspend:${s.username}`,
          { action: "toggle_suspend", username: s.username },
          () => {
            setSuspended((prev) =>
              isSusp ? prev.filter((u) => u !== s.username) : [...prev, s.username],
            );
            logAction(isSusp ? "Reinstated user" : "Suspended user", `${s.name} (@${s.username})`);
          },
          isSusp ? `${s.name} reinstated.` : `${s.name} suspended.`,
        );
        if (ok) setConfirmAction(null);
      },
    });
  };

  const activeModItems = modItems.filter((m) => m.status !== "removed");
  const matchContentStatus = (m: ModerationItem, st: ContentStatusFilter) =>
    st === "All" || (st === "Flagged" ? m.flagged && m.status === "active" : m.status === "approved");

  const filteredModeration = activeModItems.filter((m) => {
    if (!matchContentStatus(m, contentStatus)) return false;
    if (contentModule !== "All" && m.module !== contentModule) return false;
    const needle = contentQ.trim().toLowerCase();
    return (
      !needle ||
      `${m.title} ${m.author} ${m.university} ${m.reason}`.toLowerCase().includes(needle)
    );
  });

  const contentModuleCounts = Object.fromEntries(
    CONTENT_MODULES.map((mod) => [
      mod,
      activeModItems.filter(
        (m) => matchContentStatus(m, contentStatus) && (mod === "All" || m.module === mod),
      ).length,
    ]),
  ) as Record<ContentModuleFilter, number>;

  const filteredVerifications = verifications.filter((v) => {
    if (verifyFilter !== "All" && v.status !== verifyFilter.toLowerCase()) return false;
    const needle = verifyQ.trim().toLowerCase();
    return (
      !needle ||
      `${v.name} ${v.username} ${v.university} ${v.studentIdNo}`.toLowerCase().includes(needle)
    );
  });
  const verifyCount = (st: string) => verifications.filter((v) => v.status === st).length;
  const suspendedCount = isDemo
    ? adminUsers.filter((u) => suspended.includes(u.username)).length
    : (userStats?.suspendedAccounts ?? adminUsers.filter((u) => suspended.includes(u.username)).length);
  const totalAccountsCount = isDemo ? adminUsers.length : (userStats?.totalAccounts ?? adminUsers.length);
  const activeAccountsCount = isDemo ? totalAccountsCount - suspendedCount : (userStats?.activeAccounts ?? totalAccountsCount - suspendedCount);

  const moduleStats = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of flaggedItems) m.set(i.module, (m.get(i.module) ?? 0) + 1);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [flaggedItems]);
  const clearedModCount = modItems.filter((m) => m.status === "approved").length;
  const removedModCount = modItems.filter((m) => m.status === "removed").length;

  const sortedAudit = useMemo(() => {
    return [...audit].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : NaN;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : NaN;
      if (!Number.isNaN(ta) && !Number.isNaN(tb)) return tb - ta;
      if (!Number.isNaN(tb)) return 1;
      if (!Number.isNaN(ta)) return -1;
      return 0;
    });
  }, [audit]);

  const filteredAudit = sortedAudit.filter((a) => {
    const q = auditQ.trim().toLowerCase();
    return !q || `${a.action} ${a.target} ${a.actor}`.toLowerCase().includes(q);
  });

  const exportAudit = () => {
    const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
    const csv = [
      "Actor,Action,Target,Time,Exact Time",
      ...filteredAudit.map((a) =>
        [a.actor, a.action, a.target, formatRelativeTime(a.createdAt, a.time), exactTimestamp(a.createdAt, a.time)]
          .map(esc)
          .join(","),
      ),
    ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = auditQ.trim() ? "audit-log-filtered.csv" : "audit-log.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = adminUsers.filter((s) => {
    const isSusp = suspended.includes(s.username);
    if (userFilter === "Active" && isSusp) return false;
    if (userFilter === "Suspended" && !isSusp) return false;
    const needle = userQ.trim().toLowerCase();
    return (
      !needle ||
      `${s.name} ${s.username} ${s.university} ${deptName(s.department)}`
        .toLowerCase()
        .includes(needle)
    );
  });

  const filteredSpaces = spaces.filter((s) => {
    if (spaceFilter === "Official" && !isOfficialSpace(s)) return false;
    if (spaceFilter === "Regular" && isOfficialSpace(s)) return false;
    const needle = spaceQ.trim().toLowerCase();
    return (
      !needle ||
      `${s.name} ${s.description} ${s.university ?? ""}`.toLowerCase().includes(needle)
    );
  });

  // filteredAudit is computed above sortedAudit -> exportAudit
  // Each list shows only as many rows as fit the screen, so no tab scrolls
  const auditPages = usePaged(filteredAudit, 7, auditQ);
  const verifyPages = usePaged(filteredVerifications, 4, `${verifyFilter}|${verifyQ}`);
  const contentPages = usePaged(filteredModeration, 4, `${contentStatus}|${contentModule}|${contentQ}`);
  const spacePages = usePaged(filteredSpaces, 5, `${spaceFilter}|${spaceQ}`);
  const userPages = usePaged(filteredUsers, 6, `${userFilter}|${userQ}`);

  if (accessState === "checking") {
    return (
      <AppFrame selected="home" onSelect={() => {}}>
        <div className="flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 py-8 sm:px-6 lg:px-8">
          <PageLoader variant="grid" label="Verifying administrator access…" count={4} />
        </div>
      </AppFrame>
    );
  }

  if (accessState === "denied") {
    const isUnauth = accessError?.status === 401;
    return (
      <AppFrame selected="home" onSelect={() => {}}>
        <div className="flex min-h-[calc(100svh-6rem)] w-full flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <Card padding={6} className="w-full max-w-md text-center">
            <VStack gap={4} hAlign="center">
              <span
                aria-hidden
                className="grid size-14 place-items-center rounded-2xl bg-red-500/12 text-red-600 ring-1 ring-red-500/25 dark:text-red-400"
              >
                <ShieldAlert className="size-7" />
              </span>
              <VStack gap={1.5} hAlign="center">
                <Badge
                  label={
                    isUnauth
                      ? "401 · Sign in required"
                      : accessError?.status === 403
                        ? "403 · Admins only"
                        : "Access unavailable"
                  }
                  variant="red"
                />
                <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-primary">
                  Access Restricted
                </h1>
                <Text type="body" color="secondary">
                  {accessError?.message ??
                    "You do not have permission to access the Admin Panel."}
                </Text>
              </VStack>
              <HStack gap={2} wrap="wrap" hAlign="center" className="pt-1">
                <NextLink
                  href="/dashboard"
                  className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-4 text-[14px] font-medium text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Back to Dashboard
                </NextLink>
                {isUnauth && (
                  <NextLink
                    href="/auth/sign-in"
                    className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-[14px] font-medium text-primary transition hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    Sign in
                  </NextLink>
                )}
              </HStack>
            </VStack>
          </Card>
        </div>
      </AppFrame>
    );
  }

  return (
    <AppFrame
      mode="admin"
      selected={tab}
      onSelect={(id) => navigateTab(id as AdminTab)}
      adminBadges={{
        verifications: pendingVerifications.length,
        content: flaggedItems.length,
      }}
    >
      <div className="flex min-h-full w-full max-w-[1440px] flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <header className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <VStack gap={0.5}>
            <h1 className="flex items-center gap-2.5 text-[26px] font-semibold tracking-tight text-primary">
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400"
              >
                {tab === "overview" && <Activity className="size-5" />}
                {tab === "students" && <Users className="size-5" />}
                {tab === "moderation" && <ShieldAlert className="size-5" />}
                {tab === "audit" && <ShieldCheck className="size-5" />}
                {tab === "verifications" && <BadgeCheck className="size-5" />}
                {tab === "content" && <Flag className="size-5" />}
                {tab === "spaces" && <LayoutGrid className="size-5" />}
                {tab === "users" && <Users className="size-5" />}
              </span>
              <span>{ADMIN_NAMES[tab]}</span>
            </h1>
            <Text type="body" color="secondary">
              {ADMIN_TITLES[tab]}
            </Text>
          </VStack>
          <Badge
            label={queueTotal ? `${queueTotal} pending review` : "All queues clear"}
            variant={queueTotal ? "blue" : "green"}
          />
        </header>
        {detail && <DetailDialog key={detail} title={detail} rows={detailRows(detail)} onClose={() => setDetail(null)} />}
        {!isDemo && apiUsers === null ? (
          <PageLoader variant="grid" label="Loading admin console…" count={4} />
        ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
        {tab === "overview" && (
          <>
            <div className="grid shrink-0 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  ["Verified students", verifiedStudentTotal, `${pendingVerifications.length} ID reviews pending`, <Users key="i" className="size-4 text-blue-500" aria-hidden />],
                  ["Active spaces", spaces.length, `${officialSpaces.length} official · ${regularSpaces.length} regular`, <LayoutGrid key="i" className="size-4 text-emerald-500" aria-hidden />],
                  [
                    "Campus listings",
                    isDemo ? productsAll.length + lostFoundAll.length + 8 : (byKind.marketplace ?? 0) + (byKind["lost-found"] ?? 0) + (byKind.jobs ?? 0),
                    `${isDemo ? productsAll.length : (byKind.marketplace ?? 0)} market · ${isDemo ? lostFoundAll.length : (byKind["lost-found"] ?? 0)} lost & found · ${isDemo ? 8 : (byKind.jobs ?? 0)} jobs`,
                    <Activity key="i" className="size-4 text-violet-500" aria-hidden />,
                  ],
                  ["Moderation queue", queueTotal, `${pendingVerifications.length} ID reviews · ${flaggedItems.length} flagged content`, <ShieldAlert key="i" className="size-4 text-amber-500" aria-hidden />],
                ] as const
              ).map(([label, v, sub, icon]) => (
                <button key={label} type="button" onClick={() => setDetail(label)} className="group block h-full w-full cursor-pointer rounded-[var(--radius-card,1rem)] text-left transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent">
                <Card padding={4} width="100%" className="h-full">
                  <div className="flex h-full flex-col justify-between gap-1">
                    <HStack hAlign="between" vAlign="center">
                      <Text type="supporting" color="secondary">{label}</Text>
                      <span className="inline-flex items-center gap-1">
                        {icon}
                        <ArrowUpRight className="size-3.5 text-secondary/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" aria-hidden />
                      </span>
                    </HStack>
                    <span className="text-[26px] font-semibold leading-none tracking-tight text-primary">{v}</span>
                    <span title={sub} className="line-clamp-1 text-[13px] text-secondary">{sub}</span>
                  </div>
                </Card>
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <Panel title="Needs attention" aside={<AlertCircle className="size-4 text-amber-500" aria-hidden />}>
                <div className="flex flex-col gap-2.5">
                  {(
                    [
                      ["verifications", "ID verifications to review", pendingVerifications.length, <BadgeCheck key="i" className="size-4 shrink-0 text-blue-500" aria-hidden />, () => openShortcut("verifications", { verifyFilter: "Pending" })],
                      ["content", "Flagged items to moderate", flaggedItems.length, <Flag key="i" className="size-4 shrink-0 text-amber-500" aria-hidden />, () => openShortcut("content", { contentStatus: "Flagged", contentModule: "All" })],
                      ["users", "Suspended accounts", suspendedCount, <UserX key="i" className="size-4 shrink-0 text-red-500" aria-hidden />, () => openShortcut("users", { userFilter: "Suspended" })],
                    ] as const
                  ).map(([id, label, n, rowIcon, go]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={go}
                      className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3 text-left transition hover:border-accent-bg/40 hover:bg-wash"
                    >
                      <span className="flex items-center gap-2.5 text-[13px] text-secondary group-hover:text-primary">
                        {rowIcon}
                        {label}
                      </span>
                      <span className="flex items-center gap-1.5 text-[22px] font-semibold leading-none text-primary">
                        {n}
                        <ArrowUpRight className="size-3.5 text-secondary/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" aria-hidden />
                      </span>
                    </button>
                  ))}
                </div>
              </Panel>

              <Panel title="Platform composition" aside={<PieChart className="size-4 text-blue-500" aria-hidden />}>
                <div className="flex flex-col gap-4">
                  <StackBar
                    title="Accounts"
                    slices={[
                      { label: "Active", value: activeAccountsCount, color: "#10b981" },
                      { label: "Suspended", value: suspendedCount, color: "#ef4444" },
                    ]}
                  />
                  <StackBar
                    title="Spaces"
                    slices={[
                      { label: "Official", value: officialSpaces.length, color: "#3b82f6" },
                      { label: "Regular", value: regularSpaces.length, color: "#8b5cf6" },
                    ]}
                  />
                  <StackBar
                    title="Content queue"
                    slices={[
                      { label: "Flagged", value: flaggedItems.length, color: "#f59e0b" },
                      { label: "Cleared", value: modItems.filter((m) => m.status === "approved").length, color: "#10b981" },
                      { label: "Active", value: modItems.filter((m) => m.status === "active" && !m.flagged).length, color: "#3b82f6" },
                      { label: "Removed", value: modItems.filter((m) => m.status === "removed").length, color: "#ef4444" },
                    ]}
                  />
                </div>
              </Panel>

              <Panel
                title="Recent audit log"
                aside={
                  <HStack gap={2} vAlign="center">
                    <button
                      type="button"
                      onClick={() => navigateTab("audit")}
                      className="text-[12px] font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      View all
                    </button>
                    <ShieldCheck className="size-4 text-emerald-500" aria-hidden />
                  </HStack>
                }
              >
                <div className="flex flex-col divide-y divide-border">
                  {sortedAudit.slice(0, 5).map((a) => (
                    <div key={a.id} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-primary">{a.action}</div>
                        <Meta>{a.target}</Meta>
                      </div>
                      <span title={exactTimestamp(a.createdAt, a.time)} className="shrink-0 text-[13px] text-secondary">
                        {formatRelativeTime(a.createdAt, a.time)}
                      </span>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>

            <div className="grid shrink-0 grid-cols-2 items-stretch gap-3 sm:grid-cols-4 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
              {(
                [
                  ["Universities", uniStats.length, <Building2 key="i" className="size-3.5 text-blue-500" aria-hidden />],
                  ["Departments", new Set(adminUsers.map((u) => canonicalDept(u.department))).size, <GraduationCap key="i" className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden />],
                  ["Avg. followers", avgFollowers, <Users key="i" className="size-3.5 text-emerald-500" aria-hidden />],
                  ...(activity
                    ? ([
                        ["Feed posts", activity.posts, <Newspaper key="i" className="size-3.5 text-blue-500" aria-hidden />],
                        ["Connections", activity.connections, <Link2 key="i" className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden />],
                        ["Messages", activity.messages, <MessageSquare key="i" className="size-3.5 text-emerald-500" aria-hidden />],
                        ["Workspaces", activity.workspaces, <FolderKanban key="i" className="size-3.5 text-amber-500" aria-hidden />],
                      ] as const)
                    : []),
                ] as readonly (readonly [string, number, React.ReactNode])[]
              ).map(([label, n, icon]) => {
                const interactive = openable.has(label);
                const tile = (
                  <Card padding={3} width="100%" className="h-full" variant={interactive ? undefined : "muted"}>
                    <div className="flex h-full flex-col justify-between gap-1.5">
                      <HStack hAlign="between" vAlign="center" gap={2}>
                        <Meta>{label}</Meta>
                        <span className="inline-flex items-center gap-1">
                          {icon}
                          {interactive && (
                            <ArrowUpRight className="size-3 text-secondary/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" aria-hidden />
                          )}
                        </span>
                      </HStack>
                      <span className="text-[20px] font-semibold leading-none text-primary">{n}</span>
                    </div>
                  </Card>
                );
                return interactive ? (
                  <button key={label} type="button" onClick={() => setDetail(label)} className="group block h-full w-full cursor-pointer rounded-[var(--radius-card,1rem)] text-left transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent">
                    {tile}
                  </button>
                ) : (
                  <div key={label} className="h-full">{tile}</div>
                );
              })}
              <div className="h-full">
                <Card padding={3} width="100%" className="h-full" variant="muted">
                  <div className="flex h-full flex-col justify-between gap-1.5">
                    <HStack hAlign="between" vAlign="center" gap={2}>
                      <Meta>{decided ? `Approval rate (${approvedN}/${decided})` : "Approval rate"}</Meta>
                      <CheckCircle2 className="size-3.5 text-emerald-500" aria-hidden />
                    </HStack>
                    <Gauge
                      small
                      pct={decided ? Math.round((approvedN / decided) * 100) : 0}
                      emptyLabel={decided === 0 ? "No reviews" : undefined}
                    />
                  </div>
                </Card>
              </div>
            </div>
          </>
        )}

        {tab === "students" && (
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-12">
            <div className="h-full lg:col-span-4">
              <Panel title="By year of study" aside={<Meta>{studentUsers.length} students</Meta>}>
                <Columns rows={yearStats} />
              </Panel>
            </div>
            <div className="h-full lg:col-span-4">
              <Panel title="Gender distribution" aside={<PieChart className="size-4 text-blue-600 dark:text-blue-400" aria-hidden />}>
                <Donut stacked centre={String(studentUsers.length)} caption="students" slices={genderStats} />
              </Panel>
            </div>
            <div className="h-full sm:col-span-2 lg:col-span-4">
              <Panel title={uniStats.length > 5 ? "By university (Top 5)" : "By university"} aside={<Building2 className="size-4 text-emerald-500" aria-hidden />}>
                <BarList rows={uniStats.slice(0, 5).map((u) => [u.uni, u.count])} />
              </Panel>
            </div>
            <div className="h-full lg:col-span-3">
              <Panel title="Top 5 departments" aside={<GraduationCap className="size-4 text-blue-500" aria-hidden />}>
                <Ranked rows={deptStats.slice(0, 5)} of={studentUsers.length} />
              </Panel>
            </div>
            <div className="h-full lg:col-span-3">
              <Panel title="Top 5 skills" aside={<Sparkles className="size-4 text-amber-500" aria-hidden />}>
                <BarList rows={skillStats} />
              </Panel>
            </div>
            <div className="h-full lg:col-span-3">
              <Panel title="Top 5 interests" aside={<Heart className="size-4 text-rose-500" aria-hidden />}>
                <BarList rows={interestStats} />
              </Panel>
            </div>
            <div className="h-full lg:col-span-3">
              <Panel title="Top 5 districts" aside={<Meta>{withDistrictCount}/{studentUsers.length} set</Meta>}>
                <Ranked rows={districtStats} of={withDistrictCount} />
              </Panel>
            </div>
          </div>
        )}

        {tab === "moderation" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Panel title="ID verification funnel" aside={<Filter className="size-4 text-blue-500" aria-hidden />}>
              <Funnel steps={[["Submitted", verifications.length], ["Reviewed", decided], ["Approved", approvedN]]} />
            </Panel>
            <Panel title="Request status" aside={<CheckCircle2 className="size-4 text-emerald-500" aria-hidden />}>
              <Donut
                centre={String(verifications.length)}
                caption="requests"
                slices={[
                  { label: "Pending", value: verifyCount("pending"), color: "#3b82f6" },
                  { label: "Approved", value: verifyCount("approved"), color: "#10b981" },
                  { label: "Rejected", value: verifyCount("rejected"), color: "#f59e0b" },
                ]}
              />
            </Panel>
            <Panel title="Flagged queue by module" aside={<Meta>{flaggedItems.length} outstanding</Meta>}>
              <VStack gap={3}>
                <Waffle rows={moduleStats} />
                <Meta>Historical reviews: {clearedModCount} cleared · {removedModCount} removed</Meta>
              </VStack>
            </Panel>
            <Panel title="Recent audit log" aside={<ShieldCheck className="size-4 text-emerald-500" aria-hidden />}>
              <div className="flex flex-col divide-y divide-border">
                {sortedAudit.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-primary">{a.action}</div>
                      <Meta>{a.target}</Meta>
                    </div>
                    <span title={exactTimestamp(a.createdAt, a.time)} className="shrink-0 text-[13px] text-secondary">
                      {formatRelativeTime(a.createdAt, a.time)}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        )}


        {tab === "audit" && (
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
              <div className="min-w-60 flex-1">
                <SearchBox
                  label="Search audit log"
                  value={auditQ}
                  onChange={setAuditQ}
                  placeholder="Search audit actions, actors, or targets…"
                />
              </div>
              {auditQ.trim() && (
                <Button label="Clear search" variant="ghost" size="sm" onClick={() => setAuditQ("")} />
              )}
              {filteredAudit.length > 0 && (
                <span title={auditQ.trim() ? "Exports the currently filtered audit entries as CSV" : "Exports all audit log entries as CSV"}>
                  <Button
                    label={auditQ.trim() ? `Export filtered (${filteredAudit.length})` : "Export CSV"}
                    variant="secondary"
                    size="sm"
                    icon={<Download className="size-3.5" />}
                    onClick={exportAudit}
                  />
                </span>
              )}
              {isDemo && audit.length > 0 && (
                <Button
                  label="Reset to demo log"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAudit(INITIAL_AUDIT);
                    showToast({ body: "Audit log reset to demo entries." });
                  }}
                />
              )}
            </HStack>

            {sortedAudit.length === 0 ? (
              <Empty
                title="No audit entries yet"
                body="Actions taken on verifications, content, spaces, and users appear here."
              />
            ) : filteredAudit.length === 0 ? (
              <Empty
                title="No matching audit entries"
                body={`Nothing matches "${auditQ.trim()}". Clear the search to see all ${sortedAudit.length} entries.`}
              />
            ) : (
              <>
                <Card padding={4} width="100%">
                  <div className="flex flex-col divide-y divide-border">
                    {auditPages.page.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <VStack gap={0.5}>
                          <HStack gap={2} vAlign="center">
                            <Badge label={a.actor} variant="blue" />
                            <span className="text-[14px] font-medium text-primary">{a.action}</span>
                          </HStack>
                          <Meta>{a.target}</Meta>
                        </VStack>
                        <span title={exactTimestamp(a.createdAt, a.time)} className="shrink-0 text-[13px] text-secondary">
                          {formatRelativeTime(a.createdAt, a.time)}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
                {auditPages.pager}
              </>
            )}
          </VStack>
        )}

        {tab === "verifications" && (
          <VStack gap={3}>
            <SearchBox
              label="Search verifications"
              placeholder="Search by name, username, university or student ID…"
              value={verifyQ}
              onChange={setVerifyQ}
            />
            <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
              <Chips
                options={VERIFY_FILTERS}
                value={verifyFilter}
                onChange={(v) => {
                  setVerifyFilter(v);
                  pushRoute(currentRouteState({ tab: "verifications", verifyFilter: v }));
                }}
                counts={{
                  Pending: verifyCount("pending"),
                  Approved: verifyCount("approved"),
                  Rejected: verifyCount("rejected"),
                  All: verifications.length,
                }}
              />
              {(verifyQ.trim() || verifyFilter !== "Pending") && (
                <Button
                  label="Clear filters"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setVerifyQ("");
                    setVerifyFilter("Pending");
                    pushRoute(currentRouteState({ tab: "verifications", verifyFilter: "Pending" }));
                  }}
                />
              )}
            </HStack>
            {verifications.length === 0 ? (
              <Empty title="No verification requests yet" body="Student ID verification submissions will appear here." />
            ) : filteredVerifications.length === 0 && (
              <Empty
                title="No matching requests"
                body={
                  verifyQ.trim()
                    ? `Nothing matches "${verifyQ.trim()}" under ${verifyFilter}.`
                    : `No ${verifyFilter.toLowerCase()} ID verification requests.`
                }
              />
            )}
            {verifyPages.page.map((v) => (
              <Card key={v.id} padding={4} width="100%">
                <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                  <HStack gap={3} vAlign="center">
                    <Avatar name={v.name} src={photoOf(v.name)} size="md" />
                    <VStack gap={0.5}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <span className="text-[15px] font-semibold text-primary">
                          {v.name}
                        </span>
                        <Badge label={v.university} variant="blue" />
                        <Badge
                          label={v.status.charAt(0).toUpperCase() + v.status.slice(1)}
                          variant={
                            v.status === "approved"
                              ? "green"
                              : v.status === "rejected"
                                ? undefined
                                : "blue"
                          }
                        />
                      </HStack>
                      <Meta>
                        @{v.username} · {deptName(v.department)} · {v.year} · ID: {v.studentIdNo} ·{" "}
                        {v.submittedAt}
                      </Meta>
                      <Text type="supporting" color="secondary">
                        {v.note}
                      </Text>
                    </VStack>
                  </HStack>

                  {v.status === "pending" && (
                    <HStack gap={2}>
                      <Button
                        label={busyKey === `verify:${v.id}` ? "Saving…" : "Approve"}
                        size="sm"
                        variant="primary"
                        isDisabled={busyKey !== null}
                        icon={<Check className="size-3.5" />}
                        onClick={() => reviewVerification(v, "approved")}
                      />
                      <Button
                        label="Reject"
                        size="sm"
                        variant="ghost"
                        isDisabled={busyKey !== null}
                        icon={<X className="size-3.5" />}
                        onClick={() => reviewVerification(v, "rejected")}
                      />
                    </HStack>
                  )}
                </HStack>
              </Card>
            ))}
            {verifyPages.pager}
          </VStack>
        )}

        {tab === "content" && (
          <VStack gap={4}>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
              <SearchBox
                label="Search moderation queue"
                placeholder="Search flagged posts, listings, authors, or reasons…"
                value={contentQ}
                onChange={setContentQ}
              />
              <Selector
                label="Content type"
                isLabelHidden
                options={CONTENT_MODULES.map((mod) => ({
                  value: mod,
                  label:
                    mod === "All"
                      ? `All types (${contentModuleCounts.All})`
                      : `${mod} (${contentModuleCounts[mod]})`,
                }))}
                value={contentModule}
                onChange={(v) => {
                  const next = (v ?? "All") as ContentModuleFilter;
                  setContentModule(next);
                  pushRoute(currentRouteState({ tab: "content", contentModule: next }));
                }}
              />
            </div>
            <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
              <Chips
                options={CONTENT_STATUS_FILTERS}
                value={contentStatus}
                onChange={(v) => {
                  setContentStatus(v);
                  pushRoute(currentRouteState({ tab: "content", contentStatus: v }));
                }}
                counts={{
                  All: activeModItems.filter((m) => contentModule === "All" || m.module === contentModule).length,
                  Flagged: activeModItems.filter((m) => matchContentStatus(m, "Flagged") && (contentModule === "All" || m.module === contentModule)).length,
                  Approved: activeModItems.filter((m) => matchContentStatus(m, "Approved") && (contentModule === "All" || m.module === contentModule)).length,
                }}
              />
              {(contentStatus !== "All" || contentModule !== "All" || contentQ.trim()) && (
                <Button
                  label="Clear filters"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setContentQ("");
                    setContentStatus("All");
                    setContentModule("All");
                    pushRoute(currentRouteState({ tab: "content", contentStatus: "All", contentModule: "All" }));
                  }}
                />
              )}
            </HStack>
            {activeModItems.length === 0 ? (
              <Empty
                title="Queue is clear"
                body="There are no active or flagged moderation items right now."
              />
            ) : filteredModeration.length === 0 ? (
              <Empty
                title="No matching items"
                body={
                  contentQ.trim()
                    ? `Nothing matches "${contentQ.trim()}" with the selected filters.`
                    : "No items match the selected status and module filters."
                }
              />
            ) : (
              <>
<VStack gap={3}>
                {contentPages.page.map((item) => (
                  <Card key={item.id} padding={4} width="100%">
                    <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                      <VStack gap={1}>
                        <HStack gap={1.5} wrap="wrap">
                          <Badge label={item.module} variant="blue" />
                          <Badge label={item.university} />
                          {item.flagged && (
                            <Badge label="Flagged" variant="purple" />
                          )}
                          {item.status === "approved" && (
                            <Badge label="Approved" variant="blue" />
                          )}
                        </HStack>
                        <span className="text-[15px] font-semibold text-primary">
                          {item.title}
                        </span>
                        <Meta>
                          By {item.author} · {item.createdAt} · {item.reason}
                        </Meta>
                      </VStack>

                      <HStack gap={2}>
                        {item.status !== "approved" && (
                          <Button
                            label={busyKey === `mod:${item.id}` ? "Saving…" : "Approve"}
                            size="sm"
                            variant="secondary"
                            isDisabled={busyKey !== null}
                            icon={<Check className="size-3.5" />}
                            onClick={() => moderateItem(item, "approved")}
                          />
                        )}
                        <Button
                          label="Remove"
                          size="sm"
                          variant="ghost"
                          isDisabled={busyKey !== null}
                          icon={<Trash2 className="size-3.5 text-red-500" />}
                          onClick={() => moderateItem(item, "removed")}
                        />
                      </HStack>
                    </HStack>
                  </Card>
                ))}
              </VStack>
              {contentPages.pager}
              </>
            )}
          </VStack>
        )}

        {tab === "spaces" && (
          <VStack gap={4}>
            <SearchBox
              label="Search spaces"
              placeholder="Filter Official and Regular Spaces…"
              value={spaceQ}
              onChange={setSpaceQ}
            />
            <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
              <Chips
                options={SPACE_FILTERS}
                value={spaceFilter}
                onChange={(v) => {
                  setSpaceFilter(v);
                  pushRoute(currentRouteState({ tab: "spaces", spaceFilter: v }));
                }}
                counts={{ All: spaces.length, Official: officialSpaces.length, Regular: regularSpaces.length }}
              />
              {(spaceQ.trim() || spaceFilter !== "All") && (
                <Button
                  label="Clear filters"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSpaceQ("");
                    setSpaceFilter("All");
                    pushRoute(currentRouteState({ tab: "spaces", spaceFilter: "All" }));
                  }}
                />
              )}
            </HStack>
            {spaces.length === 0 ? (
              <Empty title="No spaces yet" body="Campus spaces will appear here once created." />
            ) : filteredSpaces.length === 0 && (
              <Empty
                title="No matching spaces"
                body={spaceQ.trim() ? `Nothing matches "${spaceQ.trim()}".` : `No ${spaceFilter.toLowerCase()} spaces found.`}
              />
            )}
            <VStack gap={3}>
              {spacePages.page.map((s) => {
                const official = isOfficialSpace(s);
                return (
                  <Card key={s.id} padding={4} width="100%">
                    <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                      <HStack gap={3} vAlign="center">
                        <Avatar name={s.name} src={s.avatar} size="md" />
                        <VStack gap={0.5}>
                          <HStack gap={1.5} wrap="wrap">
                            <span className="text-[15px] font-semibold text-primary">
                              {s.name}
                            </span>
                            <Badge
                              label={official ? "Official Space" : "Regular Space"}
                              variant={official ? "blue" : undefined}
                            />
                            {s.university && <Badge label={s.university} variant="blue" />}
                          </HStack>
                          <Meta>{s.members} followers</Meta>
                        </VStack>
                      </HStack>

                      <HStack gap={2}>
                        <Button
                          label={official ? "Set Regular" : "Verify Official"}
                          size="sm"
                          variant="secondary"
                          isDisabled={busyKey !== null}
                          icon={<ShieldCheck className="size-3.5" />}
                          onClick={() => toggleSpaceOfficial(s)}
                        />
                        <Button
                          label="Delete"
                          size="sm"
                          variant="ghost"
                          isDisabled={busyKey !== null}
                          icon={<Trash2 className="size-3.5 text-red-500" />}
                          onClick={() => deleteSpace(s)}
                        />
                      </HStack>
                    </HStack>
                  </Card>
                );
              })}
            </VStack>
            {spacePages.pager}
          </VStack>
        )}

        {tab === "users" && (
          <VStack gap={4}>
            <SearchBox
              label="Search users"
              placeholder="Search by name, username, university, or department…"
              value={userQ}
              onChange={setUserQ}
            />
            <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
              <Chips
                options={USER_FILTERS}
                value={userFilter}
                onChange={(v) => {
                  setUserFilter(v);
                  pushRoute(currentRouteState({ tab: "users", userFilter: v }));
                }}
                counts={{ All: adminUsers.length, Active: adminUsers.length - suspendedCount, Suspended: suspendedCount }}
              />
              {(userQ.trim() || userFilter !== "All") && (
                <Button
                  label="Clear filters"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setUserQ("");
                    setUserFilter("All");
                    pushRoute(currentRouteState({ tab: "users", userFilter: "All" }));
                  }}
                />
              )}
            </HStack>
            {adminUsers.length === 0 ? (
              <Empty title="No users yet" body="Registered student accounts will appear here." />
            ) : filteredUsers.length === 0 && (
              <Empty
                title="No matching users"
                body={userQ.trim() ? `Nothing matches "${userQ.trim()}".` : `No ${userFilter.toLowerCase()} accounts.`}
              />
            )}
            <VStack gap={3}>
              {userPages.page.map((s) => {
                const isSusp = suspended.includes(s.username);
                const isSelf = Boolean(activeAdminUsername && s.username.toLowerCase() === activeAdminUsername.toLowerCase());
                const isProtected = Boolean(s.isAdmin || isSelf);
                const disabledReason = isSelf
                  ? "You cannot suspend your own administrator account."
                  : "Administrator accounts cannot be suspended.";
                return (
                  <Card key={s.id} padding={4} width="100%">
                    <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                      <HStack gap={3} vAlign="center">
                        <Avatar name={s.name} src={s.avatar} size="md" />
                        <VStack gap={0}>
                          <HStack gap={1.5} vAlign="center" wrap="wrap">
                            <span className="text-[15px] font-semibold text-primary">
                              {s.name}
                            </span>
                            <Badge label={s.university} variant="blue" />
                            {isProtected && <Badge label="Admin" variant="blue" />}
                            {isSusp ? (
                              <Badge label="Suspended" variant="purple" />
                            ) : (
                              <Badge label="Verified" variant="blue" />
                            )}
                          </HStack>
                          <Meta>
                            @{s.username} · {deptName(s.department)} · {s.year}
                          </Meta>
                        </VStack>
                      </HStack>

                      {isProtected && !isSusp ? (
                        <span title={disabledReason}>
                          <Button
                            label="Suspend"
                            size="sm"
                            variant="ghost"
                            isDisabled
                            icon={<UserX className="size-3.5 text-secondary" />}
                          />
                        </span>
                      ) : (
                        <Button
                          label={isSusp ? "Reinstate" : "Suspend"}
                          size="sm"
                          variant={isSusp ? "secondary" : "ghost"}
                          isDisabled={busyKey !== null}
                          icon={
                            isSusp ? (
                              <UserCheck className="size-3.5 text-emerald-500" />
                            ) : (
                              <UserX className="size-3.5 text-red-500" />
                            )
                          }
                          onClick={() => toggleSuspend(s)}
                        />
                      )}
                    </HStack>
                  </Card>
                );
              })}
            </VStack>
            {userPages.pager}
          </VStack>
        )}
        </div>
        )}
      </div>
      <Dialog
        isOpen={confirmAction !== null}
        onOpenChange={(o) => {
          if (!o && busyKey === null) setConfirmAction(null);
        }}
        width={440}
      >
        {confirmAction && (
          <>
            <DialogHeader
              title={confirmAction.title}
              onOpenChange={() => {
                if (busyKey === null) setConfirmAction(null);
              }}
            />
            <div className="flex flex-col gap-4 pt-3">
              <Text type="body" color="secondary">{confirmAction.body}</Text>
              <HStack gap={2} hAlign="end">
                <Button
                  label="Cancel"
                  variant="ghost"
                  isDisabled={busyKey !== null}
                  onClick={() => setConfirmAction(null)}
                />
                <Button
                  label={busyKey !== null ? "Working…" : confirmAction.confirmLabel}
                  variant={confirmAction.variant ?? "primary"}
                  isDisabled={busyKey !== null}
                  onClick={() => void confirmAction.run()}
                />
              </HStack>
            </div>
          </>
        )}
      </Dialog>
    </AppFrame>
  );
}
