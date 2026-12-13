"use client";

// Pieces My Notes and Shared Notes have in common: the row for a folder, note, PDF or photo, and reading a note.
import type { ReactNode } from "react";
import { Download, FileText, FileType2, Folder, Image as ImageIcon } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";

export type Item = { id: string; kind: "folder" | "note" | "pdf" | "image"; name: string; size: number | null; updated: string; shares: number };

const TYPE_META = {
  folder: {
    icon: Folder,
    label: "FOLDER",
    box: "border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400",
    pill: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
  },
  note: {
    icon: FileText,
    label: "NOTE",
    box: "border-blue-500/25 bg-blue-500/12 text-blue-600 dark:text-blue-400",
    pill: "bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/25",
  },
  pdf: {
    icon: FileType2,
    label: "PDF",
    box: "border-rose-500/25 bg-rose-500/12 text-rose-600 dark:text-rose-400",
    pill: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
  },
  image: {
    icon: ImageIcon,
    label: "IMAGE",
    box: "border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    pill: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
  },
} as const;

function typeLabelFor(item: Item) {
  if (item.kind === "image") {
    const ext = item.name.split(".").pop()?.toUpperCase();
    if (ext && ["PNG", "JPG", "JPEG", "WEBP", "GIF", "AVIF"].includes(ext)) {
      return ext === "JPEG" ? "JPG" : ext;
    }
    return "IMAGE";
  }
  return TYPE_META[item.kind].label;
}

const size = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const noteFileUrl = (id: string) => `${process.env.NEXT_PUBLIC_API_URL}/notes/nodes/${id}/file`;

/** PDFs open in a new tab; the browser's own viewer shows them */
export const openPdf = (id: string) => window.open(noteFileUrl(id), "_blank", "noopener");

/** One folder, note, PDF or photo as a row with colored type icon, small left preview, and type badge */
export function ItemRow({
  item,
  onOpen,
  note,
  actions,
  previewUrl,
}: {
  item: Item;
  onOpen: () => void;
  note?: ReactNode;
  actions?: ReactNode;
  previewUrl?: string;
}) {
  const meta = TYPE_META[item.kind];
  const Icon = meta.icon;
  const typeLabel = typeLabelFor(item);
  const thumb =
    item.kind === "image"
      ? previewUrl || (process.env.NEXT_PUBLIC_API_URL ? noteFileUrl(item.id) : undefined)
      : undefined;

  return (
    <div className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${item.name}`}
        className={`relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-accent ${meta.box}`}
      >
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element -- small local/API photo thumbnail preview
          <img
            src={thumb}
            alt=""
            className="size-full object-cover"
          />
        ) : item.kind === "pdf" ? (
          <span className="flex flex-col items-center justify-center leading-none">
            <Icon className="size-4" aria-hidden />
            <span className="mt-0.5 text-[7px] font-bold tracking-wider">PDF</span>
          </span>
        ) : (
          <Icon className="size-5" aria-hidden />
        )}
      </button>

      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-accent">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-[15px] font-medium text-primary">{item.name}</span>
          <span
            className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${meta.pill}`}
          >
            {typeLabel}
          </span>
        </span>
        <span className="truncate text-[12px] text-secondary">
          {item.kind === "folder"
            ? "Folder"
            : item.kind === "pdf"
              ? `PDF Document · ${size(item.size ?? 0)}`
              : item.kind === "image"
                ? `${typeLabel} Photo · ${size(item.size ?? 0)}`
                : "Text Note"}{" "}
          · {day(item.updated)}
          {item.shares > 0 ? ` · Shared with ${item.shares}` : ""}
        </span>
      </button>
      {note}
      {actions}
    </div>
  );
}

/** A note's text, read-only (with optional Edit action for your own notes) */
export function NoteReader({
  title,
  body,
  onClose,
  onEdit,
  onDownload,
}: {
  title: string;
  body: string;
  onClose: () => void;
  onEdit?: () => void;
  onDownload?: () => void;
}) {
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={600}>
      <DialogHeader title={title} onOpenChange={onClose} />
      <VStack gap={4}>
        <div className="slim-scroll max-h-[calc(60vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain whitespace-pre-wrap text-[14px] leading-relaxed text-primary">{body || "This note is empty."}</div>
        <HStack gap={2} hAlign="end">
          {onDownload && (
            <Button
              label="Download .md"
              variant="secondary"
              icon={<Download className="size-4" />}
              onClick={onDownload}
            />
          )}
          <Button label="Close" variant="secondary" onClick={onClose} />
          {onEdit && <Button label="Edit" variant="primary" onClick={onEdit} />}
        </HStack>
      </VStack>
    </Dialog>
  );
}
