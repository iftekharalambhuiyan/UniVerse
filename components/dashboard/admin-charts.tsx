"use client";

import { Children, type ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";

// Admin panel frames: Panel, the small Gauge, and list rows (charts live in admin-viz.tsx)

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
      <div className="flex flex-col gap-2 px-4 py-2.5 @xl:flex-row @xl:items-center @xl:justify-between @xl:gap-4">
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
