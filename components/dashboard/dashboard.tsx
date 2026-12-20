"use client";

// Student home after sign-in. Frame: Astryx AppShell + SideNav (the dashboard template's charts are left out:
// a student's home is lists and next steps, not analytics). Every section is anchored, so the nav jumps to it.
import NextLink from "next/link";
import { OfficialBadge } from "@/components/dashboard/official-badge";
import { photoOf } from "@/lib/people";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  CalendarDays,
  NotebookPen,
  Plus,
  MessageCircle,
  Megaphone,
  Moon,
  ShoppingBag,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { List, ListItem } from "@astryxdesign/core/List";
import { AppFrame } from "@/components/dashboard/app-frame";
import { formatRelativeTime } from "@/components/dashboard/feature-ui";
import { DashboardPets } from "@/components/dashboard/dashboard-pets";
import { WelcomeTour } from "@/components/dashboard/welcome-tour";
import { MusicBar } from "@/components/dashboard/music-bar";
import { InlineLoader } from "@/components/dashboard/feature-ui";
import { readDemoNotes } from "@/components/dashboard/notes-demo";
import { universities, universityName } from "@/components/landing/universities";
import { useColorMode } from "@/components/theme-mode";
import { useProfile } from "@/components/dashboard/profile-store";
import { SupporterBadge } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import { useStored } from "@/components/dashboard/local-store";
import { useChats } from "@/components/dashboard/use-chats";
import { avatarUrl, profileSteps, useMe } from "@/components/dashboard/use-me";
import { ampm, nextClass, useMinute } from "@/components/dashboard/routine-page";
import type { Slot } from "@/components/dashboard/use-me";
import { api } from "@/lib/api";
import { useCachedValue, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { resolveDemoStudent, usePeers, usePeople } from "@/components/dashboard/use-peers";
import { useNotifications } from "@/components/dashboard/use-notifications";
import type { DeadlineItem } from "@/lib/data/platform-data";
import { readDemoSpaces, type Space, type SpacePost } from "@/components/dashboard/spaces-store";
import type { Product } from "@/components/dashboard/samples";
import {
  deadlines,
  marketItems,
  spacePosts,
} from "@/components/dashboard/demo-data";
import { currentSemester, deptName } from "@/components/auth/departments";
import { DishariBot } from "@/components/dashboard/dishari-bot";

type IconType = LucideIcon;

// Read the clock in the browser only and tick every second so the live time stays accurate
const subscribeClock = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
let lastStamp = "";
function getNowSnapshot() {
  const now = new Date();
  const h = now.getHours();
  const hello =
    h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
  const day = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const time = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  const next = `${hello}|${day} · ${currentSemester(now)} · ${time}`;
  if (next !== lastStamp) lastStamp = next;
  return lastStamp;
}
function useToday() {
  return useSyncExternalStore(
    subscribeClock,
    getNowSnapshot,
    () => "Hello|",
  ).split("|");
}

type HomeData = {
  spaces: (SpacePost & { _createdAt?: string })[];
  deadlines: DeadlineItem[];
  notes: { id: string; name: string; kind: string; updatedAt: string }[];
  marketplace: (Product & { _createdAt?: string })[];
};

/** What an empty Home card shows: as tall as three filled rows, so the grid keeps its shape */
function EmptyCard({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex min-h-[188px] flex-1 flex-col items-center justify-center gap-2 px-6 pb-8 text-center lg:min-h-0">
      <span className="grid size-11 place-items-center rounded-full bg-accent/12 text-accent">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="text-[15px] font-semibold text-primary">{title}</span>
      <span className="max-w-[40ch] text-balance text-[13px] leading-relaxed text-secondary">{text}</span>
    </div>
  );
}

/** A titled card; the id lets the side nav jump straight to it */
function Panel({
  id,
  title,
  eyebrow,
  action,
  empty,
  emptyAction,
  children,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  /** Shown instead of the list when there's nothing to list, centered in the card's free space */
  empty?: ReactNode;
  /** Replaces action while empty, e.g. "Join a space" instead of "See all" */
  emptyAction?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="h-full scroll-mt-6">
      <Card padding={4} width="100%" height="100%">
        <VStack gap={2} height="100%">
          <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
            <VStack gap={0.5}>
              {/* hidden on laptops so three rows fit without the page scrolling */}
              {eyebrow && (
                <span className="lg:hidden">
                  <Text type="supporting" color="secondary">
                    {eyebrow}
                  </Text>
                </span>
              )}
              <span id={`${id}-title`}>
                <Heading level={2} accessibilityLevel={2}>
                  {title}
                </Heading>
              </span>
            </VStack>
            {empty ? emptyAction : action}
          </HStack>
          {/* laptops: rows that don't fit wrap into a hidden second column, so a short screen drops a row instead of scrolling */}
          <div className={`${empty ? "" : "pt-1 "}flex min-h-0 flex-1 flex-col lg:overflow-hidden lg:[&>ul]:h-full lg:[&>ul]:flex-wrap lg:[&>ul>li]:w-full`}>
            {empty ?? children}
          </div>
        </VStack>
      </Card>
    </section>
  );
}

/** One headline number with what it means */
function Stat({
  icon: Icon,
  label,
  value,
  detail,
  href,
}: {
  icon: IconType;
  label: string;
  value: string;
  detail: string;
  href: string;
}) {
  return (
    <NextLink
      href={href}
      className="group @container block h-full rounded-[var(--radius-card,1rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Card padding={3} width="100%" height="100%">
        {/* Icon above the text while the tile is narrow (two to a row on a phone), beside it once there is room */}
        <div className="flex min-w-0 flex-col items-start gap-2 @[200px]:flex-row @[200px]:gap-3">
          <span className="glass-icon-orb grid size-10 shrink-0 place-items-center rounded-full bg-accent-bg/12 text-accent">
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 break-words">
            <Text type="supporting" color="secondary" className="break-words">
              {label}
            </Text>
            <span className="break-words text-[18px] font-semibold leading-tight tracking-[-0.01em] text-primary sm:text-[20px]">
              {value}
            </span>
            <Text type="supporting" color="secondary" className="break-words">
              {detail}
            </Text>
          </div>
        </div>
      </Card>
    </NextLink>
  );
}

export function Dashboard() {
  const profile = useProfile();
  const demo = useMonetizationDemo();
  const me = useMe();
  const steps = profileSteps(me?.profile ?? {});
  const todo = steps.filter(([, done]) => !done).map(([t]) => t);
  const [current, setCurrent] = useState("home");
  const [menu, setMenu] = useState<"requests" | "notifications" | null>(null);
  const { items: notifications, unreadCount: unread, markRead } = useNotifications(profile.username);
  const [peers, setPeers] = usePeers();
  const people = usePeople();
  const connectionCount = people?.connections.length;
  const incomingPeople = peers.incoming.map((id) => {
    const match = people?.incoming.find(
      (p) => p.username.toLowerCase() === id.toLowerCase(),
    );
    if (match) {
      return {
        ...resolveDemoStudent(id),
        id,
        name: match.name,
        username: match.username,
        university: match.university,
        department: match.department,
        year: match.year,
        avatar: match.photo ?? resolveDemoStudent(id).avatar,
      };
    }
    return { ...resolveDemoStudent(id), id };
  });
  const reqCount = incomingPeople.length;
  const firstName = profile.name.split(/\s+/)[0];
  const [hello, today] = useToday();
  const [localRoutine] = useStored<Slot[]>("routine", []);
  const routine = isDemo ? localRoutine : (me?.profile.routine ?? []);
  const minute = useMinute();
  const upNext = routine.length && minute ? nextClass(routine, minute) : null;
  const cachedNoteCount = useCachedValue<number>("dashboard:noteCount");
  // The four Home cards come from /api/dashboard and are all about you, so a new account starts empty
  const home = useCachedValue<HomeData>("dashboard:home");
  useEffect(() => {
    if (isDemo) return;
    api<HomeData & { noteCount: number }>("/dashboard").then(
      (d) => {
        writeCache("dashboard:noteCount", d.noteCount);
        writeCache("dashboard:home", d);
      },
      () => {},
    );
  }, []);
  const homeLoading = !isDemo && home == null;
  const demoNoteCount = useSyncExternalStore(
    (cb) => {
      addEventListener("storage", cb);
      return () => removeEventListener("storage", cb);
    },
    () => readDemoNotes().nodes.length,
    () => undefined,
  );
  const { isDark, toggle } = useColorMode();
  const noteCount = isDemo ? demoNoteCount : (cachedNoteCount ?? undefined);
  const chatListUnread = (useChats(isDemo ? 5000 : 0).chats ?? []).reduce((n, c) => n + c.unread, 0);
  const liveUnreadChats = useCachedValue<number>("realtime:unreadChats");
  const unreadChats = isDemo ? chatListUnread : (liveUnreadChats ?? chatListUnread);

  const cachedSpaces = useCachedValue<Space[]>("spaces");
  const allSpaces = isDemo ? readDemoSpaces() : (cachedSpaces ?? readDemoSpaces());
  const uniLogo = (short?: string | null) =>
    short && universities.some((u) => u.short === short) ? `/logos/${short.toLowerCase()}.webp` : undefined;
  const spaceAvatar = (p: { from: string; official?: boolean; spaceId?: string; spaceName?: string; spaceAvatar?: string | null; spaceUniversity?: string | null }) => {
    if (p.spaceAvatar) return p.spaceAvatar;
    const match = allSpaces.find(
      (s) =>
        (p.spaceId && s.id === p.spaceId) ||
        s.name.toLowerCase() === (p.spaceName || p.from).toLowerCase() ||
        s.name.toLowerCase() === p.from.toLowerCase(),
    );
    // no logo of its own: its university's logo; an official notice comes from your own university
    return match?.avatar || uniLogo(p.spaceUniversity ?? match?.university) || photoOf(p.from) || (p.official ? uniLogo(profile.university) : undefined);
  };
  const spaceLabel = (p: { from: string; spaceName?: string }) =>
    /^class representative$/i.test(p.from.trim()) && p.spaceName
      ? p.spaceName
      : p.spaceName && p.spaceName.trim()
        ? p.spaceName
        : p.from;
  const homeSpaces = isDemo ? spacePosts.slice(0, 3) : (home?.spaces ?? []);
  const homeDeadlines = isDemo
    ? deadlines
    : (home?.deadlines ?? []).map((d) => ({ date: d.date, title: d.title, inDays: d.inDays }));
  const homeNotes = isDemo
    ? readDemoNotes()
        .nodes.filter((n) => n.kind !== "folder")
        .sort((a, b) => b.updated.localeCompare(a.updated))
        .slice(0, 3)
        .map((n) => ({ id: n.id, name: n.name, kind: n.kind, updatedAt: n.updated }))
    : (home?.notes ?? []);
  const homeMarket = isDemo
    ? marketItems.slice(0, 3)
    : (home?.marketplace ?? []).map((p) => ({
        title: p.title,
        price: `৳${p.price.toLocaleString("en-IN")}`,
        where: p.university,
        time: formatRelativeTime(p._createdAt, p.posted < 24 ? `${p.posted} h ago` : `${Math.round(p.posted / 24)} d ago`),
        photo: p.image,
      }));


  return (
    <AppFrame selected={current} onSelect={setCurrent} onDashboard>
      <div
        id="home"
        className="flex min-h-full w-full flex-1 flex-col gap-4 px-5 pt-6 pb-1 sm:px-7 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:gap-3 lg:px-8 lg:pt-6 lg:pb-0"
      >
        {/* Greeting */}
        <header className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-4 sm:flex sm:flex-nowrap sm:justify-between sm:gap-3">
          <div className="contents sm:flex sm:min-w-0 sm:items-center sm:gap-4">
            <span className="col-start-1 row-start-1 sm:contents">
              <NextLink
                href="/settings#profile"
                aria-label="Open profile settings"
                title="Profile settings"
                className="glass-avatar-ring inline-flex rounded-full ring-2 ring-accent-bg ring-offset-2 ring-offset-surface transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <Avatar name={me?.name ?? profile.name} src={avatarUrl(me)} size={60} />
              </NextLink>
            </span>
            <div className="col-span-2 row-start-2 sm:contents">
          <VStack gap={2}>
            <Text type="supporting" color="secondary" className="tabular-nums">
              {today}
            </Text>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[28px] lg:text-[32px]">
                {hello}, {firstName}
              </h1>
              <div className="flex items-center gap-2.5">
                <NextLink
                  href="/dishari"
                  title="Ask Dishari AI"
                  className="glass-accent-pill flex items-center gap-1.5 rounded-full bg-accent/15 px-3.5 py-1.5 text-[14px] font-medium text-accent transition-colors hover:bg-accent/25 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Sparkles className="glitter-icon size-4" aria-hidden />
                  Ask Dishari
                </NextLink>
                <NextLink
                  href="/dishari"
                  aria-label="Open Dishari AI"
                  className="group -my-1 inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <DishariBot size={48} />
                </NextLink>
              </div>
            </div>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <span className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 dark:text-blue-400">
                <BadgeCheck className="size-4" aria-hidden />
                Verified student
              </span>
              {demo.isSelfSupporter && <SupporterBadge compact />}
              <Text type="body" color="secondary">
                · {universityName(profile.university)} · {deptName(profile.department)} ·{" "}
                {profile.year}
              </Text>
            </HStack>
          </VStack>
            </div>
          </div>
          {/* the open music player takes the profile chip's room instead of squeezing the greeting */}
          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-2 justify-self-end sm:gap-2.5 [&:has([data-music-open])_[data-profile-chip]]:hidden">
            <MusicBar />
            {/* One quiet chip until the profile is complete; the whole thing opens Settings */}
            {me && todo.length > 0 && (
              <NextLink
                href="/settings"
                data-profile-chip
                title={`Next: ${todo[0]}`}
                className="glass-pill hidden items-center sm:flex gap-2 rounded-full border border-border px-3 py-1 text-[12px] text-secondary transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
              >
                Profile {Math.round(((steps.length - todo.length) / steps.length) * 100)}%
                <span aria-hidden className="h-1 w-10 overflow-hidden rounded-full bg-border">
                  <span className="block h-full rounded-full bg-accent-bg" style={{ width: `${Math.round(((steps.length - todo.length) / steps.length) * 100)}%` }} />
                </span>
              </NextLink>
            )}
            {/* Light / Dark mode toggle */}
            <button
              type="button"
              onClick={toggle}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="glass-pill relative grid size-10 place-items-center rounded-full border border-blue-500/35 bg-blue-500/12 text-blue-600 shadow-xs transition-colors hover:bg-blue-500/20 focus-visible:outline-2 focus-visible:outline-accent dark:text-blue-400"
            >
              {isDark ? (
                <Sun className="size-[18px] text-yellow-500" aria-hidden />
              ) : (
                <Moon className="size-[18px] text-indigo-500" aria-hidden />
              )}
            </button>

            {/* Requests received */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Requests received (${reqCount})`}
                aria-expanded={menu === "requests"}
                onClick={() =>
                  setMenu((m) => (m === "requests" ? null : "requests"))
                }
                className="glass-pill relative grid size-10 place-items-center rounded-full border border-violet-500/35 bg-violet-500/12 text-violet-600 shadow-xs transition-colors hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-accent dark:text-violet-400"
              >
                <UserPlus className="size-[18px]" aria-hidden />
                {reqCount > 0 && (
                  <span
                    aria-live="polite"
                    className="pointer-events-none absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-surface"
                  >
                    {reqCount > 99 ? "99+" : reqCount}
                  </span>
                )}
              </button>
              {menu === "requests" && (
                <div className="glass-popover absolute right-0 z-30 mt-2 w-80 max-sm:fixed max-sm:inset-x-4 max-sm:top-24 max-sm:w-auto rounded-2xl border border-border bg-surface p-4 shadow-lg">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-primary">
                      Requests received
                    </span>
                    <NextLink
                      href="/peers"
                      onClick={() => setMenu(null)}
                      className="text-[12px] font-medium text-accent hover:underline"
                    >
                      Open Find Peers
                    </NextLink>
                  </div>
                  {incomingPeople.length ? (
                    <ul className="flex flex-col divide-y divide-border">
                      {incomingPeople.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <NextLink
                            href="/peers"
                            onClick={() => setMenu(null)}
                            className="-m-1 flex min-w-0 items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-wash"
                          >
                            <Avatar name={s.name} src={s.avatar} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-medium leading-snug text-primary">
                                {s.name}
                              </div>
                              <div className="truncate text-[12px] text-secondary">
                                {s.university} · {deptName(s.department)} · {s.year}
                              </div>
                            </div>
                          </NextLink>
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              label="Decline"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                setPeers((p) => ({
                                  ...p,
                                  incoming: p.incoming.filter((x) => x !== s.id),
                                }))
                              }
                            />
                            <Button
                              label="Accept"
                              size="sm"
                              variant="primary"
                              onClick={() =>
                                setPeers((p) => ({
                                  ...p,
                                  incoming: p.incoming.filter((x) => x !== s.id),
                                  connections: [s.id, ...p.connections],
                                }))
                              }
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Text type="supporting" color="secondary">
                      No pending connection requests.
                    </Text>
                  )}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
                aria-expanded={menu === "notifications"}
                onClick={() =>
                  setMenu((m) =>
                    m === "notifications" ? null : "notifications",
                  )
                }
                className="glass-pill relative grid size-10 place-items-center rounded-full border border-amber-500/35 bg-amber-500/12 text-amber-600 shadow-xs transition-colors hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-accent dark:text-amber-400"
              >
                <Bell className="size-[18px]" aria-hidden />
                {unread > 0 && (
                  <span
                    aria-live="polite"
                    className="pointer-events-none absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-surface"
                  >
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </button>
              {menu === "notifications" && (
                <div className="glass-popover absolute right-0 z-30 mt-2 w-80 max-sm:fixed max-sm:inset-x-4 max-sm:top-24 max-sm:w-auto rounded-2xl border border-border bg-surface p-4 shadow-lg">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-primary">
                      Notifications
                    </span>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={() => void markRead()}
                        className="text-[12px] font-medium text-accent hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length ? (
                    <ul className="flex flex-col divide-y divide-border">
                      {notifications.map((n) => {
                        const isRead = Boolean(n.readAt);
                        const inviteMatch = n.kind === "group_invite" ? n.href.match(/invite=([^&]+)/) : null;
                        const inviteGroupId = inviteMatch?.[1] ?? null;
                        const commuteParams =
                          n.kind === "commute_join"
                            ? new URLSearchParams(n.href.split("?")[1] ?? "")
                            : null;
                        const joinKind = commuteParams?.get("joinKind");
                        const joinItemId = commuteParams?.get("itemId");
                        const joinRequester = commuteParams?.get("requester") ?? n.actorUsername;
                        return (
                          <li key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                            {inviteGroupId ? (
                              <div className="flex flex-col gap-2">
                                <div className="flex flex-col gap-0.5">
                                  <span
                                    className={`text-[13px] leading-snug ${isRead ? "text-secondary" : "font-medium text-primary"}`}
                                  >
                                    {n.title}
                                  </span>
                                  <span className="text-[12px] text-secondary">
                                    {formatRelativeTime(n.createdAt)}
                                  </span>
                                </div>
                                {!isRead && (
                                  <div className="flex items-center gap-2">
                                    <Button
                                      label="Accept"
                                      size="sm"
                                      variant="primary"
                                      onClick={() => {
                                        if (!isDemo) {
                                          void api(`/chats/groups/${encodeURIComponent(inviteGroupId)}/respond`, {
                                            method: "POST",
                                            body: { action: "accept" },
                                          }).then(() => void markRead(n.id));
                                        } else {
                                          void markRead(n.id);
                                        }
                                        setMenu(null);
                                      }}
                                    />
                                    <Button
                                      label="Decline"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => {
                                        if (!isDemo) {
                                          void api(`/chats/groups/${encodeURIComponent(inviteGroupId)}/respond`, {
                                            method: "POST",
                                            body: { action: "decline" },
                                          }).then(() => void markRead(n.id));
                                        } else {
                                          void markRead(n.id);
                                        }
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            ) : joinKind && joinItemId && joinRequester ? (
                              <div className="flex flex-col gap-2">
                                <div className="flex flex-col gap-0.5">
                                  <span
                                    className={`text-[13px] leading-snug ${isRead ? "text-secondary" : "font-medium text-primary"}`}
                                  >
                                    {n.title}
                                  </span>
                                  <span className="text-[12px] text-secondary">
                                    {formatRelativeTime(n.createdAt)}
                                  </span>
                                </div>
                                {!isRead && (
                                  <div className="flex items-center gap-2">
                                    <Button
                                      label="Accept"
                                      size="sm"
                                      variant="primary"
                                      onClick={() => {
                                        if (!isDemo) {
                                          void api(
                                            `/items/${encodeURIComponent(joinKind)}/${encodeURIComponent(joinItemId)}/respond`,
                                            {
                                              method: "PATCH",
                                              body: { username: joinRequester, status: "accepted" },
                                            },
                                          ).then(() => void markRead(n.id));
                                        } else {
                                          void markRead(n.id);
                                        }
                                      }}
                                    />
                                    <Button
                                      label="Decline"
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => {
                                        if (!isDemo) {
                                          void api(
                                            `/items/${encodeURIComponent(joinKind)}/${encodeURIComponent(joinItemId)}/respond`,
                                            {
                                              method: "PATCH",
                                              body: { username: joinRequester, status: "declined" },
                                            },
                                          ).then(() => void markRead(n.id));
                                        } else {
                                          void markRead(n.id);
                                        }
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            ) : (
                              <NextLink
                                href={n.href}
                                onClick={() => {
                                  void markRead(n.id);
                                  setMenu(null);
                                }}
                                className="-m-1 flex flex-col gap-0.5 rounded-lg p-1 transition-colors hover:bg-wash"
                              >
                                <span
                                  className={`text-[13px] leading-snug ${isRead ? "text-secondary" : "font-medium text-primary"}`}
                                >
                                  {n.title}
                                </span>
                                <span className="text-[12px] text-secondary">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </NextLink>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <Text type="supporting" color="secondary">
                      No notifications yet.
                    </Text>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Headline numbers: balanced 2x2 on phones/tablets, 4 across on desktop */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <Stat
            icon={Users}
            label="Total connections"
            value={connectionCount === undefined ? "–" : String(connectionCount)}
            detail="Students you're connected with"
            href="/connections"
          />
          <Stat
            icon={CalendarDays}
            label={!upNext || upNext.wait >= 1440 ? "Next class" : "Next class in"}
            value={!upNext ? "No classes" : upNext.wait < 60 ? `${upNext.wait} min` : upNext.wait < 1440 ? `${Math.floor(upNext.wait / 60)} h ${upNext.wait % 60} min` : `${upNext.slot.day.slice(0, 3)}, ${ampm(upNext.slot.start)}`}
            detail={upNext ? `${upNext.slot.course}${upNext.slot.room ? ` · ${upNext.slot.room}` : ""}` : "Add your routine"}
            href="/routine"
          />
          <Stat
            icon={NotebookPen}
            label="Total notes"
            value={noteCount === undefined ? "–" : String(noteCount)}
            detail="Notes and PDFs in My Notes"
            href="/notes"
          />
          <Stat
            icon={CalendarClock}
            label="Next deadline"
            value={homeDeadlines[0] ? `In ${homeDeadlines[0].inDays} days` : "All clear"}
            detail={homeDeadlines[0]?.title ?? "No upcoming deadlines"}
            href="/deadlines"
          />
        </div>

        <div className="grid grid-cols-1 items-stretch gap-4 lg:mt-2 lg:gap-x-3 lg:gap-y-5 lg:flex-1 lg:grid-rows-[minmax(180px,1fr)_minmax(180px,1fr)] lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <Panel
            id="space"
            eyebrow="Campus & clubs"
            title="Spaces"
            action={<Button label="See all" size="sm" variant="primary" href="/spaces" />}
            emptyAction={<Button label="Join a space" size="sm" variant="primary" icon={<Plus className="size-4" />} href="/spaces" />}
            empty={!homeLoading && !homeSpaces.length ? <EmptyCard icon={Megaphone} title="No space posts yet" text="Join a space to see its latest posts here." /> : undefined}
          >
            <List hasDividers edge="flush" density="compact">
              {homeLoading ? (
                <InlineLoader label="Loading spaces updates…" />
              ) : homeSpaces.map((p) => (
                <ListItem
                  key={p.title}
                  align="start"
                  href="/spaces"
                  startContent={<Avatar name={spaceLabel(p)} src={spaceAvatar(p)} size="md" />}
                  label={<Text type="body">{p.title}</Text>}
                  description={
                    <HStack gap={1.5} vAlign="center" wrap="wrap">
                      <span className="inline-flex items-center gap-1 text-[13px] text-secondary">
                        <span>{spaceLabel(p)}</span>
                        {p.official && <OfficialBadge />}
                      </span>
                      <Text type="supporting" color="secondary">
                        · {formatRelativeTime((p as { _createdAt?: string })._createdAt, p.time)}
                      </Text>
                      {!p.official && <Badge label={p.kind} />}
                    </HStack>
                  }
                />
              ))}
            </List>
          </Panel>

          <Panel
            id="deadlines"
            eyebrow="From your academic calendar"
            title="Deadlines"
            action={<Button label="See all" size="sm" variant="primary" href="/deadlines" />}
            emptyAction={<Button label="Add a deadline" size="sm" variant="primary" icon={<Plus className="size-4" />} href="/deadlines" />}
            empty={!homeLoading && !homeDeadlines.length ? <EmptyCard icon={CalendarClock} title="No upcoming deadlines" text="Add a deadline and the nearest ones will show up here." /> : undefined}
          >
            <List hasDividers edge="flush" density="compact">
              {homeLoading ? (
                <InlineLoader label="Loading deadlines…" />
              ) : homeDeadlines.map((d) => (
                <ListItem
                  key={d.title}
                  href="/deadlines"
                  startContent={
                    <span className="grid w-12 shrink-0 place-items-center rounded-xl bg-accent-bg/12 py-1.5 text-center text-[12px] font-semibold leading-tight text-accent">
                      {d.date.split(" ")[0]}
                      <span className="text-[11px] font-medium uppercase">
                        {d.date.split(" ")[1]}
                      </span>
                    </span>
                  }
                  label={<Text type="body">{d.title}</Text>}
                  description={`In ${d.inDays} days`}
                />
              ))}
            </List>
          </Panel>

          <Panel
            id="notes"
            eyebrow="My Notes"
            title="Recent Notes"
            action={<Button label="See all" size="sm" variant="primary" href="/notes" />}
            emptyAction={<Button label="Create a note" size="sm" variant="primary" icon={<Plus className="size-4" />} href="/notes" />}
            empty={!homeLoading && !homeNotes.length ? <EmptyCard icon={NotebookPen} title="No notes yet" text="Your latest notes and PDFs will show up here." /> : undefined}
          >
            <List hasDividers edge="flush" density="compact">
              {homeLoading ? (
                <InlineLoader label="Loading notes…" />
              ) : homeNotes.map((n) => (
                <ListItem
                  key={n.id}
                  href="/notes"
                  startContent={
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
                      <NotebookPen className="size-4" aria-hidden />
                    </span>
                  }
                  label={<Text type="body">{n.name}</Text>}
                  description={`${n.kind === "pdf" ? "PDF" : n.kind === "image" ? "Photo" : "Note"} · edited ${formatRelativeTime(n.updatedAt)}`}
                />
              ))}
            </List>
          </Panel>

          <Panel
            id="market"
            eyebrow="Marketplace"
            title="New Near You"
            action={
              <Button label="See all" size="sm" variant="primary" href="/marketplace" />
            }
            emptyAction={<Button label="Sell an item" size="sm" variant="primary" icon={<Plus className="size-4" />} href="/marketplace" />}
            empty={!homeLoading && !homeMarket.length ? <EmptyCard icon={ShoppingBag} title="Nothing for sale yet" text="New listings from students will show up here." /> : undefined}
          >
            <List hasDividers edge="flush" density="compact">
              {homeLoading ? (
                <InlineLoader label="Loading marketplace items…" />
              ) : homeMarket.map((m) => (
                <ListItem
                  key={m.title}
                  href="/marketplace"
                  startContent={<Avatar name={m.title} src={m.photo} size="md" />}
                  label={<Text type="body">{m.title}</Text>}
                  description={`${m.where} · ${m.time}`}
                  endContent={
                    <span className="font-semibold text-primary">
                      {m.price}
                    </span>
                  }
                />
              ))}
            </List>
          </Panel>
        </div>
        <DashboardPets />
      </div>
      <WelcomeTour />
    </AppFrame>
  );
}
