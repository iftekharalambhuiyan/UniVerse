"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, BookOpen, CalendarDays, Clock, Coffee, Dumbbell, GraduationCap, Heart, Laptop, MapPin, Megaphone, Plane, Shirt, Sparkles } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { taka } from "@/components/dashboard/feature-ui";
import {
  BOOST_OPTIONS,
  type BoostSection,
  type DemoBoost,
  type DemoCampusAd,
} from "@/components/dashboard/monetization-store";

/** Subtle community supporter badge — muted pill, visually distinct and non-distracting */
export function SupporterBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="UniVerse BD Community Supporter"
      className={`inline-flex items-center gap-1 rounded-full border border-border/80 bg-black/[0.03] font-medium text-secondary dark:bg-white/[0.05] ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-[11.5px]"
      }`}
    >
      <Heart className="size-2.5 fill-rose-500/75 text-rose-500/80 dark:fill-rose-400/75 dark:text-rose-400/80" aria-hidden />
      <span>Supporter</span>
    </span>
  );
}

/** Visual highlight for promoted cards so they stand out from regular posts */
export const PROMOTED_CARD_CLASS =
  "!border-accent-bg/55 bg-gradient-to-b from-accent/[0.08] via-accent/[0.02] to-transparent shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-accent)_30%,transparent)]";

/** Label shown on boosted Marketplace, Accommodation, and Job Board cards */
export function PromotedBadge() {
  return (
    <Badge
      label="Promoted"
      variant="blue"
      icon={<Sparkles className="size-3" aria-hidden />}
    />
  );
}

/** Live Sponsored card used in both the /plans ad preview and inline in Feed */
export function SponsoredAdCard({
  ad,
  preview = false,
  note,
  onAction,
  onManage,
}: {
  ad: Pick<DemoCampusAd, "sponsor" | "category" | "headline" | "details" | "campus" | "ctaLabel" | "packageLabel">;
  preview?: boolean;
  note?: string;
  onAction?: () => void;
  onManage?: () => void;
}) {
  const Icon =
    ad.category === "Workshops & Courses" || ad.category === "Campus workshop"
      ? GraduationCap
      : ad.category === "Events & Fests"
        ? CalendarDays
        : ad.category === "Tech & Gadgets"
          ? Laptop
          : ad.category === "Books & Stationery"
            ? BookOpen
            : ad.category === "Fashion & Lifestyle"
              ? Shirt
              : ad.category === "Fitness & Health"
                ? Dumbbell
                : ad.category === "Travel & Housing"
                  ? Plane
                  : ad.category === "Local Services"
                    ? Sparkles
                    : Coffee;
  // one stock photo per category (public/ads, from Pexels)
  const photo =
    ad.category === "Workshops & Courses" || ad.category === "Campus workshop" ? "workshop"
    : ad.category === "Events & Fests" ? "events"
    : ad.category === "Tech & Gadgets" || ad.category === "Electronics" ? "tech"
    : ad.category === "Books & Stationery" ? "books"
    : ad.category === "Fashion & Lifestyle" ? "fashion"
    : ad.category === "Fitness & Health" ? "fitness"
    : ad.category === "Travel & Housing" ? "housing"
    : ad.category === "Local Services" ? "services"
    : "cafe";
  return (
    <article
      aria-label={`Sponsored: ${ad.sponsor}`}
      className="feed-glass-card rounded-3xl !border-2 !border-amber-400 p-5 dark:!border-amber-500/80"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span
              aria-hidden
              className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400"
            >
              <Icon className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-[15px] font-semibold text-primary">
                  {ad.sponsor || "Nearby campus business"}
                </span>
                <Badge label="Sponsored" variant="warning" icon={<Megaphone className="size-3" aria-hidden />} />
              </div>
              <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-secondary">
                <span>{ad.category}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden />
                  Campus context only · {ad.campus || "All campuses"}
                </span>
              </p>
            </div>
          </div>
          {preview && (
            <Badge label="Live preview" variant="blue" />
          )}
        </div>

        <img
          src={`/ads/${photo}.jpg`}
          alt=""
          loading="lazy"
          className="aspect-[2/1] w-full rounded-2xl object-cover"
        />

        <div className="flex flex-col gap-1">
          <h3 className="text-[16px] font-semibold leading-snug text-primary">
            {ad.headline || "Add a headline for students on campus"}
          </h3>
          {ad.details && (
            <Text type="supporting" color="secondary">
              {ad.details}
            </Text>
          )}
        </div>

        <div
          className={`flex flex-wrap items-center gap-3 border-t border-border/60 pt-3 ${
            note ? "justify-between" : "justify-end"
          }`}
        >
          {note && <span className="text-[12px] text-secondary">{note}</span>}
          <HStack gap={2}>
            {onManage && (
              <Button
                label="Manage ad"
                size="sm"
                variant="ghost"
                onClick={onManage}
              />
            )}
            <Button
              label={ad.ctaLabel || "View campus offer"}
              size="sm"
              variant="secondary"
              onClick={onAction}
            />
          </HStack>
        </div>
      </div>
    </article>
  );
}

/** Shared confirmation dialog */
export function DemoConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  confirmLabel,
  onConfirm,
  children,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  confirmLabel: string;
  onConfirm: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={500}>
      <DialogHeader title={title} subtitle={subtitle} onOpenChange={onOpenChange} />
      <VStack gap={4}>
        <div className="pt-2">{children}</div>
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={() => onOpenChange(false)} />
          <Button
            label={confirmLabel}
            variant="primary"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          />
        </HStack>
      </VStack>
    </Dialog>
  );
}

export type BoostTarget = {
  section: BoostSection;
  itemId: string;
  title: string;
  subtitle: string;
};

/** Inline popup for boosting an owned listing directly from Marketplace, Accommodation, or Job Board */
export function BoostListingDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: BoostTarget | null;
  onClose: () => void;
  onConfirm: (days: number, price: number) => void;
}) {
  const [days, setDays] = useState<number>(BOOST_OPTIONS[0].days);
  const selected = BOOST_OPTIONS.find((o) => o.days === days) ?? BOOST_OPTIONS[0];

  return (
    <DemoConfirmDialog
      isOpen={target !== null}
      onOpenChange={(o) => !o && onClose()}
      title="Boost listing"
      confirmLabel={`Boost · ${taka(selected.price)}`}
      onConfirm={() => onConfirm(selected.days, selected.price)}
    >
      {target && (
        <VStack gap={3}>
          <VStack gap={1}>
            <h3 className="text-[19px] font-semibold leading-snug text-primary">
              {target.title}
            </h3>
            <Text type="supporting" color="secondary">
              {target.subtitle} · Shown near the top of matching results.
            </Text>
          </VStack>
          <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Boost duration">
            {BOOST_OPTIONS.map((opt) => {
              const active = opt.days === selected.days;
              return (
                <button
                  key={opt.days}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDays(opt.days)}
                  className={`flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    active
                      ? "border-accent-bg bg-accent-bg/10 text-primary"
                      : "border-border text-secondary hover:border-accent-bg/40 hover:text-primary"
                  }`}
                >
                  <span className="text-[14px] font-semibold text-primary">{opt.label}</span>
                  <span className="text-[13px] font-medium tabular-nums text-accent">
                    {taka(opt.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </VStack>
      )}
    </DemoConfirmDialog>
  );
}

function formatRemainingTime(expiresAt: string, nowMs: number | null): string {
  if (nowMs === null) return "—";
  const diffMs = Math.max(0, new Date(expiresAt).getTime() - nowMs);
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m left`;
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}

/** Basic analytics popup for an active boosted listing */
export function BoostAnalyticsDialog({
  boost,
  onClose,
  onStop,
}: {
  boost: DemoBoost | null;
  onClose: () => void;
  onStop: (boost: DemoBoost) => void;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);

  useEffect(() => {
    if (!boost) return;
    const init = window.setTimeout(() => {
      setConfirmStop(false);
      setNowMs(Date.now());
    }, 0);
    const iv = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      window.clearTimeout(init);
      window.clearInterval(iv);
    };
  }, [boost]);

  const views = boost?.views ?? 0;
  const clicks = boost?.clicks ?? 0;
  const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : "0.0";
  const expiresAt = boost
    ? boost.expiresAt ||
      new Date(new Date(boost.boostedAt).getTime() + boost.days * 86_400_000).toISOString()
    : "";

  return (
    <Dialog
      isOpen={boost !== null}
      onOpenChange={(o) => {
        if (!o) {
          setConfirmStop(false);
          onClose();
        }
      }}
      width={480}
    >
      {boost && (
        <>
          <DialogHeader
            title="Boost analytics"
            onOpenChange={() => {
              setConfirmStop(false);
              onClose();
            }}
          />
          <VStack gap={4}>
            <div className="pt-2">
              <h3 className="text-[19px] font-semibold leading-snug text-primary">
                {boost.title}
              </h3>
              <Text type="supporting" color="secondary">
                {boost.subtitle}
              </Text>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border bg-black/[0.02] p-3 dark:bg-white/[0.03]">
                <p className="text-[11.5px] font-medium text-secondary">Views</p>
                <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-primary">{views}</p>
              </div>
              <div className="rounded-xl border border-border bg-black/[0.02] p-3 dark:bg-white/[0.03]">
                <p className="text-[11.5px] font-medium text-secondary">Clicks</p>
                <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-primary">{clicks}</p>
              </div>
              <div className="rounded-xl border border-border bg-black/[0.02] p-3 dark:bg-white/[0.03]">
                <p className="text-[11.5px] font-medium text-secondary">CTR</p>
                <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-primary">{ctr}%</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 px-3.5 py-2.5 text-[13px]">
              <span className="inline-flex items-center gap-1.5 text-secondary">
                <BarChart3 className="size-4 text-accent" aria-hidden />
                {boost.days}-day boost · {taka(boost.price)}
              </span>
              <HStack gap={2} vAlign="center">
                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium tabular-nums text-primary">
                  <Clock className="size-3.5 text-accent" aria-hidden />
                  {formatRemainingTime(expiresAt, nowMs)}
                </span>
                <Badge label="Active" variant="blue" />
              </HStack>
            </div>

            {confirmStop ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/[0.06] p-3.5">
                <VStack gap={3}>
                  <Text type="body">
                    Stop boosting this listing? It will return to its normal position in results.
                  </Text>
                  <HStack gap={2} hAlign="end">
                    <Button
                      label="Keep boost"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmStop(false)}
                    />
                    <Button
                      label="Yes, stop boost"
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setConfirmStop(false);
                        onStop(boost);
                        onClose();
                      }}
                    />
                  </HStack>
                </VStack>
              </div>
            ) : (
              <HStack gap={2} hAlign="end">
                <Button
                  label="Stop boost"
                  variant="ghost"
                  onClick={() => setConfirmStop(true)}
                />
                <Button label="Close" variant="primary" onClick={onClose} />
              </HStack>
            )}
          </VStack>
        </>
      )}
    </Dialog>
  );
}
