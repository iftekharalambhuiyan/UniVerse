"use client";

// Find Peers: every student's profile card, searchable by skill, university or name. Send a request to
// connect; once they accept, they're in your connections, like a friends list.
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Check, MessageCircle, ShieldCheck, UserPlus, X } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Selector } from "@astryxdesign/core/Selector";
import { List, ListItem } from "@astryxdesign/core/List";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Empty,
  FeaturePage,
  Meta,
  PageLoader,
  SearchBox,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { universityName } from "@/components/landing/universities";
import { UniMark } from "@/components/landing/uni-mark";
import { students, type Student } from "@/components/dashboard/samples";
import { refreshPeers, resolveDemoStudent, usePeers, usePeople } from "@/components/dashboard/use-peers";
import { useProfile } from "@/components/dashboard/profile-store";
import { SupporterBadge } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import { api } from "@/lib/api";
import { fetchCached, useCachedValue } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { fileAvatarUrl, photoOf } from "@/lib/people";
import { deptName } from "@/components/auth/departments";
import { skillIcon } from "@/components/dashboard/profile-icons";
import { INTEREST_OPTIONS, LOOKING_FOR, SKILL_OPTIONS } from "@/lib/profile-options";

const uniName = universityName;
const first = (s: Student) => s.name.split(" ")[0];

const UNIS = [...new Set(students.map((s) => s.university))].sort();
const DEPTS = [...new Set(students.map((s) => s.department))].sort();

function UniLogo({ short }: { short: string }) {
  return <UniMark short={short} className="size-5 shrink-0 rounded-full p-0.5" />;
}

type ApiPeer = {
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  avatarV: string | null;
  skills: string[] | null;
  bio: string;
  lookingFor: string[] | string | null;
  interests?: string[] | null;
  supporterBadge?: boolean;
};

/** An admin's invitation to moderate their space */
type ModInvite = { spaceId: string; spaceName: string; username: string; name: string; university: string; avatarV: string | null };

export function PeersPage() {
  const showToast = useToast();
  const router = useRouter();
  const profile = useProfile();
  const [peers, setPeers] = usePeers();
  const people = usePeople();
  const cachedApiPeers = useCachedValue<ApiPeer[]>("peers");
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<"discover" | "requests" | "connections">(
    searchParams.get("tab") === "requests" ? "requests" : "discover",
  );
  const [invites, setInvites] = useState<ModInvite[]>([]);
  const loadInvites = () => {
    if (!isDemo) api<ModInvite[]>("/spaces/invites").then(setInvites, () => {});
  };
  const answerInvite = (i: ModInvite, action: "accept" | "decline") =>
    api("/spaces/invites", { method: "POST", body: { spaceId: i.spaceId, action } }).then(
      () => {
        setInvites((l) => l.filter((x) => x.spaceId !== i.spaceId));
        if (action === "accept") showToast({ body: `You're now a moderator of ${i.spaceName}.` });
      },
      (e) => showToast({ body: (e as Error).message }),
    );
  const [q, setQ] = useState("");
  const [uni, setUni] = useState("all");
  const [dept, setDept] = useState("all");
  const [skill, setSkill] = useState("Any skill");
  const [interest, setInterest] = useState("all");
  const [lookingFor, setLookingFor] = useState("all");
  const [open, setOpen] = useState<Student | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<Student | null>(null);
  const demo = useMonetizationDemo();

  useEffect(() => {
    if (isDemo) return;
    fetchCached<ApiPeer[]>("peers", () => api<ApiPeer[]>("/peers"), 0).catch(() => {});
    void refreshPeers(true);
    loadInvites();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshPeers(true);
      }
    }, 10_000);
    const onErr = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      if (msg) showToast({ body: msg });
    };
    window.addEventListener("universe:peers-error", onErr);
    return () => {
      clearInterval(id);
      window.removeEventListener("universe:peers-error", onErr);
    };
  }, [showToast]);

  const apiPeers = useMemo<Student[] | null>(
    () =>
      cachedApiPeers
        ? cachedApiPeers.map((r) => {
            const lf = Array.isArray(r.lookingFor)
              ? r.lookingFor[0]
              : typeof r.lookingFor === "string"
                ? r.lookingFor
                : undefined;
            const sampleMatch = students.find((s) => s.username === r.username);
            return {
              id: sampleMatch?.id ?? r.username,
              name: r.name,
              username: r.username,
              university: r.university,
              department: r.department,
              year: r.year,
              skills: Array.isArray(r.skills) && r.skills.length ? r.skills : (sampleMatch?.skills ?? []),
              lookingFor: lf || sampleMatch?.lookingFor || "Collaboration",
              bio: r.bio || sampleMatch?.bio || "",
              avatar: fileAvatarUrl(r.username, r.avatarV) ?? photoOf(r.name) ?? "",
              supporterBadge: Boolean(r.supporterBadge),
            };
          })
        : null,
    [cachedApiPeers],
  );

  const peersLoading = !isDemo && cachedApiPeers === null;
  const catalog = useMemo(() => (isDemo ? students : (apiPeers ?? [])), [apiPeers]);
  const dynUnis = useMemo(
    () => [...new Set(catalog.map((s) => s.university))].sort(),
    [catalog],
  );
  const dynDepts = useMemo(
    () => [...new Set(catalog.map((s) => s.department))].sort(),
    [catalog],
  );

  const byId = (id: string) => {
    const inCatalog = catalog.find((s) => s.id === id || s.username === id);
    if (inCatalog) return inCatalog;
    if (people) {
      const p = [...people.incoming, ...people.sent, ...people.connections].find(
        (x) => x.username.toLowerCase() === id.toLowerCase(),
      );
      if (p) {
        return {
          id: p.username,
          name: p.name,
          username: p.username,
          university: p.university,
          department: p.department,
          year: p.year,
          skills: [],
          lookingFor: "Collaboration",
          bio: "",
          avatar: p.photo ?? photoOf(p.name) ?? "",
        };
      }
    }
    return resolveDemoStudent(id);
  };
  const status = (id: string) =>
    peers.connections.includes(id)
      ? "connected"
      : peers.sent.includes(id)
        ? "sent"
        : peers.incoming.includes(id)
          ? "incoming"
          : "none";
  const without = (list: string[], id: string) => list.filter((x) => x !== id);

  const connect = (s: Student) => {
    setPeers((p) => ({ ...p, sent: [...p.sent, s.id] }));
    showToast({
      body: `Request sent. ${first(s)} will see it in their requests.`,
    });
  };
  const cancel = (s: Student) =>
    setPeers((p) => ({ ...p, sent: without(p.sent, s.id) }));
  const accept = (s: Student) => {
    setPeers((p) => ({
      ...p,
      incoming: without(p.incoming, s.id),
      connections: [s.id, ...p.connections],
    }));
    showToast({ body: `You and ${first(s)} are now connected.` });
  };
  const decline = (s: Student) =>
    setPeers((p) => ({ ...p, incoming: without(p.incoming, s.id) }));
  const remove = (s: Student) => {
    setPeers((p) => ({ ...p, connections: without(p.connections, s.id) }));
    showToast({ body: `Removed ${first(s)} from your connections.` });
  };
  const message = (s: Student) =>
    router.push(`/chat?with=${encodeURIComponent(s.username)}`);

  /** The one right button for where you stand with this student */
  const action = (s: Student, size: "sm" | "md" = "sm") => {
    switch (status(s.id)) {
      case "connected":
        return (
          <Button
            label="Message"
            size={size}
            variant="secondary"
            icon={<MessageCircle className="size-4" />}
            onClick={() => message(s)}
          />
        );
      case "sent":
        return (
          <Button
            label="Requested · Cancel"
            size={size}
            variant="secondary"
            onClick={() => cancel(s)}
          />
        );
      case "incoming":
        return (
          <Button
            label="Accept"
            size={size}
            variant="primary"
            icon={<Check className="size-4" />}
            onClick={() => accept(s)}
          />
        );
      default:
        return (
          <Button
            label="Connect"
            size={size}
            variant="primary"
            icon={<UserPlus className="size-4" />}
            onClick={() => connect(s)}
          />
        );
    }
  };

  const needle = q.trim().toLowerCase();
  const interestMap = useMemo(() => {
    const m = new Map<string, string[]>();
    if (!isDemo && cachedApiPeers) {
      for (const p of cachedApiPeers) {
        if (p.interests?.length) m.set(p.username.toLowerCase(), p.interests);
      }
    }
    return m;
  }, [cachedApiPeers]);

  const found = catalog.filter(
    (s) =>
      s.username.toLowerCase() !== profile.username.toLowerCase() &&
      (uni === "all" || s.university === uni) &&
      (dept === "all" || s.department === dept) &&
      (skill === "Any skill" || s.skills.includes(skill)) &&
      (lookingFor === "all" ||
        s.lookingFor.toLowerCase() === lookingFor.toLowerCase()) &&
      (interest === "all" ||
        (interestMap.get(s.username.toLowerCase()) ?? []).some(
          (x) => x.toLowerCase() === interest.toLowerCase(),
        ) ||
        `${s.lookingFor} ${s.bio} ${s.skills.join(" ")}`
          .toLowerCase()
          .includes(interest.toLowerCase())) &&
      (!needle ||
        [
          s.name,
          s.username,
          s.department,
          s.university,
          uniName(s.university),
          s.lookingFor,
          ...s.skills,
        ]
          .join(" ")
          .toLowerCase()
          .includes(needle)),
  );
  const pages = usePaged(found, 12, `${q}|${uni}|${dept}|${skill}|${interest}|${lookingFor}`);

  const row = (s: Student, end: React.ReactNode) => (
    <ListItem
      key={s.id}
      align="start"
      startContent={<Avatar name={s.name} src={s.avatar} size="lg" />}
      label={
        <button
          type="button"
          onClick={() => setOpen(s)}
          className="text-left font-semibold text-primary hover:underline"
        >
          {s.name}
        </button>
      }
      description={
        <VStack gap={1.5}>
          <Meta>
            {s.university} · {deptName(s.department)} · {s.year} · @{s.username}
          </Meta>
          <HStack gap={1.5} wrap="wrap">
            {s.skills.slice(0, 4).map((k) => {
              const Icon = skillIcon(k);
              return (
                <Badge
                  key={k}
                  label={k}
                  icon={<Icon className="size-3.5" aria-hidden />}
                />
              );
            })}
          </HStack>
        </VStack>
      }
      endContent={end}
    />
  );

  return (
    <FeaturePage
      id="peers"
      title="Find Peers"
      description="Find teammates, study partners and co-founders among verified students at every university."
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => {
            setTab(v as typeof tab);
            if (!isDemo) void refreshPeers(true);
            loadInvites();
          }}
          hasDivider
        >
          <Tab
            value="discover"
            label="Discover"
            endContent={<Badge label={String(catalog.length)} />}
          />
          <Tab
            value="requests"
            label="Requests"
            endContent={
              peers.incoming.length + invites.length > 0 ? (
                <Badge label={String(peers.incoming.length + invites.length)} variant="blue" />
              ) : undefined
            }
          />
          <Tab
            value="connections"
            label="Connections"
            endContent={<Badge label={String(peers.connections.length)} />}
          />
        </TabList>

        {tab === "discover" && (
          <>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(160px,1.25fr)_repeat(5,minmax(100px,0.82fr))]">
              <SearchBox
                label="Search students"
                placeholder="Search skill, uni, dept or name…"
                value={q}
                onChange={setQ}
              />
              <Selector
                label="University"
                isLabelHidden
                hasSearch
                searchPlaceholder="Search universities"
                options={[
                  { value: "all", label: "All universities" },
                  ...(isDemo ? UNIS : dynUnis).map((u) => ({ value: u, label: uniName(u) })),
                ]}
                value={uni}
                onChange={(v) => setUni(v ?? "all")}
              />
              <Selector
                label="Department"
                isLabelHidden
                hasSearch
                searchPlaceholder="Search departments"
                options={[
                  { value: "all", label: "All departments" },
                  ...(isDemo ? DEPTS : dynDepts).map((d) => ({ value: d, label: d })),
                ]}
                value={dept}
                onChange={(v) => setDept(v ?? "all")}
              />
              <Selector
                label="Skill"
                isLabelHidden
                hasSearch
                searchPlaceholder="Search skills…"
                options={[
                  { value: "Any skill", label: "All skills" },
                  ...SKILL_OPTIONS.map((k) => ({ value: k, label: k })),
                ]}
                value={skill}
                onChange={(v) => setSkill(v ?? "Any skill")}
              />
              <Selector
                label="Interest"
                isLabelHidden
                hasSearch
                searchPlaceholder="Search interests…"
                options={[
                  { value: "all", label: "All interests" },
                  ...INTEREST_OPTIONS.map((i) => ({ value: i, label: i })),
                ]}
                value={interest}
                onChange={(v) => setInterest(v ?? "all")}
              />
              <Selector
                label="Looking for"
                isLabelHidden
                options={[
                  { value: "all", label: "Looking for" },
                  ...LOOKING_FOR.map((item) => ({ value: item, label: item })),
                ]}
                value={lookingFor}
                onChange={(v) => setLookingFor(v ?? "all")}
              />
            </div>
            <Meta>
              {found.length} {found.length === 1 ? "student" : "students"}
            </Meta>
            {peersLoading ? (
              <PageLoader variant="cards" label="Loading students…" count={8} />
            ) : found.length ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {pages.page.map((s) => (
                    <Card key={s.id} padding={5} width="100%" height="100%">
                      <div className="flex h-full flex-col justify-between gap-3">
                      <VStack gap={3}>
                        <HStack gap={3} vAlign="center">
                          <Avatar name={s.name} src={s.avatar} size="lg" />
                          <VStack gap={0}>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setOpen(s)}
                                className="text-left text-[16px] font-semibold leading-snug text-primary hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                              >
                                {s.name}
                              </button>
                              {demo.isUserSupporter(s.username, s.supporterBadge) && <SupporterBadge compact />}
                            </div>
                            <Meta>@{s.username}</Meta>
                          </VStack>
                        </HStack>
                        <span className="flex items-center gap-2 text-[13px] text-primary">
                          <UniLogo short={s.university} />
                          {s.university} · {deptName(s.department)} · {s.year}
                        </span>
                        <Text type="supporting" color="secondary">
                          Looking for:{" "}
                          <span className="font-medium text-primary">
                            {s.lookingFor}
                          </span>
                        </Text>
                        <HStack gap={1.5} wrap="wrap">
                          {s.skills.slice(0, 4).map((k) => {
                            const Icon = skillIcon(k);
                            return (
                              <Badge
                                key={k}
                                label={k}
                                icon={<Icon className="size-3.5" aria-hidden />}
                                variant={k === skill ? "blue" : "neutral"}
                              />
                            );
                          })}
                          {s.skills.length > 4 && (
                            <Badge label={`+${s.skills.length - 4}`} />
                          )}
                        </HStack>
                      </VStack>
                        <HStack gap={2} wrap="wrap">
                          {action(s)}
                          <Button
                            label="View profile"
                            size="sm"
                            variant="ghost"
                            onClick={() => setOpen(s)}
                          />
                        </HStack>
                      </div>
                    </Card>
                  ))}
                </div>
                {pages.pager}
              </>
            ) : (
              <Empty
                title="No students match"
                body="Try a different skill or university."
              />
            )}
          </>
        )}

        {tab === "requests" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {invites.length > 0 && (
              <Card padding={5} width="100%">
                <VStack gap={3}>
                  <Text type="body">
                    <strong className="font-semibold">Moderator invites</strong>
                  </Text>
                  <List hasDividers edge="flush">
                    {invites.map((i) => (
                      <ListItem
                        key={i.spaceId}
                        align="start"
                        startContent={<Avatar name={i.name} src={fileAvatarUrl(i.username, i.avatarV) ?? photoOf(i.name) ?? ""} size="lg" />}
                        label={<span className="font-semibold text-primary">{i.spaceName}</span>}
                        description={
                          <HStack gap={1.5} vAlign="center">
                            <ShieldCheck className="size-3.5 text-blue-500" aria-hidden />
                            <Meta>{i.name} invited you to moderate this space</Meta>
                          </HStack>
                        }
                        endContent={
                          <HStack gap={2}>
                            <Button label="Decline" size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => answerInvite(i, "decline")} />
                            <Button label="Accept" size="sm" variant="primary" icon={<Check className="size-4" />} onClick={() => answerInvite(i, "accept")} />
                          </HStack>
                        }
                      />
                    ))}
                  </List>
                </VStack>
              </Card>
            )}
            <Card padding={5} width="100%">
              <VStack gap={3}>
                <Text type="body">
                  <strong className="font-semibold">Waiting for you</strong>
                </Text>
                {peers.incoming.length ? (
                  <List hasDividers edge="flush">
                    {peers.incoming.map((id) => {
                      const s = byId(id);
                      return row(
                        s,
                        <HStack gap={2}>
                          <Button
                            label="Decline"
                            size="sm"
                            variant="ghost"
                            icon={<X className="size-4" />}
                            onClick={() => decline(s)}
                          />
                          <Button
                            label="Accept"
                            size="sm"
                            variant="primary"
                            icon={<Check className="size-4" />}
                            onClick={() => accept(s)}
                          />
                        </HStack>,
                      );
                    })}
                  </List>
                ) : (
                  <Meta>No requests right now.</Meta>
                )}
              </VStack>
            </Card>
            <Card padding={5} width="100%">
              <VStack gap={3}>
                <Text type="body">
                  <strong className="font-semibold">Sent by you</strong>
                </Text>
                {peers.sent.length ? (
                  <List hasDividers edge="flush">
                    {peers.sent.map((id) => {
                      const s = byId(id);
                      return row(
                        s,
                        <Button
                          label="Cancel"
                          size="sm"
                          variant="ghost"
                          onClick={() => cancel(s)}
                        />,
                      );
                    })}
                  </List>
                ) : (
                  <Meta>
                    When you send a request, it waits here until they answer.
                  </Meta>
                )}
              </VStack>
            </Card>
          </div>
        )}

        {tab === "connections" &&
          (peers.connections.length ? (
            <Card padding={5} width="100%">
              <List hasDividers edge="flush">
                {peers.connections.map((id) => {
                  const s = byId(id);
                  return row(
                    s,
                    <HStack gap={2}>
                      <Button
                        label="Remove"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmRemove(s)}
                      />
                      <Button
                        label="View profile"
                        size="sm"
                        variant="ghost"
                        onClick={() => setOpen(s)}
                      />
                      <Button
                        label="Message"
                        size="sm"
                        variant="secondary"
                        icon={<MessageCircle className="size-4" />}
                        onClick={() => message(s)}
                      />
                    </HStack>,
                  );
                })}
              </List>
            </Card>
          ) : (
            <Empty
              title="No connections yet"
              body="Find students in Discover and send a request."
            />
          ))}
      </VStack>

      {/* Profile */}
      <Dialog
        isOpen={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        width={480}
      >
        {open && (
          <>
            <DialogHeader
              title={open.name}
              subtitle={`@${open.username}`}
              onOpenChange={() => setOpen(null)}
            />
            <VStack gap={4}>
              <HStack gap={4} vAlign="center">
                <Avatar name={open.name} src={open.avatar} size={72} />
                <VStack gap={1}>
                  <span className="flex items-center gap-2 text-[14px] font-medium text-primary">
                    <UniLogo short={open.university} />
                    {uniName(open.university)}
                  </span>
                  <Meta>
                    {deptName(open.department)} · {open.year}
                  </Meta>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-blue-600 dark:text-blue-400">
                      <BadgeCheck className="size-3.5" aria-hidden />
                      Verified student
                    </span>
                    {demo.isUserSupporter(open.username, open.supporterBadge) && <SupporterBadge compact />}
                  </div>
                </VStack>
              </HStack>
              <Text type="body">{open.bio}</Text>
              <VStack gap={1.5}>
                <Meta>Looking for</Meta>
                <Text type="body">{open.lookingFor}</Text>
              </VStack>
              <VStack gap={1.5}>
                <Meta>Skills</Meta>
                <HStack gap={1.5} wrap="wrap">
                  {open.skills.map((k) => {
                    const Icon = skillIcon(k);
                    return (
                      <Badge
                        key={k}
                        label={k}
                        icon={<Icon className="size-3.5" aria-hidden />}
                      />
                    );
                  })}
                </HStack>
              </VStack>
              <HStack gap={2} hAlign="end">
                {status(open.id) === "incoming" && (
                  <Button
                    label="Decline"
                    variant="ghost"
                    onClick={() => decline(open)}
                  />
                )}
                {action(open, "md")}
              </HStack>
            </VStack>
          </>
        )}
      </Dialog>

      {/* Confirm remove connection */}
      {confirmRemove && (
        <Dialog
          isOpen
          onOpenChange={(isOpen) => {
            if (!isOpen) setConfirmRemove(null);
          }}
          width={420}
        >
          <DialogHeader
            title="Remove connection?"
            onOpenChange={() => setConfirmRemove(null)}
          />
          <VStack gap={4}>
            <HStack gap={3} vAlign="center">
              <Avatar name={confirmRemove.name} src={confirmRemove.avatar} size="md" />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold text-primary">
                  {confirmRemove.name}
                </div>
                <div className="truncate text-[13px] text-secondary">
                  {confirmRemove.university} · {deptName(confirmRemove.department)} · {confirmRemove.year}
                </div>
              </div>
            </HStack>
            <Text type="body" color="secondary">
              Are you sure you want to remove{" "}
              <strong className="text-primary">{confirmRemove.name}</strong> from your connections?
              You can send a new request later from Discover.
            </Text>
            <HStack gap={2} hAlign="end">
              <Button
                label="Cancel"
                variant="ghost"
                onClick={() => setConfirmRemove(null)}
              />
              <Button
                label="Remove connection"
                variant="destructive"
                onClick={() => {
                  remove(confirmRemove);
                  setConfirmRemove(null);
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      )}
    </FeaturePage>
  );
}
