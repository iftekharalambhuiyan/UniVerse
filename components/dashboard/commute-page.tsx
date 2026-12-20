"use client";

// Commute: regular groups looking for members, and one-off "leaving at" rides. Ask to join, or post your own.
import { photoOf } from "@/lib/people";
import { universities } from "@/components/landing/universities";
import { UniMark } from "@/components/landing/uni-mark";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Car, Clock, MapPin, Wallet, type LucideIcon, Plus, Users } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
  InlineLoader,
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { api } from "@/lib/api";
import { ProfileDialog } from "@/components/dashboard/profile-dialog";
import { RouteDialog, type RouteInfo } from "@/components/dashboard/route-dialog";
import { useStored } from "@/components/dashboard/local-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import { useMe } from "@/components/dashboard/use-me";
import {
  MODES,
  commuteGroupsAll,
  ridesAll,
  type CommuteGroup,
  type Gender,
  type Ride,
} from "@/components/dashboard/samples";

const WHO = ["Everyone", "Female only", "Male only"] as const;
const GENDERS: Gender[] = ["Anyone", "Female only", "Male only"];

const matches = (q: string, ...fields: string[]) =>
  !q.trim() ||
  fields.some((f) => f.toLowerCase().includes(q.trim().toLowerCase()));

/** The university a place names, if any: "BUET", "SUST main gate", "Jahangirnagar University", "Dhaka University" (= University of Dhaka) */
function uniAt(place: string) {
  const p = place.toLowerCase();
  const words = new Set(place.split(/[^A-Za-z]+/));
  const ofX = p.match(/([a-z]+) university/)?.[1];
  return universities.find(
    (u) =>
      words.has(u.short) ||
      p.includes(u.name.toLowerCase()) ||
      (ofX !== undefined && u.name.toLowerCase() === `university of ${ofX}`),
  );
}

/** Costs typed as a bare number ("60", "60 tk") get the taka sign; anything worded is kept as written */
function money(cost: string) {
  const n = cost.trim().match(/^(?:tk\.?|taka|৳)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:tk\.?|taka|৳)?$/i)?.[1];
  return n ? `৳${n}` : cost;
}

/** Converts any bare 24h or 12h time (e.g. "8:10", "Today, 17:30", "15:00") so it always mentions AM or PM */
function ensureAmPm(value: string): string {
  if (!value) return value;
  return value.replace(/\b(\d{1,2}):(\d{2})(?!\s*[AaPp][Mm]\b)/g, (_, hRaw: string, m: string) => {
    const h = Number(hRaw);
    if (Number.isNaN(h) || h < 0 || h > 23) return `${hRaw}:${m}`;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${suffix}`;
  });
}

function Place({ label, place }: { label: string; place: string }) {
  const u = uniAt(place);
  const isFrom = label.toLowerCase() === "from";
  const iconTone = isFrom
    ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
    : "bg-rose-500/12 text-rose-600 dark:text-rose-400";
  const labelTone = isFrom
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-rose-600 dark:text-rose-400";
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {u ? (
        <UniMark short={u.short} className={`size-7 shrink-0 rounded-lg ring-2 ${isFrom ? "ring-emerald-500/50" : "ring-rose-500/50"}`} />
      ) : (
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-lg ${iconTone}`}>
          <MapPin className="size-4" />
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className={`text-[11px] font-semibold uppercase leading-4 tracking-wider ${labelTone}`}>
          {label}
        </span>
        <span title={u?.name ?? place} className="line-clamp-2 min-w-0 text-[16px] font-semibold leading-snug text-primary">
          {place}
        </span>
      </span>
    </span>
  );
}

/** From and To side by side in a soft panel, an arrow between them */
function Route({ from, to }: { from: string; to: string }) {
  return (
    // side by side with an arrow when the card is wide enough; stacked with a dashed line joining the two icons when narrow
    <span className="relative grid grid-cols-1 gap-3 before:absolute before:bottom-[34px] before:left-[13px] before:top-[34px] before:border-l-2 before:border-dashed before:border-border @sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @sm:items-center @sm:gap-3 @sm:before:hidden">
      <Place label="From" place={from} />
      <span aria-hidden className="hidden size-7 place-items-center rounded-full bg-gradient-to-r from-emerald-500/15 to-rose-500/15 text-primary @sm:grid">
        <ArrowRight className="size-3.5" />
      </span>
      <Place label="To" place={to} />
    </span>
  );
}

/** One small fact about a ride (transport, seats, cost…) as an icon chip */
function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-500/12 px-2.5 py-1 text-[12px] font-medium text-primary dark:bg-white/10">
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {children}
    </span>
  );
}

const TONES = {
  blue: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  green: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  yellow: "bg-amber-500/18 text-amber-700 dark:text-amber-300",
  purple: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
};

/** A status pill (Your post, Owner, Female only…) in the same row and shape as the facts */
function Tag({ label, tone }: { label: string; tone: keyof typeof TONES }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONES[tone]}`}>
      {label}
    </span>
  );
}

/** The shared card for groups and rides: when + badges, route, facts, note, then person and actions */
function RideCard(props: {
  /** departure time; days for a regular group */
  departs: string;
  days?: string;
  topRight?: ReactNode;
  badges: ReactNode;
  from: string;
  to: string;
  facts: ReactNode;
  note?: string;
  person: ReactNode;
  actions: ReactNode;
}) {
  return (
    <Card padding={5} width="100%" height="100%" className="flex flex-col">
      <div className="@container flex h-full flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <span className="flex flex-col gap-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                <Clock className="size-3" aria-hidden />
                Departs
              </span>
              <span className="text-[20px] font-semibold leading-tight text-primary">
                {props.departs}
                {props.days && <span className="text-[14px] font-medium text-secondary"> · {props.days}</span>}
              </span>
            </span>
            {props.topRight}
          </div>
          <Route from={props.from} to={props.to} />
          <div className="flex flex-wrap gap-2">
            {props.badges}
            {props.facts}
          </div>
          {props.note && (
            <p className="line-clamp-2 text-[14px] leading-relaxed text-secondary">{props.note}</p>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-1">
          {props.person}
          {props.actions}
        </div>
      </div>
    </Card>
  );
}

function genderBlockReason(groupGender: Gender, userGender?: string): string | null {
  const g = (userGender ?? "").trim().toLowerCase();
  if (groupGender === "Female only" && g !== "female") return "Female only";
  if (groupGender === "Male only" && g !== "male") return "Male only";
  return null;
}

function JoinButton(props: {
  id: string;
  label: string;
  isMine: boolean;
  isAsked?: boolean;
  joinStatus?: string | null;
  blockedReason?: string | null;
  onToggleAsk?: (next: boolean) => void;
  onRemove: () => void;
  onDetails: () => void;
}) {
  return (
    <HStack gap={2} wrap="wrap">
      <Button label="Details" size="sm" variant="secondary" onClick={props.onDetails} />
      <JoinAction {...props} />
    </HStack>
  );
}

function JoinAction({
  id,
  label,
  isMine,
  isAsked,
  joinStatus,
  blockedReason,
  onToggleAsk,
  onRemove,
}: {
  id: string;
  label: string;
  isMine: boolean;
  isAsked?: boolean;
  joinStatus?: string | null;
  blockedReason?: string | null;
  onToggleAsk?: (next: boolean) => void;
  onRemove: () => void;
  onDetails?: () => void;
}) {
  const [asked, setAsked] = useStored<string[]>("commute-asked", []);
  const showToast = useToast();
  if (isMine)
    return (
      <Button
        label="Remove post"
        size="sm"
        variant="ghost"
        onClick={onRemove}
      />
    );
  const has = isDemo ? asked.includes(id) : Boolean(isAsked);
  if (has) {
    if (joinStatus === "accepted") {
      return <Badge label="Accepted" variant="blue" />;
    }
    if (joinStatus === "declined") {
      return (
        <Button
          label="Declined"
          size="sm"
          variant="secondary"
          isDisabled
        />
      );
    }
    return (
      <Button
        label="Requested · Cancel"
        size="sm"
        variant="secondary"
        onClick={() => {
          if (isDemo) setAsked((a) => a.filter((x) => x !== id));
          else onToggleAsk?.(false);
        }}
      />
    );
  }
  if (blockedReason) {
    return (
      <Button
        label={blockedReason}
        size="sm"
        variant="secondary"
        isDisabled
      />
    );
  }
  return (
    <Button
      label={label}
      size="sm"
      variant="primary"
      onClick={() => {
        if (isDemo) setAsked((a) => [...a, id]);
        else onToggleAsk?.(true);
        showToast({
          body: "Request sent. You'll see their reply in your notifications.",
        });
      }}
    />
  );
}

export function CommutePage() {
  const profile = useProfile();
  const userGender = useMe()?.profile.gender;
  const [tab, setTab] = useState<"groups" | "rides" | "my-groups" | "history">("my-groups");
  const [q, setQ] = useState("");
  const [who, setWho] = useState<(typeof WHO)[number]>("Everyone");
  const [askedLocal] = useStored<string[]>("commute-asked", []);
  const [mine, setMine] = useStored<{ groups: CommuteGroup[]; rides: Ride[] }>(
    "commute-mine",
    { groups: [], rides: [] },
  );
  const apiGroups = useItemKind<CommuteGroup>("commute-groups");
  const apiRides = useItemKind<Ride>("rides");
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<RouteInfo | null>(null);
  const [person, setPerson] = useState<{ name: string; username?: string } | null>(null);

  const allGroups: (CommuteGroup & { _owner?: string; _ownerName?: string; _requestCount?: number; _myJoinStatus?: string | null })[] = isDemo
    ? [...mine.groups, ...commuteGroupsAll]
    : (apiGroups.rows ?? []);
  const allRides: (Ride & { _owner?: string; _requestCount?: number; _myJoinStatus?: string | null })[] = isDemo
    ? [...mine.rides, ...ridesAll]
    : (apiRides.rows ?? []);
  const groupsLoading = !isDemo && apiGroups.rows === null;
  const ridesLoading = !isDemo && apiRides.rows === null;
  const myIds = new Set(
    isDemo
      ? [...mine.groups, ...mine.rides].map((x) => x.id)
      : [
          ...(apiGroups.rows ?? []).filter((x) => x._mine).map((x) => x.id),
          ...(apiRides.rows ?? []).filter((x) => x._mine).map((x) => x.id),
        ],
  );
  const askedIds = new Set(
    isDemo
      ? askedLocal
      : [
          ...(apiGroups.rows ?? []).filter((x) => x._responded.includes("join")).map((x) => x.id),
          ...(apiRides.rows ?? []).filter((x) => x._responded.includes("join")).map((x) => x.id),
        ],
  );

  const creatorOf = (g: CommuteGroup & { _ownerName?: string }) =>
    g._ownerName?.trim() || g.members[0] || "Unknown";

  const fitsWho = (g: Gender) =>
    who === "Everyone" || g === who || g === "Anyone";
  const groups = allGroups.filter(
    (g) => fitsWho(g.gender) && matches(q, g.from, g.to, g.mode, g.university),
  );
  const rides = allRides.filter(
    (r) =>
      fitsWho(r.gender) &&
      matches(q, r.from, r.to, r.mode, r.university, r.when),
  );
  const myGroups = allGroups.filter(
    (g) =>
      (myIds.has(g.id) ||
        askedIds.has(g.id) ||
        g.members.some((m) => m.toLowerCase() === profile.name.toLowerCase())) &&
      fitsWho(g.gender) &&
      matches(q, g.from, g.to, g.mode, g.university),
  );
  const historyRides = allRides.filter(
    (r) =>
      (myIds.has(r.id) || askedIds.has(r.id)) &&
      fitsWho(r.gender) &&
      matches(q, r.from, r.to, r.mode, r.university, r.when),
  );
  const groupPages = usePaged(groups, 4, `${q}|${who}`);
  const ridePages = usePaged(rides, 4, `${q}|${who}`);
  const myGroupPages = usePaged(myGroups, 4, `${q}|${who}`);
  const historyPages = usePaged(historyRides, 4, `${q}|${who}`);

  const removeGroup = (id: string) => {
    if (isDemo) setMine((m) => ({ ...m, groups: m.groups.filter((x) => x.id !== id) }));
    else void apiGroups.remove(id);
  };
  const removeRide = (id: string) => {
    if (isDemo) setMine((m) => ({ ...m, rides: m.rides.filter((x) => x.id !== id) }));
    else void apiRides.remove(id);
  };
  const groupActions = (g: (typeof allGroups)[number]) => (
    <JoinButton
      id={g.id}
      onDetails={() =>
        setDetail({
          from: g.from, to: g.to, note: g.note,
          rows: [["Created by", creatorOf(g)], ["Days", g.days], ["Time", ensureAmPm(g.time)], ["Transport", g.mode], ["Seats left", `${g.seatsLeft} of ${g.seats}`], ["Cost", money(g.cost)], ["Who", g.gender], ["University", g.university]],
          people: { title: `Members (${g.members.length})`, names: g.members, usernames: g._owner ? { [creatorOf(g)]: g._owner } : undefined, hidden: !!g.hideMembers && !myIds.has(g.id) },
        })
      }
      label="Ask to join"
      isMine={myIds.has(g.id)}
      isAsked={askedIds.has(g.id)}
      joinStatus={g._myJoinStatus}
      blockedReason={genderBlockReason(g.gender, userGender)}
      onToggleAsk={(next) => void (next ? apiGroups.respond(g.id, "join") : apiGroups.unrespond(g.id, "join"))}
      onRemove={() => removeGroup(g.id)}
    />
  );
  const rideActions = (r: (typeof allRides)[number]) => (
    <JoinButton
      id={r.id}
      onDetails={() =>
        setDetail({
          from: r.from, to: r.to, note: r.note,
          rows: [["When", ensureAmPm(r.when)], ["Transport", r.mode], ["Seats", String(r.seatsLeft)], ["Cost", money(r.cost)], ["Who", r.gender], ["University", r.university]],
          people: { title: "Posted by", names: [r.by], usernames: r._owner ? { [r.by]: r._owner } : undefined },
        })
      }
      label="Join this ride"
      isMine={myIds.has(r.id)}
      isAsked={askedIds.has(r.id)}
      joinStatus={r._myJoinStatus}
      blockedReason={genderBlockReason(r.gender, userGender)}
      onToggleAsk={(next) => void (next ? apiRides.respond(r.id, "join") : apiRides.unrespond(r.id, "join"))}
      onRemove={() => removeRide(r.id)}
    />
  );
  /** Avatar, name and a short line under it; opens the person's profile */
  const personButton = (name: string, username: string | undefined, line: string) => (
    <button
      type="button"
      onClick={() => setPerson({ name, username })}
      className="group/person flex min-w-0 items-center gap-2.5 rounded-full pr-2 text-left focus-visible:outline-2 focus-visible:outline-accent"
    >
      <Avatar name={name} src={photoOf(name)} size="md" />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-[13px] font-medium text-primary group-hover/person:underline">{name}</span>
        <span className="block truncate text-[12px] text-secondary">{line}</span>
      </span>
    </button>
  );
  const groupFacts = (g: (typeof allGroups)[number]) => (
    <>
      <Fact icon={Car}>{g.mode}</Fact>
      <Fact icon={Users}>{g.seatsLeft} of {g.seats} seats left</Fact>
      <Fact icon={Wallet}>{money(g.cost)}</Fact>
    </>
  );
  const rideFacts = (r: (typeof allRides)[number]) => (
    <>
      <Fact icon={Car}>{r.mode}</Fact>
      <Fact icon={Users}>{r.seatsLeft} {r.seatsLeft === 1 ? "seat" : "seats"} left</Fact>
      <Fact icon={Wallet}>{money(r.cost)}</Fact>
    </>
  );
  const genderBadge = (g: Gender) => g !== "Anyone" && <Tag label={g} tone="purple" />;

  return (
    <FeaturePage
      id="commute"
      title="Commute"
      description="Share the ride to campus with students on your route, every day or just once."
      action={
        <Button
          label="Post a ride"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setOpen(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
          hasDivider
        >
          <Tab
            value="groups"
            label="Looking For Members"
            endContent={<Badge label={String(groups.length)} />}
          />
          <Tab
            value="rides"
            label="One-Off Rides"
            endContent={<Badge label={String(rides.length)} />}
          />
          <Tab
            value="my-groups"
            label="My Groups"
            endContent={<Badge label={String(myGroups.length)} />}
          />
          <Tab
            value="history"
            label="Commute History"
            endContent={<Badge label={String(historyRides.length)} />}
          />
        </TabList>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <SearchBox
            label="Search rides"
            placeholder="Search by area, campus or transport, e.g. Mirpur"
            value={q}
            onChange={setQ}
          />
          <Chips options={WHO} value={who} onChange={setWho} />
        </div>

        {tab === "groups" ? (
          groupsLoading ? (
            <PageLoader variant="grid" label="Loading commute groups…" />
          ) : groups.length ? (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                {groupPages.page.map((g) => (
                  <RideCard
                    key={g.id}
                    departs={ensureAmPm(g.time)}
                    days={g.days}
                    topRight={myIds.has(g.id) && <Tag label="Your post" tone="blue" />}
                    badges={genderBadge(g.gender)}
                    from={g.from}
                    to={g.to}
                    facts={groupFacts(g)}
                    note={g.note}
                    person={personButton(creatorOf(g), g._owner, `${g.university} · ${g.members.length} ${g.members.length === 1 ? "member" : "members"}`)}
                    actions={groupActions(g)}
                  />
                ))}
              </div>
              {groupPages.pager}
            </>
          ) : (
            <Empty
              title="No groups match"
              body="Try another area, or post a group for your route."
            />
          )
        ) : tab === "rides" ? (ridesLoading ? (
          <PageLoader variant="grid" label="Loading rides…" />
        ) : rides.length ? (
          <>
            <div className="grid gap-4 lg:grid-cols-2">
              {ridePages.page.map((r) => (
                <RideCard
                  key={r.id}
                  departs={ensureAmPm(r.when)}
                  topRight={myIds.has(r.id) && <Tag label="Your post" tone="blue" />}
                  badges={genderBadge(r.gender)}
                  from={r.from}
                  to={r.to}
                  facts={rideFacts(r)}
                  note={r.note}
                  person={personButton(r.by, r._owner, r.university)}
                  actions={rideActions(r)}
                />
              ))}
            </div>
            {ridePages.pager}
          </>
        ) : (
          <Empty
            title="Nobody is leaving on that route yet"
            body="Post your ride and others can join you."
          />
        )) : tab === "my-groups" ? (groupsLoading ? (
          <PageLoader variant="grid" label="Loading your groups…" count={4} />
        ) : myGroups.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {myGroupPages.page.map((g) => (
                  <RideCard
                    key={g.id}
                    departs={ensureAmPm(g.time)}
                    days={g.days}
                    topRight={myIds.has(g.id) && <Tag label="Your post" tone="blue" />}
                    badges={genderBadge(g.gender)}
                    from={g.from}
                    to={g.to}
                    facts={groupFacts(g)}
                    person={personButton(creatorOf(g), g._owner, `${g.university} · ${g.members.length} ${g.members.length === 1 ? "member" : "members"}`)}
                    actions={groupActions(g)}
                  />
              ))}
            </div>
            {myGroupPages.pager}
          </>
        ) : (
          <Empty
            title="You haven't joined any commute groups yet"
            body="Groups you post, belong to, or request to join will appear here."
          />
        )) : (ridesLoading ? (
          <PageLoader variant="grid" label="Loading history…" count={4} />
        ) : historyRides.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {historyPages.page.map((r) => (
                  <RideCard
                    key={r.id}
                    departs={ensureAmPm(r.when)}
                    badges={genderBadge(r.gender)}
                    from={r.from}
                    to={r.to}
                    facts={rideFacts(r)}
                    person={personButton(r.by, r._owner, r.university)}
                    actions={rideActions(r)}
                  />
              ))}
            </div>
            {historyPages.pager}
          </>
        ) : (
          <Empty
            title="No ride history yet"
            body="One-off rides you post or request to join will show up here."
          />
        ))}
      </VStack>

      {detail && <RouteDialog info={detail} onClose={() => setDetail(null)} onPerson={(name, username) => setPerson({ name, username })} />}
      {person && <ProfileDialog name={person.name} username={person.username} onClose={() => setPerson(null)} />}
      <RideDialog
        isOpen={open}
        onOpenChange={setOpen}
        onPost={(post) => {
          if (isDemo) {
            setMine((m) =>
              post.kind === "group"
                ? { ...m, groups: [post.group, ...m.groups] }
                : { ...m, rides: [post.ride, ...m.rides] },
            );
          } else if (post.kind === "group") {
            void apiGroups.create(post.group);
          } else {
            void apiRides.create(post.ride);
          }
          setTab(post.kind === "group" ? "groups" : "rides");
        }}
        by={profile.name}
        university={profile.university}
      />
    </FeaturePage>
  );
}

const RIDE_HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const RIDE_MINS = ["00", "10", "15", "20", "30", "40", "45", "50"];

function formatRideTime(hhmm: string) {
  if (!hhmm || !hhmm.includes(":")) return "";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function RideTimePicker({
  label,
  value,
  onChange,
  error,
  withDay = false,
  day = "Today",
  onDayChange,
}: {
  label: string;
  value: string;
  onChange: (hhmm: string) => void;
  error?: string;
  withDay?: boolean;
  day?: "Today" | "Tomorrow";
  onDayChange?: (d: "Today" | "Tomorrow") => void;
}) {
  const [open, setOpen] = useState(false);
  const parsed = value && value.includes(":") ? value.split(":") : null;
  const h24 = parsed ? Number(parsed[0]) : 8;
  const mStr = parsed ? parsed[1] : "00";
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 || 12;

  const setParts = (h: number, m: string, p: "AM" | "PM") => {
    let nextH = h % 12;
    if (p === "PM") nextH += 12;
    onChange(`${String(nextH).padStart(2, "0")}:${m}`);
  };

  const display = value
    ? withDay
      ? `${day}, ${formatRideTime(value)}`
      : formatRideTime(value)
    : "";

  return (
    <>
      <div
        onClick={() => setOpen(true)}
        className="cursor-pointer [&_input]:cursor-pointer"
      >
        <TextInput
          label={label}
          placeholder="Select time"
          value={display}
          status={errorOf(error)}
          isReadOnly
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen(true);
            }
          }}
        />
      </div>

      <Dialog isOpen={open} onOpenChange={setOpen} width={340}>
        <DialogHeader title={label} onOpenChange={() => setOpen(false)} />
        <div className="pt-4">
          {withDay && onDayChange && (
            <div className="mb-3 flex gap-1.5">
              {(["Today", "Tomorrow"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDayChange(d)}
                  className={`flex-1 rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
                    day === d
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
              Period
            </span>
            <div className="flex gap-1">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setParts(hour12, mStr, p)}
                  className={`rounded-lg px-3 py-1 text-[12px] font-semibold transition-colors ${
                    value && period === p
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Hour
          </p>
          <div className="mb-3 grid grid-cols-6 gap-1">
            {RIDE_HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setParts(h, mStr, period)}
                className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
                  value && hour12 === h
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Minute
          </p>
          <div className="grid grid-cols-4 gap-1">
            {RIDE_MINS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setParts(hour12, m, period)}
                className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
                  value && mStr === m
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <HStack gap={2} hAlign="end" className="mt-4">
            <Button
              label="Select"
              size="sm"
              variant="primary"
              onClick={() => {
                if (!value) setParts(hour12, mStr, period);
                setOpen(false);
              }}
            />
          </HStack>
        </div>
      </Dialog>
    </>
  );
}

function RideDialog({
  isOpen,
  onOpenChange,
  onPost,
  by,
  university,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onPost: (
    p: { kind: "group"; group: CommuteGroup } | { kind: "ride"; ride: Ride },
  ) => void;
  by: string;
  university: string;
}) {
  const showToast = useToast();
  const empty = {
    kind: "group",
    from: "",
    to: "",
    time: "",
    days: "",
    when: "",
    mode: "",
    seats: "3",
    cost: "",
    gender: "Anyone",
    note: "",
  };
  const [f, setF] = useState(empty);
  const [leaveDay, setLeaveDay] = useState<"Today" | "Tomorrow">("Today");
  const [showMembers, setShowMembers] = useState(true); // visible to everyone unless the creator turns it off
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const isGroup = f.kind === "group";

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.from.trim()) e.from = "Where do you start?";
    if (!f.to.trim()) e.to = "Where are you going?";
    if (isGroup && !f.time.trim()) e.time = "What time do you leave?";
    if (isGroup && !f.days.trim()) e.days = "Which days?";
    if (!isGroup && !f.when.trim()) e.when = "When are you leaving?";
    if (!f.mode) e.mode = "Choose how you travel.";
    setErrors(e);
    if (Object.keys(e).length) return false;
    const id = `mine-${Date.now().toString(36)}`;
    const seats = Number(f.seats);
    const gender = f.gender as Gender;
    const note = f.note.trim() || "Message me if you're on this route.";
    const cost = money(f.cost.trim()) || "Split equally";
    if (isGroup)
      onPost({
        kind: "group",
        group: {
          id,
          from: f.from.trim(),
          to: f.to.trim(),
          days: f.days.trim(),
          time: formatRideTime(f.time.trim()) || f.time.trim(),
          mode: f.mode,
          seatsLeft: seats,
          seats: seats + 1,
          cost,
          members: [by],
          university,
          gender,
          note,
          ...(showMembers ? {} : { hideMembers: true }),
        },
      });
    else
      onPost({
        kind: "ride",
        ride: {
          id,
          from: f.from.trim(),
          to: f.to.trim(),
          when: `${leaveDay}, ${formatRideTime(f.when.trim()) || f.when.trim()}`,
          mode: f.mode,
          seatsLeft: seats,
          cost,
          by,
          university,
          gender,
          note,
        },
      });
    setF(empty);
    setShowMembers(true);
    showToast({ body: "Posted. Students on your route can now ask to join." });
    return true;
  };

  return (
    <PostDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Post a ride"
      subtitle={`Visible to verified students. Posting as ${by}.`}
      submitLabel="Post"
      onSubmit={submit}
    >
      <SegmentedControl
        label="Kind of ride"
        value={f.kind}
        onChange={set("kind")}
        layout="fill"
      >
        <SegmentedControlItem
          value="group"
          label="Regular group"
          icon={<Users className="size-4" />}
        />
        <SegmentedControlItem
          value="ride"
          label="One-off ride"
          icon={<Clock className="size-4" />}
        />
      </SegmentedControl>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="From"
          placeholder="e.g. Mirpur 10"
          value={f.from}
          onChange={set("from")}
          status={errorOf(errors.from)}
        />
        <TextInput
          label="To"
          placeholder="e.g. BUET"
          value={f.to}
          onChange={set("to")}
          status={errorOf(errors.to)}
        />
        {isGroup ? (
          <>
            <TextInput
              label="Days"
              placeholder="e.g. Sun to Thu"
              value={f.days}
              onChange={set("days")}
              status={errorOf(errors.days)}
            />
            <RideTimePicker
              label="Leaves at"
              value={f.time}
              onChange={set("time")}
              error={errors.time}
            />
          </>
        ) : (
          <RideTimePicker
            label="Leaving"
            value={f.when}
            onChange={set("when")}
            error={errors.when}
            withDay
            day={leaveDay}
            onDayChange={setLeaveDay}
          />
        )}
        <Selector
          label="Transport"
          placeholder="Choose"
          options={MODES}
          value={f.mode || undefined}
          onChange={set("mode")}
          status={errorOf(errors.mode)}
        />
        <Selector
          label="Seats to fill"
          options={["1", "2", "3", "4", "5", "6"]}
          value={f.seats}
          onChange={set("seats")}
        />
        <TextInput
          label="Cost"
          isOptional
          placeholder="e.g. ৳60 each"
          value={f.cost}
          onChange={set("cost")}
        />
      </div>
      <Selector
        label="Who can join"
        options={GENDERS}
        value={f.gender}
        onChange={set("gender")}
      />
      <TextArea
        label="Note"
        isOptional
        placeholder="Pickup point, how long you'll wait…"
        value={f.note}
        onChange={set("note")}
        rows={2}
      />
      {isGroup && (
        <Switch
          label="Show members to everyone"
          description="Anyone can see who is in the group and open their profile. Turn off to keep it private."
          value={showMembers}
          onChange={setShowMembers}
        />
      )}
    </PostDialog>
  );
}
