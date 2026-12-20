"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import {
  AD_BASE_FEE,
  AD_CLICK_CAPS,
  AD_CPC,
  RECRUIT_DURATIONS,
} from "@/components/portals/portal-store";

const formatTaka = (n: number) => `৳${n.toLocaleString("en-IN")}`;

export function PlansSection() {
  const [durationIdx, setDurationIdx] = useState(0);
  const [clickCap, setClickCap] = useState<number>(AD_CLICK_CAPS[1]);

  const duration = RECRUIT_DURATIONS[durationIdx];
  const advertiserMax = AD_BASE_FEE + clickCap * AD_CPC;

  return (
    <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Student Basic */}
      <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] border border-[var(--lg-border)] p-5 xl:p-6 [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-primary">
              Student Basic
            </span>
            <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              Free
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[34px] font-semibold leading-none tracking-[-0.03em] text-primary">
                ৳0
              </span>
              <span className="text-[13px] font-medium text-secondary">forever</span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-secondary">
              Essential campus community, notes, commute, and student tools at zero cost.
            </p>
          </div>

          <ul className="flex flex-col gap-2 border-t border-border/60 pt-4 text-[12.5px] text-primary/90">
            {[
              "Verified Feed, Spaces & Messages",
              "Personal & Shared Notes with photos",
              "All study tools (PDF Splitter & more)",
              "Commute, Housing & Marketplace",
              "Standard Dishari AI & Job Board",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/auth/sign-up"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/10 px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-blue-500/18 active:scale-[0.98]"
        >
          <span>Join Free</span>
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* Student Pro */}
      <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] border border-blue-500/45 bg-gradient-to-br from-blue-600/16 via-blue-500/[0.08] to-sky-400/12 p-5 xl:p-6 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_20px_50px_-24px_rgba(37,99,235,0.45)] dark:border-blue-400/40 dark:from-blue-500/24 dark:via-blue-600/12 dark:to-slate-900/60 dark:shadow-[inset_0_1px_0_rgba(147,197,253,0.28),0_24px_60px_-24px_rgba(37,99,235,0.55)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-primary">
              Student Pro
            </span>
            <span className="shrink-0 rounded-full bg-blue-600/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-500/35 dark:bg-blue-400/20 dark:text-blue-200 dark:ring-blue-400/40">
              Popular
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-primary">
                ৳199
              </span>
              <span className="text-[13px] font-medium text-secondary">/ mo</span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-secondary">
              Extended AI credits, larger storage, and an ad-free campus experience.
            </p>
          </div>

          <ul className="flex flex-col gap-2 border-t border-border/60 pt-4 text-[12.5px] text-primary/90">
            {[
              "Everything in Student Basic",
              "Extended Dishari AI credits",
              "Ad-free Feed & workspace",
              "Expanded note & file storage",
              "Supporter badge & early tools",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/auth/sign-up"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-accent-bg px-4 text-[13px] font-semibold text-on-accent transition-transform hover:brightness-110 active:scale-[0.98]"
        >
          <span>Get Student Pro</span>
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* Recruiters */}
      <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] border border-[var(--lg-border)] p-5 xl:p-6 [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-primary">
              Recruiters
            </span>
            <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              Per Listing
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-primary">
                {formatTaka(duration.fee)}
              </span>
              <span className="text-[13px] font-medium text-secondary">/ {duration.label}</span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-secondary">
              Reach verified students and graduates with targeted role listings.
            </p>
          </div>

          <div
            role="group"
            aria-label="Listing duration"
            className="grid grid-cols-4 gap-1 rounded-xl border border-border/70 bg-black/[0.04] p-1 dark:bg-white/[0.04]"
          >
            {RECRUIT_DURATIONS.map((d, i) => (
              <button
                key={d.days}
                type="button"
                aria-pressed={durationIdx === i}
                onClick={() => setDurationIdx(i)}
                className={`rounded-lg py-1 text-[11.5px] font-semibold transition-all ${
                  durationIdx === i
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-secondary hover:text-primary"
                }`}
              >
                {d.days}d
              </button>
            ))}
          </div>

          <ul className="flex flex-col gap-2 border-t border-border/60 pt-4 text-[12.5px] text-primary/90">
            {[
              "Dedicated Employer Dashboard",
              "Filter by uni, dept, year & skills",
              "Applicant pipeline & shortlisting",
              "Views & conversion analytics",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/auth/sign-up"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/10 px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-blue-500/18 active:scale-[0.98]"
        >
          <span>Start Hiring</span>
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* Advertisers */}
      <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] border border-[var(--lg-border)] p-5 xl:p-6 [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[15px] font-semibold text-primary">
              Advertisers
            </span>
            <span className="shrink-0 rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-secondary">
              Capped CPC
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-primary">
                {formatTaka(AD_BASE_FEE)}
              </span>
              <span className="text-[13px] font-medium text-secondary">
                + {formatTaka(AD_CPC)}/click
              </span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-secondary">
              Hard budget cap: {formatTaka(advertiserMax)} max for {clickCap} clicks.
            </p>
          </div>

          <div
            role="group"
            aria-label="Click cap"
            className="grid grid-cols-3 gap-1 rounded-xl border border-border/70 bg-black/[0.04] p-1 dark:bg-white/[0.04]"
          >
            {AD_CLICK_CAPS.map((cap) => (
              <button
                key={cap}
                type="button"
                aria-pressed={clickCap === cap}
                onClick={() => setClickCap(cap)}
                className={`rounded-lg py-1 text-[11.5px] font-semibold transition-all ${
                  clickCap === cap
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-secondary hover:text-primary"
                }`}
              >
                {cap}
              </button>
            ))}
          </div>

          <ul className="flex flex-col gap-2 border-t border-border/60 pt-4 text-[12.5px] text-primary/90">
            {[
              "Dedicated Advertiser Dashboard",
              "Target campuses & departments",
              "Live impressions, clicks & CTR",
              "Pause or resume anytime",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/auth/sign-up"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-blue-500/35 bg-blue-500/10 px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-blue-500/18 active:scale-[0.98]"
        >
          <span>Promote Now</span>
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
