"use client";

// Pieces My Notes and Shared Notes have in common: the row for a folder, note, PDF or photo, and reading a note.
import type { ReactNode } from "react";
import { Download, ExternalLink, FileText, FileType2, Folder, Image as ImageIcon } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";

export type Item = { id: string; kind: "folder" | "note" | "pdf" | "image"; name: string; size: number | null; updated: string; shares: number };

const TYPE_META = {
  folder: {
    icon: Folder,
    label: "FOLDER",
    box: "border-amber-500/25 bg-amber-500/12 text-amber-600 dark:text-amber-400",
    pill: "bg-amber-500 text-white",
  },
  note: {
    icon: FileText,
    label: "NOTE",
    box: "border-blue-500/25 bg-white text-slate-700 dark:bg-slate-900 dark:text-slate-200",
    pill: "bg-blue-600 text-white",
  },
  pdf: {
    icon: FileType2,
    label: "PDF",
    box: "border-rose-500/30 bg-white text-rose-600",
    pill: "bg-rose-600 text-white",
  },
  image: {
    icon: ImageIcon,
    label: "IMAGE",
    box: "border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    pill: "bg-emerald-600 text-white",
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

/** Opens any PDF or photo URL in a new browser tab */
export const openFileInNewTab = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

/** Popup modal preview for uploaded PDFs and photos, with an Open in new tab action */
export function FilePreviewDialog({
  file,
  onClose,
}: {
  file: { name: string; kind: "pdf" | "image"; url: string };
  onClose: () => void;
}) {
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={file.kind === "pdf" ? 860 : 720}>
      <DialogHeader title={file.name} onOpenChange={onClose} />
      <VStack gap={4}>
        {file.kind === "pdf" ? (
          <iframe
            src={file.url}
            title={`Preview of ${file.name}`}
            className="h-[calc(70vh/var(--ui-zoom,1))] min-h-[420px] w-full rounded-2xl border border-border bg-white"
          />
        ) : (
          <div className="flex max-h-[calc(70vh/var(--ui-zoom,1))] items-center justify-center overflow-hidden rounded-2xl border border-border bg-black/5 p-2 dark:bg-white/5">
            {/* eslint-disable-next-line @next/next/no-img-element -- uploaded note photo preview */}
            <img
              src={file.url}
              alt={file.name}
              className="max-h-[calc(66vh/var(--ui-zoom,1))] max-w-full rounded-xl object-contain"
            />
          </div>
        )}
        <HStack gap={2} hAlign="end" wrap="wrap">
          <Button
            label="Open in new tab"
            variant="primary"
            icon={<ExternalLink className="size-4" aria-hidden />}
            onClick={() => openFileInNewTab(file.url)}
          />
          <Button label="Close" variant="secondary" onClick={onClose} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

/** One folder, note, PDF or photo as a row with a small left first-page/thumbnail preview and filled type pill below */
export function ItemRow({
  item,
  onOpen,
  note,
  actions,
  previewUrl,
  previewText,
}: {
  item: Item;
  onOpen: () => void;
  note?: ReactNode;
  actions?: ReactNode;
  previewUrl?: string;
  previewText?: string;
}) {
  const meta = TYPE_META[item.kind];
  const Icon = meta.icon;
  const typeLabel = typeLabelFor(item);
  const fileUrl =
    item.kind === "image" || item.kind === "pdf"
      ? previewUrl || (process.env.NEXT_PUBLIC_API_URL ? noteFileUrl(item.id) : undefined)
      : undefined;

  return (
    <div className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${item.name}`}
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-lg border shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-accent ${
          item.kind === "pdf" || item.kind === "note" ? "h-12 w-10" : "size-10 rounded-xl"
        } ${meta.box}`}
      >
        {item.kind === "image" && fileUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- small local/API photo thumbnail preview
          <img
            src={fileUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : item.kind === "pdf" && fileUrl ? (
          <>
            <iframe
              src={`${fileUrl}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
              title=""
              aria-hidden
              tabIndex={-1}
              className="pointer-events-none absolute top-0 left-0 h-[480px] w-[400px] origin-top-left scale-[0.1] border-0 bg-white"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-rose-600/85 to-transparent" />
          </>
        ) : item.kind === "note" ? (
          <div className="flex size-full flex-col justify-start gap-0.5 p-1 text-left">
            <span className="h-[2px] w-5 rounded-full bg-blue-600/80" />
            {previewText ? (
              <span className="line-clamp-5 text-[4.5px] leading-[1.25] text-slate-600 dark:text-slate-300">
                {previewText}
              </span>
            ) : (
              <div className="mt-0.5 flex flex-col gap-[3px]">
                <span className="h-[1.5px] w-full rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-[1.5px] w-4/5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-[1.5px] w-full rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-[1.5px] w-3/5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-[1.5px] w-4/5 rounded-full bg-slate-300 dark:bg-slate-600" />
              </div>
            )}
          </div>
        ) : (
          <Icon className="size-5" aria-hidden />
        )}
      </button>

      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col gap-1 text-left focus-visible:outline-2 focus-visible:outline-accent">
        <span className="truncate text-[15px] font-medium text-primary">{item.name}</span>
        <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-secondary">
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none tracking-wide ${meta.pill}`}
          >
            {typeLabel}
          </span>
          {(item.kind === "pdf" || item.kind === "image") && (
            <>
              <span>{size(item.size ?? 0)}</span>
              <span aria-hidden>·</span>
            </>
          )}
          <span>{day(item.updated)}</span>
          {item.shares > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>Shared with {item.shares}</span>
            </>
          )}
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
