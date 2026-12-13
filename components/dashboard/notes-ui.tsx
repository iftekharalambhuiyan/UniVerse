"use client";

// Pieces My Notes and Shared Notes have in common: the row for a folder, note or PDF, and reading a note.
import type { ReactNode } from "react";
import { Download, File, FileText, Folder, Image as ImageIcon } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";

export type Item = { id: string; kind: "folder" | "note" | "pdf" | "image"; name: string; size: number | null; updated: string; shares: number };

const ICON = { folder: Folder, note: FileText, pdf: File, image: ImageIcon };
const size = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const noteFileUrl = (id: string) => `${process.env.NEXT_PUBLIC_API_URL}/notes/nodes/${id}/file`;

/** PDFs open in a new tab; the browser's own viewer shows them */
export const openPdf = (id: string) => window.open(noteFileUrl(id), "_blank", "noopener");

/** One folder, note or PDF as a row: click the name to open it; `actions` go on the right */
export function ItemRow({ item, onOpen, note, actions }: { item: Item; onOpen: () => void; note?: ReactNode; actions?: ReactNode }) {
  const Icon = ICON[item.kind];
  return (
    <div className="flex items-center gap-3 border-t border-border px-4 py-3 first:border-t-0">
      <Icon className="size-5 shrink-0 text-accent" aria-hidden />
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-accent">
        <span className="truncate text-[15px] font-medium text-primary">{item.name}</span>
        <span className="truncate text-[12px] text-secondary">
          {item.kind === "folder" ? "Folder" : item.kind === "pdf" ? `PDF · ${size(item.size ?? 0)}` : item.kind === "image" ? `Photo · ${size(item.size ?? 0)}` : "Note"} · {day(item.updated)}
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
