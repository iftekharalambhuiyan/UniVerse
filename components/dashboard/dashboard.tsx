"use client";

// Student home after sign-in. Frame: Astryx AppShell + SideNav (the dashboard template's charts are left out:
// a student's home is lists and next steps, not analytics). Every section is anchored, so the nav jumps to it.
import {
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  BadgeCheck,
  BedDouble,
  Bell,
  CalendarClock,
  Car,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Grid } from "@astryxdesign/core/Grid";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { List, ListItem } from "@astryxdesign/core/List";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Link } from "@astryxdesign/core/Link";
import { AppFrame } from "@/components/dashboard/app-frame";
import { universities } from "@/components/landing/universities";
import { useProfile } from "@/components/dashboard/profile-store";
import { useStored } from "@/components/dashboard/local-store";
import { initialPeers, students } from "@/components/dashboard/samples";
import {
  commuteGroups,
  deadlines,
  dishariSuggestions,
  marketItems,
  rooms,
  spacePosts,
} from "@/components/dashboard/demo-data";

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
  const next = `${hello}|${day} · ${time}`;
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
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center" gap={3}>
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
    <a
      href={href}
      className="group rounded-[var(--radius-card,1rem)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Card padding={4} width="100%">
        <HStack gap={3} vAlign="start">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-bg/12 text-accent">
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
          <VStack gap={0.5}>
            <Text type="supporting" color="secondary">
              {label}
            </Text>
            <span className="text-[20px] font-semibold leading-tight tracking-[-0.01em] text-primary">
              {value}
            </span>
            <Text type="supporting" color="secondary">
              {detail}
            </Text>
          </VStack>
        </HStack>
      </Card>
    </a>
  );
}

const NOTIFICATIONS = [
  {
    id: "n1",
    title: "CSE 205 class test moved to Thursday, 10:00 in Room 302",
    time: "35 min ago",
    href: "/spaces",
  },
  {
    id: "n2",
    title: "2 teammate requests waiting in Find Peers",
    time: "2 h ago",
    href: "/peers",
  },
  {
    id: "n3",
    title: "Course registration closes in 4 days",
    time: "Yesterday",
    href: "/deadlines",
  },
];

export function Dashboard() {
  const profile = useProfile();
  const uni = universities.find((u) => u.short === profile.university);
  const [current, setCurrent] = useState("home");
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [menu, setMenu] = useState<"requests" | "notifications" | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [peers, setPeers] = useStored("peers", initialPeers);
  const incomingPeople = peers.incoming
    .map((id) => students.find((s) => s.id === id))
    .filter((s): s is (typeof students)[number] => Boolean(s));
  const unread = NOTIFICATIONS.filter((n) => !readIds.includes(n.id)).length;
  const reqCount = incomingPeople.length;
  const firstName = profile.name.split(/\s+/)[0];
  const [hello, today] = useToday();

  const ask = (e?: FormEvent, text = question) => {
    e?.preventDefault();
    if (!text.trim()) return;
    setAsked(text.trim());
    setQuestion("");
  };

  return (
    <AppFrame selected={current} onSelect={setCurrent} onDashboard>
      <div
        id="home"
        className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      >
        {/* Greeting */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <VStack gap={2}>
            <Text type="supporting" color="secondary" className="tabular-nums">
              {today}
            </Text>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
              {hello}, {firstName}
            </h1>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Badge
                variant="success"
                label="Verified student"
                icon={<BadgeCheck className="size-3.5" />}
              />
              <Text type="body" color="secondary">
                {uni?.name ?? profile.university} · {profile.department} ·{" "}
                {profile.year}
              </Text>
            </HStack>
          </VStack>
          <div className="flex items-center gap-3">
            {/* Requests received */}
            <div className="relative">
              <button
                type="button"
                aria-label={`Requests received (${reqCount})`}
                aria-expanded={menu === "requests"}
                onClick={() =>
                  setMenu((m) => (m === "requests" ? null : "requests"))
                }
                className="relative grid size-12 place-items-center rounded-full border border-border bg-surface text-primary shadow-xs transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
              >
                <UserPlus className="size-6" aria-hidden />
                {reqCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-bg px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-surface">
                    {reqCount}
                  </span>
                )}
              </button>
              {menu === "requests" && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border border-border bg-surface p-4 shadow-lg">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-primary">
                      Requests received
                    </span>
                    <a
                      href="/peers"
                      onClick={() => setMenu(null)}
                      className="text-[12px] font-medium text-accent hover:underline"
                    >
                      Open Find Peers
                    </a>
                  </div>
                  {incomingPeople.length ? (
                    <ul className="flex flex-col divide-y divide-border">
                      {incomingPeople.map((s) => (
                        <li
                          key={s.id}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <a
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
                                {s.university} · {s.department} · {s.year}
                              </div>
                            </div>
                          </a>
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
                className="relative grid size-12 place-items-center rounded-full border border-border bg-surface text-primary shadow-xs transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Bell className="size-6" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent-bg px-1 text-[11px] font-semibold leading-none text-white ring-2 ring-surface">
                    {unread}
                  </span>
                )}
              </button>
              {menu === "notifications" && (
                <div className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border border-border bg-surface p-4 shadow-lg">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-primary">
                      Notifications
                    </span>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setReadIds(NOTIFICATIONS.map((n) => n.id))
                        }
                        className="text-[12px] font-medium text-accent hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <ul className="flex flex-col divide-y divide-border">
                    {NOTIFICATIONS.map((n) => {
                      const isRead = readIds.includes(n.id);
                      return (
                        <li key={n.id} className="py-2.5 first:pt-0 last:pb-0">
                          <a
                            href={n.href}
                            onClick={() => {
                              setReadIds((ids) =>
                                ids.includes(n.id) ? ids : [...ids, n.id],
                              );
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
                              {n.time}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Headline numbers */}
        <Grid columns={{ minWidth: 220, max: 4 }} gap={4}>
          <Stat
            icon={Car}
            label="Next ride"
            value={commuteGroups[0].when}
            detail={commuteGroups[0].route}
            href="/commute"
          />
            <Stat
              icon={Users}
              label="Teammate requests"
              value={`${reqCount} waiting`}
              detail="From Find Peers"
              href="/peers"
            />
          <Stat
            icon={BedDouble}
            label="Accommodation"
            value={`${rooms.length} new matches`}
            detail="Near campus, in your budget"
            href="/accommodation"
          />
          <Stat
            icon={CalendarClock}
            label="Next deadline"
            value={`In ${deadlines[0].inDays} days`}
            detail={deadlines[0].title}
            href="/deadlines"
          />
        </Grid>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          {/* Main column */}
          <div className="flex min-w-0 flex-col gap-6">
            <Panel
              id="space"
              eyebrow={`${profile.university} · ${profile.department.replace(/\s*\(.*\)$/, "")} · ${profile.year}`}
              title="Campus Space"
              action={<Button label="See all" size="sm" href="/spaces" />}
            >
              <List hasDividers edge="flush">
                {spacePosts.map((p) => (
                  <ListItem
                    key={p.title}
                    align="start"
                    startContent={<Avatar name={p.from} size="md" />}
                    label={<Text type="body">{p.title}</Text>}
                    description={
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text type="supporting" color="secondary">
                          {p.from} · {p.time}
                        </Text>
                        {p.official && (
                          <Badge label="Official" variant="blue" />
                        )}
                        {!p.official && <Badge label={p.kind} />}
                      </HStack>
                    }
                  />
                ))}
              </List>
            </Panel>

            <Panel
              id="commute"
              eyebrow="Commute"
              title="Your ride groups"
              action={
                <Button label="See all rides" size="sm" href="/commute" />
              }
            >
              <List hasDividers edge="flush">
                {commuteGroups.map((g) => (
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
                    description={`${g.when} · ${g.seats} · with ${g.members.join(", ")}`}
                    endContent={
                      <span className="flex -space-x-2">
                        {g.members.map((m) => (
                          <Avatar key={m} name={m} size="sm" />
                        ))}
                      </span>
                    }
                  />
                ))}
              </List>
            </Panel>

            <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
              <Panel
                id="market"
                eyebrow="Marketplace"
                title="New near you"
                action={
                  <Button label="See all" size="sm" href="/marketplace" />
                }
              >
                <List hasDividers edge="flush" density="compact">
                  {marketItems.map((m) => (
                    <ListItem
                      key={m.title}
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
              <Panel
                id="accommodation"
                eyebrow="Accommodation"
                title="Matches for you"
                action={
                  <Button label="See all" size="sm" href="/accommodation" />
                }
              >
                <List hasDividers edge="flush" density="compact">
                  {rooms.map((r) => (
                    <ListItem
                      key={r.title}
                      label={<Text type="body">{r.title}</Text>}
                      description={
                        <Text type="supporting" color="secondary">
                          {r.detail}
                        </Text>
                      }
                      endContent={
                        <span className="whitespace-nowrap font-semibold text-primary">
                          {r.price}
                        </span>
                      }
                      align="start"
                    />
                  ))}
                </List>
              </Panel>
            </Grid>
          </div>

          {/* Side column */}
          <div className="flex min-w-0 flex-col gap-6">
            <Card padding={5} width="100%">
              <VStack gap={4}>
                <HStack gap={3} vAlign="center">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 160px webp logos */}
                  <img
                    src={`/logos/${profile.university.toLowerCase()}.webp`}
                    alt=""
                    width={160}
                    height={160}
                    className="size-12 rounded-full bg-logo-plate object-contain p-1.5"
                  />
                  <VStack gap={0.5}>
                    <span className="text-[17px] font-semibold text-primary">
                      {profile.name}
                    </span>
                    <Text type="supporting" color="secondary">
                      @{profile.username} · {profile.university}
                    </Text>
                  </VStack>
                </HStack>
                <ProgressBar
                  label="Profile complete"
                  value={60}
                  hasValueLabel
                />
                <Text type="supporting" color="secondary">
                  Add a photo and your skills so teams can find you in Find
                  Peers.
                </Text>
              </VStack>
            </Card>

            <Panel
              id="deadlines"
              eyebrow="From your academic calendar"
              title="Deadlines"
              action={<Button label="See all" size="sm" href="/deadlines" />}
            >
              <List hasDividers edge="flush">
                {deadlines.map((d) => (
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
              id="dishari"
              eyebrow="Dishari AI"
              title="Ask about rules and fees"
              action={<Button label="Open" size="sm" href="/dishari" />}
            >
              <form onSubmit={ask}>
                <VStack gap={3}>
                  <TextInput
                    label="Your question"
                    isLabelHidden
                    placeholder="e.g. Can I retake a course?"
                    value={question}
                    onChange={setQuestion}
                  />
                  <Button type="submit" label="Ask" variant="primary" />
                </VStack>
              </form>
              {asked ? (
                <Card variant="muted" padding={4} width="100%">
                  <VStack gap={1}>
                    <Text type="supporting" color="secondary">
                      You asked: {asked}
                    </Text>
                    <Text type="body">
                      Dishari answers from your university&apos;s documents and
                      cites the page. It isn&apos;t connected in this demo yet.
                    </Text>
                  </VStack>
                </Card>
              ) : (
                <VStack gap={1}>
                  <Text type="supporting" color="secondary">
                    Try asking
                  </Text>
                  {dishariSuggestions.map((s) => (
                    <Link
                      key={s}
                      href="#dishari"
                      type="supporting"
                      onClick={(e) => (e.preventDefault(), ask(undefined, s))}
                    >
                      {s}
                    </Link>
                  ))}
                </VStack>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
