"use client";

import type { ReactNode } from "react";
import { Coffee, GraduationCap, Heart, Info, MapPin, Megaphone, Sparkles } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import type { DemoCampusAd } from "@/components/dashboard/monetization-store";

/** Opt-in community supporter badge — warm amber/rose heart pill, visually distinct from the blue Verified tick */
export function SupporterBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      title="UniVerse BD Community Supporter"
      className={`inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-gradient-to-r from-amber-500/15 to-rose-500/15 font-semibold text-amber-700 dark:border-amber-400/35 dark:text-amber-300 ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-[12px]"
      }`}
    >
      <Heart className="size-3 fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-400" aria-hidden />
      <span>Supporter</span>
    </span>
  );
}

/** Label shown on boosted Marketplace, Accommodation, and Job Board cards */
export function PromotedBadge() {
  return (
    <Badge
      label="Promoted"
      variant="purple"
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
  const Icon = ad.category === "Campus workshop" ? GraduationCap : Coffee;
  return (
    <article
      aria-label={`Sponsored: ${ad.sponsor}`}
      className="feed-glass-card rounded-3xl border p-5"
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
          <span className="text-[12px] text-secondary">
            {note ?? `${ad.packageLabel} · No personal tracking`}
          </span>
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

/** Shared confirmation dialog enforcing the 'Demo only · No money will be charged' notice */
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
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-blue-500/25 bg-blue-500/10 px-3.5 py-2.5 text-[12.5px] font-medium text-blue-700 dark:text-blue-300">
          <Info className="size-4 shrink-0" aria-hidden />
          <span>Demo only · No money will be charged</span>
        </div>
        {children}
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
