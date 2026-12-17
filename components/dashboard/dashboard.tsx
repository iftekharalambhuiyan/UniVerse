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
  MessageCircle,
  Sparkles,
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
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { AppFrame } from "@/components/dashboard/app-frame";
import { DashboardPets } from "@/components/dashboard/dashboard-pets";
import { MusicBar } from "@/components/dashboard/music-bar";
import { InlineLoader } from "@/components/dashboard/feature-ui";
import { readDemoNotes } from "@/components/dashboard/notes-demo";
import { universityName } from "@/components/landing/universities";
import { useProfile } from "@/components/dashboard/profile-store";
import { useStored } from "@/components/dashboard/local-store";
import { useChats } from "@/components/dashboard/use-chats";
import { avatarUrl, profileSteps, useMe } from "@/components/dashboard/use-me";
import { ampm, nextClass, useMinute } from "@/components/dashboard/routine-page";
import type { Slot } from "@/components/dashboard/use-me";
import { api } from "@/lib/api";
import { readCache, useCachedValue, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { resolveDemoStudent, usePeers, usePeople } from "@/components/dashboard/use-peers";
import { useNotifications } from "@/components/dashboard/use-notifications";
import { useItemKind } from "@/components/dashboard/use-items";
import type { DeadlineItem } from "@/lib/data/platform-data";
import { readDemoSpaces, type Space, type SpacePost } from "@/components/dashboard/spaces-store";
import type { CommuteGroup, Product } from "@/components/dashboard/samples";
import {
  commuteGroups,
  deadlines,
  marketItems,
  spacePosts,
} from "@/components/dashboard/demo-data";
import { currentSemester, deptName } from "@/components/auth/departments";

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
    h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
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

function WavingRobot() {
  return (
    <span className="dishari-robot-body relative inline-flex size-12 shrink-0 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- transparent 256px WebP mascot cutout */}
      <img
        src="/dishari-robot.webp?v=3"
        alt=""
        width={48}
        height={48}
        className="dishari-robot-tilt size-12 object-contain drop-shadow-[0_6px_14px_rgba(37,99,235,0.28)] transition-transform duration-200 group-hover:scale-110"
      />
    </span>
  );
}

/** A titled card; the id lets the side nav jump straight to it */
function Panel({
  id,
  title,
  eyebrow,
  action,
  children,
}: {
  id: string;
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="h-full scroll-mt-6">
      <Card padding={4} width="100%" height="100%">
        <VStack gap={3}>
          <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
            <VStack gap={0.5}>
              {eyebrow && (
                <Text type="supporting" color="secondary">
                  {eyebrow}
                </Text>
              )}
              <span id={`${id}-title`}>
                <Heading level={2} accessibilityLevel={2}>
                  {title}
                </Heading>
              </span>
            </VStack>
            {action}
          </HStack>
          {children}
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

function formatRelativeTime(iso: string) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return diffDay === 1 ? "Yesterday" : `${diffDay} d ago`;
}

export function Dashboard() {
  const profile = useProfile();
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
  const apiSpaces = useItemKind<SpacePost>("spaces");
  const apiDeadlines = useItemKind<DeadlineItem>("deadlines");
  const apiGroups = useItemKind<CommuteGroup>("commute-groups");
  const apiMarket = useItemKind<Product>("marketplace");
  useEffect(() => {
    if (isDemo || readCache<number>("dashboard:noteCount") !== null) return;
    api<{ noteCount: number }>("/dashboard").then(
      (d) => writeCache("dashboard:noteCount", d.noteCount),
      () => {},
    );
  }, []);
  const demoNoteCount = useSyncExternalStore(
    (cb) => {
      addEventListener("storage", cb);
      return () => removeEventListener("storage", cb);
    },
    () => readDemoNotes().nodes.length,
    () => undefined,
  );
  const noteCount = isDemo ? demoNoteCount : (cachedNoteCount ?? undefined);
  const chatListUnread = (useChats(5000).chats ?? []).reduce((n, c) => n + c.unread, 0);
  const liveUnreadChats = useCachedValue<number>("realtime:unreadChats");
  const unreadChats = isDemo ? chatListUnread : (liveUnreadChats ?? chatListUnread);

  const cachedSpaces = useCachedValue<Space[]>("spaces");
  const allSpaces = isDemo ? readDemoSpaces() : (cachedSpaces ?? readDemoSpaces());
  const spaceAvatar = (p: { from: string; spaceId?: string; spaceName?: string }) => {
    const match = allSpaces.find(
      (s) =>
        (p.spaceId && s.id === p.spaceId) ||
        s.name.toLowerCase() === (p.spaceName || p.from).toLowerCase() ||
        s.name.toLowerCase() === p.from.toLowerCase(),
    );
    return match?.avatar || photoOf(p.from) || undefined;
  };
  const spaceLabel = (p: { from: string; spaceName?: string }) =>
    /^class representative$/i.test(p.from.trim()) && p.spaceName
      ? p.spaceName
      : p.spaceName && p.spaceName.trim()
        ? p.spaceName
        : p.from;
  const homeSpaces = isDemo ? spacePosts.slice(0, 3) : (apiSpaces.rows ?? []).slice(0, 3);
  const homeDeadlines = isDemo
    ? deadlines
    : (apiDeadlines.rows ?? [])
        .slice()
        .sort((a, b) => a.inDays - b.inDays)
        .slice(0, 3)
        .map((d) => ({
          date: d.date,
          title: d.title,
          inDays: d.inDays,
        }));
  const homeCommute = isDemo
    ? commuteGroups
    : (apiGroups.rows ?? []).slice(0, 2).map((g) => ({
        route: `${g.from} to ${g.to}`,
        when: `${g.days}, ${g.time}`,
        seats: `${g.seatsLeft} of ${g.seats} seats left`,
        members: g.members,
        status: (g.seatsLeft <= 2 ? "confirmed" : "forming") as "confirmed" | "forming",
      }));
  const homeMarket = isDemo
    ? marketItems.slice(0, 2)
    : (apiMarket.rows ?? []).slice(0, 2).map((p) => ({
        title: p.title,
        price: `৳${p.price.toLocaleString("en-IN")}`,
        where: p.university,
        time: p.posted < 24 ? `${p.posted} h ago` : `${Math.round(p.posted / 24)} d ago`,
        photo: p.image,
      }));


  return (
    <AppFrame selected={current} onSelect={setCurrent} onDashboard>
      <div
        id="home"
        className="flex min-h-full w-full flex-1 flex-col gap-4 px-5 pt-6 pb-1 sm:px-7 lg:px-8 lg:pt-9 lg:pb-1"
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
                  <WavingRobot />
                </NextLink>
              </div>
            </div>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <span className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 dark:text-blue-400">
                <BadgeCheck className="size-4" aria-hidden />
                Verified student
              </span>
              <Text type="body" color="secondary">
                · {universityName(profile.university)} · {deptName(profile.department)} ·{" "}
                {profile.year}
              </Text>
            </HStack>
          </VStack>
            </div>
          </div>
          <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-2 justify-self-end sm:gap-2.5">
            <MusicBar />
            {/* One quiet chip until the profile is complete; the whole thing opens Settings */}
            {me && todo.length > 0 && (
              <NextLink
                href="/settings"
                title={`Next: ${todo[0]}`}
                className="glass-pill hidden items-center sm:flex gap-2 rounded-full border border-border px-3 py-1 text-[12px] text-secondary transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
              >
                Profile {Math.round(((steps.length - todo.length) / steps.length) * 100)}%
                <span aria-hidden className="h-1 w-10 overflow-hidden rounded-full bg-border">
                  <span className="block h-full rounded-full bg-accent-bg" style={{ width: `${Math.round(((steps.length - todo.length) / steps.length) * 100)}%` }} />
                </span>
              </NextLink>
            )}
            {/* Messages */}
            <NextLink
              href="/chat"
              aria-label={`Messages${unreadChats ? ` (${unreadChats} unread)` : ""}`}
              className="glass-pill relative grid size-10 place-items-center rounded-full border border-blue-500/35 bg-blue-500/12 text-blue-600 shadow-xs transition-colors hover:bg-blue-500/20 focus-visible:outline-2 focus-visible:outline-accent sm:size-12 dark:text-blue-400"
            >
              <MessageCircle className="size-5 sm:size-6" aria-hidden />
              {unreadChats > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-bg px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-surface">
                  {unreadChats}
                </span>
              )}
            </NextLink>

            {/* Requests received */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Requests received (${reqCount})`}
                aria-expanded={menu === "requests"}
                onClick={() =>
                  setMenu((m) => (m === "requests" ? null : "requests"))
                }
                className="glass-pill relative grid size-10 place-items-center rounded-full border border-violet-500/35 bg-violet-500/12 text-violet-600 shadow-xs transition-colors hover:bg-violet-500/20 focus-visible:outline-2 focus-visible:outline-accent sm:size-12 dark:text-violet-400"
              >
                <UserPlus className="size-5 sm:size-6" aria-hidden />
                {reqCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-bg px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-surface">
                    {reqCount}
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
                className="glass-pill relative grid size-10 place-items-center rounded-full border border-amber-500/35 bg-amber-500/12 text-amber-600 shadow-xs transition-colors hover:bg-amber-500/20 focus-visible:outline-2 focus-visible:outline-accent sm:size-12 dark:text-amber-400"
              >
                <Bell className="size-5 sm:size-6" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-bg px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-surface">
                    {unread}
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

        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <Panel
            id="space"
            eyebrow="Campus & clubs"
            title="Spaces"
            action={<Button label="See all" size="sm" variant="primary" href="/spaces" />}
          >
            <List hasDividers edge="flush" density="compact">
              {!isDemo && apiSpaces.rows === null ? (
                <InlineLoader label="Loading spaces updates…" />
              ) : homeSpaces.map((p) => (
                <ListItem
                  key={p.title}
                  align="start"
                  startContent={<Avatar name={spaceLabel(p)} src={spaceAvatar(p)} size="md" />}
                  label={<Text type="body">{p.title}</Text>}
                  description={
                    <HStack gap={1.5} vAlign="center" wrap="wrap">
                      <span className="inline-flex items-center gap-1 text-[13px] text-secondary">
                        <span>{spaceLabel(p)}</span>
                        {p.official && <OfficialBadge />}
                      </span>
                      <Text type="supporting" color="secondary">
                        · {p.time}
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
          >
            <List hasDividers edge="flush" density="compact">
              {!isDemo && apiDeadlines.rows === null ? (
                <InlineLoader label="Loading deadlines…" />
              ) : homeDeadlines.map((d) => (
                <ListItem
                  key={d.title}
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
            id="commute"
            eyebrow="Commute"
            title="Your ride groups"
            action={
              <Button label="See all rides" size="sm" variant="primary" href="/commute" />
            }
          >
            <List hasDividers edge="flush" density="compact">
              {!isDemo && apiGroups.rows === null ? (
                <InlineLoader label="Loading commute groups…" />
              ) : homeCommute.map((g) => (
                <ListItem
                  key={g.route}
                  startContent={
                    <StatusDot
                      variant={
                        g.status === "confirmed" ? "success" : "warning"
                      }
                      label={
                        g.status === "confirmed"
                          ? "Confirmed"
                          : "Still forming"
                      }
                    />
                  }
                  label={<Text type="body">{g.route}</Text>}
                  description={`${g.when} · ${g.seats} · with ${g.members.slice(0, 3).join(", ")}`}
                  endContent={
                    <span className="hidden -space-x-2 sm:flex">
                      {g.members.slice(0, 4).map((m) => (
                        <Avatar key={m} name={m} src={photoOf(m)} size="sm" />
                      ))}
                    </span>
                  }
                />
              ))}
            </List>
          </Panel>

          <Panel
            id="market"
            eyebrow="Marketplace"
            title="New near you"
            action={
              <Button label="See all" size="sm" variant="primary" href="/marketplace" />
            }
          >
            <List hasDividers edge="flush" density="compact">
              {!isDemo && apiMarket.rows === null ? (
                <InlineLoader label="Loading marketplace items…" />
              ) : homeMarket.map((m) => (
                <ListItem
                  key={m.title}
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
    </AppFrame>
  );
}
