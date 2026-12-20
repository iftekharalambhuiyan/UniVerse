"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Clock, Megaphone, Timer, Trash2, X } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { UniMark } from "@/components/landing/uni-mark";
import { photoOf } from "@/lib/people";
import { ListCard, ListRow, Toolbar } from "@/components/dashboard/admin-charts";
import {
  AreaTrend,
  ChartCard,
  ChartGrid,
  Columns,
  Donut,
  FilterBar,
  FunnelStages,
  HBars,
  Heatmap,
  RadialBars,
  ScatterPlot,
  TreemapChart,
  dayLabel,
  hourName,
  useCrossFilter,
  type Datum,
} from "@/components/dashboard/admin-viz";
import { Empty, Meta, SearchBox, formatRelativeTime, usePaged } from "@/components/dashboard/feature-ui";
import { usePortalStore } from "@/components/portals/portal-store";
import { Badge } from "@astryxdesign/core/Badge";
import { Chips } from "@/components/dashboard/feature-ui";
import { canonicalDept, deptName } from "@/components/auth/departments";
import { TOOL_BY_SLUG, type ToolSlug } from "@/lib/data/tools";

export type AdminItem = {
  id: string;
  kind: string;
  university: string;
  createdAt: string;
  data: Record<string, unknown>;
  owner: string;
  ownerName: string;
};

export type AdminAnalytics = {
  registrations: { day: string; n: number }[];
  heat: { d: number; h: number; n: number }[];
  sessions?: { sessions: number; users: number; avgMin: number; medianMin: number };
  daily: { day: string; n: number }[];
  items: AdminItem[];
  tools: { tool: string; n: number; users: number }[];
  toolDays: { day: string; n: number }[];
};

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;
const takaShort = (n: number) => (n >= 1000 ? `৳${Math.round(n / 100) / 10}k` : `৳${n}`);
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
const lastDays = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (n - 1 - i));
    return d.toLocaleDateString("en-CA");
  });
const toData = (rows?: { day: string; n: number }[]): Datum[] => (rows ?? []).map((r) => ({ name: r.day, value: r.n }));

/** Price buckets: labels in order, and the label for one amount */
function bands(edges: number[]) {
  const labels = edges.map((lo, i) => (edges[i + 1] === undefined ? `${takaShort(lo)}+` : `${takaShort(lo)}–${takaShort(edges[i + 1])}`));
  return {
    labels,
    of: (v: number | null) => {
      if (v === null) return null;
      let i = edges.length - 1;
      while (i > 0 && v < edges[i]) i--;
      return labels[i];
    },
  };
}

type ModalRow = { key: string; title: string; sub: string; logo?: string; avatar?: string };

function InsightModal({
  title,
  rows,
  onClose,
}: {
  title: string;
  rows: ModalRow[];
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) => !needle || `${r.title} ${r.sub}`.toLowerCase().includes(needle),
  );
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={560}>
      <DialogHeader
        title={`${title} · ${shown.length}${shown.length === rows.length ? "" : ` of ${rows.length}`}`}
        onOpenChange={(o) => !o && onClose()}
      />
      <div className="flex flex-col gap-3 pt-4">
        <SearchBox label={`Search ${title.toLowerCase()}`} placeholder="Search…" value={q} onChange={setQ} />
        <div className="slim-scroll flex max-h-[calc(55vh/var(--ui-zoom,1))] flex-col divide-y divide-border overflow-y-auto overscroll-contain">
          {shown.length === 0 ? (
            <Meta>{q.trim() ? `Nothing matches "${q.trim()}".` : "No items to show."}</Meta>
          ) : (
            shown.map((r) => (
              <div key={r.key} className="flex items-center gap-3 py-2.5">
                {r.logo && <UniMark short={r.logo} className="size-8 shrink-0 rounded-full p-0.5" />}
                {!r.logo && r.avatar !== undefined && <Avatar name={r.title} src={r.avatar || undefined} size="sm" />}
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

/** A headline number tile for the top of an Insights tab */
export function Stat({
  label,
  value,
  sub,
  onClick,
}: {
  label: string;
  value: ReactNode;
  sub?: string;
  onClick?: () => void;
}) {
  const card = (
    <Card padding={3} width="100%" className="h-full">
      <div className="flex h-full flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-2">
          <Meta>{label}</Meta>
          {onClick && (
            <ArrowUpRight className="size-3.5 shrink-0 text-secondary/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" aria-hidden />
          )}
        </div>
        <span className="truncate text-[22px] font-semibold leading-none tracking-tight text-primary">{value}</span>
        {sub && <span className="line-clamp-1 text-[12px] text-secondary">{sub}</span>}
      </div>
    </Card>
  );
  if (!onClick) return card;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group block h-full w-full cursor-pointer rounded-[var(--radius-card,1rem)] text-left transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-accent"
    >
      {card}
    </button>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">{children}</div>;
}

/* ---------------------------------------------------------------- overview */

/** Overview: registrations, when students are active (heatmap linked to the hour and weekday charts), and session length */
export function OverviewCharts({ a }: { a?: AdminAnalytics }) {
  const [day, setDay] = useState<number | undefined>();
  const [hour, setHour] = useState<number | undefined>();
  const [range, setRange] = useState<[number, number] | null>(null);
  if (!a) return null;
  const heat = Array.isArray(a.heat) ? a.heat : [];
  const daily = Array.isArray(a.daily) ? a.daily : [];
  const regs = toData(a.registrations);
  const [from, to] = range ?? [0, Math.max(0, regs.length - 1)];
  const inRange = regs.slice(from, to + 1).reduce((n, d) => n + d.value, 0);
  const byHour: Datum[] = Array.from({ length: 24 }, (_, h) => ({
    name: hourName(h),
    value: heat.filter((c) => c.h === h && (day === undefined || c.d === day)).reduce((n, c) => n + c.n, 0),
  }));
  const byDay: Datum[] = WEEK.map((w, d) => ({
    name: w,
    value: heat.filter((c) => c.d === d && (hour === undefined || c.h === hour)).reduce((n, c) => n + c.n, 0),
  }));
  const peak = byHour.reduce((m, d) => (d.value > m.value ? d : m), byHour[0]);
  const sess = a.sessions;
  return (
    <ChartGrid>
      <ChartCard
        title="Registrations over time"
        sub={`${regs.reduce((n, d) => n + d.value, 0).toLocaleString("en-US")} new accounts, ${regs[0] ? dayLabel(regs[0].name) : ""} – ${regs[regs.length - 1] ? dayLabel(regs[regs.length - 1].name) : ""}`}
        data={regs}
      >
        <AreaTrend data={regs} unit="new accounts" />
      </ChartCard>
      <ChartCard title="Average usage time" sub="Estimated from activity in the last 30 days" data={toData(daily)}>
        <div className="flex h-full flex-col gap-1.5">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
            <span className="flex flex-col">
              <span className="text-[24px] font-semibold leading-none tracking-tight text-primary">
                {sess?.avgMin ?? 0}
                <span className="ml-1 text-[12px] font-medium text-secondary">min</span>
              </span>
              <Meta>per session (median {sess?.medianMin ?? 0} min)</Meta>
            </span>
            <span className="flex flex-col gap-0.5 text-[11px]">
              <span className="inline-flex items-center gap-1"><Timer className="size-3" aria-hidden />{sess?.sessions ?? 0} sessions</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3" aria-hidden />{sess && sess.users ? (sess.sessions / sess.users).toFixed(1) : 0} per student</span>
            </span>
          </div>
          <div className="min-h-0 flex-1">
            <AreaTrend data={toData(daily)} unit="active students" />
          </div>
        </div>
      </ChartCard>
      <ChartCard title="Actions by hour" sub={day !== undefined ? `${WEEK[day]} only · click to filter the weekdays` : "Click an hour to filter the weekdays"} data={byHour}>
        <Columns data={byHour} active={hour !== undefined ? hourName(hour) : undefined} onPick={(n) => {
          const h = byHour.findIndex((d) => d.name === n);
          setHour(hour === h ? undefined : h);
        }} unit="actions" />
      </ChartCard>
      <ChartCard
        title="Peak usage time"
        sub={`Busiest: ${peak?.value ? peak.name : "—"}${day !== undefined ? ` on ${WEEK[day]}` : ""} · Bangladesh time, last 30 days`}
        className="md:col-span-2"
        height={148}
      >
        <Heatmap cells={heat} day={day} hour={hour} onDay={setDay} onHour={setHour} />
      </ChartCard>
      <ChartCard title="Actions by weekday" sub={hour !== undefined ? `${hourName(hour)} only · click to filter the hours` : "Click a day to filter the hours"} data={byDay}>
        <Columns data={byDay} active={day !== undefined ? WEEK[day] : undefined} onPick={(n) => {
          const d = WEEK.indexOf(n);
          setDay(day === d ? undefined : d);
        }} unit="actions" />
      </ChartCard>
    </ChartGrid>
  );
}

/* ---------------------------------------------------------------- students */

export type InsightUser = {
  id?: string;
  name?: string;
  username?: string;
  university: string;
  department: string;
  year: string;
  gender: string;
  skills: string[];
  interests: string[];
  district: string;
};
const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "Master's", "Alumni"];

export function StudentInsights({ users }: { users: InsightUser[] }) {
  const [modal, setModal] = useState<{ title: string; rows: ModalRow[] } | null>(null);
  const f = useCrossFilter(users, {
    university: (u) => u.university,
    year: (u) => u.year?.trim() || "Not given",
    gender: (u) => u.gender || "Not provided",
    department: (u) => deptName(canonicalDept(u.department)),
    skills: (u) => u.skills,
    interests: (u) => u.interests,
    district: (u) => u.district || null,
  });
  const rows = f.filtered;
  const yearOrder = [...YEARS, ...f.counts("year").map((d) => d.name).filter((y) => !YEARS.includes(y))];
  const withHometown = rows.filter((u) => u.district);
  return (
    <>
      {modal && <InsightModal title={modal.title} rows={modal.rows} onClose={() => setModal(null)} />}
      <FilterBar f={f} total={users.length} noun="students" labels={{ university: "University", year: "Year", gender: "Gender", department: "Department", skills: "Skill", interests: "Interest", district: "Hometown" }} />
      <Stats>
        <Stat
          label="Students"
          value={rows.length.toLocaleString("en-US")}
          sub={`${pct(rows.length, users.length)} of all students`}
          onClick={() => setModal({ title: "Students", rows: rows.map((u, idx) => ({ key: u.id ?? `${u.university}-${idx}`, title: u.name ?? `${u.university} student`, sub: `${u.username ? `@${u.username} · ` : ""}${u.university} · ${deptName(canonicalDept(u.department))} · ${u.year}`, avatar: photoOf(u.name ?? "") ?? "" })) })}
        />
        <Stat
          label="Universities"
          value={new Set(rows.map((u) => u.university)).size}
          onClick={() => setModal({ title: "Universities", rows: f.counts("university").map((d) => ({ key: d.name, title: d.name, sub: `${d.value} student${d.value === 1 ? "" : "s"}`, logo: d.name })) })}
        />
        <Stat
          label="Departments"
          value={new Set(rows.map((u) => canonicalDept(u.department))).size}
          onClick={() => setModal({ title: "Departments", rows: f.counts("department").map((d) => ({ key: d.name, title: d.name, sub: `${d.value} student${d.value === 1 ? "" : "s"}` })) })}
        />
        <Stat
          label="Hometown set"
          value={pct(withHometown.length, rows.length)}
          sub={`${withHometown.length} of ${rows.length}`}
          onClick={() => setModal({ title: "Students with hometown", rows: withHometown.map((u, idx) => ({ key: u.id ?? `${u.district}-${idx}`, title: u.name ?? u.district, sub: `${u.district} · ${u.university}`, avatar: photoOf(u.name ?? "") ?? "" })) })}
        />
      </Stats>
      <ChartGrid>
        <ChartCard title="Year of study" data={f.counts("year", { order: yearOrder })}>
          <Columns data={f.counts("year", { order: yearOrder })} active={f.sel.year} onPick={f.pick("year")} unit="students" />
        </ChartCard>
        <ChartCard title="Gender" data={f.counts("gender")}>
          <Donut pie data={f.counts("gender", { top: 5, other: true })} active={f.sel.gender} onPick={f.pick("gender")} unit="students" rank={f.rank("gender")} />
        </ChartCard>
        <ChartCard title="Universities" sub="Top 8" data={f.counts("university")}>
          <HBars data={f.counts("university", { top: 8 })} active={f.sel.university} onPick={f.pick("university")} unit="students" />
        </ChartCard>
        <ChartCard title="Departments" sub="Size = students, top 8" data={f.counts("department")}>
          <TreemapChart data={f.counts("department", { top: 8 })} active={f.sel.department} onPick={f.pick("department")} unit="students" rank={f.rank("department")} />
        </ChartCard>
        <ChartCard title="Skills" sub="Top 8" data={f.counts("skills")}>
          <HBars data={f.counts("skills", { top: 8 })} active={f.sel.skills} onPick={f.pick("skills")} unit="students" />
        </ChartCard>
        <ChartCard title="Interests" sub="Top 6" data={f.counts("interests")}>
          <RadialBars data={f.counts("interests", { top: 6 })} active={f.sel.interests} onPick={f.pick("interests")} unit="students" rank={f.rank("interests")} />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

/* ---------------------------------------------------------------- listings */

const of = (items: AdminItem[], ...kinds: string[]) => items.filter((i) => kinds.includes(i.kind));
const DAYS = 30;

export function MarketplaceInsights({ items }: { items: AdminItem[] }) {
  const [modal, setModal] = useState<{ title: string; rows: ModalRow[] } | null>(null);
  const list = useMemo(() => of(items, "marketplace"), [items]);
  const price = bands([0, 500, 2000, 10000, 50000]);
  const f = useCrossFilter(list, {
    category: (i) => s(i.data.category) || "Other",
    condition: (i) => s(i.data.condition) || "Not given",
    price: (i) => price.of(num(i.data.price)),
    university: (i) => i.university,
    day: (i) => dayKey(i.createdAt),
  });
  const rows = f.filtered;
  const prices = rows.map((i) => num(i.data.price)).filter((n): n is number => n !== null);
  const negotiableRows = rows.filter((i) => i.data.negotiable === true);
  const days = lastDays(DAYS);
  const toRow = (i: AdminItem): ModalRow => ({
    key: i.id,
    title: s(i.data.title) || "Listing",
    sub: [num(i.data.price) ? taka(num(i.data.price)!) : "", s(i.data.category), i.university, `@${i.owner}`].filter(Boolean).join(" · "),
    logo: i.university,
  });
  return (
    <>
      {modal && <InsightModal title={modal.title} rows={modal.rows} onClose={() => setModal(null)} />}
      <FilterBar f={f} total={list.length} noun="listings" labels={{ category: "Category", condition: "Condition", price: "Price", university: "University", day: "Posted" }} />
      <Stats>
        <Stat label="Listings" value={rows.length} sub={`${new Set(rows.map((i) => i.owner)).size} sellers`} onClick={() => setModal({ title: "Marketplace listings", rows: rows.map(toRow) })} />
        <Stat label="Average price" value={taka(avg(prices))} />
        <Stat label="Negotiable" value={pct(negotiableRows.length, rows.length)} sub="of listings" onClick={() => setModal({ title: "Negotiable listings", rows: negotiableRows.map(toRow) })} />
        <Stat label="Universities" value={new Set(rows.map((i) => i.university)).size} onClick={() => setModal({ title: "Universities", rows: f.counts("university").map((d) => ({ key: d.name, title: d.name, sub: `${d.value} listing${d.value === 1 ? "" : "s"}`, logo: d.name })) })} />
      </Stats>
      <ChartGrid>
        <ChartCard title="Categories" sub="Size = listings" data={f.counts("category")}>
          <TreemapChart data={f.counts("category", { top: 8 })} active={f.sel.category} onPick={f.pick("category")} unit="listings" rank={f.rank("category")} />
        </ChartCard>
        <ChartCard title="Price ranges" data={f.counts("price", { order: price.labels })}>
          <Columns data={f.counts("price", { order: price.labels })} active={f.sel.price} onPick={f.pick("price")} unit="listings" />
        </ChartCard>
        <ChartCard title="Condition" data={f.counts("condition")}>
          <Donut data={f.counts("condition", { top: 5, other: true })} active={f.sel.condition} onPick={f.pick("condition")} unit="listings" rank={f.rank("condition")} />
        </ChartCard>
        <ChartCard title="Universities" sub="Top 6" data={f.counts("university")}>
          <HBars data={f.counts("university", { top: 6 })} active={f.sel.university} onPick={f.pick("university")} unit="listings" />
        </ChartCard>
        <ChartCard title="New listings" sub={`Last ${DAYS} days · click a day to filter`} data={f.counts("day", { order: days })}>
          <AreaTrend data={f.counts("day", { order: days })} active={f.sel.day} onPick={f.pick("day")} unit="listings" />
        </ChartCard>
        <ChartCard title="Price by date posted" sub="Each dot is a listing in the current selection">
          <ScatterPlot points={rows.flatMap((i) => (num(i.data.price) ? [{ x: +new Date(i.createdAt), y: num(i.data.price)!, label: s(i.data.title) || "Listing" }] : []))} yLabel="Price" yFmt={takaShort} />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

export function AccommodationInsights({ items }: { items: AdminItem[] }) {
  const [modal, setModal] = useState<{ title: string; rows: ModalRow[] } | null>(null);
  const list = useMemo(() => of(items, "listings", "wanted"), [items]);
  const money = bands([0, 3000, 6000, 10000, 20000]);
  const amount = (i: AdminItem) => num(i.kind === "wanted" ? i.data.budget : i.data.rent);
  const f = useCrossFilter(list, {
    side: (i) => (i.kind === "wanted" ? "Looking for a place" : "Place offered"),
    type: (i) => s(i.data.type) || "Other",
    money: (i) => money.of(amount(i)),
    area: (i) => (i.kind === "wanted" ? null : s(i.data.area) || null),
    near: (i) => s(i.data.near) || i.university || null,
    for: (i) => s(i.data.for) || "Anyone",
    amenities: (i) => (Array.isArray(i.data.amenities) ? i.data.amenities.map(String) : []),
  });
  const rows = f.filtered;
  const offers = rows.filter((i) => i.kind !== "wanted");
  const wanted = rows.filter((i) => i.kind === "wanted");
  const toRow = (i: AdminItem): ModalRow => ({
    key: i.id,
    title: s(i.data.title) || s(i.data.area) || "Accommodation post",
    sub: [amount(i) ? taka(amount(i)!) : "", s(i.data.near) || i.university, `@${i.owner}`].filter(Boolean).join(" · "),
    logo: i.university,
  });
  return (
    <>
      {modal && <InsightModal title={modal.title} rows={modal.rows} onClose={() => setModal(null)} />}
      <FilterBar f={f} total={list.length} noun="posts" labels={{ side: "Post", type: "Type", money: "Rent or budget", area: "Area", near: "Near", for: "Who can apply", amenities: "Amenity" }} />
      <Stats>
        <Stat label="Places offered" value={offers.length} onClick={() => setModal({ title: "Places offered", rows: offers.map(toRow) })} />
        <Stat label="Students looking" value={wanted.length} onClick={() => setModal({ title: "Students looking", rows: wanted.map(toRow) })} />
        <Stat label="Average rent" value={taka(avg(offers.map(amount).filter((n): n is number => n !== null)))} sub="per month" />
        <Stat label="Average budget" value={taka(avg(wanted.map(amount).filter((n): n is number => n !== null)))} sub="of students looking" />
      </Stats>
      <ChartGrid cols={4}>
        <ChartCard title="Offered vs looking" data={f.counts("side")}>
          <Donut data={f.counts("side")} active={f.sel.side} onPick={f.pick("side")} unit="posts" rank={f.rank("side")} />
        </ChartCard>
        <ChartCard title="Rent and budget" sub="Monthly, offered rent or student budget" data={f.counts("money", { order: money.labels })}>
          <Columns data={f.counts("money", { order: money.labels })} active={f.sel.money} onPick={f.pick("money")} unit="posts" />
        </ChartCard>
        <ChartCard title="Type of place" data={f.counts("type")}>
          <HBars data={f.counts("type", { top: 6 })} active={f.sel.type} onPick={f.pick("type")} unit="posts" />
        </ChartCard>
        <ChartCard title="Near university" sub="Size = posts" data={f.counts("near")}>
          <TreemapChart data={f.counts("near", { top: 8 })} active={f.sel.near} onPick={f.pick("near")} unit="posts" rank={f.rank("near")} />
        </ChartCard>
        <ChartCard title="Most listed areas" sub="Top 6" data={f.counts("area")}>
          <HBars data={f.counts("area", { top: 6 })} active={f.sel.area} onPick={f.pick("area")} unit="places" />
        </ChartCard>
        <ChartCard title="Who can apply" data={f.counts("for")}>
          <Donut data={f.counts("for", { top: 5, other: true })} active={f.sel.for} onPick={f.pick("for")} unit="posts" rank={f.rank("for")} />
        </ChartCard>
        <ChartCard title="Amenities" sub="Top 6, places that list each" data={f.counts("amenities")} className="xl:col-span-2">
          <RadialBars data={f.counts("amenities", { top: 6 })} active={f.sel.amenities} onPick={f.pick("amenities")} unit="places" rank={f.rank("amenities")} />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

export function CommuteInsights({ items }: { items: AdminItem[] }) {
  const [modal, setModal] = useState<{ title: string; rows: ModalRow[] } | null>(null);
  const list = useMemo(() => of(items, "commute-groups", "rides"), [items]);
  const f = useCrossFilter(list, {
    kind: (i) => (i.kind === "rides" ? "One-off ride" : "Regular group"),
    mode: (i) => s(i.data.mode) || "Other",
    from: (i) => s(i.data.from) || null,
    to: (i) => s(i.data.to) || null,
    gender: (i) => s(i.data.gender) || "Anyone",
    university: (i) => i.university,
    day: (i) => dayKey(i.createdAt),
  });
  const rows = f.filtered;
  const groups = rows.filter((i) => i.kind !== "rides");
  const rides = rows.filter((i) => i.kind === "rides");
  const toRow = (i: AdminItem): ModalRow => ({
    key: i.id,
    title: `${s(i.data.from) || "?"} → ${s(i.data.to) || "?"}`,
    sub: [s(i.data.mode), i.university, `@${i.owner}`].filter(Boolean).join(" · "),
    logo: i.university,
  });
  return (
    <>
      {modal && <InsightModal title={modal.title} rows={modal.rows} onClose={() => setModal(null)} />}
      <FilterBar f={f} total={list.length} noun="posts" labels={{ kind: "Post", mode: "Transport", from: "From", to: "To", gender: "Who can join", university: "University", day: "Posted" }} />
      <Stats>
        <Stat label="Regular groups" value={groups.length} sub={`${rows.reduce((n, i) => n + (Array.isArray(i.data.members) ? i.data.members.length : 0), 0)} members`} onClick={() => setModal({ title: "Regular commute groups", rows: groups.map(toRow) })} />
        <Stat label="One-off rides" value={rides.length} onClick={() => setModal({ title: "One-off rides", rows: rides.map(toRow) })} />
        <Stat label="Seats open" value={rows.reduce((n, i) => n + (num(i.data.seatsLeft) ?? 0), 0)} sub="across these posts" />
        <Stat label="Universities" value={new Set(rows.map((i) => i.university)).size} onClick={() => setModal({ title: "Universities", rows: f.counts("university").map((d) => ({ key: d.name, title: d.name, sub: `${d.value} post${d.value === 1 ? "" : "s"}`, logo: d.name })) })} />
      </Stats>
      <ChartGrid>
        <ChartCard title="Groups vs rides" data={f.counts("kind")}>
          <Donut data={f.counts("kind")} active={f.sel.kind} onPick={f.pick("kind")} unit="posts" rank={f.rank("kind")} />
        </ChartCard>
        <ChartCard title="Transport" data={f.counts("mode")}>
          <RadialBars data={f.counts("mode", { top: 6 })} active={f.sel.mode} onPick={f.pick("mode")} unit="posts" rank={f.rank("mode")} />
        </ChartCard>
        <ChartCard title="Starting points" sub="Top 6" data={f.counts("from")}>
          <HBars data={f.counts("from", { top: 6 })} active={f.sel.from} onPick={f.pick("from")} unit="posts" />
        </ChartCard>
        <ChartCard title="Destinations" sub="Top 6" data={f.counts("to")}>
          <HBars data={f.counts("to", { top: 6 })} active={f.sel.to} onPick={f.pick("to")} unit="posts" />
        </ChartCard>
        <ChartCard title="Universities" sub="Size = posts" data={f.counts("university")}>
          <TreemapChart data={f.counts("university", { top: 8 })} active={f.sel.university} onPick={f.pick("university")} unit="posts" rank={f.rank("university")} />
        </ChartCard>
        <ChartCard title="Who can join" data={f.counts("gender")}>
          <Donut data={f.counts("gender", { top: 5, other: true })} active={f.sel.gender} onPick={f.pick("gender")} unit="posts" rank={f.rank("gender")} />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

export function LostFoundInsights({ items }: { items: AdminItem[] }) {
  const [modal, setModal] = useState<{ title: string; rows: ModalRow[] } | null>(null);
  const list = useMemo(() => of(items, "lost-found"), [items]);
  const f = useCrossFilter(list, {
    type: (i) => (i.data.kind === "lost" ? "Lost" : "Found"),
    status: (i) => (i.data.resolved === true ? "Resolved" : "Still open"),
    category: (i) => s(i.data.category) || "Other",
    where: (i) => s(i.data.where) || null,
    university: (i) => i.university,
    day: (i) => dayKey(i.createdAt),
  });
  const rows = f.filtered;
  const lostRows = rows.filter((i) => i.data.kind === "lost");
  const foundRows = rows.filter((i) => i.data.kind !== "lost");
  const resolvedRows = rows.filter((i) => i.data.resolved === true);
  const resolved = resolvedRows.length;
  const days = lastDays(DAYS);
  const toRow = (i: AdminItem): ModalRow => ({
    key: i.id,
    title: s(i.data.title) || "Item report",
    sub: [s(i.data.where), s(i.data.category), i.university, `@${i.owner}`].filter(Boolean).join(" · "),
    logo: i.university,
  });
  return (
    <>
      {modal && <InsightModal title={modal.title} rows={modal.rows} onClose={() => setModal(null)} />}
      <FilterBar f={f} total={list.length} noun="reports" labels={{ type: "Report", status: "Status", category: "Category", where: "Place", university: "University", day: "Posted" }} />
      <Stats>
        <Stat label="Lost reports" value={lostRows.length} onClick={() => setModal({ title: "Lost reports", rows: lostRows.map(toRow) })} />
        <Stat label="Found reports" value={foundRows.length} onClick={() => setModal({ title: "Found reports", rows: foundRows.map(toRow) })} />
        <Stat label="Resolved" value={resolved} sub="returned to owner" onClick={() => setModal({ title: "Resolved reports", rows: resolvedRows.map(toRow) })} />
        <Stat label="Resolution rate" value={pct(resolved, rows.length)} />
      </Stats>
      <ChartGrid>
        <ChartCard title="Lost vs found" data={f.counts("type")}>
          <Donut data={f.counts("type")} active={f.sel.type} onPick={f.pick("type")} unit="reports" rank={f.rank("type")} />
        </ChartCard>
        <ChartCard title="Resolved" data={f.counts("status")}>
          <Donut data={f.counts("status")} active={f.sel.status} onPick={f.pick("status")} unit="reports" rank={f.rank("status")} centre={pct(f.counts("status").find((d) => d.name === "Resolved")?.value ?? 0, f.rows("status").length)} />
        </ChartCard>
        <ChartCard title="Categories" data={f.counts("category")}>
          <HBars data={f.counts("category", { top: 6 })} active={f.sel.category} onPick={f.pick("category")} unit="reports" />
        </ChartCard>
        <ChartCard title="Where things go missing" sub="Top 6" data={f.counts("where")}>
          <HBars data={f.counts("where", { top: 6 })} active={f.sel.where} onPick={f.pick("where")} unit="reports" />
        </ChartCard>
        <ChartCard title="Universities" sub="Size = reports" data={f.counts("university")}>
          <TreemapChart data={f.counts("university", { top: 8 })} active={f.sel.university} onPick={f.pick("university")} unit="reports" rank={f.rank("university")} />
        </ChartCard>
        <ChartCard title="New reports" sub={`Last ${DAYS} days · click a day to filter`} data={f.counts("day", { order: days })}>
          <AreaTrend data={f.counts("day", { order: days })} active={f.sel.day} onPick={f.pick("day")} unit="reports" />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

export function ToolsInsights({ a }: { a?: AdminAnalytics }) {
  const [picked, setPicked] = useState<string | undefined>();
  const [modalOpen, setModalOpen] = useState(false);
  const tools = a?.tools ?? [];
  const opens = tools.reduce((n, t) => n + t.n, 0);
  const name = (slug: string) => TOOL_BY_SLUG[slug as ToolSlug]?.name ?? slug;
  if (!opens)
    return (
      <Empty
        title="No tool usage recorded yet"
        body="Tools run in the student's browser. Each time a signed-in student opens one it is counted here."
      />
    );
  const pick = (n: string) => setPicked((p) => (p === n ? undefined : n));
  const one = tools.find((t) => name(t.tool) === picked);
  const byOpens = tools.slice(0, 8).map((t) => ({ name: name(t.tool), value: t.n }));
  const byUsers = [...tools].sort((x, y) => y.users - x.users).slice(0, 8).map((t) => ({ name: name(t.tool), value: t.users }));
  const toolRows = tools.map((t) => ({
    key: t.tool,
    title: name(t.tool),
    sub: `${t.n} open${t.n === 1 ? "" : "s"} · ${t.users} student${t.users === 1 ? "" : "s"}`,
  }));
  return (
    <>
      {modalOpen && <InsightModal title="Tool usage" rows={toolRows} onClose={() => setModalOpen(false)} />}
      <Stats>
        <Stat label={one ? `${picked} opens` : "Tool opens"} value={one ? one.n : opens} sub={one ? `${pct(one.n, opens)} of all opens` : undefined} onClick={() => setModalOpen(true)} />
        <Stat label={one ? "Students" : "Most used"} value={one ? one.users : name(tools[0].tool)} sub={one ? `${(one.n / Math.max(1, one.users)).toFixed(1)} opens each` : `${tools[0].n} opens`} />
        <Stat label="Tools used" value={tools.length} sub={`of ${Object.keys(TOOL_BY_SLUG).length}`} onClick={() => setModalOpen(true)} />
        <Stat label="Opens per student" value={(opens / Math.max(1, Math.max(...tools.map((t) => t.users)))).toFixed(1)} sub="for the widest audience" />
      </Stats>
      <ChartGrid>
        <ChartCard title="Opens by tool" sub="Click a tool to compare it everywhere" data={byOpens}>
          <HBars data={byOpens} active={picked} onPick={pick} unit="opens" />
        </ChartCard>
        <ChartCard title="Students per tool" data={byUsers}>
          <HBars data={byUsers} active={picked} onPick={pick} unit="students" />
        </ChartCard>
        <ChartCard title="Opens per day" sub="Last 14 days, all tools" data={toData(a?.toolDays ?? [])}>
          <AreaTrend data={toData(a?.toolDays ?? [])} unit="opens" />
        </ChartCard>
      </ChartGrid>
    </>
  );
}

/* ---------------------------------------------------------------- safety */

/** Safety Overview charts; clicking one opens the matching review list */
export function SafetyCharts({
  submitted,
  reviewed,
  approved,
  status,
  modules,
  onStatus,
  onModule,
}: {
  submitted: number;
  reviewed: number;
  approved: number;
  status: Datum[];
  modules: Datum[];
  onStatus: (s: string) => void;
  onModule: (m: string) => void;
}) {
  const funnel = [
    { name: "Submitted", value: submitted },
    { name: "Reviewed", value: reviewed },
    { name: "Approved", value: approved },
  ];
  return (
    <ChartGrid>
      <ChartCard title="ID verification funnel" sub="Click a stage to open those requests" data={funnel}>
        <FunnelStages data={funnel} onPick={(n) => onStatus(n === "Approved" ? "Approved" : "All")} unit="requests" />
      </ChartCard>
      <ChartCard title="Request status" sub="Click a status to review it" data={status}>
        <Donut data={status} onPick={onStatus} unit="requests" />
      </ChartCard>
      <ChartCard title="Flagged by module" sub="Click a module to open its queue" data={modules}>
        <HBars data={modules} onPick={onModule} unit="flagged items" />
      </ChartCard>
    </ChartGrid>
  );
}

const MOD_FILTERS = ["All", "Pending", "Awaiting payment", "Live", "Rejected"] as const;
type ModFilter = (typeof MOD_FILTERS)[number];

function workflowStateOf(approval?: string, paid?: string): Exclude<ModFilter, "All"> {
  if (approval === "pending_approval") return "Pending";
  if (approval === "rejected") return "Rejected";
  if ((paid ?? "paid") !== "paid") return "Awaiting payment";
  return "Live";
}

function workflowVariant(s: Exclude<ModFilter, "All">) {
  return s === "Pending" ? "warning" : s === "Rejected" ? "red" : s === "Awaiting payment" ? "blue" : "green";
}

/** Job Posts Management: recruiter submissions arrive pending approval; approved jobs unlock payment and go live. */
export function JobModeration({ items, onRemove, busyKey }: { items: AdminItem[]; onRemove: (job: AdminItem) => void; busyKey: string | null }) {
  const portal = usePortalStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<ModFilter>("All");

  const portalRows = portal.state.jobs.map((j) => {
    const wf = workflowStateOf(j.approvalStatus ?? "approved", j.paymentStatus ?? "paid");
    return {
      source: "portal" as const,
      id: j.id,
      title: j.title,
      company: j.company,
      type: j.type,
      salary: j.salary,
      location: j.location,
      fee: j.fee,
      durationDays: j.durationDays,
      university: j.audience.university === "All" ? "All campuses" : j.audience.university,
      createdAt: j.createdAt,
      wf,
      ownerLabel: `Recruiter · ${j.company}`,
      raw: null as AdminItem | null,
    };
  });

  const apiRows = of(items, "jobs").map((j) => ({
    source: "api" as const,
    id: j.id,
    title: s(j.data.title) || "Untitled job",
    company: s(j.data.company) || "Company",
    type: s(j.data.type),
    salary: s(j.data.salary),
    location: s(j.data.location),
    fee: null as number | null,
    durationDays: null as number | null,
    university: j.university,
    createdAt: j.createdAt,
    wf: "Live" as Exclude<ModFilter, "All">,
    ownerLabel: `Posted by ${j.ownerName} (@${j.owner})`,
    raw: j,
  }));

  const all = [...portalRows, ...apiRows];
  const counts = {
    All: all.length,
    Pending: all.filter((r) => r.wf === "Pending").length,
    "Awaiting payment": all.filter((r) => r.wf === "Awaiting payment").length,
    Live: all.filter((r) => r.wf === "Live").length,
    Rejected: all.filter((r) => r.wf === "Rejected").length,
  };
  const filtered = all.filter((r) => {
    if (filter !== "All" && r.wf !== filter) return false;
    if (!q.trim()) return true;
    return [r.title, r.company, r.ownerLabel, r.university].join(" ").toLowerCase().includes(q.trim().toLowerCase());
  });
  const jobPages = usePaged(filtered, 10, `${filter}|${q}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <Toolbar>
        <SearchBox label="Search job posts" placeholder="Search by title, company or campus…" value={q} onChange={setQ} />
        <Chips options={MOD_FILTERS} value={filter} onChange={setFilter} counts={counts} />
      </Toolbar>
      {filtered.length === 0 ? (
        <Empty title="No matching job posts" body={q ? "Nothing matches that search." : "Recruiter submissions will appear here for approval before payment."} />
      ) : (
        <>
          <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
            <ListCard>
              {jobPages.page.map((j) => (
                <ListRow key={`${j.source}:${j.id}`}>
                  <UniMark short={j.university === "All campuses" ? "BUET" : j.university} className="size-8 shrink-0 rounded-full p-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-primary">{j.title}</span>
                      <Badge label={j.wf} variant={workflowVariant(j.wf)} />
                      {j.fee !== null && (
                        <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-300">
                          {taka(j.fee)} · {j.durationDays}d
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[12.5px] text-secondary">
                      {[j.company, j.type, j.salary, j.location].filter(Boolean).join(" · ")}
                    </div>
                    <Meta>
                      {j.ownerLabel} · {j.university} · {formatRelativeTime(j.createdAt, "")}
                    </Meta>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {j.source === "portal" && j.wf === "Pending" && (
                      <>
                        <Button
                          label="Approve"
                          size="sm"
                          variant="primary"
                          icon={<Check className="size-3.5" />}
                          onClick={() => portal.approveRecruitJob(j.id)}
                        />
                        <Button
                          label="Reject"
                          size="sm"
                          variant="ghost"
                          icon={<X className="size-3.5 text-red-500" />}
                          onClick={() => portal.rejectRecruitJob(j.id)}
                        />
                      </>
                    )}
                    <Button
                      label={busyKey === `job:${j.id}` ? "Removing…" : "Remove"}
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="size-3.5 text-red-500" />}
                      isDisabled={busyKey !== null}
                      onClick={() => {
                        if (j.source === "portal") portal.removeRecruitJob(j.id);
                        else if (j.raw) onRemove(j.raw);
                      }}
                    />
                  </div>
                </ListRow>
              ))}
            </ListCard>
          </div>
          {jobPages.pager}
        </>
      )}
    </div>
  );
}

/** Advertisement Management: advertiser campaigns require admin approval before payment and feed launch. */
export function AdModeration() {
  const portal = usePortalStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<ModFilter>("All");

  const rows = portal.state.ads.map((a) => ({
    ...a,
    wf: workflowStateOf(a.approvalStatus ?? "approved", a.paymentStatus ?? "paid"),
    spend: a.baseFee + a.clicks * a.cpc,
    maxSpend: a.baseFee + a.maxClicks * a.cpc,
  }));

  const counts = {
    All: rows.length,
    Pending: rows.filter((r) => r.wf === "Pending").length,
    "Awaiting payment": rows.filter((r) => r.wf === "Awaiting payment").length,
    Live: rows.filter((r) => r.wf === "Live").length,
    Rejected: rows.filter((r) => r.wf === "Rejected").length,
  };

  const filtered = rows.filter((a) => {
    if (filter !== "All" && a.wf !== filter) return false;
    if (!q.trim()) return true;
    return [a.sponsor, a.headline, a.category, a.audience.university].join(" ").toLowerCase().includes(q.trim().toLowerCase());
  });

  const adPages = usePaged(filtered, 10, `${filter}|${q}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <Toolbar>
        <SearchBox label="Search advertisements" placeholder="Search by brand, headline or category…" value={q} onChange={setQ} />
        <Chips options={MOD_FILTERS} value={filter} onChange={setFilter} counts={counts} />
      </Toolbar>
      {filtered.length === 0 ? (
        <Empty title="No matching advertisements" body={q ? "Nothing matches that search." : "Advertiser campaigns will appear here for approval before payment."} />
      ) : (
        <>
          <div className="slim-scroll min-h-0 flex-1 overflow-y-auto">
            <ListCard>
              {adPages.page.map((a) => (
                <ListRow key={a.id}>
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-red-500/12 text-red-600 dark:text-red-400">
                    <Megaphone className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-primary">{a.sponsor}</span>
                      <Badge label={a.wf} variant={workflowVariant(a.wf)} />
                      <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-300">
                        {taka(a.baseFee)} base · cap {taka(a.maxSpend)}
                      </span>
                    </div>
                    <div className="truncate text-[12.5px] text-secondary">{a.headline}</div>
                    <Meta>
                      {a.category} · {a.audience.university} · {a.clicks}/{a.maxClicks} clicks · {formatRelativeTime(a.createdAt, "")}
                    </Meta>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {a.wf === "Pending" && (
                      <>
                        <Button
                          label="Approve"
                          size="sm"
                          variant="primary"
                          icon={<Check className="size-3.5" />}
                          onClick={() => portal.approvePortalAd(a.id)}
                        />
                        <Button
                          label="Reject"
                          size="sm"
                          variant="ghost"
                          icon={<X className="size-3.5 text-red-500" />}
                          onClick={() => portal.rejectPortalAd(a.id)}
                        />
                      </>
                    )}
                    <Button
                      label="Remove"
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 className="size-3.5 text-red-500" />}
                      onClick={() => portal.removePortalAd(a.id)}
                    />
                  </div>
                </ListRow>
              ))}
            </ListCard>
          </div>
          {adPages.pager}
        </>
      )}
    </div>
  );
}

