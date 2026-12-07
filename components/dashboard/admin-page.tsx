"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BadgeCheck,
  Building2,
  Check,
  Flag,
  LayoutGrid,
  ShieldAlert,
  ShieldCheck,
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
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { useToast } from "@astryxdesign/core/Toast";
import { AppFrame } from "@/components/dashboard/app-frame";
import {
  Chips,
  Empty,
  Meta,
  SearchBox,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import {
  readDemoSpaces,
  writeDemoSpaces,
  isOfficialSpace,
  type Space,
} from "@/components/dashboard/spaces-store";
import {
  lostFoundAll,
  productsAll,
  students,
} from "@/components/dashboard/samples";
import { photoOf } from "@/lib/people";

type AdminTab = "overview" | "audit" | "verifications" | "content" | "spaces" | "users";

type IdVerification = {
  id: string;
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  studentIdNo: string;
  submittedAt: string;
  note: string;
  status: "pending" | "approved" | "rejected";
};

type ModerationItem = {
  id: string;
  module: "Feed" | "Marketplace" | "Accommodation" | "Lost & Found" | "Job Board";
  title: string;
  author: string;
  university: string;
  reason: string;
  flagged: boolean;
  status: "active" | "approved" | "removed";
  createdAt: string;
};

type AuditEntry = {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
};

const INITIAL_VERIFICATIONS: IdVerification[] = [
  {
    id: "ver-1",
    name: "Farhana Yasmin",
    username: "farhana.y",
    university: "NU",
    department: "Computer Science",
    year: "3rd year",
    studentIdNo: "NU-2022-4189",
    submittedAt: "18 min ago",
    note: "National University student without institutional email; uploaded front/back ID scan.",
    status: "pending",
  },
  {
    id: "ver-2",
    name: "Tariqul Islam",
    username: "tariq_ruet",
    university: "RUET",
    department: "Electrical & Electronic Engineering",
    year: "2nd year",
    studentIdNo: "2201045",
    submittedAt: "1 h ago",
    note: "RUET ID card verified against department roll sheet.",
    status: "pending",
  },
  {
    id: "ver-3",
    name: "Mehedi Hasan",
    username: "mehedi.ku",
    university: "KU",
    department: "Mathematics",
    year: "4th year",
    studentIdNo: "211208",
    submittedAt: "3 h ago",
    note: "Khulna University student ID card.",
    status: "pending",
  },
  {
    id: "ver-4",
    name: "Samira Chowdhury",
    username: "samira.c",
    university: "CUET",
    department: "Civil Engineering",
    year: "2nd year",
    studentIdNo: "2201112",
    submittedAt: "Yesterday",
    note: "Verified via university portal screenshot + ID.",
    status: "approved",
  },
];

const INITIAL_MODERATION: ModerationItem[] = [
  {
    id: "mod-1",
    module: "Marketplace",
    title: "Casio fx-991EX calculator — ৳1,200",
    author: "Nabil Karim",
    university: "BUET",
    reason: "Reported: duplicate price inquiry in comments",
    flagged: true,
    status: "active",
    createdAt: "25 min ago",
  },
  {
    id: "mod-2",
    module: "Accommodation",
    title: "Single seat near Polashi Gate — ৳4,500/mo",
    author: "Tanvir Ahmed",
    university: "BUET",
    reason: "Auto-check: external phone number detected in description",
    flagged: true,
    status: "active",
    createdAt: "1 h ago",
  },
  {
    id: "mod-3",
    module: "Feed",
    title: "Looking for 2 teammates for ICPC Dhaka Regional",
    author: "Nafisa Rahman",
    university: "BUET",
    reason: "Routine post check",
    flagged: false,
    status: "approved",
    createdAt: "3 h ago",
  },
  {
    id: "mod-4",
    module: "Lost & Found",
    title: "Student ID card — Central library, 3rd floor",
    author: "Rafi Hasan",
    university: "BUET",
    reason: "Contains ID photo — verify personal info is blurred",
    flagged: true,
    status: "active",
    createdAt: "4 h ago",
  },
  {
    id: "mod-5",
    module: "Job Board",
    title: "Junior Frontend Developer · KiteWorks Tech (Sample)",
    author: "Sample Employer",
    university: "All",
    reason: "Employer badge verification check",
    flagged: false,
    status: "approved",
    createdAt: "Yesterday",
  },
];

const INITIAL_AUDIT: AuditEntry[] = [
  {
    id: "aud-1",
    actor: "Admin",
    action: "Approved ID verification",
    target: "Samira Chowdhury (CUET)",
    time: "Yesterday",
  },
  {
    id: "aud-2",
    actor: "Admin",
    action: "Verified Official Space",
    target: "BUET CSE Department",
    time: "2 days ago",
  },
  {
    id: "aud-3",
    actor: "Admin",
    action: "Approved listing",
    target: "Junior Frontend Developer (Sample)",
    time: "2 days ago",
  },
];

const CONTENT_FILTERS = [
  "All",
  "Flagged",
  "Feed",
  "Marketplace",
  "Accommodation",
  "Lost & Found",
  "Job Board",
] as const;

export function AdminPage() {
  const showToast = useToast();
  const [tab, setTab] = useState<AdminTab>("overview");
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
  const [contentFilter, setContentFilter] =
    useState<(typeof CONTENT_FILTERS)[number]>("All");
  const [contentQ, setContentQ] = useState("");
  const [userQ, setUserQ] = useState("");
  const [spaceQ, setSpaceQ] = useState("");
  const [auditQ, setAuditQ] = useState("");

  const logAction = (action: string, target: string) => {
    setAudit((prev) => [
      { id: `aud-${Date.now()}`, actor: "Admin", action, target, time: "Just now" },
      ...prev.slice(0, 29),
    ]);
  };

  const pendingVerifications = verifications.filter((v) => v.status === "pending");
  const flaggedItems = modItems.filter((m) => m.flagged && m.status === "active");
  const officialSpaces = spaces.filter(isOfficialSpace);
  const regularSpaces = spaces.filter((s) => !isOfficialSpace(s));
  const queueTotal = pendingVerifications.length + flaggedItems.length;

  const uniStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of students) {
      counts.set(s.university, (counts.get(s.university) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([uni, count]) => ({ uni, count }))
      .sort((a, b) => b.count - a.count);
  }, []);

  const maxUniCount = Math.max(1, ...uniStats.map((u) => u.count));

  const reviewVerification = (v: IdVerification, status: "approved" | "rejected") => {
    setVerifications((prev) =>
      prev.map((x) => (x.id === v.id ? { ...x, status } : x)),
    );
    logAction(
      status === "approved" ? "Approved ID verification" : "Rejected ID verification",
      `${v.name} (${v.university})`,
    );
    showToast({
      body: `${v.name} ${status === "approved" ? "approved and verified" : "rejected"}.`,
    });
  };

  const moderateItem = (item: ModerationItem, status: "approved" | "removed") => {
    setModItems((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, status, flagged: false } : x,
      ),
    );
    logAction(
      status === "approved" ? "Cleared flagged content" : `Removed ${item.module} item`,
      item.title,
    );
    showToast({
      body: status === "approved" ? "Marked safe and cleared." : "Removed from platform.",
    });
  };

  const toggleSpaceOfficial = (s: Space) => {
    const nextOfficial = !isOfficialSpace(s);
    const next = spaces.map((x) =>
      x.id === s.id
        ? {
            ...x,
            official: nextOfficial,
            authority: nextOfficial ? (x.authority ?? "Club") : undefined,
          }
        : x,
    );
    setSpaces(next);
    writeDemoSpaces(next);
    logAction(
      nextOfficial ? "Marked space as Official" : "Moved space to Regular",
      s.name,
    );
    showToast({
      body: `${s.name} is now ${nextOfficial ? "an Official Space" : "a Regular Space"}.`,
    });
  };

  const deleteSpace = (s: Space) => {
    const next = spaces.filter((x) => x.id !== s.id);
    setSpaces(next);
    writeDemoSpaces(next);
    logAction("Deleted space", s.name);
    showToast({ body: `Removed ${s.name}.` });
  };

  const toggleSuspend = (username: string, name: string) => {
    const isSusp = suspended.includes(username);
    setSuspended((prev) =>
      isSusp ? prev.filter((u) => u !== username) : [...prev, username],
    );
    logAction(isSusp ? "Reinstated user" : "Suspended user", `${name} (@${username})`);
    showToast({
      body: isSusp ? `${name} reinstated.` : `${name} suspended.`,
    });
  };

  const filteredModeration = modItems.filter((m) => {
    if (m.status === "removed") return false;
    const matchFilter =
      contentFilter === "All" ||
      (contentFilter === "Flagged" ? m.flagged && m.status === "active" : m.module === contentFilter);
    const needle = contentQ.trim().toLowerCase();
    const matchQ =
      !needle ||
      `${m.title} ${m.author} ${m.university} ${m.reason}`.toLowerCase().includes(needle);
    return matchFilter && matchQ;
  });

  const filteredUsers = students.filter((s) => {
    const needle = userQ.trim().toLowerCase();
    return (
      !needle ||
      `${s.name} ${s.username} ${s.university} ${s.department}`
        .toLowerCase()
        .includes(needle)
    );
  });

  const filteredSpaces = spaces.filter((s) => {
    const needle = spaceQ.trim().toLowerCase();
    return (
      !needle ||
      `${s.name} ${s.description} ${s.university ?? ""}`.toLowerCase().includes(needle)
    );
  });

  return (
    <AppFrame
      mode="admin"
      selected={tab}
      onSelect={(id) => setTab(id as AdminTab)}
      adminBadges={{
        verifications: pendingVerifications.length,
        content: flaggedItems.length,
      }}
    >
      <div className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <VStack gap={1}>
            <h1 className="text-[28px] font-semibold tracking-tight text-primary sm:text-[32px]">
              Admin Panel
            </h1>
            <Text type="body" color="secondary">
              Platform-wide metrics, student ID verification, content moderation, and spaces governance.
            </Text>
          </VStack>
          <Badge
            label={queueTotal ? `${queueTotal} pending review` : "All queues clear"}
            variant={queueTotal ? "blue" : "green"}
          />
        </header>
        <VStack gap={5}>
        {/* Top KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding={4} width="100%">
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  Verified Students
                </Text>
                <Users className="size-4 text-blue-500" aria-hidden />
              </HStack>
              <span className="text-[26px] font-semibold tracking-tight text-primary">
                {students.length - suspended.length}
              </span>
              <Meta>
                {pendingVerifications.length} ID review{pendingVerifications.length === 1 ? "" : "s"} pending
              </Meta>
            </VStack>
          </Card>

          <Card padding={4} width="100%">
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  Active Spaces
                </Text>
                <LayoutGrid className="size-4 text-emerald-500" aria-hidden />
              </HStack>
              <span className="text-[26px] font-semibold tracking-tight text-primary">
                {spaces.length}
              </span>
              <Meta>
                {officialSpaces.length} Official · {regularSpaces.length} Regular
              </Meta>
            </VStack>
          </Card>

          <Card padding={4} width="100%">
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  Campus Listings
                </Text>
                <Activity className="size-4 text-violet-500" aria-hidden />
              </HStack>
              <span className="text-[26px] font-semibold tracking-tight text-primary">
                {productsAll.length + lostFoundAll.length + 8}
              </span>
              <Meta>
                {productsAll.length} Market · {lostFoundAll.length} Lost & Found · 8 Jobs
              </Meta>
            </VStack>
          </Card>

          <Card padding={4} width="100%">
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  Moderation Queue
                </Text>
                <ShieldAlert className="size-4 text-amber-500" aria-hidden />
              </HStack>
              <span className="text-[26px] font-semibold tracking-tight text-primary">
                {queueTotal}
              </span>
              <Meta>
                {flaggedItems.length} flagged post{flaggedItems.length === 1 ? "" : "s"} ·{" "}
                {suspended.length} suspended
              </Meta>
            </VStack>
          </Card>
        </div>

        {/* Navigation Tabs */}
        <TabList value={tab} onChange={(v) => setTab(v as AdminTab)} hasDivider>
          <Tab value="overview" label="Stats & Metrics" icon={<Activity className="size-4" />} />
          <Tab value="audit" label="Audit Log" icon={<ShieldCheck className="size-4" />} />
          <Tab
            value="verifications"
            label="ID Verifications"
            icon={<BadgeCheck className="size-4" />}
            endContent={
              pendingVerifications.length > 0 ? (
                <Badge label={String(pendingVerifications.length)} variant="blue" />
              ) : undefined
            }
          />
          <Tab
            value="content"
            label="Content Moderation"
            icon={<Flag className="size-4" />}
            endContent={
              flaggedItems.length > 0 ? (
                <Badge label={String(flaggedItems.length)} variant="blue" />
              ) : undefined
            }
          />
          <Tab value="spaces" label="Spaces" icon={<LayoutGrid className="size-4" />} />
          <Tab value="users" label="Users" icon={<Users className="size-4" />} />
        </TabList>

        {tab === "overview" && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card padding={5} width="100%">
              <VStack gap={4}>
                <HStack hAlign="between" vAlign="center">
                  <VStack gap={0.5}>
                    <span className="text-[16px] font-semibold text-primary">
                      Students by University
                    </span>
                    <Meta>Verified campus distribution</Meta>
                  </VStack>
                  <Building2 className="size-4 text-secondary" aria-hidden />
                </HStack>
                <VStack gap={3}>
                  {uniStats.map((u) => (
                    <div key={u.uni} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-primary">{u.uni}</span>
                        <span className="text-secondary">{u.count} students</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-wash">
                        <div
                          className="h-full rounded-full bg-accent-bg"
                          style={{ width: `${Math.round((u.count / maxUniCount) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </VStack>
              </VStack>
            </Card>

            <Card padding={5} width="100%">
              <VStack gap={4}>
                <HStack hAlign="between" vAlign="center">
                  <VStack gap={0.5}>
                    <span className="text-[16px] font-semibold text-primary">
                      Recent Moderation Audit Log
                    </span>
                    <Meta>Live record of admin actions</Meta>
                  </VStack>
                  <ShieldCheck className="size-4 text-emerald-500" aria-hidden />
                </HStack>
                <div className="flex flex-col divide-y divide-border">
                  {audit.slice(0, 6).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-primary">
                          {a.action}
                        </div>
                        <Meta>{a.target}</Meta>
                      </div>
                      <Meta>{a.time}</Meta>
                    </div>
                  ))}
                </div>
              </VStack>
            </Card>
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
              {audit.length > 0 && (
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

            {(() => {
              const q = auditQ.trim().toLowerCase();
              const filteredAudit = q
                ? audit.filter(
                    (a) =>
                      a.action.toLowerCase().includes(q) ||
                      a.target.toLowerCase().includes(q) ||
                      a.actor.toLowerCase().includes(q),
                  )
                : audit;

              if (filteredAudit.length === 0) {
                return (
                  <Empty
                    title="No audit entries found"
                    body="Actions taken on verifications, content, spaces, and users appear here."
                  />
                );
              }

              return (
                <Card padding={5} width="100%">
                  <div className="flex flex-col divide-y divide-border">
                    {filteredAudit.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <VStack gap={0.5}>
                          <HStack gap={2} vAlign="center">
                            <Badge label={a.actor} variant="blue" />
                            <span className="text-[14px] font-medium text-primary">
                              {a.action}
                            </span>
                          </HStack>
                          <Meta>{a.target}</Meta>
                        </VStack>
                        <Meta>{a.time}</Meta>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })()}
          </VStack>
        )}

        {tab === "verifications" && (
          <VStack gap={3}>
            {verifications.map((v) => (
              <Card key={v.id} padding={5} width="100%">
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
                          label={v.status}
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
                        @{v.username} · {v.department} · {v.year} · ID: {v.studentIdNo} ·{" "}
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
                        label="Approve"
                        size="sm"
                        variant="primary"
                        icon={<Check className="size-3.5" />}
                        onClick={() => reviewVerification(v, "approved")}
                      />
                      <Button
                        label="Reject"
                        size="sm"
                        variant="ghost"
                        icon={<X className="size-3.5" />}
                        onClick={() => reviewVerification(v, "rejected")}
                      />
                    </HStack>
                  )}
                </HStack>
              </Card>
            ))}
          </VStack>
        )}

        {tab === "content" && (
          <VStack gap={4}>
            <SearchBox
              label="Search moderation queue"
              placeholder="Search flagged posts, listings, authors, or reasons…"
              value={contentQ}
              onChange={setContentQ}
            />
            <Chips
              options={CONTENT_FILTERS}
              value={contentFilter}
              onChange={setContentFilter}
            />
            {filteredModeration.length === 0 ? (
              <Empty
                title="Queue is clear"
                body="No active or flagged items match this filter."
              />
            ) : (
              <VStack gap={3}>
                {filteredModeration.map((item) => (
                  <Card key={item.id} padding={5} width="100%">
                    <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                      <VStack gap={1}>
                        <HStack gap={1.5} wrap="wrap">
                          <Badge label={item.module} variant="blue" />
                          <Badge label={item.university} />
                          {item.flagged && (
                            <Badge label="Flagged" variant="purple" />
                          )}
                          {item.status === "approved" && (
                            <Badge label="Approved" variant="green" />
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
                            label="Approve"
                            size="sm"
                            variant="secondary"
                            icon={<Check className="size-3.5" />}
                            onClick={() => moderateItem(item, "approved")}
                          />
                        )}
                        <Button
                          label="Remove"
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 className="size-3.5 text-red-500" />}
                          onClick={() => moderateItem(item, "removed")}
                        />
                      </HStack>
                    </HStack>
                  </Card>
                ))}
              </VStack>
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
            <VStack gap={3}>
              {filteredSpaces.map((s) => {
                const official = isOfficialSpace(s);
                return (
                  <Card key={s.id} padding={5} width="100%">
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
                            {s.university && <Badge label={s.university} variant="green" />}
                          </HStack>
                          <Meta>{s.members} followers</Meta>
                        </VStack>
                      </HStack>

                      <HStack gap={2}>
                        <Button
                          label={official ? "Set Regular" : "Verify Official"}
                          size="sm"
                          variant="secondary"
                          icon={<ShieldCheck className="size-3.5" />}
                          onClick={() => toggleSpaceOfficial(s)}
                        />
                        <Button
                          label="Delete"
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 className="size-3.5 text-red-500" />}
                          onClick={() => deleteSpace(s)}
                        />
                      </HStack>
                    </HStack>
                  </Card>
                );
              })}
            </VStack>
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
            <VStack gap={3}>
              {filteredUsers.map((s) => {
                const isSusp = suspended.includes(s.username);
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
                            {isSusp ? (
                              <Badge label="Suspended" variant="purple" />
                            ) : (
                              <Badge label="Verified" variant="green" />
                            )}
                          </HStack>
                          <Meta>
                            @{s.username} · {s.department} · {s.year}
                          </Meta>
                        </VStack>
                      </HStack>

                      <Button
                        label={isSusp ? "Reinstate" : "Suspend"}
                        size="sm"
                        variant={isSusp ? "secondary" : "ghost"}
                        icon={
                          isSusp ? (
                            <UserCheck className="size-3.5 text-emerald-500" />
                          ) : (
                            <UserX className="size-3.5 text-red-500" />
                          )
                        }
                        onClick={() => toggleSuspend(s.username, s.name)}
                      />
                    </HStack>
                  </Card>
                );
              })}
            </VStack>
          </VStack>
        )}
        </VStack>
      </div>
    </AppFrame>
  );
}
