"use client";

// The signed-in frame shared by the dashboard and settings: Astryx AppShell + SideNav, toasts,
// and the light/dark switch.
import { forwardRef, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  BedDouble,
  Briefcase,
  CalendarClock,
  CalendarDays,
  NotebookPen,
  Share2,
  Car,
  Flag,
  Gem,
  Heart,
  House,
  Loader2,
  LogOut,
  Menu,
  Megaphone,
  MessageCircle,
  Moon,
  Sun,
  LayoutGrid,
  Newspaper,
  PackageSearch,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
  UserCog,
  Wrench,
  type LucideIcon,
  ShieldAlert,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavCollapseButton,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { VStack } from "@astryxdesign/core/Layout";
import { Badge } from "@astryxdesign/core/Badge";
import { ToastViewport } from "@astryxdesign/core/Toast";
import NextLink from "next/link";
import { RecordingDock } from "@/components/dashboard/recording-dock";
import { LogoMark, Wordmark } from "@/components/landing/wordmark";
import { clearProfile, hasDemoSession } from "@/components/dashboard/profile-store";
import { primeBootstrapCache, useCachedValue } from "@/lib/api-cache";
import { useChats } from "@/components/dashboard/use-chats";
import { signOut } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { useColorMode } from "@/components/theme-mode";
import { useStored } from "@/components/dashboard/local-store";
import { clearMe, refreshMe, type Me } from "@/components/dashboard/use-me";

const readStoredMe = (): Me | null => {
  try {
    return JSON.parse(localStorage.getItem("universe:me") ?? "null") as Me | null;
  } catch {
    return null;
  }
};
import { usePeers } from "@/components/dashboard/use-peers";
import { useRealtimeSync } from "@/components/dashboard/use-realtime";

/** The same icon in a colour of its own (the selected item keeps the plain icon, white on blue) */
const tint = (Icon: LucideIcon, color: string): LucideIcon => {
  const T = forwardRef<SVGSVGElement, React.ComponentProps<LucideIcon>>((props, ref) => (
    <Icon ref={ref} {...props} className={`${props.className ?? ""} ${color}`} />
  ));
  T.displayName = "TintedIcon";
  return T as LucideIcon;
};
// Full class names, so Tailwind finds them
const COLORS: Record<string, string> = {
  home: "text-blue-600 dark:text-blue-400",
  feed: "text-lime-500",
  chat: "text-blue-500",
  space: "text-orange-500",
  deadlines: "text-rose-500",
  routine: "text-violet-500",
  notes: "text-amber-500",
  "shared-notes": "text-teal-500",
  commute: "text-emerald-500",
  accommodation: "text-pink-500",
  peers: "text-blue-500",
  market: "text-fuchsia-500",
  "lost-found": "text-yellow-500",
  jobs: "text-indigo-500",
  tools: "text-emerald-500",
  plans: "text-blue-500",
};

// "page" items open their own page; the rest are sections of the dashboard
const nav: {
  id: string;
  label: string;
  icon: LucideIcon;
  section: string;
  page?: string;
}[] = [
  { id: "home", label: "Home", icon: House, section: "Overview" },
  { id: "feed", label: "Feed", icon: Newspaper, section: "Overview", page: "/feed" },
  { id: "chat", label: "Messages", icon: MessageCircle, section: "Overview", page: "/chat" },
  {
    id: "space",
    label: "Spaces",
    icon: LayoutGrid,
    section: "Overview",
    page: "/spaces",
  },
  {
    id: "deadlines",
    label: "Deadlines",
    icon: CalendarClock,
    section: "Overview",
    page: "/deadlines",
  },
  {
    id: "routine",
    label: "My Routine",
    icon: CalendarDays,
    section: "Study",
    page: "/routine",
  },
  {
    id: "notes",
    label: "My Notes",
    icon: NotebookPen,
    section: "Study",
    page: "/notes",
  },
  {
    id: "shared-notes",
    label: "Shared Notes",
    icon: Share2,
    section: "Study",
    page: "/shared-notes",
  },
  {
    id: "tools",
    label: "Tools",
    icon: Wrench,
    section: "Study",
    page: "/tools",
  },
  {
    id: "commute",
    label: "Commute",
    icon: Car,
    section: "Campus life",
    page: "/commute",
  },
  {
    id: "accommodation",
    label: "Accommodation",
    icon: BedDouble,
    section: "Campus life",
    page: "/accommodation",
  },
  {
    id: "peers",
    label: "Find Peers",
    icon: Users,
    section: "Campus life",
    page: "/peers",
  },
  {
    id: "market",
    label: "Marketplace",
    icon: ShoppingBag,
    section: "Campus life",
    page: "/marketplace",
  },
  {
    id: "lost-found",
    label: "Lost & Found",
    icon: PackageSearch,
    section: "Campus life",
    page: "/lost-found",
  },
  {
    id: "jobs",
    label: "Job Board",
    icon: Briefcase,
    section: "Campus life",
    page: "/jobs",
  },
  {
    id: "plans",
    label: "Plans",
    icon: Gem,
    section: "Campus life",
    page: "/plans",
  },
];

const SUPPORT_ICON = tint(Heart, "text-rose-500");

const COLORED = Object.fromEntries(nav.map((n) => [n.id, tint(n.icon, COLORS[n.id] ?? "")]));

const ADMIN_COLORS: Record<string, string> = {
  overview: "text-red-600 dark:text-red-400",
  students: "text-rose-500",
  spaces: "text-red-500",
  users: "text-rose-600 dark:text-rose-400",
  marketplace: "text-red-500",
  accommodation: "text-rose-500",
  commute: "text-red-400",
  lostfound: "text-amber-500",
  tools: "text-rose-400",
  jobs: "text-red-600 dark:text-red-400",
  ads: "text-amber-500",
  reports: "text-red-500",
};

const adminNav: { id: string; label: string; icon: LucideIcon; section: string }[] = [
  { id: "overview", label: "Overview", icon: Activity, section: "Analytics" },
  { id: "students", label: "Student Insights", icon: Users, section: "Insights" },
  { id: "marketplace", label: "Marketplace Insights", icon: ShoppingBag, section: "Insights" },
  { id: "accommodation", label: "Accommodation Insights", icon: BedDouble, section: "Insights" },
  { id: "commute", label: "Commute Insights", icon: Car, section: "Insights" },
  { id: "lostfound", label: "Lost & Found Insights", icon: PackageSearch, section: "Insights" },
  { id: "tools", label: "Tools Insights", icon: Wrench, section: "Insights" },
  { id: "jobs", label: "Job Posts Management", icon: Briefcase, section: "Management" },
  { id: "ads", label: "Advertisement Management", icon: Megaphone, section: "Management" },
  { id: "spaces", label: "Space Management", icon: LayoutGrid, section: "Management" },
  { id: "users", label: "User Management", icon: UserCog, section: "Management" },
  { id: "reports", label: "User Reports", icon: Flag, section: "Management" },
];

const ADMIN_COLORED = Object.fromEntries(
  adminNav.map((n) => [n.id, tint(n.icon, ADMIN_COLORS[n.id] ?? "")]),
);

const SUN = tint(Sun, "text-yellow-500");
const MOON = tint(Moon, "text-indigo-400");
const SETTINGS = tint(Settings, "text-slate-400");
let lastMeCheckAt = 0;

export function AppFrame({
  selected,
  onSelect,
  onDashboard = false,
  mode = "student",
  adminBadges,
  children,
}: {
  selected: string;
  onSelect?: (id: string) => void;
  /** On the dashboard the nav scrolls to sections in place; elsewhere it opens the dashboard there */
  onDashboard?: boolean;
  /** Admin pages use their own governance navigation instead of student campus life links */
  mode?: "student" | "admin";
  adminBadges?: Partial<Record<string, number>>;
  children: ReactNode;
}) {
  const router = useRouter();
  const [apiAuthed, setApiAuthed] = useState(false);
  const { isDark, toggle } = useColorMode();
  const [peers] = usePeers();
  const liveUnreadChats = useCachedValue<number>("realtime:unreadChats");
  const chatListUnread = (useChats(isDemo ? 5000 : 0).chats ?? []).reduce((n, c) => n + c.unread, 0);
  const unreadChats = isDemo ? chatListUnread : (liveUnreadChats ?? chatListUnread);
  const [isCollapsed, setIsCollapsed] = useStored("sidenav-collapsed", false);

  // Desktop zoom for the signed-in app only (see .app-zoom in globals.css); landing and sign-in stay at 100%
  useEffect(() => {
    document.documentElement.classList.add("app-zoom");
    return () => document.documentElement.classList.remove("app-zoom");
  }, []);
  const clientSession = useSyncExternalStore(
    (cb) => {
      addEventListener("storage", cb);
      return () => removeEventListener("storage", cb);
    },
    () => (isDemo ? hasDemoSession() : Boolean(localStorage.getItem("universe:me"))),
    () => null,
  );

  // Admin accounts stay in the admin panel: student pages send them back to it
  const adminOnStudentPage = mode !== "admin" && clientSession === true && !isDemo && Boolean(readStoredMe()?.isAdmin);
  useEffect(() => {
    if (adminOnStudentPage) router.replace("/admin");
  }, [adminOnStudentPage, router]);

  useEffect(() => {
    if (isDemo) {
      if (clientSession === false) router.replace("/auth/sign-in");
      return;
    }
    let live = true;
    // Avoid re-verifying /api/me on every single tab switch when already verified recently
    if (clientSession && Date.now() - lastMeCheckAt < 60_000) {
      setApiAuthed(true);
      void primeBootstrapCache();
      return;
    }
    if (clientSession) void primeBootstrapCache();
    refreshMe().then(
      (m) => {
        if (!live) return;
        if (m.isAdmin && mode !== "admin") return router.replace("/admin");
        lastMeCheckAt = Date.now();
        setApiAuthed(true);
        void primeBootstrapCache();
      },
      () => {
        if (!live) return;
        lastMeCheckAt = 0;
        clearMe();
        clearProfile();
        router.replace("/auth/sign-in");
      },
    );
    return () => {
      live = false;
    };
  }, [router, clientSession, mode]);

  if (adminOnStudentPage || (isDemo ? !clientSession : !clientSession && !apiAuthed)) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="landing-glass-shell grid min-h-svh place-items-center p-6"
      >
        <div className="flex flex-col items-center gap-3 text-center">
          <Wordmark className="text-[22px]" />
          <div className="flex items-center gap-2 text-[14px] font-medium text-secondary">
            <Loader2 className="size-4 animate-spin text-accent" aria-hidden />
            <span>Loading workspace…</span>
          </div>
        </div>
      </div>
    );
  }

  const sideNav = (
    <SideNav
      collapsible={{
        isCollapsed,
        onCollapsedChange: setIsCollapsed,
        hasButton: false,
      }}
      header={
        <div
          className={`flex w-full ${isCollapsed ? "flex-col items-center gap-2 pt-2 pb-1" : "items-center gap-1.5 px-2 pt-2 pb-1"}`}
        >
          {isCollapsed ? (
            <>
              <SideNavCollapseButton label="Expand sidebar">
                <Menu className="size-4" aria-hidden />
              </SideNavCollapseButton>
              <NextLink
                href="/"
                prefetch={false}
                aria-label="UniVerse BD home"
                className="rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
              >
                <LogoMark className="size-8" />
              </NextLink>
            </>
          ) : (
            <>
              {/* The brand wordmark ("Verse" in Campus Blue) rather than SideNavHeading, whose heading is plain text */}
              <NextLink
                href="/"
                prefetch={false}
                aria-label="UniVerse BD home"
                className="rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Wordmark className="text-[20px]" />
              </NextLink>
              <SideNavCollapseButton label="Collapse sidebar">
                <Menu className="size-4" aria-hidden />
              </SideNavCollapseButton>
            </>
          )}
        </div>
      }
      footer={
        <div className="pb-6">
        <VStack gap={1}>
          {mode === "admin" && (
            <SideNavItem
              label={isDark ? "Light mode" : "Dark mode"}
              icon={isDark ? SUN : MOON}
              onClick={toggle}
            />
          )}
          {mode !== "admin" && (
            <>
              <SideNavItem
                label="Support"
                icon={selected === "support" ? Heart : SUPPORT_ICON}
                href="/support"
                isSelected={selected === "support"}
              />
              <SideNavItem
                label="Settings"
                icon={SETTINGS}
                href="/settings"
                isSelected={selected === "settings"}
              />
            </>
          )}
          <SideNavItem
            label="Sign out"
            icon={LogOut}
            href="/auth/sign-in"
            onClick={() => {
              lastMeCheckAt = 0;
              clearProfile();
              clearMe();
              signOut();
            }}
            className="!text-red-600 dark:!text-red-400 [&_*]:!text-red-600 dark:[&_*]:!text-red-400"
          />
        </VStack>
        </div>
      }
    >
      {mode === "admin"
        ? ["Analytics", "Insights", "Management"].map((section) => (
            <SideNavSection key={section} title={section}>
              {adminNav
                .filter((n) => n.section === section)
                .map((n) => {
                  const count = adminBadges?.[n.id] ?? 0;
                  const IconComp = selected === n.id ? n.icon : (ADMIN_COLORED[n.id] ?? n.icon);
                  return (
                    <SideNavItem
                      key={n.id}
                      label={n.label}
                      icon={
                        isCollapsed && count > 0 ? (
                          <span className="relative inline-flex">
                            <IconComp className="size-4" aria-hidden />
                            <span
                              aria-label={`${count} pending`}
                              className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-bg px-1 text-[10px] font-semibold leading-none text-on-accent"
                            >
                              {count > 99 ? "99+" : count}
                            </span>
                          </span>
                        ) : (
                          IconComp
                        )
                      }
                      isSelected={selected === n.id}
                      onClick={() => onSelect?.(n.id)}
                      endContent={
                        count > 0 ? <Badge label={String(count)} variant="blue" /> : undefined
                      }
                    />
                  );
                })}
            </SideNavSection>
          ))
        : ["Overview", "Study", "Campus life"].map((section) => (
            <SideNavSection key={section} title={section}>
              {nav
                .filter((n) => n.section === section)
                .map((n) => {
                  const badgeCount =
                    n.id === "peers"
                      ? peers.incoming.length
                      : n.id === "chat"
                        ? unreadChats
                        : 0;
                  const IconComp = selected === n.id ? n.icon : (COLORED[n.id] ?? n.icon);
                  return (
                    <SideNavItem
                      key={n.id}
                      label={n.label}
                      icon={
                        isCollapsed && badgeCount > 0 ? (
                          <span className="relative inline-flex">
                            <IconComp className="size-4" aria-hidden />
                            <span
                              aria-label={`${badgeCount} unread`}
                              className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-bg px-1 text-[10px] font-semibold leading-none text-on-accent"
                            >
                              {badgeCount > 99 ? "99+" : badgeCount}
                            </span>
                          </span>
                        ) : (
                          IconComp
                        )
                      }
                      href={n.page ?? `${onDashboard ? "" : "/dashboard"}#${n.id}`}
                      isSelected={selected === n.id}
                      onClick={n.page ? undefined : () => onSelect?.(n.id)}
                      endContent={
                        badgeCount > 0 ? (
                          <Badge
                            label={badgeCount > 99 ? "99+" : String(badgeCount)}
                            variant="blue"
                          />
                        ) : undefined
                      }
                    />
                  );
                })}
            </SideNavSection>
          ))}
    </SideNav>
  );

  return (
    <AppShell
      sideNav={sideNav}
      variant="wash"
      height="auto"
      className={mode === "admin" ? "universe-glass-shell admin-red-shell" : "universe-glass-shell"}
    >
      <ToastViewport />
      <RecordingDock />
      <RealtimeBridge enabled={isDemo ? Boolean(clientSession) : Boolean(clientSession || apiAuthed)} />
      {/* centred, so the space beside the content is the same on the side-panel side and on the far right */}
      {/* Home fits the screen on laptops and up: let this wrapper shrink to the viewport instead of growing with content */}
      <div className="relative z-10 flex w-full flex-1 justify-center lg:has-[#home]:min-h-0">{children}</div>
    </AppShell>
  );
}

function RealtimeBridge({ enabled }: { enabled: boolean }) {
  useRealtimeSync(enabled);
  return null;
}
