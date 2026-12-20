"use client";

// Pieces shared by the feature pages (Commute, Accommodation, Marketplace, Lost & Found, Find Peers).
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  BedDouble,
  Briefcase,
  CalendarClock,
  CalendarDays,
  Car,
  Heart,
  House,
  Image as ImageIcon,
  ImagePlus,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Newspaper,
  NotebookPen,
  PackageSearch,
  Share2,
  ShoppingBag,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { Pagination } from "@astryxdesign/core/Pagination";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { useToast } from "@astryxdesign/core/Toast";
import { AppFrame } from "@/components/dashboard/app-frame";
import { apiUpload } from "@/lib/api";
import { isDemo } from "@/lib/auth";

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

/** Mainstream relative time formatter with explicit 12-hour AM/PM clock time. */
export function formatRelativeTime(iso?: string | null, fallback = "Just now"): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return fallback;
  const clock = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  if (typeof window === "undefined") {
    return `${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${clock}`;
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return `Just now · ${clock}`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago · ${clock}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago · ${clock}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return `Yesterday · ${clock}`;
  if (days < 7) return `${days} days ago · ${clock}`;
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return `${date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  })} · ${clock}`;
}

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
  support: { icon: Heart, color: "bg-rose-500/12 text-rose-600 dark:text-rose-400" },
  chat: { icon: MessageCircle, color: "bg-blue-500/12 text-blue-600 dark:text-blue-400" },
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
  onSubmit: () => boolean | Promise<boolean>; // false keeps the dialog open (the form showed its errors)
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      if (await onSubmit()) onOpenChange(false);
    } finally {
      setBusy(false);
    }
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
              isDisabled={busy}
              onClick={() => onOpenChange(false)}
            />
            <Button
              type="submit"
              label={busy ? "Posting…" : submitLabel}
              variant="primary"
              isDisabled={busy}
            />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

const MAX_ITEM_IMAGE_MB = 8;

/** Subtle placeholder shown on cards when a post has no uploaded image */
export function ImagePlaceholder({
  className = "aspect-[16/10] w-full",
}: {
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`grid place-items-center overflow-hidden rounded-lg bg-black/5 text-secondary/45 dark:bg-white/5 ${className}`}
    >
      <ImageIcon className="size-8" strokeWidth={1.5} />
    </span>
  );
}

/** Optional single-image picker with drag-and-drop, preview, and clear button for item posting dialogs */
export function ImageUploadField({
  label = "Photo",
  file,
  onChange,
}: {
  label?: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const showToast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = (picked: File | null) => {
    if (!picked) return;
    if (!/^image\/(png|jpeg|webp)$/.test(picked.type)) {
      showToast({ body: "Use a PNG, JPEG or WebP picture." });
      return;
    }
    if (picked.size > MAX_ITEM_IMAGE_MB * 1048576) {
      showToast({ body: `That picture is too big (max ${MAX_ITEM_IMAGE_MB} MB).` });
      return;
    }
    onChange(picked);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-primary">{label}</span>
        <span className="text-secondary">Optional</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {preview ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-black/5 dark:bg-white/5">
          <img src={preview} alt="Selected upload preview" className="h-full w-full object-cover" />
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => onChange(null)}
            className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/65 text-white transition hover:bg-black/80"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0] ?? null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-4 text-[13px] font-medium transition ${
            dragging
              ? "border-accent-bg bg-accent/10 text-primary"
              : "border-border text-secondary hover:border-accent-bg/50 hover:text-primary"
          }`}
        >
          <ImagePlus className="size-4" aria-hidden />
          <span>Drag &amp; drop or click to upload a photo (PNG, JPEG or WebP)</span>
        </button>
      )}
    </div>
  );
}

/** Uploads an item photo to `/api/items/images` in live mode, or encodes a compact data URL in demo mode. */
export async function uploadItemImage(file: File): Promise<string> {
  if (isDemo) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const img = new Image();
        img.onload = () => {
          const maxSide = 1200;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) return resolve(result);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => resolve(result);
        img.src = result;
      };
      reader.onerror = () => reject(new Error("Could not read that picture."));
      reader.readAsDataURL(file);
    });
  }
  const form = new FormData();
  form.append("file", file);
  const res = await apiUpload<{ id: string; url: string }>("/items/images", form);
  return res.url;
}

/** Field error for TextInput/Selector status props */
export const errorOf = (msg?: string) =>
  msg ? { type: "error" as const, message: msg } : undefined;
