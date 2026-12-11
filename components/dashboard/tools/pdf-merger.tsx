"use client";

import { useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, Download, Files, Trash2, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";

type PdfEntry = {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfMergerTool() {
  const showToast = useToast();
  const [files, setFiles] = useState<PdfEntry[]>([]);
  const [outputName, setOutputName] = useState("merged-document");
  const [busy, setBusy] = useState(false);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const added: PdfEntry[] = [];
      for (const file of selected) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        added.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          size: bytes.byteLength,
          pageCount: doc.getPageCount(),
          bytes,
        });
      }
      setFiles((prev) => [...prev, ...added]);
      showToast({ body: `Added ${added.length} PDF ${added.length === 1 ? "file" : "files"}.` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not read one of the selected PDFs.",
      });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const mergeAndDownload = async () => {
    if (!files.length) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const merged = await PDFDocument.create();
      for (const entry of files) {
        const src = await PDFDocument.load(entry.bytes, { ignoreEncryption: true });
        const copied = await merged.copyPages(src, src.getPageIndices());
        for (const page of copied) merged.addPage(page);
      }
      const out = await merged.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(out)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(outputName.trim() || "merged-document").replace(/\.pdf$/i, "")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ body: `Merged ${merged.getPageCount()} pages into one PDF.` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not merge those PDF files.",
      });
    } finally {
      setBusy(false);
    }
  };

  const totalPages = files.reduce((sum, f) => sum + f.pageCount, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-6 text-center transition-colors hover:border-accent">
            <Upload className="size-6 text-accent" aria-hidden />
            <span className="text-[15px] font-medium text-primary">
              {busy ? "Loading PDFs…" : "Select two or more PDF files"}
            </span>
            <span className="text-[13px] text-secondary">
              Reorder files below before merging — everything runs locally.
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={handleUpload}
              disabled={busy}
              className="sr-only"
            />
          </label>

          {files.length > 0 && (
            <VStack gap={2}>
              {files.map((file, i) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/80 tool-glass p-3"
                >
                  <VStack gap={0}>
                    <span className="text-[14px] font-medium text-primary">{file.name}</span>
                    <Text type="supporting" color="secondary">
                      {file.pageCount} {file.pageCount === 1 ? "page" : "pages"} · {formatBytes(file.size)}
                    </Text>
                  </VStack>
                  <HStack gap={1}>
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`Move ${file.name} up`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary disabled:opacity-40"
                    >
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={i === files.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${file.name} down`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary disabled:opacity-40"
                    >
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((x) => x.id !== file.id))}
                      aria-label={`Remove ${file.name}`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </HStack>
                </div>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Merge queue</h2>
            <Badge label={`${totalPages} pages`} variant="blue" />
          </HStack>

          <TextInput
            label="Output filename"
            placeholder="merged-document"
            value={outputName}
            onChange={setOutputName}
          />

          <Button
            label={busy ? "Merging…" : "Merge & Download PDF"}
            variant="primary"
            width="100%"
            isDisabled={busy || files.length < 2}
            icon={<Download className="size-4" aria-hidden />}
            onClick={mergeAndDownload}
          />

          <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
            <Files className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <span>Add at least 2 PDF files to combine them into a single document.</span>
          </div>
        </VStack>
      </Card>
    </div>
  );
}

