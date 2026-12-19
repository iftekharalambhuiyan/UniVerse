"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import {
  Activity,
  BedDouble,
  Briefcase,
  Car,
  PackageSearch,
  ShoppingBag,
  Wrench,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Check,
  CheckCircle2,
  Download,
  Flag,
  FolderKanban,
  GraduationCap,
  LayoutGrid,
  Link2,
  MessageSquare,
  Newspaper,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
  UserCog,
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
import { Gauge, ListCard, ListRow, Panel, Toolbar } from "@/components/dashboard/admin-charts";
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
import { SupporterBadge } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import {
  AccommodationInsights,
  CommuteInsights,
  JobModeration,
  LostFoundInsights,
  MarketplaceInsights,
  OverviewCharts,
  SafetyCharts,
  Stat,
  Stats,
  StudentInsights,
  ToolsInsights,
  type AdminAnalytics,
  type AdminItem,
} from "@/components/dashboard/admin-insights";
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

type AdminTab = "overview" | "students" | "moderation" | "audit" | "verifications" | "content" | "spaces" | "users" | "marketplace" | "accommodation" | "commute" | "lostfound" | "tools" | "jobs";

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
  supporterBadge?: boolean;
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
    supporterBadge?: boolean;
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
  analytics?: AdminAnalytics;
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
  "marketplace",
  "accommodation",
  "commute",
  "lostfound",
  "tools",
  "jobs",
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
  moderation: "Safety Overview",
  audit: "Audit Log",
  verifications: "ID Verifications",
  content: "Content Queue",
  spaces: "Space Management",
  users: "User Management",
  marketplace: "Marketplace Insights",
  accommodation: "Accommodation Insights",
  commute: "Commute Insights",
  lostfound: "Lost & Found Insights",
  tools: "Tools Insights",
  jobs: "Job Posts Management",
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
  moderation: "ID reviews, flagged content and recent admin actions.",
  audit: "Every admin action, newest first.",
  verifications: "Review student ID submissions.",
  content: "Moderate flagged posts and listings.",
  spaces: "Verify official spaces or remove spaces.",
  users: "Find students and suspend or reinstate accounts.",
  marketplace: "What students buy and sell.",
  accommodation: "Places offered and students looking.",
  commute: "Shared rides and regular groups.",
  lostfound: "Reports and how many get resolved.",
  tools: "Which student tools get used.",
  jobs: "Review and remove job posts.",
};

export function AdminPage() {
  const showToast = useToast();
  const me = useMe();
  const demo = useMonetizationDemo();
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
          supporterBadge: Boolean(u.supporterBadge),
          isAdmin: u.isAdmin,
          isStaff: u.isStaff ?? isStaffAccount(u),
        }))
      : null,
  );
  const [byKind, setByKind] = useState<Record<string, number>>(() => cachedAdmin?.byKind ?? {});
  const [activity, setActivity] = useState<AdminApiResponse["counts"]>(() => cachedAdmin?.counts);
  const [userStats, setUserStats] = useState<AdminUserStats | undefined>(() => cachedAdmin?.userStats);
  const [analytics, setAnalytics] = useState<AdminAnalytics | undefined>(() => cachedAdmin?.analytics);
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
      setAnalytics(d.analytics);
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
          supporterBadge: Boolean(u.supporterBadge),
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
      case "Approval rate":
        return verifications
          .filter((v) => v.status !== "pending")
          .map((v) => ({
            key: v.id,
            title: `${v.name} (${v.university})`,
            sub: `${v.status.toUpperCase()} · @${v.username} · ${v.studentIdNo}`,
            logo: v.university,
          }));
      case "IDs waiting":
        return pendingVerifications.map((v) => ({
          key: v.id,
          title: `${v.name} (${v.university})`,
          sub: `@${v.username} · ID ${v.studentIdNo} · ${v.submittedAt}`,
          logo: v.university,
        }));
      case "Flagged items":
        return flaggedItems.map((m) => ({
          key: m.id,
          title: m.title,
          sub: `${m.module} · ${m.author} · ${m.reason}`,
          logo: m.university,
        }));
      case "Content reviewed":
        return modItems
          .filter((m) => m.status !== "active")
          .map((m) => ({
            key: m.id,
            title: m.title,
            sub: `${m.status.toUpperCase()} · ${m.module} · ${m.author}`,
            logo: m.university,
          }));
      case "Admin audit log":
        return sortedAudit.map((a) => ({
          key: a.id,
          title: a.action,
          sub: `${a.actor} · ${a.target} · ${formatRelativeTime(a.createdAt, a.time)}`,
        }));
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

  const removeJob = (job: AdminItem) => {
    const title = String(job.data.title ?? "this job post");
    setConfirmAction({
      title: `Remove "${title}"?`,
      body: "This permanently deletes the job post for everyone. It cannot be undone.",
      confirmLabel: "Remove job post",
      variant: "destructive",
      run: async () => {
        const ok = await runMutation(
          `job:${job.id}`,
          { action: "delete_job", id: job.id },
          () => logAction("Removed job post", title),
          `Removed ${title}.`,
        );
        if (ok) {
          setAnalytics((a) => (a ? { ...a, items: a.items.filter((x) => x.id !== job.id) } : a));
          setConfirmAction(null);
        }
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
  const auditPages = usePaged(filteredAudit, 5, auditQ);
  const verifyPages = usePaged(filteredVerifications, 3, `${verifyFilter}|${verifyQ}`);
  const contentPages = usePaged(filteredModeration, 3, `${contentStatus}|${contentModule}|${contentQ}`);
  const spacePages = usePaged(filteredSpaces, 4, `${spaceFilter}|${spaceQ}`);
  const userPages = usePaged(filteredUsers, 5, `${userFilter}|${userQ}`);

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
      <div className="flex min-h-full w-full max-w-[1440px] flex-col gap-2.5 px-4 py-3 sm:px-6 lg:h-dvh lg:overflow-hidden lg:px-8 lg:py-4">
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
                {tab === "users" && <UserCog className="size-5" />}
                {tab === "marketplace" && <ShoppingBag className="size-5" />}
                {tab === "accommodation" && <BedDouble className="size-5" />}
                {tab === "commute" && <Car className="size-5" />}
                {tab === "lostfound" && <PackageSearch className="size-5" />}
                {tab === "tools" && <Wrench className="size-5" />}
                {tab === "jobs" && <Briefcase className="size-5" />}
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
        <div className="flex min-h-0 flex-1 flex-col gap-2.5">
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

            <OverviewCharts a={analytics} />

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
              <button
                type="button"
                onClick={() => setDetail("Approval rate")}
                className="group block h-full w-full cursor-pointer rounded-[var(--radius-card,1rem)] text-left transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Card padding={3} width="100%" className="h-full" variant="muted">
                  <div className="flex h-full flex-col justify-between gap-1.5">
                    <HStack hAlign="between" vAlign="center" gap={2}>
                      <Meta>{decided ? `Approval rate (${approvedN}/${decided})` : "Approval rate"}</Meta>
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="size-3.5 text-emerald-500" aria-hidden />
                        <ArrowUpRight className="size-3 text-secondary/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" aria-hidden />
                      </span>
                    </HStack>
                    <Gauge
                      small
                      pct={decided ? Math.round((approvedN / decided) * 100) : 0}
                      emptyLabel={decided === 0 ? "No reviews" : undefined}
                    />
                  </div>
                </Card>
              </button>
            </div>
          </>
        )}

        {tab === "marketplace" && <MarketplaceInsights items={analytics?.items ?? []} />}
        {tab === "accommodation" && <AccommodationInsights items={analytics?.items ?? []} />}
        {tab === "commute" && <CommuteInsights items={analytics?.items ?? []} />}
        {tab === "lostfound" && <LostFoundInsights items={analytics?.items ?? []} />}
        {tab === "tools" && <ToolsInsights a={analytics} />}
        {tab === "jobs" && <JobModeration items={analytics?.items ?? []} onRemove={removeJob} busyKey={busyKey} />}

        {tab === "students" && <StudentInsights users={studentUsers} />}

        {tab === "moderation" && (
          <>
            <Stats>
              <Stat label="IDs waiting" value={verifyCount("pending")} sub={`of ${verifications.length} submitted`} onClick={() => setDetail("IDs waiting")} />
              <Stat label="Flagged items" value={flaggedItems.length} sub="waiting in Content Queue" onClick={() => setDetail("Flagged items")} />
              <Stat label="Approval rate" value={decided ? `${Math.round((approvedN / decided) * 100)}%` : "—"} sub={`${approvedN} of ${decided} ID reviews`} onClick={() => setDetail("Approval rate")} />
              <Stat label="Content reviewed" value={clearedModCount + removedModCount} sub={`${clearedModCount} cleared · ${removedModCount} removed`} onClick={() => setDetail("Content reviewed")} />
            </Stats>
            <SafetyCharts
              submitted={verifications.length}
              reviewed={decided}
              approved={approvedN}
              status={[
                { name: "Pending", value: verifyCount("pending") },
                { name: "Approved", value: verifyCount("approved") },
                { name: "Rejected", value: verifyCount("rejected") },
              ]}
              modules={moduleStats.map(([name, value]) => ({ name, value }))}
              onStatus={(v) => {
                const next = (VERIFY_FILTERS as readonly string[]).includes(v) ? (v as VerifyFilter) : "All";
                setVerifyFilter(next);
                setTab("verifications");
                pushRoute(currentRouteState({ tab: "verifications", verifyFilter: next }));
              }}
              onModule={(m) => {
                const mod = (CONTENT_MODULES as readonly string[]).includes(m) ? (m as ContentModuleFilter) : "All";
                setContentModule(mod);
                setContentStatus("Flagged");
                setTab("content");
                pushRoute(currentRouteState({ tab: "content", contentModule: mod, contentStatus: "Flagged" }));
              }}
            />
            <Card padding={3} width="100%" className="shrink-0">
              <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                <div className="min-w-0">
                  <span className="text-[13px] font-semibold text-primary">Recent admin actions</span>
                  {sortedAudit[0] && (
                    <Meta>
                      Latest: {sortedAudit[0].action} · {sortedAudit[0].target} ({formatRelativeTime(sortedAudit[0].createdAt, sortedAudit[0].time)})
                    </Meta>
                  )}
                </div>
                <HStack gap={2}>
                  <Button label="Search all actions" size="sm" variant="secondary" onClick={() => setDetail("Admin audit log")} />
                  <Button label="Open audit tab" size="sm" variant="ghost" onClick={() => navigateTab("audit")} />
                </HStack>
              </HStack>
            </Card>
          </>
        )}

        {tab === "audit" && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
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
                <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
                <ListCard>
                    {auditPages.page.map((a) => (
                      <ListRow key={a.id}>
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
                      </ListRow>
                    ))}
                </ListCard>
                </div>
                {auditPages.pager}
              </>
            )}
          </div>
        )}

        {tab === "verifications" && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar>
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
            </Toolbar>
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
            <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
            <ListCard>
            {verifyPages.page.map((v) => (
              <ListRow key={v.id}>
                  <HStack gap={3} vAlign="center">
                    <Avatar name={v.name} src={photoOf(v.name)} size="md" />
                    <VStack gap={0.5}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <span className="text-[15px] font-semibold text-primary">
                          {v.name}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-2 py-0.5 text-[12px] font-medium text-blue-600 dark:text-blue-300">
                          <UniMark short={v.university} className="size-3.5 shrink-0 rounded-full" />
                          <span>{v.university}</span>
                        </span>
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
                </ListRow>
            ))}
            </ListCard>
            </div>
            {verifyPages.pager}
          </div>
        )}

        {tab === "content" && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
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
<div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
<ListCard>
                {contentPages.page.map((item) => (
                  <ListRow key={item.id}>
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
                    </ListRow>
                ))}
              </ListCard>
              </div>
              {contentPages.pager}
              </>
            )}
          </div>
        )}

        {tab === "spaces" && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar>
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
            </Toolbar>
            {spaces.length === 0 ? (
              <Empty title="No spaces yet" body="Campus spaces will appear here once created." />
            ) : filteredSpaces.length === 0 && (
              <Empty
                title="No matching spaces"
                body={spaceQ.trim() ? `Nothing matches "${spaceQ.trim()}".` : `No ${spaceFilter.toLowerCase()} spaces found.`}
              />
            )}
            <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
            <ListCard>
              {spacePages.page.map((s) => {
                const official = isOfficialSpace(s);
                return (
                  <ListRow key={s.id}>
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
                            {s.university && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-2 py-0.5 text-[12px] font-medium text-blue-600 dark:text-blue-300">
                                <UniMark short={s.university} className="size-3.5 shrink-0 rounded-full" />
                                <span>{s.university}</span>
                              </span>
                            )}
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
                    </ListRow>
                );
              })}
            </ListCard>
            </div>
            {spacePages.pager}
          </div>
        )}

        {tab === "users" && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <Toolbar>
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
            </Toolbar>
            {adminUsers.length === 0 ? (
              <Empty title="No users yet" body="Registered student accounts will appear here." />
            ) : filteredUsers.length === 0 && (
              <Empty
                title="No matching users"
                body={userQ.trim() ? `Nothing matches "${userQ.trim()}".` : `No ${userFilter.toLowerCase()} accounts.`}
              />
            )}
            <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
            <ListCard>
              {userPages.page.map((s) => {
                const isSusp = suspended.includes(s.username);
                const isSelf = Boolean(activeAdminUsername && s.username.toLowerCase() === activeAdminUsername.toLowerCase());
                const isProtected = Boolean(s.isAdmin || isSelf);
                const disabledReason = isSelf
                  ? "You cannot suspend your own administrator account."
                  : "Administrator accounts cannot be suspended.";
                return (
                  <ListRow key={s.id}>
                      <HStack gap={3} vAlign="center">
                        <Avatar name={s.name} src={s.avatar} size="md" />
                        <VStack gap={0}>
                          <HStack gap={1.5} vAlign="center" wrap="wrap">
                            <span className="text-[15px] font-semibold text-primary">
                              {s.name}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-2 py-0.5 text-[12px] font-medium text-blue-600 dark:text-blue-300">
                              <UniMark short={s.university} className="size-3.5 shrink-0 rounded-full" />
                              <span>{s.university}</span>
                            </span>
                            {isProtected && <Badge label="Admin" variant="blue" />}
                            {isSusp ? (
                              <Badge label="Suspended" variant="purple" />
                            ) : (
                              <Badge label="Verified" variant="blue" />
                            )}
                            {demo.isUserSupporter(s.username, s.supporterBadge) && <SupporterBadge compact />}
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
                    </ListRow>
                );
              })}
            </ListCard>
            </div>
            {userPages.pager}
          </div>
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
