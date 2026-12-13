"use client";

// Pieces shared by the feature pages (Commute, Accommodation, Marketplace, Lost & Found, Find Peers).
import { useState, type FormEvent, type ReactNode } from "react";
import {
  BedDouble,
  Briefcase,
  CalendarClock,
  CalendarDays,
  Car,
  Gem,
  House,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Newspaper,
  NotebookPen,
  PackageSearch,
  Share2,
  ShoppingBag,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Pagination } from "@astryxdesign/core/Pagination";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { AppFrame } from "@/components/dashboard/app-frame";

/** One page of cards plus the page controls (none when it all fits). Back to page 1 when `reset` (tab, search, filters) changes */
export function usePaged<T>(items: T[], size: number, reset: string, alwaysShow = false) {
  const [at, setAt] = useState({ reset, page: 1 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(at.reset === reset ? at.page : 1, pages);
  return {
    page: items.slice((page - 1) * size, page * size),
    pager:
      alwaysShow || pages > 1 ? (
        <div className="flex justify-center pt-2">
          <Pagination
            page={page}
            totalItems={items.length}
            pageSize={size}
            onChange={(p) => {
              setAt({ reset, page: p });
              // The app frame scrolls its own content, not the window: bring the page title back into view
              document
                .querySelector("h1")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            label="Pages"
          />
        </div>
      ) : null,
  };
}

export const taka = (n: number) => `৳${n.toLocaleString("en-IN")}`;

const PAGE_ICONS: Record<string, { icon: LucideIcon; color: string }> = {
  home: { icon: House, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  feed: { icon: Newspaper, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  space: { icon: LayoutGrid, color: "bg-orange-500/12 text-orange-600 dark:text-orange-400" },
  spaces: { icon: LayoutGrid, color: "bg-orange-500/12 text-orange-600 dark:text-orange-400" },
  deadlines: { icon: CalendarClock, color: "bg-rose-500/12 text-rose-600 dark:text-rose-400" },
  routine: { icon: CalendarDays, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  notes: { icon: NotebookPen, color: "bg-amber-500/12 text-amber-600 dark:text-amber-400" },
  "shared-notes": { icon: Share2, color: "bg-teal-500/12 text-teal-600 dark:text-teal-400" },
  tools: { icon: Wrench, color: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
  commute: { icon: Car, color: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400" },
  accommodation: { icon: BedDouble, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  peers: { icon: Users, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  connections: { icon: Users, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  market: { icon: ShoppingBag, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  marketplace: { icon: ShoppingBag, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  "lost-found": { icon: PackageSearch, color: "bg-amber-500/12 text-amber-600 dark:text-amber-400" },
  jobs: { icon: Briefcase, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  plans: { icon: Gem, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  chat: { icon: MessageCircle, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
  dishari: { icon: Sparkles, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
};

/** A feature page inside the signed-in frame, with its title, one-line purpose and main action */
export function FeaturePage({
  id,
  title,
  titleBadge,
  description,
  action,
  meta,
  children,
}: {
  id: string;
  title: string;
  titleBadge?: ReactNode;
  description: string;
  action?: ReactNode;
  meta?: ReactNode; // badges and counts shown between the title and description
  children: ReactNode;
}) {
  const entry = PAGE_ICONS[id];
  const PageIcon = entry?.icon;
  return (
    <AppFrame selected={id}>
      <div className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <VStack gap={1}>
            <h1 className="flex flex-wrap items-center gap-3 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
              {PageIcon && (
                <span
                  aria-hidden
                  className={`grid size-10 shrink-0 place-items-center rounded-2xl ${entry.color}`}
                >
                  <PageIcon className="size-5" />
                </span>
              )}
              <span>{title}</span>
              {titleBadge}
            </h1>
            {meta}
            <Text type="body" color="secondary">
              {description}
            </Text>
          </VStack>
          {action}
        </header>
        {children}
      </div>
    </AppFrame>
  );
}

export function SearchBox({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <TextInput
      label={label}
      isLabelHidden
      type="search"
      startIcon="search"
      hasClear
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      width="100%"
    />
  );
}

/** One-of-many filter as a row of pressable chips; the first option means "no filter" */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  counts,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  counts?: Partial<Record<T, number>>;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((o) => {
        const active = value === o;
        return (
          <ToggleButton
            key={o}
            size="sm"
            label={counts?.[o] !== undefined ? `${o} ${counts[o]}` : o}
            isPressed={active}
            onPressedChange={() => onChange(o)}
            className={
              active
                ? "!border-accent-bg !bg-accent-bg !text-on-accent hover:!bg-accent-bg/90 [&_*]:!text-on-accent"
                : undefined
            }
          >
            {o}
            {counts?.[o] !== undefined && (
              <span
                className={`ml-1.5 tabular-nums ${active ? "text-on-accent/80" : "opacity-60"}`}
              >
                {counts[o]}
              </span>
            )}
          </ToggleButton>
        );
      })}
    </div>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="grid place-items-center rounded-[var(--radius-card,1rem)] border border-dashed border-border px-6 py-14 text-center">
      <VStack gap={1} hAlign="center">
        <Text type="body">{title}</Text>
        <Text type="supporting" color="secondary">
          {body}
        </Text>
      </VStack>
    </div>
  );
}

/** Compact inline spinner + label for panels, threads, and small sections */
export function InlineLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2.5 py-3 text-[13px] font-medium text-secondary"
    >
      <Loader2 className="size-4 shrink-0 animate-spin text-accent" aria-hidden />
      <span>{label}</span>
    </div>
  );
}

/** Animated skeleton + spinner loader shown while database records are loading */
export function PageLoader({
  variant = "grid",
  label = "Loading…",
  count,
}: {
  variant?: "cards" | "grid" | "market" | "rows";
  label?: string;
  count?: number;
}) {
  const n = count ?? (variant === "market" ? 8 : variant === "cards" ? 6 : 4);
  const gridClass =
    variant === "market"
      ? "grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
      : variant === "cards"
        ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        : variant === "grid"
          ? "grid gap-4 md:grid-cols-2"
          : "glass-card flex flex-col divide-y divide-border overflow-hidden rounded-[1.35rem] border border-border";

  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5 text-[13px] font-medium text-secondary">
        <Loader2 className="size-4 shrink-0 animate-spin text-accent" aria-hidden />
        <span>{label}</span>
      </div>

      {variant === "rows" ? (
        <div className={gridClass}>
          {Array.from({ length: n }).map((_, i) => (
            <div key={i} className="flex animate-pulse items-center justify-between gap-4 px-4 py-3.5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="size-8 shrink-0 rounded-full bg-wash" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="h-3.5 w-44 max-w-full rounded bg-wash" />
                  <div className="h-3 w-28 max-w-full rounded bg-wash" />
                </div>
              </div>
              <div className="h-7 w-16 shrink-0 rounded-full bg-wash" />
            </div>
          ))}
        </div>
      ) : (
        <div className={gridClass}>
          {Array.from({ length: n }).map((_, i) => (
            <div
              key={i}
              className="glass-card flex animate-pulse flex-col gap-3 rounded-[1.35rem] border border-border p-5"
            >
              {(variant === "cards" || variant === "market") && (
                <div
                  className={`w-full rounded-xl bg-wash ${variant === "market" ? "aspect-[4/3]" : "aspect-[16/10]"}`}
                />
              )}
              <div className="flex items-center justify-between gap-3">
                <div className="h-4 w-2/3 rounded bg-wash" />
                <div className="h-5 w-14 shrink-0 rounded-full bg-wash" />
              </div>
              <div className="h-3.5 w-1/2 rounded bg-wash" />
              <div className="h-3 w-5/6 rounded bg-wash" />
              <div className="flex items-center justify-between pt-2">
                <div className="h-3 w-24 rounded bg-wash" />
                <div className="h-8 w-24 rounded-full bg-wash" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Small "who · where · when" line under a post */
export function Meta({ children }: { children: ReactNode }) {
  return (
    <Text type="supporting" color="secondary">
      {children}
    </Text>
  );
}

/** A form in a dialog for writing a new post */
export function PostDialog({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  submitLabel,
  onSubmit,
  children,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  submitLabel: string;
  onSubmit: () => boolean; // false keeps the dialog open (the form showed its errors)
  children: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit()) onOpenChange(false);
  };
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={560}
      purpose="form"
    >
      <DialogHeader
        title={title}
        subtitle={subtitle}
        onOpenChange={onOpenChange}
      />
      <form onSubmit={submit} noValidate className="pt-5">
        <VStack gap={4}>
          {children}
          <HStack gap={2} hAlign="end">
            <Button
              label="Cancel"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            />
            <Button type="submit" label={submitLabel} variant="primary" />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

/** Field error for TextInput/Selector status props */
export const errorOf = (msg?: string) =>
  msg ? { type: "error" as const, message: msg } : undefined;
