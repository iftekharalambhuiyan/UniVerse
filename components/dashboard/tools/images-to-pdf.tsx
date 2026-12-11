"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, Download, Images, Trash2, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";

type ImageEntry = {
  id: string;
  name: string;
  url: string;
  width: number;
  height: number;
};

type PagePreset = "A4" | "Letter";

async function imageUrlToJpegBytes(url: string, width: number, height: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable."));
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        async (blob) => {
          if (!blob) {
            reject(new Error("Could not encode image."));
            return;
          }
          resolve(new Uint8Array(await blob.arrayBuffer()));
        },
        "image/jpeg",
        0.92,
      );
    };
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = url;
  });
}

export function ImagesToPdfTool() {
  const showToast = useToast();
  const [items, setItems] = useState<ImageEntry[]>([]);
  const [pageSize, setPageSize] = useState<PagePreset>("A4");
  const [fileName, setFileName] = useState("scanned-pages");
  const [busy, setBusy] = useState(false);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    const active = urlsRef.current;
    return () => {
      for (const u of active) URL.revokeObjectURL(u);
    };
  }, []);

  const handleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (!selected.length) return;
    setBusy(true);
    try {
      const loaded: ImageEntry[] = [];
      for (const file of selected) {
        const url = URL.createObjectURL(file);
        const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
          const img = new window.Image();
          img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
          img.onerror = () => reject(new Error(`Could not read ${file.name}.`));
          img.src = url;
        });
        urlsRef.current.push(url);
        loaded.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          name: file.name,
          url,
          width: dims.width,
          height: dims.height,
        });
      }
      setItems((prev) => [...prev, ...loaded]);
      showToast({ body: `Added ${loaded.length} ${loaded.length === 1 ? "image" : "images"}.` });
    } catch (err) {
      showToast({ body: err instanceof Error ? err.message : "Could not load selected images." });
    } finally {
      setBusy(false);
      e.target.value = "";
    }
  };

  const move = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const nextIdx = idx + dir;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
      return copy;
    });
  };

  const buildPdf = async () => {
    if (!items.length) return;
    setBusy(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      const [pageW, pageH] = pageSize === "Letter" ? [612, 792] : [595.28, 841.89];
      const margin = 28;

      for (const item of items) {
        const jpgBytes = await imageUrlToJpegBytes(item.url, item.width, item.height);
        const embedded = await doc.embedJpg(jpgBytes);
        const page = doc.addPage([pageW, pageH]);
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const scale = Math.min(maxW / item.width, maxH / item.height, 1);
        const drawW = item.width * scale;
        const drawH = item.height * scale;
        page.drawImage(embedded, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const bytes = await doc.save();
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(fileName.trim() || "scanned-pages").replace(/\.pdf$/i, "")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ body: `Created ${items.length}-page PDF.` });
    } catch (err) {
      showToast({ body: err instanceof Error ? err.message : "Could not export PDF." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border tool-glass p-6 text-center transition-colors hover:border-accent">
            <Upload className="size-6 text-accent" aria-hidden />
            <span className="text-[15px] font-medium text-primary">
              {busy ? "Processing images…" : "Select PNG, JPEG, or WEBP images"}
            </span>
            <span className="text-[13px] text-secondary">
              Combine handwritten assignment photos or IDs into one clean PDF.
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              multiple
              onChange={handleUpload}
              disabled={busy}
              className="sr-only"
            />
          </label>

          {items.length > 0 && (
            <VStack gap={2}>
              {items.map((item, i) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/80 tool-glass p-3"
                >
                  <HStack gap={3} vAlign="center">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                    <img
                      src={item.url}
                      alt={item.name}
                      className="size-11 rounded-lg object-cover"
                    />
                    <VStack gap={0}>
                      <span className="text-[14px] font-medium text-primary">{item.name}</span>
                      <Text type="supporting" color="secondary">
                        {item.width} × {item.height} px · Page {i + 1}
                      </Text>
                    </VStack>
                  </HStack>
                  <HStack gap={1}>
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                      aria-label={`Move ${item.name} up`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary disabled:opacity-40"
                    >
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      disabled={i === items.length - 1}
                      onClick={() => move(i, 1)}
                      aria-label={`Move ${item.name} down`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary disabled:opacity-40"
                    >
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                      aria-label={`Remove ${item.name}`}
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
            <h2 className="text-[17px] font-semibold text-primary">PDF settings</h2>
            <Badge label={`${items.length} pages`} variant="blue" />
          </HStack>

          <TextInput
            label="Output filename"
            placeholder="scanned-pages"
            value={fileName}
            onChange={setFileName}
          />

          <Selector
            label="Page size"
            options={["A4", "Letter"]}
            value={pageSize}
            onChange={(v) => setPageSize((v as PagePreset) || "A4")}
          />

          <Button
            label={busy ? "Building PDF…" : "Create & Download PDF"}
            variant="primary"
            width="100%"
            isDisabled={busy || items.length === 0}
            icon={<Download className="size-4" aria-hidden />}
            onClick={buildPdf}
          />

          <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
            <Images className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <span>Each image is centered cleanly on its own page with margins.</span>
          </div>
        </VStack>
      </Card>
    </div>
  );
}

