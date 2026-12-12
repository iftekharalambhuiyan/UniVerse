"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Download, FileArchive, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";

type CompressedResult = {
  fileName: string;
  originalBytes: number;
  outputBytes: number;
  pageCount: number;
  blob: Blob;
  url: string;
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PdfCompressorTool() {
  const showToast = useToast();
  const [stripMetadata, setStripMetadata] = useState(true);
  const [useObjectStreams, setUseObjectStreams] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CompressedResult | null>(null);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  const processPdf = async (file: File) => {
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const raw = new Uint8Array(await file.arrayBuffer());
      const doc = await PDFDocument.load(raw, { ignoreEncryption: true });

      if (stripMetadata) {
        doc.setTitle("");
        doc.setAuthor("");
        doc.setSubject("");
        doc.setKeywords([]);
        doc.setCreator("");
        doc.setProducer("");
      }

      const out = await doc.save({
        useObjectStreams,
        addDefaultPage: false,
        updateFieldAppearances: false,
      });

      const blob = new Blob([new Uint8Array(out)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResult((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return {
          fileName: file.name.replace(/\.pdf$/i, "") + "-compressed.pdf",
          originalBytes: raw.byteLength,
          outputBytes: out.byteLength,
          pageCount: doc.getPageCount(),
          blob,
          url,
        };
      });
      showToast({ body: `Processed ${file.name} (${doc.getPageCount()} pages).` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not read that PDF file.",
      });
    } finally {
      setBusy(false);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void processPdf(file);
    e.target.value = "";
  };

  const downloadOutput = () => {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = result.fileName;
    a.click();
  };

  const savedPercent =
    result && result.originalBytes > 0
      ? Math.round(((result.originalBytes - result.outputBytes) / result.originalBytes) * 100)
      : 0;

  return (
    <VStack gap={6}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-8 text-center transition-colors hover:border-accent">
            <Upload className="size-6 text-accent" aria-hidden />
            <span className="text-[15px] font-medium text-primary">
              {busy ? "Compressing PDF…" : "Choose a PDF file to optimize"}
            </span>
            <span className="text-[13px] text-secondary">
              Runs completely offline in your browser. Keeps vector text crisp and searchable.
            </span>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={onFileChange}
              disabled={busy}
              className="sr-only"
            />
          </label>

          <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 p-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-primary">
              <input
                type="checkbox"
                checked={useObjectStreams}
                onChange={(e) => setUseObjectStreams(e.target.checked)}
                className="size-4 accent-accent-bg"
              />
              <span>Compact PDF object streams (recommended)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-primary">
              <input
                type="checkbox"
                checked={stripMetadata}
                onChange={(e) => setStripMetadata(e.target.checked)}
                className="size-4 accent-accent-bg"
              />
              <span>Strip document metadata (author, producer, title)</span>
            </label>
          </div>
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Output</h2>
            {result && (
              <Badge
                label={savedPercent > 0 ? `Saved ${savedPercent}%` : "Already compact"}
                variant={savedPercent > 0 ? "green" : "blue"}
              />
            )}
          </HStack>

          {result ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/80 p-3">
                  <Text type="supporting" color="secondary">
                    Original size
                  </Text>
                  <div className="mt-1 text-[18px] font-semibold text-primary">
                    {formatBytes(result.originalBytes)}
                  </div>
                </div>
                <div className="rounded-xl border border-border/80 p-3">
                  <Text type="supporting" color="secondary">
                    Optimized size
                  </Text>
                  <div className="mt-1 text-[18px] font-semibold text-accent">
                    {formatBytes(result.outputBytes)}
                  </div>
                </div>
              </div>
              <Text type="supporting" color="secondary">
                {result.pageCount} {result.pageCount === 1 ? "page" : "pages"} · {result.fileName}
              </Text>
              <Button
                label="Download PDF"
                variant="primary"
                width="100%"
                icon={<Download className="size-4" aria-hidden />}
                onClick={downloadOutput}
              />
            </>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <FileArchive className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>
                Upload a PDF on the left to inspect size savings and download the compacted copy.
              </span>
            </div>
          )}
        </VStack>
      </Card>
      </div>

      {result && (
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <h2 className="text-[17px] font-semibold text-primary">Compressed PDF Preview</h2>
                <Badge
                  label={`${result.pageCount} ${result.pageCount === 1 ? "page" : "pages"} · ${formatBytes(result.outputBytes)}`}
                  variant="blue"
                />
              </HStack>
              <Button
                label="Download"
                variant="primary"
                size="sm"
                icon={<Download className="size-4" aria-hidden />}
                onClick={downloadOutput}
              />
            </HStack>
            <iframe
              src={result.url}
              title={result.fileName}
              className="h-[460px] w-full rounded-xl border border-border bg-white"
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
