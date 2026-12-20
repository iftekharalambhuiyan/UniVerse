"use client";

import { useState, type ReactNode } from "react";
import { BarChart3, Table2, X } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Cell,
  Funnel,
  FunnelChart,
  LabelList,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Meta } from "@/components/dashboard/feature-ui";
import { useColorMode } from "@/components/theme-mode";

// Categorical slots in a fixed, colour-blind-checked order (red-primary for the admin console); dark steps validated on the dark card
const DARK = ["#ef4444", "#f97316", "#f43f5e", "#d97706", "#ec4899", "#14b8a6", "#a855f7", "#fb7185"];
const LIGHT = ["#dc2626", "#ea580c", "#e11d48", "#b45309", "#db2777", "#0d9488", "#7c3aed", "#be123c"];
const OTHER = "#7c8597";

export type Datum = { name: string; value: number };
type Pick = (name: string) => void;
type Ranker = (name: string) => number;

function usePalette() {
  const { isDark } = useColorMode();
  const p = isDark ? DARK : LIGHT;
  // colour follows the entity: the same name keeps its slot whatever is filtered
  return (rank: Ranker | undefined, name: string, i: number) => {
    if (name === "Other") return OTHER;
    const r = rank ? rank(name) : i;
    return r >= 0 && r < p.length ? p[r] : OTHER;
  };
}

const fmt = (n: number) => n.toLocaleString("en-US");
const short = (s: string, n = 16) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
export const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const show = (v: string) => (isDay(v) ? dayLabel(v) : v);

/* ---------------------------------------------------------------- cross-filter */

export type Dims<T> = Record<string, (r: T) => string | string[] | null | undefined>;

/** Crossfilter for one tab: each chart counts the rows that pass every *other* chart's selection */
export function useCrossFilter<T>(rows: T[], dims: Dims<T>) {
  const [sel, setSel] = useState<Record<string, string>>({});
  const vals = (k: string, r: T) => {
    const v = dims[k](r);
    return v == null ? [] : (Array.isArray(v) ? v : [v]).filter(Boolean);
  };
  const match = (r: T, skip?: string) => Object.entries(sel).every(([k, v]) => k === skip || vals(k, r).includes(v));
  const tally = (src: T[], k: string) => {
    const m = new Map<string, number>();
    for (const r of src) for (const v of vals(k, r)) m.set(v, (m.get(v) ?? 0) + 1);
    return m;
  };
  // unfiltered order per dimension: fixes each value's colour slot
  const ranks: Record<string, string[]> = {};
  for (const k of Object.keys(dims)) ranks[k] = [...tally(rows, k)].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const filtered = rows.filter((r) => match(r));
  return {
    sel,
    filtered,
    rows: (k: string) => rows.filter((r) => match(r, k)),
    counts: (k: string, opts: { top?: number; order?: string[]; other?: boolean } = {}): Datum[] => {
      const m = tally(rows.filter((r) => match(r, k)), k);
      let out = opts.order
        ? opts.order.map((name) => ({ name, value: m.get(name) ?? 0 }))
        : [...m].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
      if (opts.top && out.length > opts.top) {
        const rest = out.slice(opts.top).reduce((n, d) => n + d.value, 0);
        out = out.slice(0, opts.top);
        if (opts.other && rest) out.push({ name: "Other", value: rest });
      }
      return out;
    },
    rank: (k: string): Ranker => (name) => ranks[k]?.indexOf(name) ?? -1,
    pick: (k: string): Pick => (v) => {
      if (v === "Other") return; // a folded bucket is not one value
      setSel((s) => {
        const n = { ...s };
        if (n[k] === v) delete n[k];
        else n[k] = v;
        return n;
      });
    },
    clear: () => setSel({}),
  };
}
export type CrossFilter = ReturnType<typeof useCrossFilter>;

/** Active selections as removable chips, kept in view while scrolling */
export function FilterBar({ f, total, noun, labels }: { f: CrossFilter; total: number; noun: string; labels: Record<string, string> }) {
  const entries = Object.entries(f.sel);
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 text-[12.5px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-0.5 font-medium text-blue-700 dark:border-blue-400/25 dark:bg-blue-400/12 dark:text-blue-300">
          {entries.length
            ? `Showing ${fmt(f.filtered.length)} of ${fmt(total)} ${noun}`
            : `${fmt(total)} ${noun}`}
        </span>
        {entries.length === 0 && (
          <span className="text-secondary/80">Click any chart to filter</span>
        )}
        {entries.map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => f.pick(k)(v)}
            aria-label={`Remove filter ${labels[k] ?? k}: ${show(v)}`}
            className="inline-flex items-center gap-1 rounded-full bg-accent-bg/20 px-2.5 py-0.5 font-medium text-primary ring-1 ring-accent-bg/40 transition-colors hover:bg-accent-bg/30"
          >
            <span className="text-secondary">{labels[k] ?? k}:</span> {show(v)}
            <X className="size-3" aria-hidden />
          </button>
        ))}
      </div>
      {entries.length > 1 && <Button label="Clear all" size="sm" variant="ghost" onClick={f.clear} />}
    </div>
  );
}

/* ---------------------------------------------------------------- frame */

/** A chart card: title, optional note, and a switch between the chart and a table of the same numbers */
export function ChartCard({
  title,
  sub,
  data,
  height = 132,
  className = "",
  children,
}: {
  title: string;
  sub?: ReactNode;
  data?: Datum[];
  height?: number;
  className?: string;
  children: ReactNode;
}) {
  const [table, setTable] = useState(false);
  return (
    <Card padding={3} width="100%" className={`h-full min-w-0 ${className}`}>
      <div className="flex h-full min-w-0 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold leading-tight text-primary">{title}</div>
            {sub && <Meta>{sub}</Meta>}
          </div>
          {data && (
            <button
              type="button"
              onClick={() => setTable((t) => !t)}
              aria-pressed={table}
              title={table ? "Show chart" : "Show as table"}
              aria-label={table ? `Show ${title} as a chart` : `Show ${title} as a table`}
              className="shrink-0 rounded-md p-1.5 text-secondary transition-colors hover:bg-white/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
            >
              {table ? <BarChart3 className="size-4" /> : <Table2 className="size-4" />}
            </button>
          )}
        </div>
        {table && data ? (
          <div className="overflow-auto text-[13px]" style={{ maxHeight: height }}>
            <table className="w-full">
              <tbody>
                {data.map((d) => (
                  <tr key={d.name} className="border-border/50 [&+&]:border-t">
                    <td className="py-1.5 pr-3 text-primary">{show(d.name)}</td>
                    <td className="py-1.5 text-right tabular-nums text-secondary">{fmt(d.value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="min-w-0 text-secondary" style={{ height }}>
            {children}
          </div>
        )}
      </div>
    </Card>
  );
}

/** Responsive chart grid: 3 columns (or 4 for dense tabs) on xl screens so all charts fit in 2 rows */
export function ChartGrid({ children, cols = 3 }: { children: ReactNode; cols?: 3 | 4 }) {
  return (
    <div
      className={`grid grid-cols-1 items-stretch gap-2.5 md:grid-cols-2 ${
        cols === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"
      }`}
    >
      {children}
    </div>
  );
}

type TipItem = { name?: unknown; value?: unknown; payload?: Record<string, unknown> };
function Tip({ active, payload, label, unit }: { active?: boolean; payload?: readonly TipItem[]; label?: unknown; unit: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  const name = String(p.payload?.name ?? label ?? p.name ?? "");
  return (
    <div className="rounded-lg bg-surface px-2.5 py-1.5 text-[12px] shadow-lg ring-1 ring-border">
      <div className="font-medium text-primary">{show(name)}</div>
      <div className="tabular-nums text-secondary">
        {fmt(Number(p.value ?? p.payload?.value ?? 0))} {unit}
      </div>
    </div>
  );
}

const axisTick = { fill: "currentColor", fontSize: 11 };
const dim = (active: string | undefined, name: string) => (active && name !== active ? 0.28 : 1);
const pickLabel = (onPick?: Pick) => (s: { activeLabel?: unknown } | null) => {
  if (onPick && s?.activeLabel != null) onPick(String(s.activeLabel));
};
const Empty = () => <div className="grid h-full place-items-center text-[13px]">No data for this selection.</div>;

/* ---------------------------------------------------------------- charts */

/** Ranked categories as horizontal bars, value at the end of each bar */
export function HBars({ data, active, onPick, unit, rank }: { data: Datum[]; active?: string; onPick?: Pick; unit: string; rank?: Ranker }) {
  const color = usePalette();
  if (!data.some((d) => d.value)) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }} barCategoryGap={4} onClick={pickLabel(onPick)}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" width={118} tick={axisTick} tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => short(v)} />
        <Tooltip cursor={false} content={<Tip unit={unit} />} />
        <Bar dataKey="value" isAnimationActive={false} radius={[0, 4, 4, 0]} maxBarSize={20} className="cursor-pointer outline-none">
          <LabelList dataKey="value" position="right" fill="currentColor" fontSize={11} />
          {data.map((d, i) => (
            <Cell key={d.name} fill={rank ? color(rank, d.name, i) : color(undefined, d.name, 0)} fillOpacity={dim(active, d.name)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Ordered buckets (years, price ranges, hours) as columns on a baseline */
export function Columns({ data, active, onPick, unit, tick }: { data: Datum[]; active?: string; onPick?: Pick; unit: string; tick?: (v: string) => string }) {
  const color = usePalette();
  if (!data.some((d) => d.value)) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 16, right: 4, bottom: 0, left: 4 }} barCategoryGap="18%" onClick={pickLabel(onPick)}>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
        <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" tickFormatter={tick ?? ((v: string) => short(v, 10))} />
        <YAxis hide allowDecimals={false} />
        <Tooltip cursor={false} content={<Tip unit={unit} />} />
        <Bar dataKey="value" isAnimationActive={false} radius={[4, 4, 0, 0]} maxBarSize={36} className="cursor-pointer outline-none">
          {data.map((d) => (
            <Cell key={d.name} fill={color(undefined, d.name, 0)} fillOpacity={dim(active, d.name)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** A count over days: area with a crosshair tooltip; click a day to filter, optional range slider */
export function AreaTrend({
  data,
  active,
  onPick,
  unit,
  brush,
  onRange,
}: {
  data: Datum[];
  active?: string;
  onPick?: Pick;
  unit: string;
  brush?: boolean;
  onRange?: (from: number, to: number) => void;
}) {
  const { isDark } = useColorMode();
  const c = isDark ? DARK[0] : LIGHT[0];
  const id = `g${unit.replace(/\W/g, "")}`;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} onClick={pickLabel(onPick)} className={onPick ? "cursor-pointer" : ""}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c} stopOpacity={0.45} />
            <stop offset="100%" stopColor={c} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
        <XAxis dataKey="name" tick={axisTick} tickLine={false} axisLine={false} minTickGap={24} tickFormatter={show} />
        <YAxis width={32} tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip cursor={{ stroke: "rgba(96,165,250,0.4)", strokeWidth: 1 }} content={<Tip unit={unit} />} />
        {active && <ReferenceLine x={active} stroke={c} strokeDasharray="4 3" />}
        <Area type="monotone" isAnimationActive={false} dataKey="value" stroke={c} strokeWidth={2} fill={`url(#${id})`} activeDot={{ r: 5, strokeWidth: 2 }} />
        {brush && (
          <Brush
            dataKey="name"
            height={22}
            travellerWidth={8}
            stroke={c}
            fill="transparent"
            tickFormatter={show}
            onChange={(r: { startIndex?: number; endIndex?: number }) => onRange?.(r.startIndex ?? 0, r.endIndex ?? data.length - 1)}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

/** Part of a whole for a few categories: donut with a clickable legend that carries the numbers */
export function Donut({ data, active, onPick, unit, rank, centre, pie = false }: { data: Datum[]; active?: string; onPick?: Pick; unit: string; rank?: Ranker; centre?: string; pie?: boolean }) {
  const color = usePalette();
  const total = data.reduce((n, d) => n + d.value, 0);
  if (!total) return <Empty />;
  return (
    <div className="flex h-full items-center gap-4">
      <div className="relative h-full min-w-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<Tip unit={unit} />} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              isAnimationActive={false}
              innerRadius={pie ? 0 : "62%"}
              outerRadius="92%"
              paddingAngle={pie ? 1 : 2}
              stroke="none"
              cornerRadius={pie ? 0 : 4}
              onClick={(d) => onPick?.(String(d.name))}
              className="cursor-pointer outline-none"
            >
              {data.map((d, i) => (
                <Cell key={d.name} fill={color(rank, d.name, i)} fillOpacity={dim(active, d.name)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        {!pie && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="text-[22px] font-semibold leading-none text-primary">{centre ?? fmt(total)}</div>
              <div className="text-[11px]">{unit}</div>
            </div>
          </div>
        )}
      </div>
      <ul className="flex max-w-[48%] shrink-0 flex-col gap-1">
        {data.map((d, i) => (
          <li key={d.name}>
            <button
              type="button"
              onClick={() => onPick?.(d.name)}
              aria-pressed={active === d.name}
              className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[12px] transition-colors hover:bg-white/5"
              style={{ opacity: dim(active, d.name) }}
            >
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: color(rank, d.name, i) }} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-primary">{d.name}</span>
              <span className="tabular-nums">{fmt(d.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TileProps = { x?: number; y?: number; width?: number; height?: number; name?: string; value?: number; depth?: number; fillOf?: (n: string) => string; active?: string };
function Tile({ x = 0, y = 0, width = 0, height = 0, name = "", value = 0, depth, fillOf, active }: TileProps) {
  if (depth !== 1) return <g />;
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={6} fill={fillOf?.(name)} fillOpacity={dim(active, name)} stroke="var(--color-background-card, #13203d)" strokeWidth={2} />
      {width > 56 && height > 34 && (
        <>
          <text x={x + 8} y={y + 18} fill="#fff" fontSize={12} fontWeight={600}>
            {short(name, Math.floor(width / 7.5))}
          </text>
          <text x={x + 8} y={y + 32} fill="#fff" fillOpacity={0.85} fontSize={11}>
            {fmt(value)}
          </text>
        </>
      )}
    </g>
  );
}
/** Many categories by size: a treemap whose tiles filter on click */
export function TreemapChart({ data, active, onPick, unit, rank }: { data: Datum[]; active?: string; onPick?: Pick; unit: string; rank?: Ranker }) {
  const color = usePalette();
  if (!data.some((d) => d.value)) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <Treemap
        data={data.filter((d) => d.value > 0)}
        dataKey="value"
        nameKey="name"
        isAnimationActive={false}
        content={<Tile fillOf={(n) => color(rank, n, 0)} active={active} />}
        onClick={(n) => onPick?.(String(n.name))}
        className="cursor-pointer"
      >
        <Tooltip content={<Tip unit={unit} />} />
      </Treemap>
    </ResponsiveContainer>
  );
}

/** A few categories as concentric arcs: legend on the side carries names and values */
export function RadialBars({ data, active, onPick, unit, rank }: { data: Datum[]; active?: string; onPick?: Pick; unit: string; rank?: Ranker }) {
  const color = usePalette();
  if (!data.some((d) => d.value)) return <Empty />;
  const rows = [...data].reverse().map((d, i) => ({ ...d, fill: color(rank, d.name, data.length - 1 - i) }));
  return (
    <div className="flex h-full items-center gap-3">
      <div className="h-full min-w-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart data={rows} innerRadius="22%" outerRadius="100%" startAngle={90} endAngle={-270} barSize={10}>
            <Tooltip content={<Tip unit={unit} />} />
            <RadialBar dataKey="value" isAnimationActive={false} background={{ fill: "currentColor", fillOpacity: 0.07 }} cornerRadius={6} onClick={(d) => onPick?.(String((d as { name?: string }).name))} className="cursor-pointer outline-none">
              {rows.map((d) => (
                <Cell key={d.name} fill={d.fill} fillOpacity={dim(active, d.name)} />
              ))}
            </RadialBar>
          </RadialBarChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex max-w-[50%] shrink-0 flex-col gap-1">
        {data.map((d, i) => (
          <li key={d.name}>
            <button
              type="button"
              onClick={() => onPick?.(d.name)}
              aria-pressed={active === d.name}
              className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-[12px] transition-colors hover:bg-white/5"
              style={{ opacity: dim(active, d.name) }}
            >
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: color(rank, d.name, i) }} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-primary">{d.name}</span>
              <span className="tabular-nums">{fmt(d.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export type Point = { x: number; y: number; label: string };
function PointTip({ active, payload, yFmt }: { active?: boolean; payload?: readonly { payload?: Point }[]; yFmt: (n: number) => string }) {
  const p = active ? payload?.[0]?.payload : undefined;
  return p ? (
    <div className="rounded-lg bg-surface px-2.5 py-1.5 text-[12px] shadow-lg ring-1 ring-border">
      <div className="font-medium text-primary">{p.label}</div>
      <div className="text-secondary">
        {yFmt(p.y)} · {new Date(p.x).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
      </div>
    </div>
  ) : null;
}
/** Each record as a dot: date along the bottom, an amount up the side */
export function ScatterPlot({ points, yLabel, yFmt }: { points: Point[]; yLabel: string; yFmt: (n: number) => string }) {
  const { isDark } = useColorMode();
  if (!points.length) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid stroke="currentColor" strokeOpacity={0.08} />
        <XAxis type="number" dataKey="x" domain={["dataMin", "dataMax"]} tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v: number) => new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} />
        <YAxis type="number" dataKey="y" name={yLabel} width={56} tick={axisTick} tickLine={false} axisLine={false} tickFormatter={yFmt} />
        <ZAxis range={[70, 70]} />
        <Tooltip cursor={false} content={<PointTip yFmt={yFmt} />} />
        <Scatter data={points} isAnimationActive={false} fill={isDark ? DARK[0] : LIGHT[0]} fillOpacity={0.8} stroke="none" />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

/** Stages that narrow: click a stage to open its list */
export function FunnelStages({ data, onPick, unit }: { data: Datum[]; onPick?: Pick; unit: string }) {
  const color = usePalette();
  if (!data[0]?.value) return <Empty />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <FunnelChart margin={{ top: 4, right: 110, bottom: 4, left: 4 }}>
        <Tooltip content={<Tip unit={unit} />} />
        <Funnel data={data.map((d, i) => ({ ...d, fill: color(undefined, d.name, i) }))} dataKey="value" nameKey="name" isAnimationActive={false} onClick={(d) => onPick?.(String((d as { name?: string }).name))} className="cursor-pointer outline-none" stroke="none">
          <LabelList position="right" dataKey="name" fill="currentColor" fontSize={12} />
          <LabelList position="center" dataKey="value" fill="#fff" fontSize={13} fontWeight={600} />
        </Funnel>
      </FunnelChart>
    </ResponsiveContainer>
  );
}

const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
/** Weekday × hour of day, one hue on a square-root scale so one busy hour does not wash out the rest; click a cell, a day or an hour to filter the charts beside it */
export function Heatmap({
  cells,
  day,
  hour,
  onDay,
  onHour,
}: {
  cells: { d: number; h: number; n: number }[];
  day?: number;
  hour?: number;
  onDay: (d: number | undefined) => void;
  onHour: (h: number | undefined) => void;
}) {
  const { isDark } = useColorMode();
  const c = isDark ? DARK[0] : LIGHT[0];
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null);
  const safeCells = Array.isArray(cells) ? cells : [];
  const grid = Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => safeCells.find((x) => x.d === d && x.h === h)?.n ?? 0));
  const max = Math.max(1, ...grid.flat());
  const on = (d: number, h: number) => (day === undefined || day === d) && (hour === undefined || hour === h);
  const readout = hover;
  return (
    <div className="flex h-full flex-col gap-2">
      <div className="h-4 text-[12px]">
        {readout
          ? `${WEEK[readout.d]} ${hourName(readout.h)}: ${fmt(grid[readout.d][readout.h])} actions`
          : "Hover a cell for its count; click a cell, day or hour to filter."}
      </div>
      <div className="grid flex-1 gap-[2px]" style={{ gridTemplateColumns: "34px repeat(24, minmax(0, 1fr))", gridTemplateRows: "repeat(7, minmax(0, 1fr)) 16px" }}>
        {grid.map((row, d) => (
          <div key={d} className="contents">
            <button type="button" onClick={() => onDay(day === d ? undefined : d)} aria-pressed={day === d} className={`pr-1 text-right text-[11px] transition-colors hover:text-primary ${day === d ? "font-semibold text-primary" : ""}`}>
              {WEEK[d]}
            </button>
            {row.map((n, h) => (
              <button
                key={h}
                type="button"
                aria-label={`${WEEK[d]} ${hourName(h)}: ${n} actions`}
                onMouseEnter={() => setHover({ d, h })}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover({ d, h })}
                onBlur={() => setHover(null)}
                onClick={() => {
                  const same = day === d && hour === h;
                  onDay(same ? undefined : d);
                  onHour(same ? undefined : h);
                }}
                className="rounded-[3px] outline-offset-1 transition-opacity hover:outline hover:outline-1 hover:outline-current"
                style={{
                  background: n ? `color-mix(in oklab, ${c} ${Math.round(15 + Math.sqrt(n / max) * 85)}%, transparent)` : "color-mix(in oklab, currentColor 6%, transparent)",
                  opacity: on(d, h) ? 1 : 0.25,
                }}
              />
            ))}
          </div>
        ))}
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <button key={h} type="button" onClick={() => onHour(hour === h ? undefined : h)} aria-pressed={hour === h} aria-label={`Filter to ${hourName(h)}`} className={`text-center text-[10px] transition-colors hover:text-primary ${hour === h ? "font-semibold text-primary" : ""}`}>
            {h % 6 === 0 ? hourName(h).replace(" ", "") : ""}
          </button>
        ))}
      </div>
    </div>
  );
}
