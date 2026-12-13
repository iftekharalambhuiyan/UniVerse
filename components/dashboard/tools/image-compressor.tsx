"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { ToolDropzone } from "@/components/dashboard/tools/tool-dropzone";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";

const PRESETS = [50, 100, 200, 500];

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const toBlob = (c: HTMLCanvasElement, q: number) =>
  new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", q));

export function ImageCompressorTool() {
  const showToast = useToast();
  const [source, setSource] = useState<{ name: string; size: number; url: string; w: number; h: number } | null>(null);
  const [targetKb, setTargetKb] = useState(100);
  const [out, setOut] = useState<{ url: string; size: number; quality: number; hit: boolean } | null>(null);

  useEffect(() => () => { if (source?.url) URL.revokeObjectURL(source.url); }, [source]);
  useEffect(() => () => { if (out?.url) URL.revokeObjectURL(out.url); }, [out]);

  // Binary-search the JPEG quality for the largest file that still fits the target
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = source.w;
      canvas.height = source.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, source.w, source.h);
      ctx.drawImage(img, 0, 0);
      const limit = targetKb * 1024;
      let lo = 0.05;
      let hi = 0.95;
      let best: { blob: Blob; q: number } | null = null;
      for (let i = 0; i < 7; i++) {
        const q = (lo + hi) / 2;
        const blob = await toBlob(canvas, q);
        if (cancelled || !blob) return;
        if (blob.size <= limit) {
          best = { blob, q };
          lo = q;
        } else hi = q;
      }
      const fallback = best ?? { blob: (await toBlob(canvas, 0.05))!, q: 0.05 };
      if (cancelled || !fallback.blob) return;
      setOut({
        url: URL.createObjectURL(fallback.blob),
        size: fallback.blob.size,
        quality: Math.round(fallback.q * 100),
        hit: fallback.blob.size <= limit,
      });
    };
    img.src = source.url;
    return () => { cancelled = true; };
  }, [source, targetKb]);

  const upload = (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setOut(null);
      setSource({ name: file.name, size: file.size, url, w: img.naturalWidth, h: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast({ body: "Could not decode that image file." });
    };
    img.src = url;
  };

  const download = () => {
    if (!source || !out) return;
    const a = document.createElement("a");
    a.href = out.url;
    a.download = `${source.name.replace(/\.[^.]+$/, "")}-compressed.jpg`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <ToolDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            title={source ? `Loaded: ${source.name}` : "Drag & drop a PNG, JPEG, WEBP, or AVIF image"}
            subtitle="Shrinks the photo to your size limit in the browser. Nothing is uploaded."
            onFiles={upload}
          />
          {out && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/80 tool-glass p-4">
              <div className="flex w-full items-center justify-between">
                <span className="text-[13px] font-medium text-secondary">Compressed preview</span>
                <Button
                  label="Close preview"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    URL.revokeObjectURL(out.url);
                    if (source) URL.revokeObjectURL(source.url);
                    setOut(null);
                    setSource(null);
                  }}
                />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={out.url} alt="Compressed preview" className="max-h-[480px] max-w-full rounded-lg object-contain" />
              <Text type="supporting" color="secondary">
                {source?.w} × {source?.h} px · JPEG quality {out.quality}%
              </Text>
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Size limit</h2>
            {source && out && (
              <Badge label={`${formatBytes(source.size)} -> ${formatBytes(out.size)}`} variant={out.hit ? "green" : "orange"} />
            )}
          </HStack>
          <HStack gap={2} wrap="wrap">
            {PRESETS.map((kb) => (
              <button
                key={kb}
                type="button"
                aria-pressed={targetKb === kb}
                onClick={() => setTargetKb(kb)}
                className="h-9 rounded-full border border-border tool-glass px-4 text-[14px] font-medium text-primary transition-colors"
              >
                {kb} KB
              </button>
            ))}
          </HStack>
          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">
            <span>Custom limit: {targetKb} KB</span>
            <input
              type="range"
              min={20}
              max={2000}
              step={10}
              value={targetKb}
              onChange={(e) => setTargetKb(Number(e.target.value))}
              className="w-full accent-accent-bg"
            />
          </label>
          {source && out && !out.hit && (
            <Text type="supporting" color="secondary">
              This image cannot get under {targetKb} KB at full size. Try a larger limit or the Image Resizer first.
            </Text>
          )}
          <Button
            label="Download JPEG"
            variant="primary"
            width="100%"
            isDisabled={!out}
            icon={<Download className="size-4" aria-hidden />}
            onClick={download}
          />
        </VStack>
      </Card>
    </div>
  );
}
