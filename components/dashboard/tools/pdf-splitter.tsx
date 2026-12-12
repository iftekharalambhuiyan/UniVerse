"use client";

import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { Download, Eye, FileArchive, Scissors, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";

type SplitMode = "range" | "till" | "from" | "all";

type LoadedPdf = {
  fileName: string;
  baseName: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
};

type SplitPreview = {
  url: string;
  fileName: string;
  pageCount: number;
  size: number;
  label: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Parses expressions like "1-3, 5, 8-10" into sorted unique 0-based page indices. */
function parsePageRanges(raw: string, maxPages: number): { indices: number[]; error?: string } {
  const clean = raw.trim();
  if (!clean) return { indices: [], error: "Enter at least one page or range." };
  const out = new Set<number>();
  const parts = clean.split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) return { indices: [], error: `Invalid range "${part}". Use format like 1-3, 5.` };
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
      return { indices: [], error: `Pages must be between 1 and ${maxPages}.` };
    }
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    for (let p = lo; p <= hi; p++) out.add(p - 1);
  }
  return { indices: Array.from(out).sort((a, b) => a - b) };
}

export function PdfSplitterTool() {
  const showToast = useToast();
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [mode, setMode] = useState<SplitMode>("till");
  const [rangeText, setRangeText] = useState("1-2");
  const [tillPage, setTillPage] = useState("1");
  const [fromPage, setFromPage] = useState("1");
  const [outputName, setOutputName] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<SplitPreview | null>(null);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview?.url]);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const pageCount = doc.getPageCount();
      const baseName = file.name.replace(/\.pdf$/i, "");
      setPdf({ fileName: file.name, baseName, size: bytes.byteLength, pageCount, bytes });
      setTillPage(String(Math.min(pageCount, Math.max(1, Math.ceil(pageCount / 2)))));
      setFromPage(String(Math.min(pageCount, 2)));
      setRangeText(pageCount >= 2 ? `1-${Math.min(pageCount, 2)}` : "1");
      setOutputName(`${baseName}-split`);
      setPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return null;
      });
      showToast({ body: `Loaded "${file.name}" (${pageCount} ${pageCount === 1 ? "page" : "pages"}).` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not read that PDF file.",
      });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const selection = useMemo<{ indices: number[]; error?: string; label: string }>(() => {
    if (!pdf) return { indices: [], label: "" };
    if (mode === "all") {
      return {
        indices: Array.from({ length: pdf.pageCount }, (_, i) => i),
        label: `All ${pdf.pageCount} pages as separate PDFs (.zip)`,
      };
    }
    if (mode === "till") {
      const n = Number.parseInt(tillPage, 10);
      if (!Number.isFinite(n) || n < 1 || n > pdf.pageCount) {
        return { indices: [], error: `Enter a page between 1 and ${pdf.pageCount}.`, label: "" };
      }
      return {
        indices: Array.from({ length: n }, (_, i) => i),
        label: `Pages 1–${n}`,
      };
    }
    if (mode === "from") {
      const n = Number.parseInt(fromPage, 10);
      if (!Number.isFinite(n) || n < 1 || n > pdf.pageCount) {
        return { indices: [], error: `Enter a page between 1 and ${pdf.pageCount}.`, label: "" };
      }
      return {
        indices: Array.from({ length: pdf.pageCount - n + 1 }, (_, i) => n - 1 + i),
        label: `Pages ${n}–${pdf.pageCount}`,
      };
    }
    const parsed = parsePageRanges(rangeText, pdf.pageCount);
    return {
      ...parsed,
      label: parsed.indices.length ? `${parsed.indices.length} selected ${parsed.indices.length === 1 ? "page" : "pages"}` : "",
    };
  }, [pdf, mode, tillPage, fromPage, rangeText]);

  const runSplit = async (download: boolean) => {
    if (!pdf || selection.error || !selection.indices.length) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const src = await PDFDocument.load(pdf.bytes, { ignoreEncryption: true });
      const cleanBase = (outputName.trim() || `${pdf.baseName}-split`).replace(/\.pdf$/i, "");

      if (mode === "all") {
        const { zipSync } = await import("fflate");
        const entries: Record<string, Uint8Array> = {};
        let firstBytes: Uint8Array | null = null;
        for (let i = 0; i < pdf.pageCount; i++) {
          const single = await PDFDocument.create();
          const [page] = await single.copyPages(src, [i]);
          single.addPage(page);
          const out = new Uint8Array(await single.save({ useObjectStreams: true }));
          entries[`${cleanBase}-page-${i + 1}.pdf`] = out;
          if (i === 0) firstBytes = out;
        }
        if (firstBytes) {
          const previewBlob = new Blob([new Uint8Array(firstBytes)], { type: "application/pdf" });
          const previewUrl = URL.createObjectURL(previewBlob);
          setPreview((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return {
              url: previewUrl,
              fileName: `${cleanBase}-page-1.pdf`,
              pageCount: 1,
              size: firstBytes.byteLength,
              label: `Previewing page 1 of ${pdf.pageCount}`,
            };
          });
        }
        if (download) {
          const zipped = zipSync(entries);
          const zipBlob = new Blob([new Uint8Array(zipped)], { type: "application/zip" });
          const zipUrl = URL.createObjectURL(zipBlob);
          const a = document.createElement("a");
          a.href = zipUrl;
          a.download = `${cleanBase}-pages.zip`;
          a.click();
          URL.revokeObjectURL(zipUrl);
          showToast({ body: `Split into ${pdf.pageCount} separate PDFs (.zip).` });
        } else {
          showToast({ body: `Previewing page 1 of ${pdf.pageCount}.` });
        }
        return;
      }

      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, selection.indices);
      for (const page of copied) outDoc.addPage(page);
      const outBytes = new Uint8Array(await outDoc.save({ useObjectStreams: true }));
      const blob = new Blob([outBytes], { type: "application/pdf" });
      const fileName = `${cleanBase}.pdf`;
      const url = URL.createObjectURL(blob);
      setPreview((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return {
          url,
          fileName,
          pageCount: selection.indices.length,
          size: outBytes.byteLength,
          label: selection.label,
        };
      });
      if (download) {
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.click();
        showToast({ body: `Extracted ${selection.indices.length} ${selection.indices.length === 1 ? "page" : "pages"} to ${fileName}.` });
      } else {
        showToast({ body: `Preview ready (${selection.indices.length} ${selection.indices.length === 1 ? "page" : "pages"}).` });
      }
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not split that PDF file.",
      });
    } finally {
      setBusy(false);
    }
  };

  const downloadPreview = () => {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview.url;
    a.download = preview.fileName;
    a.click();
  };

  const modes: { id: SplitMode; label: string; hint: string }[] = [
    { id: "till", label: "Till specific page", hint: "Keep pages 1 → N" },
    { id: "range", label: "Page range", hint: "e.g. 1-3, 5, 8-10" },
    { id: "from", label: "From page to end", hint: "Keep pages N → last" },
    { id: "all", label: "Split every page", hint: "Download all as .zip" },
  ];

  return (
    <VStack gap={6}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
        <Card padding={5} width="100%">
          <VStack gap={4}>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-7 text-center transition-colors hover:border-accent">
              <Upload className="size-6 text-accent" aria-hidden />
              <span className="text-[15px] font-medium text-primary">
                {busy ? "Loading PDF…" : pdf ? `Loaded: ${pdf.fileName} (click to replace)` : "Choose a PDF file to split"}
              </span>
              <span className="text-[13px] text-secondary">
                {pdf
                  ? `${pdf.pageCount} ${pdf.pageCount === 1 ? "page" : "pages"} · ${formatBytes(pdf.size)}`
                  : "Runs completely locally in your browser — nothing leaves your device."}
              </span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleUpload}
                disabled={busy}
                className="sr-only"
              />
            </label>

            {pdf && (
              <VStack gap={3}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {modes.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        mode === m.id
                          ? "border-accent-bg bg-accent-bg/12 text-accent"
                          : "border-border/80 tool-glass text-primary hover:border-accent/50"
                      }`}
                    >
                      <span className="text-[13px] font-semibold">{m.label}</span>
                      <span className="text-[11px] text-secondary">{m.hint}</span>
                    </button>
                  ))}
                </div>

                {mode === "till" && (
                  <TextInput
                    label={`Split from page 1 till page (1–${pdf.pageCount})`}
                    inputMode="numeric"
                    placeholder="e.g. 5"
                    value={tillPage}
                    onChange={(v) => setTillPage(v.replace(/\D/g, ""))}
                    width="100%"
                  />
                )}

                {mode === "from" && (
                  <TextInput
                    label={`Keep from page (1–${pdf.pageCount}) till page ${pdf.pageCount}`}
                    inputMode="numeric"
                    placeholder="e.g. 2"
                    value={fromPage}
                    onChange={(v) => setFromPage(v.replace(/\D/g, ""))}
                    width="100%"
                  />
                )}

                {mode === "range" && (
                  <TextInput
                    label={`Page ranges (1–${pdf.pageCount})`}
                    placeholder="e.g. 1-3, 5, 8-10"
                    value={rangeText}
                    onChange={setRangeText}
                    width="100%"
                  />
                )}

                {mode === "all" && (
                  <div className="flex items-start gap-2 rounded-xl border border-border/80 tool-glass p-3.5 text-[13px] text-secondary">
                    <FileArchive className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                    <span>
                      Creates <strong>{pdf.pageCount}</strong> individual single-page PDF files bundled into a single <code>.zip</code> download.
                    </span>
                  </div>
                )}

                {selection.error && (
                  <p role="alert" className="text-[13px] font-medium text-red-500">
                    {selection.error}
                  </p>
                )}
              </VStack>
            )}
          </VStack>
        </Card>

        <Card padding={5} width="100%">
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <h2 className="text-[17px] font-semibold text-primary">Split output</h2>
              {pdf && selection.indices.length > 0 && !selection.error && (
                <Badge
                  label={`${selection.indices.length} ${selection.indices.length === 1 ? "page" : "pages"}`}
                  variant="blue"
                />
              )}
            </HStack>

            <TextInput
              label="Output filename"
              placeholder="split-document"
              value={outputName}
              onChange={setOutputName}
            />

            <VStack gap={2}>
              <Button
                label={busy ? "Splitting…" : mode === "all" ? "Preview Page 1" : "Preview Split PDF"}
                variant="secondary"
                width="100%"
                isDisabled={busy || !pdf || Boolean(selection.error) || !selection.indices.length}
                icon={<Eye className="size-4" aria-hidden />}
                onClick={() => void runSplit(false)}
              />
              <Button
                label={
                  busy
                    ? "Splitting…"
                    : mode === "all"
                      ? "Split All & Download ZIP"
                      : "Split & Download PDF"
                }
                variant="primary"
                width="100%"
                isDisabled={busy || !pdf || Boolean(selection.error) || !selection.indices.length}
                icon={<Download className="size-4" aria-hidden />}
                onClick={() => void runSplit(true)}
              />
            </VStack>

            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <Scissors className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>
                {pdf && selection.label && !selection.error
                  ? `Ready to export: ${selection.label}.`
                  : "Upload a PDF on the left and choose a range, till page, or split-all mode."}
              </span>
            </div>
          </VStack>
        </Card>
      </div>

      {preview && (
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <h2 className="text-[17px] font-semibold text-primary">Split PDF Preview</h2>
                <Badge
                  label={`${preview.label || `${preview.pageCount} pages`} · ${formatBytes(preview.size)}`}
                  variant="blue"
                />
              </HStack>
              <Button
                label={mode === "all" ? "Download Page 1" : "Download PDF"}
                variant="primary"
                size="sm"
                icon={<Download className="size-4" aria-hidden />}
                onClick={downloadPreview}
              />
            </HStack>
            <iframe
              src={preview.url}
              title={preview.fileName}
              className="h-[460px] w-full rounded-xl border border-border bg-white"
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
