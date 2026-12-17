"use client";

// Commute: regular groups looking for members, and one-off "leaving at" rides. Ask to join, or post your own.
import { fileAvatarUrl, photoOf } from "@/lib/people";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronRight, Clock, MessageCircle, Plus, Users } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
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
  Meta,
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

function Route({ from, to }: { from: string; to: string }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-[17px] font-semibold leading-snug text-primary">
      {from}
      <ArrowRight className="size-4 text-secondary" aria-label="to" />
      {to}
    </span>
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
  requestCount?: number;
  blockedReason?: string | null;
  onToggleAsk?: (next: boolean) => void;
  onRequests?: () => void;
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
  requestCount = 0,
  blockedReason,
  onToggleAsk,
  onRequests,
  onRemove,
}: {
  id: string;
  label: string;
  isMine: boolean;
  isAsked?: boolean;
  joinStatus?: string | null;
  requestCount?: number;
  blockedReason?: string | null;
  onToggleAsk?: (next: boolean) => void;
  onRequests?: () => void;
  onRemove: () => void;
  onDetails?: () => void;
}) {
  const [asked, setAsked] = useStored<string[]>("commute-asked", []);
  const showToast = useToast();
  if (isMine)
    return (
      <>
        {onRequests && (
          <Button
            label={requestCount > 0 ? `Requests (${requestCount})` : "Requests"}
            size="sm"
            variant={requestCount > 0 ? "primary" : "secondary"}
            onClick={onRequests}
          />
        )}
        <Button
          label="Remove post"
          size="sm"
          variant="ghost"
          onClick={onRemove}
        />
      </>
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
  const [person, setPerson] = useState<string | null>(null);
  const [reqTarget, setReqTarget] = useState<{
    kind: "commute-groups" | "rides";
    id: string;
    title: string;
  } | null>(null);

  const allGroups: (CommuteGroup & { _requestCount?: number; _myJoinStatus?: string | null })[] = isDemo
    ? [...mine.groups, ...commuteGroupsAll]
    : (apiGroups.rows ?? []);
  const allRides: (Ride & { _requestCount?: number; _myJoinStatus?: string | null })[] = isDemo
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
                  <Card key={g.id} padding={5} width="100%">
                    <VStack gap={4}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <VStack gap={1}>
                          <Route from={g.from} to={g.to} />
                          <Meta>
                            {g.days} · {g.time} · {g.mode}
                          </Meta>
                        </VStack>
                        <HStack gap={1.5}>
                          {myIds.has(g.id) && (
                            <Badge label="Your post" variant="blue" />
                          )}
                          {g.gender !== "Anyone" && (
                            <Badge label={g.gender} variant="blue" />
                          )}
                        </HStack>
                      </HStack>
                      <Text type="body" color="secondary">
                        {g.note}
                      </Text>
                      <button
                        type="button"
                        onClick={() => setPerson(creatorOf(g))}
                        className="inline-flex w-fit items-center gap-2 rounded-full pr-2 text-left text-[13px] text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Avatar name={creatorOf(g)} src={photoOf(creatorOf(g))} size="sm" />
                        <span>
                          Created by <span className="font-medium text-primary hover:underline">{creatorOf(g)}</span>
                        </span>
                      </button>
                      <HStack
                        hAlign="between"
                        vAlign="center"
                        gap={3}
                        wrap="wrap"
                      >
                        <HStack gap={3} vAlign="center">
                          {g.members.length > 0 && (!g.hideMembers || myIds.has(g.id)) && (
                            <span className="flex -space-x-2">
                              {g.members.slice(0, 4).map((m) => (
                                <Avatar key={m} name={m} src={photoOf(m)} size="sm" />
                              ))}
                            </span>
                          )}
                          <VStack gap={0}>
                            <Text type="supporting">
                              <strong className="font-semibold">
                                {g.seatsLeft} of {g.seats}
                              </strong>{" "}
                              seats left
                            </Text>
                            <Meta>{g.cost}</Meta>
                          </VStack>
                        </HStack>
                        <JoinButton
                          id={g.id}
                          onDetails={() =>
                            setDetail({
                              from: g.from, to: g.to, note: g.note,
                              rows: [["Created by", creatorOf(g)], ["Days", g.days], ["Time", g.time], ["Transport", g.mode], ["Seats left", `${g.seatsLeft} of ${g.seats}`], ["Cost", g.cost], ["Who", g.gender], ["University", g.university]],
                              people: { title: `Members (${g.members.length})`, names: g.members, hidden: !!g.hideMembers && !myIds.has(g.id) },
                            })
                          }
                          label="Ask to join"
                          isMine={myIds.has(g.id)}
                          isAsked={askedIds.has(g.id)}
                          joinStatus={g._myJoinStatus}
                          requestCount={g._requestCount}
                          blockedReason={genderBlockReason(g.gender, userGender)}
                          onToggleAsk={(next) =>
                            void (next ? apiGroups.respond(g.id, "join") : apiGroups.unrespond(g.id, "join"))
                          }
                          onRequests={() =>
                            setReqTarget({ kind: "commute-groups", id: g.id, title: `${g.from} → ${g.to}` })
                          }
                          onRemove={() => {
                            if (isDemo) {
                              setMine((m) => ({
                                ...m,
                                groups: m.groups.filter((x) => x.id !== g.id),
                              }));
                            } else {
                              void apiGroups.remove(g.id);
                            }
                          }}
                        />
                      </HStack>
                    </VStack>
                  </Card>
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
                <Card key={r.id} padding={5} width="100%">
                  <VStack gap={4}>
                    <HStack hAlign="between" vAlign="start" gap={3}>
                      <VStack gap={1}>
                        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-accent">
                          <Clock className="size-3.5" aria-hidden />
                          {r.when}
                        </span>
                        <Route from={r.from} to={r.to} />
                      </VStack>
                      <HStack gap={1.5}>
                        {myIds.has(r.id) && (
                          <Badge label="Your post" variant="blue" />
                        )}
                        {r.gender !== "Anyone" && (
                          <Badge label={r.gender} variant="purple" />
                        )}
                      </HStack>
                    </HStack>
                    <Text type="body" color="secondary">
                      {r.note}
                    </Text>
                    <HStack
                      hAlign="between"
                      vAlign="center"
                      gap={3}
                      wrap="wrap"
                    >
                      <HStack gap={3} vAlign="center">
                        <Avatar name={r.by} src={photoOf(r.by)} size="md" />
                        <VStack gap={0}>
                          <Text type="supporting">
                            {r.by} · {r.university}
                          </Text>
                          <Meta>
                            {r.mode} · {r.seatsLeft} seats · {r.cost}
                          </Meta>
                        </VStack>
                      </HStack>
                      <JoinButton
                        id={r.id}
                        onDetails={() =>
                          setDetail({
                            from: r.from, to: r.to, note: r.note,
                            rows: [["When", r.when], ["Transport", r.mode], ["Seats", String(r.seatsLeft)], ["Cost", r.cost], ["Who", r.gender], ["University", r.university]],
                            people: { title: "Posted by", names: [r.by] },
                          })
                        }
                        label="Join this ride"
                        isMine={myIds.has(r.id)}
                        isAsked={askedIds.has(r.id)}
                        joinStatus={r._myJoinStatus}
                        requestCount={r._requestCount}
                        blockedReason={genderBlockReason(r.gender, userGender)}
                        onToggleAsk={(next) =>
                          void (next ? apiRides.respond(r.id, "join") : apiRides.unrespond(r.id, "join"))
                        }
                        onRequests={() =>
                          setReqTarget({ kind: "rides", id: r.id, title: `${r.from} → ${r.to}` })
                        }
                        onRemove={() => {
                          if (isDemo) {
                            setMine((m) => ({
                              ...m,
                              rides: m.rides.filter((x) => x.id !== r.id),
                            }));
                          } else {
                            void apiRides.remove(r.id);
                          }
                        }}
                      />
                    </HStack>
                  </VStack>
                </Card>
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
              {myGroupPages.page.map((g) => {
                const isOwner = myIds.has(g.id);
                const isPending = !isOwner && askedIds.has(g.id);
                return (
                  <Card key={g.id} padding={5} width="100%">
                    <VStack gap={4}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <VStack gap={1}>
                          <Route from={g.from} to={g.to} />
                          <Meta>
                            {g.days} · {g.time} · {g.mode}
                          </Meta>
                        </VStack>
                        <HStack gap={2} wrap="wrap" hAlign="end">
                          <Badge
                            label={isOwner ? "Owner" : isPending ? "Requested" : "Member"}
                            variant={isOwner ? "blue" : isPending ? "yellow" : "green"}
                          />
                          {g.gender !== "Anyone" && (
                            <Badge label={g.gender} variant="blue" />
                          )}
                        </HStack>
                      </HStack>
                      <HStack gap={4} wrap="wrap">
                        <Meta>
                          {g.seatsLeft} of {g.seats} seats left
                        </Meta>
                        <Meta>{g.cost}</Meta>
                        <Meta>{g.university}</Meta>
                      </HStack>
                      <button
                        type="button"
                        onClick={() => setPerson(creatorOf(g))}
                        className="inline-flex w-fit items-center gap-2 rounded-full pr-2 text-left text-[13px] text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Avatar name={creatorOf(g)} src={photoOf(creatorOf(g))} size="sm" />
                        <span>
                          Created by <span className="font-medium text-primary hover:underline">{creatorOf(g)}</span>
                        </span>
                      </button>
                      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                        <HStack gap={2} vAlign="center">
                          <span className="flex -space-x-2">
                            {g.members.slice(0, 4).map((m) => (
                              <Avatar key={m} name={m} src={photoOf(m)} size="sm" />
                            ))}
                          </span>
                          <Meta>{g.members.length} members</Meta>
                        </HStack>
                        <JoinButton
                          id={g.id}
                          onDetails={() =>
                            setDetail({
                              from: g.from, to: g.to, note: g.note,
                              rows: [["Created by", creatorOf(g)], ["Days", g.days], ["Time", g.time], ["Transport", g.mode], ["Seats left", `${g.seatsLeft} of ${g.seats}`], ["Cost", g.cost], ["Who", g.gender], ["University", g.university]],
                              people: { title: `Members (${g.members.length})`, names: g.members, hidden: !!g.hideMembers && !isOwner },
                            })
                          }
                          label="Ask to join"
                          isMine={isOwner}
                          isAsked={askedIds.has(g.id)}
                          joinStatus={g._myJoinStatus}
                          requestCount={g._requestCount}
                          blockedReason={genderBlockReason(g.gender, userGender)}
                          onToggleAsk={(next) =>
                            void (next ? apiGroups.respond(g.id, "join") : apiGroups.unrespond(g.id, "join"))
                          }
                          onRequests={() =>
                            setReqTarget({ kind: "commute-groups", id: g.id, title: `${g.from} → ${g.to}` })
                          }
                          onRemove={() => {
                            if (isDemo) {
                              setMine((m) => ({
                                ...m,
                                groups: m.groups.filter((x) => x.id !== g.id),
                              }));
                            } else {
                              void apiGroups.remove(g.id);
                            }
                          }}
                        />
                      </HStack>
                    </VStack>
                  </Card>
                );
              })}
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
              {historyPages.page.map((r) => {
                const isOwner = myIds.has(r.id);
                return (
                  <Card key={r.id} padding={5} width="100%">
                    <VStack gap={4}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <VStack gap={1}>
                          <Route from={r.from} to={r.to} />
                          <Meta>
                            {r.when} · {r.mode}
                          </Meta>
                        </VStack>
                        <HStack gap={2} wrap="wrap" hAlign="end">
                          <Badge
                            label={isOwner ? "Posted" : "Requested"}
                            variant={isOwner ? "blue" : "green"}
                          />
                          {r.gender !== "Anyone" && (
                            <Badge label={r.gender} variant="blue" />
                          )}
                        </HStack>
                      </HStack>
                      <HStack gap={4} wrap="wrap">
                        <Meta>
                          {r.seatsLeft} {r.seatsLeft === 1 ? "seat" : "seats"} left
                        </Meta>
                        <Meta>{r.cost}</Meta>
                        <Meta>{r.university}</Meta>
                      </HStack>
                      <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                        <HStack gap={2} vAlign="center">
                          <Avatar name={r.by} src={photoOf(r.by)} size="sm" />
                          <Meta>{r.by}</Meta>
                        </HStack>
                        <JoinButton
                          id={r.id}
                          onDetails={() =>
                            setDetail({
                              from: r.from, to: r.to, note: r.note,
                              rows: [["When", r.when], ["Transport", r.mode], ["Seats", String(r.seatsLeft)], ["Cost", r.cost], ["Who", r.gender], ["University", r.university]],
                              people: { title: "Posted by", names: [r.by] },
                            })
                          }
                          label="Join this ride"
                          isMine={isOwner}
                          isAsked={askedIds.has(r.id)}
                          joinStatus={r._myJoinStatus}
                          requestCount={r._requestCount}
                          blockedReason={genderBlockReason(r.gender, userGender)}
                          onToggleAsk={(next) =>
                            void (next ? apiRides.respond(r.id, "join") : apiRides.unrespond(r.id, "join"))
                          }
                          onRequests={() =>
                            setReqTarget({ kind: "rides", id: r.id, title: `${r.from} → ${r.to}` })
                          }
                          onRemove={() => {
                            if (isDemo) {
                              setMine((m) => ({
                                ...m,
                                rides: m.rides.filter((x) => x.id !== r.id),
                              }));
                            } else {
                              void apiRides.remove(r.id);
                            }
                          }}
                        />
                      </HStack>
                    </VStack>
                  </Card>
                );
              })}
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

      {detail && <RouteDialog info={detail} onClose={() => setDetail(null)} onPerson={setPerson} />}
      {person && <ProfileDialog name={person} onClose={() => setPerson(null)} />}
      <RequestsDialog
        target={reqTarget}
        onClose={() => setReqTarget(null)}
        onUpdated={() => {
          if (reqTarget?.kind === "commute-groups") apiGroups.reload(true);
          else if (reqTarget?.kind === "rides") apiRides.reload(true);
        }}
      />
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
    : "Select time";

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-primary">{label}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-[14px] backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          error
            ? "border-red-500/70 bg-white/80 dark:bg-white/[0.06]"
            : open
              ? "border-blue-500/60 bg-blue-500/[0.08]"
              : "border-blue-500/20 bg-white/85 hover:border-blue-500/50 dark:bg-white/[0.06]"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <Clock className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
          <span className={value ? "font-medium text-primary" : "text-secondary"}>
            {display}
          </span>
        </span>
        <ChevronRight
          className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-90" : ""}`}
          aria-hidden
        />
      </button>
      {error && <span className="text-[12px] text-red-500">{error}</span>}

      {open && (
        <div className="mt-1 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3 backdrop-blur-md">
          {withDay && onDayChange && (
            <div className="mb-2.5 flex gap-1.5">
              {(["Today", "Tomorrow"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onDayChange(d)}
                  className={`flex-1 rounded-lg py-1 text-[12px] font-medium transition-colors ${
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

          <div className="mb-2 flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
              Period
            </span>
            <div className="flex gap-1">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setParts(hour12, mStr, p)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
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

          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Hour
          </p>
          <div className="mb-2 grid grid-cols-6 gap-1">
            {RIDE_HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setParts(h, mStr, period)}
                className={`rounded-lg py-1 text-[12px] font-medium transition-colors ${
                  value && hour12 === h
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Minute
          </p>
          <div className="grid grid-cols-4 gap-1">
            {RIDE_MINS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setParts(hour12, m, period);
                  setOpen(false);
                }}
                className={`rounded-lg py-1 text-[12px] font-medium transition-colors ${
                  value && mStr === m
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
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
    const cost = f.cost.trim() || "Split equally";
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

type JoinRequestRow = {
  type: string;
  data: { status?: string } | null;
  createdAt: string;
  name: string;
  username: string;
  university: string;
  avatarV?: string | null;
};

function RequestsDialog({
  target,
  onClose,
  onUpdated,
}: {
  target: { kind: "commute-groups" | "rides"; id: string; title: string } | null;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [rows, setRows] = useState<JoinRequestRow[] | null>(null);
  const [busyUser, setBusyUser] = useState<string | null>(null);

  useEffect(() => {
    if (!target || isDemo) {
      setRows(target ? [] : null);
      return;
    }
    setRows(null);
    api<JoinRequestRow[]>(`/items/${target.kind}/${target.id}/respond`)
      .then(setRows, (e) => {
        showToast({ body: (e as Error).message });
        setRows([]);
      });
  }, [target, showToast]);

  const decide = async (username: string, status: "accepted" | "declined") => {
    if (!target) return;
    setBusyUser(username);
    try {
      await api(`/items/${target.kind}/${target.id}/respond`, {
        method: "PATCH",
        body: { username, status },
      });
      setRows((cur) =>
        cur
          ? cur.map((r) => (r.username === username ? { ...r, data: { ...r.data, status } } : r))
          : cur,
      );
      showToast({ body: status === "accepted" ? "Request accepted." : "Request declined." });
      onUpdated();
    } catch (e) {
      showToast({ body: (e as Error).message });
    } finally {
      setBusyUser(null);
    }
  };

  return (
    <Dialog isOpen={target !== null} onOpenChange={(o) => !o && onClose()} width={520}>
      {target && (
        <>
          <DialogHeader
            title="Join requests"
            subtitle={target.title}
            onOpenChange={onClose}
          />
          <div className="pt-4">
            {rows === null ? (
              <InlineLoader label="Loading requests…" />
            ) : rows.length === 0 ? (
              <Empty
                title="No requests yet"
                body={
                  isDemo
                    ? "Incoming requests from other students appear here when signed in."
                    : "When students ask to join this ride, you can accept, decline, or message them here."
                }
              />
            ) : (
              <VStack gap={3}>
                {rows.map((r) => {
                  const status = r.data?.status ?? "pending";
                  const busy = busyUser === r.username;
                  return (
                    <div
                      key={r.username}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-3"
                    >
                      <HStack gap={3} vAlign="center">
                        <Avatar
                          name={r.name}
                          src={fileAvatarUrl(r.username, r.avatarV) ?? photoOf(r.name)}
                          size="md"
                        />
                        <VStack gap={0}>
                          <HStack gap={2} vAlign="center">
                            <span className="text-[14px] font-semibold text-primary">
                              {r.name}
                            </span>
                            {status === "accepted" && <Badge label="Accepted" variant="blue" />}
                            {status === "declined" && <Badge label="Declined" />}
                          </HStack>
                          <Meta>{r.university}</Meta>
                        </VStack>
                      </HStack>
                      <HStack gap={1.5} wrap="wrap">
                        {status === "pending" && (
                          <>
                            <Button
                              label="Accept"
                              size="sm"
                              variant="primary"
                              isDisabled={busy}
                              onClick={() => void decide(r.username, "accepted")}
                            />
                            <Button
                              label="Decline"
                              size="sm"
                              variant="ghost"
                              isDisabled={busy}
                              onClick={() => void decide(r.username, "declined")}
                            />
                          </>
                        )}
                        <Button
                          label="Message"
                          size="sm"
                          variant="secondary"
                          icon={<MessageCircle className="size-3.5" aria-hidden />}
                          onClick={() => {
                            onClose();
                            router.push(
                              `/chat?with=${encodeURIComponent(r.username)}&about=${encodeURIComponent(
                                `Hi ${r.name.split(" ")[0]}, about your request for "${target.title}".`,
                              )}`,
                            );
                          }}
                        />
                      </HStack>
                    </div>
                  );
                })}
              </VStack>
            )}
          </div>
        </>
      )}
    </Dialog>
  );
}
