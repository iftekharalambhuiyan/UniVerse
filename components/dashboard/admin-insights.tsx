"use client";

import { useState, type ReactNode } from "react";
import { Clock, Flame, Timer, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { BarList, Donut, Gauge, Panel, Ranked, WAFFLE, tally } from "@/components/dashboard/admin-charts";
import { Empty, Meta, SearchBox, formatRelativeTime } from "@/components/dashboard/feature-ui";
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
  hours: { h: number; n: number }[];
  weekdays: { d: number; n: number }[];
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
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const o = [...xs].sort((a, b) => a - b);
  return o[Math.floor(o.length / 2)];
};
const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;
const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Bar = { label: string; n: number; tip: string; strong?: boolean };

/** Thin vertical bars on a baseline, a hover tooltip per bar, and a few tick labels under them */
export function Bars({ rows, ticks, label, height = 132 }: { rows: Bar[]; ticks: string[]; label: string; height?: number }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="flex h-full flex-col justify-end gap-1.5" role="img" aria-label={label}>
      <div className="flex items-end gap-[2px] border-b border-border/70" style={{ height }}>
        {rows.map((r) => (
          <div key={r.label} className="group relative flex h-full flex-1 items-end">
            <div
              className={`w-full rounded-t-[4px] transition-colors group-hover:bg-accent-bg ${r.strong ? "bg-accent-bg" : "bg-accent-bg/45"}`}
              style={{ height: r.n ? `${Math.max(3, (r.n / max) * 100)}%` : "2px" }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-surface px-2 py-1 text-[11px] font-medium text-primary shadow-md ring-1 ring-border group-hover:block">
              {r.tip}
            </span>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[11px] tabular-nums text-secondary">
        {ticks.map((t, i) => (
          <span key={`${t}-${i}`}>{t}</span>
        ))}
      </div>
    </div>
  );
}

const dayBars = (rows: { day: string; n: number }[], noun: string): Bar[] =>
  rows.map((r) => ({ label: r.day, n: r.n, tip: `${dayLabel(r.day)}: ${r.n} ${noun}` }));
const dayTicks = (rows: { day: string }[]) =>
  rows.length ? [dayLabel(rows[0].day), dayLabel(rows[Math.floor(rows.length / 2)].day), dayLabel(rows[rows.length - 1].day)] : [];

/** A headline number tile for the top of an Insights tab */
function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <Card padding={4} width="100%" className="h-full">
      <div className="flex h-full flex-col justify-between gap-1">
        <Meta>{label}</Meta>
        <span className="text-[24px] font-semibold leading-none tracking-tight text-primary">{value}</span>
        {sub && <span className="line-clamp-1 text-[12px] text-secondary">{sub}</span>}
      </div>
    </Card>
  );
}

function Stats({ children }: { children: ReactNode }) {
  return <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>;
}

/** Overview: registrations, when students are active, and how long they stay */
export function OverviewCharts({ a }: { a?: AdminAnalytics }) {
  if (!a) return null;
  const regTotal = a.registrations.reduce((n, r) => n + r.n, 0);
  const hours = Array.from({ length: 24 }, (_, h) => a.hours.find((x) => x.h === h)?.n ?? 0);
  const peakHour = hours.indexOf(Math.max(...hours));
  const anyActivity = hours.some((n) => n > 0);
  const busiestDay = [...a.weekdays].sort((x, y) => y.n - x.n)[0];
  const sess = a.sessions;
  return (
    <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
      <Panel
        title="Registrations over time"
        aside={<Meta>{regTotal} in 30 days</Meta>}
      >
        <Bars
          label={`New accounts per day for the last 30 days, ${regTotal} in total`}
          rows={dayBars(a.registrations, "new accounts")}
          ticks={dayTicks(a.registrations)}
        />
      </Panel>
      <Panel
        title="Peak usage time"
        aside={
          anyActivity ? (
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-secondary">
              <Flame className="size-3.5 text-amber-500" aria-hidden />
              {hourLabel(peakHour)}
              {busiestDay ? ` · ${WEEKDAYS[busiestDay.d]}` : ""}
            </span>
          ) : (
            <Meta>No activity yet</Meta>
          )
        }
      >
        <Bars
          label={`Student actions by hour of day, Bangladesh time; busiest at ${hourLabel(peakHour)}`}
          rows={hours.map((n, h) => ({ label: String(h), n, strong: anyActivity && h === peakHour, tip: `${hourLabel(h)}–${hourLabel((h + 1) % 24)}: ${n} actions` }))}
          ticks={["12 AM", "6 AM", "12 PM", "6 PM", "11 PM"]}
        />
      </Panel>
      <Panel title="Average usage time" aside={<Meta>Last 30 days</Meta>}>
        <div className="flex h-full flex-col gap-3">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
            <span className="flex flex-col">
              <span className="text-[30px] font-semibold leading-none tracking-tight text-primary">
                {sess?.avgMin ?? 0}
                <span className="ml-1 text-[14px] font-medium text-secondary">min</span>
              </span>
              <Meta>per session (median {sess?.medianMin ?? 0} min)</Meta>
            </span>
            <span className="flex flex-col gap-0.5 text-[12px] text-secondary">
              <span className="inline-flex items-center gap-1"><Timer className="size-3.5" aria-hidden />{sess?.sessions ?? 0} sessions</span>
              <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{sess && sess.users ? (sess.sessions / sess.users).toFixed(1) : 0} per active student</span>
            </span>
          </div>
          <Bars
            height={64}
            label="Daily active students for the last 14 days"
            rows={dayBars(a.daily, "active students")}
            ticks={[...dayTicks(a.daily).slice(0, 1), "Daily active students", ...dayTicks(a.daily).slice(2)]}
          />
          <span className="text-[11px] leading-snug text-secondary">
            Estimated from activity: actions less than 30 minutes apart count as one session.
          </span>
        </div>
      </Panel>
    </div>
  );
}

const of = (items: AdminItem[], ...kinds: string[]) => items.filter((i) => kinds.includes(i.kind));
const perDay = (items: AdminItem[], days = 14) => {
  const out: { day: string; n: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const day = d.toLocaleDateString("en-CA");
    out.push({ day, n: items.filter((x) => new Date(x.createdAt).toLocaleDateString("en-CA") === day).length });
  }
  return out;
};
function bands(values: number[], edges: number[]): [string, number][] {
  const label = (lo: number, hi?: number) => (hi === undefined ? `${taka(lo)}+` : `${taka(lo)}–${taka(hi)}`);
  return edges.map((lo, i) => [label(lo, edges[i + 1]), values.filter((v) => v >= lo && (edges[i + 1] === undefined || v < edges[i + 1])).length]);
}
const slices = (rows: [string, number][]) => rows.map(([label, value], i) => ({ label, value, color: WAFFLE[i % WAFFLE.length] }));

function PerDayPanel({ title, items, noun }: { title: string; items: AdminItem[]; noun: string }) {
  const rows = perDay(items);
  return (
    <Panel title={title} aside={<Meta>Last 14 days</Meta>}>
      <Bars label={`${title}, last 14 days`} rows={dayBars(rows, noun)} ticks={dayTicks(rows)} />
    </Panel>
  );
}

export function MarketplaceInsights({ items }: { items: AdminItem[] }) {
  const list = of(items, "marketplace");
  const prices = list.map((i) => num(i.data.price)).filter((n): n is number => n !== null);
  return (
    <>
      <Stats>
        <Stat label="Listings" value={list.length} sub={`${new Set(list.map((i) => i.owner)).size} sellers`} />
        <Stat label="Average price" value={taka(avg(prices))} sub={`median ${taka(median(prices))}`} />
        <Stat label="Negotiable" value={`${list.length ? Math.round((list.filter((i) => i.data.negotiable === true).length / list.length) * 100) : 0}%`} sub="of listings" />
        <Stat label="Universities" value={new Set(list.map((i) => i.university)).size} sub="with listings" />
      </Stats>
      <Grid>
        <Panel title="By category"><BarList rows={tally(list.map((i) => s(i.data.category)))} /></Panel>
        <Panel title="Price ranges"><BarList rows={bands(prices, [0, 500, 2000, 10000, 50000])} /></Panel>
        <Panel title="Condition"><Donut centre={String(list.length)} caption="listings" slices={slices(tally(list.map((i) => s(i.data.condition))))} /></Panel>
        <Panel title="Top universities"><Ranked rows={tally(list.map((i) => i.university), 5)} of={list.length} /></Panel>
        <PerDayPanel title="New listings" items={list} noun="listings" />
      </Grid>
    </>
  );
}

export function AccommodationInsights({ items }: { items: AdminItem[] }) {
  const offers = of(items, "listings");
  const wanted = of(items, "wanted");
  const rents = offers.map((i) => num(i.data.rent)).filter((n): n is number => n !== null);
  const budgets = wanted.map((i) => num(i.data.budget)).filter((n): n is number => n !== null);
  return (
    <>
      <Stats>
        <Stat label="Places offered" value={offers.length} />
        <Stat label="Students looking" value={wanted.length} />
        <Stat label="Average rent" value={taka(avg(rents))} sub="per month" />
        <Stat label="Average budget" value={taka(avg(budgets))} sub="of students looking" />
      </Stats>
      <Grid>
        <Panel title="Offered vs wanted, by type">
          <Donut centre={String(offers.length + wanted.length)} caption="posts" slices={slices(tally([...offers, ...wanted].map((i) => `${s(i.data.type) || "Other"} · ${i.kind === "wanted" ? "wanted" : "offered"}`)))} />
        </Panel>
        <Panel title="Rent ranges"><BarList rows={bands(rents, [0, 3000, 6000, 10000, 20000])} /></Panel>
        <Panel title="Most listed areas"><Ranked rows={tally(offers.map((i) => s(i.data.area)), 5)} of={offers.length} /></Panel>
        <Panel title="Near university"><BarList rows={tally(offers.map((i) => s(i.data.near)), 5)} /></Panel>
        <Panel title="Who can apply"><Donut centre={String(offers.length)} caption="places" slices={slices(tally(offers.map((i) => s(i.data.for) || "Anyone")))} /></Panel>
        <Panel title="Top amenities"><BarList rows={tally(offers.flatMap((i) => (Array.isArray(i.data.amenities) ? i.data.amenities.map(String) : [])), 5)} /></Panel>
      </Grid>
    </>
  );
}

export function CommuteInsights({ items }: { items: AdminItem[] }) {
  const groups = of(items, "commute-groups");
  const rides = of(items, "rides");
  const all = [...groups, ...rides];
  const seats = all.reduce((n, i) => n + (num(i.data.seatsLeft) ?? 0), 0);
  const members = groups.reduce((n, i) => n + (Array.isArray(i.data.members) ? i.data.members.length : 0), 0);
  return (
    <>
      <Stats>
        <Stat label="Regular groups" value={groups.length} sub={`${members} members`} />
        <Stat label="One-off rides" value={rides.length} />
        <Stat label="Seats open" value={seats} sub="across all posts" />
        <Stat label="Universities" value={new Set(all.map((i) => i.university)).size} />
      </Stats>
      <Grid>
        <Panel title="Transport"><BarList rows={tally(all.map((i) => s(i.data.mode)))} /></Panel>
        <Panel title="Top starting points"><Ranked rows={tally(all.map((i) => s(i.data.from)), 5)} of={all.length} /></Panel>
        <Panel title="Top destinations"><Ranked rows={tally(all.map((i) => s(i.data.to)), 5)} of={all.length} /></Panel>
        <Panel title="Who can join"><Donut centre={String(all.length)} caption="posts" slices={slices(tally(all.map((i) => s(i.data.gender) || "Anyone")))} /></Panel>
        <Panel title="By university"><BarList rows={tally(all.map((i) => i.university), 5)} /></Panel>
        <PerDayPanel title="New posts" items={all} noun="posts" />
      </Grid>
    </>
  );
}

export function LostFoundInsights({ items }: { items: AdminItem[] }) {
  const list = of(items, "lost-found");
  const lost = list.filter((i) => i.data.kind === "lost");
  const resolved = list.filter((i) => i.data.resolved === true).length;
  const rate = list.length ? Math.round((resolved / list.length) * 100) : 0;
  return (
    <>
      <Stats>
        <Stat label="Lost reports" value={lost.length} />
        <Stat label="Found reports" value={list.length - lost.length} />
        <Stat label="Resolved" value={resolved} sub="returned to owner" />
        <Stat label="Resolution rate" value={`${rate}%`} />
      </Stats>
      <Grid>
        <Panel title="Lost vs found">
          <Donut centre={String(list.length)} caption="reports" slices={[{ label: "Lost", value: lost.length, color: "#ef4444" }, { label: "Found", value: list.length - lost.length, color: "#10b981" }]} />
        </Panel>
        <Panel title="Resolution rate">
          <div className="grid h-full place-items-center"><Gauge pct={rate} /></div>
        </Panel>
        <Panel title="By category"><BarList rows={tally(list.map((i) => s(i.data.category)))} /></Panel>
        <Panel title="Where things go missing"><Ranked rows={tally(list.map((i) => s(i.data.where)), 5)} of={list.length} /></Panel>
        <Panel title="By university"><BarList rows={tally(list.map((i) => i.university), 5)} /></Panel>
        <PerDayPanel title="New reports" items={list} noun="reports" />
      </Grid>
    </>
  );
}

export function ToolsInsights({ a }: { a?: AdminAnalytics }) {
  const tools = a?.tools ?? [];
  const opens = tools.reduce((n, t) => n + t.n, 0);
  const name = (slug: string) => TOOL_BY_SLUG[slug as ToolSlug]?.name ?? slug;
  if (!opens)
    return (
      <Empty
        title="No tool usage recorded yet"
        body="Tools run in the student's browser. Each time a signed-in student opens one it is counted here, starting now."
      />
    );
  return (
    <>
      <Stats>
        <Stat label="Tool opens" value={opens} />
        <Stat label="Most used" value={name(tools[0].tool)} sub={`${tools[0].n} opens`} />
        <Stat label="Tools used" value={tools.length} sub={`of ${Object.keys(TOOL_BY_SLUG).length}`} />
        <Stat label="Opens per student" value={(opens / Math.max(1, Math.max(...tools.map((t) => t.users)))).toFixed(1)} sub="for the most used tool's audience" />
      </Stats>
      <Grid>
        <Panel title="Opens by tool"><BarList rows={tools.slice(0, 8).map((t) => [name(t.tool), t.n])} /></Panel>
        <Panel title="Students per tool"><Ranked rows={tools.slice(0, 5).map((t) => [name(t.tool), t.users])} of={Math.max(...tools.map((t) => t.users))} /></Panel>
        <Panel title="Opens per day" aside={<Meta>Last 14 days</Meta>}>
          <Bars label="Tool opens per day, last 14 days" rows={dayBars(a?.toolDays ?? [], "opens")} ticks={dayTicks(a?.toolDays ?? [])} />
        </Panel>
      </Grid>
    </>
  );
}

/** Every job post, newest first, with a remove action for ones that break the rules */
export function JobModeration({ items, onRemove, busyKey }: { items: AdminItem[]; onRemove: (job: AdminItem) => void; busyKey: string | null }) {
  const [q, setQ] = useState("");
  const jobs = of(items, "jobs").filter((j) =>
    [s(j.data.title), s(j.data.company), j.ownerName, j.university].join(" ").toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-4">
      <SearchBox label="Search job posts" placeholder="Search by title, company or poster" value={q} onChange={setQ} />
      {jobs.length === 0 ? (
        <Empty title="No job posts" body={q ? "Nothing matches that search." : "Job posts will appear here as they're published."} />
      ) : (
        <Card padding={0} width="100%">
          <ul className="flex flex-col">
            {jobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 [&+&]:shadow-[0_-1px_0_var(--color-border)]">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-semibold text-primary">{s(j.data.title) || "Untitled job"}</div>
                  <div className="text-[13px] text-secondary">
                    {[s(j.data.company), s(j.data.type), s(j.data.salary)].filter(Boolean).join(" · ")}
                  </div>
                  <Meta>
                    Posted by {j.ownerName} (@{j.owner}) · {j.university} · {formatRelativeTime(j.createdAt, "")}
                  </Meta>
                </div>
                <Button
                  label={busyKey === `job:${j.id}` ? "Removing…" : "Remove"}
                  size="sm"
                  variant="destructive"
                  icon={<Trash2 className="size-4" />}
                  isDisabled={busyKey !== null}
                  onClick={() => onRemove(j)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

