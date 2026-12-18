"use client";

import { Children, type ReactNode } from "react";
import { VStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Badge } from "@astryxdesign/core/Badge";
import { Meta } from "@/components/dashboard/feature-ui";

// Chart pieces for the admin panel: plain SVG and divs, no chart library

/** A fixed-height dashboard card: title row, then content that fills the rest */
export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <Card padding={5} width="100%" className="h-full min-h-0">
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span className="text-[15px] font-semibold text-primary">{title}</span>
          {aside}
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </Card>
  );
}

export type Slice = { label: string; value: number; color: string };

/** Ring chart from plain SVG strokes; slices share one 100-unit circumference */
export function Donut({ slices, centre, caption, stacked }: { slices: Slice[]; centre: string; caption: string; stacked?: boolean }) {
  const total = slices.reduce((n, x) => n + x.value, 0);
  let acc = 0;
  return (
    <div className="flex h-full flex-wrap items-center justify-center gap-4 py-1">
      <div className={`relative shrink-0 ${stacked ? "size-32" : "size-32"}`}>
        <svg viewBox="0 0 36 36" className="size-full -rotate-90" role="img" aria-label={caption}>
          <circle cx="18" cy="18" r="15.915" fill="none" stroke="currentColor" strokeWidth="4" className="text-border/60" />
          {total > 0 &&
            slices.map((x) => {
              const len = (x.value / total) * 100;
              const el = (
                <circle
                  key={x.label}
                  cx="18"
                  cy="18"
                  r="15.915"
                  fill="none"
                  stroke={x.color}
                  strokeWidth="4"
                  strokeDasharray={`${len} ${100 - len}`}
                  strokeDashoffset={-acc}
                />
              );
              acc += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[22px] font-semibold leading-none text-primary">{centre}</div>
            <div className="mt-1 text-[11px] text-secondary">{caption}</div>
          </div>
        </div>
      </div>
      <div className="flex min-w-32 flex-1 flex-col gap-1.5">
        {slices.map((x) => (
          <div key={x.label} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 text-secondary">
              <span className="size-2.5 rounded-full" style={{ background: x.color }} />
              {x.label}
            </span>
            <span className="font-medium text-primary">{x.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BarList({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <VStack gap={2}>
      {rows.map(([label, n]) => (
        <div key={label} className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-3 text-[13px]">
            <span title={label} className="min-w-0 flex-1 break-words font-medium leading-snug text-primary">{label}</span>
            <span className="shrink-0 tabular-nums text-secondary">{n}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-wash">
            <div className="h-full rounded-full bg-accent-bg" style={{ width: `${Math.round((n / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </VStack>
  );
}

/** Half-ring gauge for a 0-100 value */
export function Gauge({ pct, small, emptyLabel }: { pct: number; small?: boolean; emptyLabel?: string }) {
  if (small) {
    if (emptyLabel) {
      return <span className="text-[15px] font-semibold leading-none text-secondary">{emptyLabel}</span>;
    }
    return (
      <div className="flex items-center gap-2">
        <span className="text-[20px] font-semibold leading-none text-primary">{pct}%</span>
        <svg viewBox="0 0 36 20" className="h-4 w-7 shrink-0" role="img" aria-label={`${pct}%`}>
          <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-border/60" />
          <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
        </svg>
      </div>
    );
  }
  return (
    <div className="relative h-14 w-24 shrink-0 overflow-hidden">
      <svg viewBox="0 0 36 20" className="w-full" role="img" aria-label={`${pct}%`}>
        <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-border/60" />
        <path d="M3 18 A15 15 0 0 1 33 18" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${pct} 100`} />
      </svg>
      <span className="absolute inset-x-0 bottom-0 text-center text-[18px] font-semibold leading-none text-primary">{pct}%</span>
    </div>
  );
}

/** One segmented horizontal bar with a legend */
export function StackBar({ title, slices }: { title: string; slices: Slice[] }) {
  const total = slices.reduce((n, x) => n + x.value, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-primary">{title}</span>
        <Meta>{total} total</Meta>
      </div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-wash">
        {slices.map((x) => (
          <div key={x.label} title={`${x.label}: ${x.value}`} style={{ width: `${total ? (x.value / total) * 100 : 0}%`, background: x.color }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {slices.map((x) => (
          <span key={x.label} className="flex items-center gap-1.5 text-[12px] text-secondary">
            <span className="size-2 rounded-full" style={{ background: x.color }} />
            {x.label} <span className="font-medium text-primary">{x.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Vertical column chart */
export function Columns({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <div className="flex h-full min-h-44 items-end gap-2 sm:gap-3">
      {rows.map(([label, n]) => (
        <div key={label} title={`${label}: ${n}`} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[12px] font-medium tabular-nums text-primary">{n}</span>
          <div className="flex h-32 w-full items-end">
            {n === 0 ? (
              <div className="h-0.5 w-full rounded-full bg-border/70" />
            ) : (
              <div
                className="w-full rounded-t-lg bg-accent-bg transition-[height]"
                style={{ height: `${Math.max(4, Math.round((n / max) * 100))}%` }}
              />
            )}
          </div>
          <span className="w-full break-words text-center text-[11px] leading-tight text-secondary">
            {label.replace(" year", "")}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Numbered ranking with a share-of-top pill */
export function Ranked({ rows, of }: { rows: [string, number][]; of: number }) {
  const total = of || 1;
  if (rows.length === 0) return <Meta>No data yet.</Meta>;
  return (
    <ol className="flex flex-col divide-y divide-border">
      {rows.map(([label, n], i) => (
        <li key={label} className="flex items-center gap-3 py-2 text-[13px] first:pt-0 last:pb-0">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-wash text-[11px] font-semibold text-secondary">{i + 1}</span>
          <span title={label} className="min-w-0 flex-1 break-words font-medium leading-snug text-primary">{label}</span>
          <span className="shrink-0 tabular-nums text-secondary">{n}</span>
          <Badge label={`${Math.round((n / total) * 100)}%`} />
        </li>
      ))}
    </ol>
  );
}

/** Tapering funnel: each step's width is its share of the first step */
export function Funnel({ steps }: { steps: [string, number][] }) {
  const top = Math.max(1, steps[0]?.[1] ?? 1);
  return (
    <div className="flex flex-col items-center gap-2 py-1">
      {steps.map(([label, n], i) => (
        <div
          key={label}
          className="flex h-9 min-w-36 items-center justify-between gap-2 rounded-lg px-3 text-[13px] text-white"
          style={{ width: `${Math.max(36, (n / top) * 100)}%`, background: ["#3b82f6", "#6366f1", "#10b981"][i % 3] }}
        >
          <span className="font-medium">{label}</span>
          <span className="font-semibold tabular-nums">{n}</span>
        </div>
      ))}
    </div>
  );
}

/** 10 x 5 waffle: each square is a slice of the queue, coloured per module */
export const WAFFLE = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4"];
export function Waffle({ rows }: { rows: [string, number][] }) {
  const total = rows.reduce((n, r) => n + r[1], 0);
  if (total === 0) return <Meta>Nothing in the queue.</Meta>;
  const cells = rows.flatMap(([, n], i) => Array.from({ length: Math.max(1, Math.round((n / total) * 50)) }, () => i)).slice(0, 50);
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="grid grid-cols-10 gap-1">
        {cells.map((c, i) => (
          <span key={i} className="size-3.5 rounded-[4px]" style={{ background: WAFFLE[c % WAFFLE.length] }} />
        ))}
      </div>
      <div className="flex min-w-32 flex-1 flex-col gap-1.5">
        {rows.map(([label, n], i) => (
          <span key={label} className="flex items-center justify-between gap-3 text-[13px] text-secondary">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-[3px]" style={{ background: WAFFLE[i % WAFFLE.length] }} />
              {label}
            </span>
            <span className="font-medium text-primary">{n}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export const tally = (xs: string[], top = 6): [string, number][] => {
  const m = new Map<string, number>();
  for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1);
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).slice(0, top);
};


/** One card holding a list of rows: denser and calmer than a card per row */
export function ListCard({ children }: { children: ReactNode }) {
  if (Children.count(children) === 0) return null;
  return (
    <Card padding={0} width="100%">
      <ul className="flex flex-col overflow-hidden rounded-[inherit]">{children}</ul>
    </Card>
  );
}

/** A list row: the details on the left, the actions on the right (below them when the card is narrow) */
export function ListRow({ children }: { children: ReactNode }) {
  return (
    <li className="@container border-border/60 transition-colors hover:bg-white/[0.03] [&+&]:border-t">
      <div className="flex flex-col gap-3 px-5 py-4 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-6 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1 [&>*:nth-child(2)]:shrink-0">
        {children}
      </div>
    </li>
  );
}

/** Search on the left, filters on the right; stacks on narrow screens */
export function Toolbar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1 lg:[&>*:first-child]:min-w-72">
      {children}
    </div>
  );
}
