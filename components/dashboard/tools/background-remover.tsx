"use client";

import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import { Download, Eraser, Upload } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";

type Rgb = [number, number, number];

function colorDist(r1: number, g1: number, b1: number, [r2, g2, b2]: Rgb) {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

export function BackgroundRemoverTool() {
  const showToast = useToast();
  const [source, setSource] = useState<{ name: string; url: string; width: number; height: number } | null>(null);
  const [targetColor, setTargetColor] = useState<Rgb>([255, 255, 255]);
  const [tolerance, setTolerance] = useState(38);
  const [feather, setFeather] = useState(14);
  const [edgeFloodOnly, setEdgeFloodOnly] = useState(true);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      // Sample top-left pixel as initial background color
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, 1, 1).data;
        setTargetColor([px[0], px[1], px[2]]);
      }
      setSource({
        name: file.name,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast({ body: "Could not read that image." });
    };
    img.src = url;
    e.target.value = "";
  };

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const canvas = previewCanvasRef.current ?? document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;

      const softMax = tolerance + feather;

      if (edgeFloodOnly) {
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const pushIfMatch = (x: number, y: number) => {
          const idx = y * w + x;
          if (visited[idx]) return;
          const p = idx * 4;
          const d = colorDist(data[p], data[p + 1], data[p + 2], targetColor);
          if (d <= softMax) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          pushIfMatch(x, 0);
          pushIfMatch(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          pushIfMatch(0, y);
          pushIfMatch(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const p = idx * 4;
          const d = colorDist(data[p], data[p + 1], data[p + 2], targetColor);
          if (d <= tolerance) {
            data[p + 3] = 0;
          } else {
            const alphaScale = (d - tolerance) / Math.max(1, feather);
            data[p + 3] = Math.round(data[p + 3] * Math.min(1, Math.max(0, alphaScale)));
          }
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) pushIfMatch(x - 1, y);
          if (x + 1 < w) pushIfMatch(x + 1, y);
          if (y > 0) pushIfMatch(x, y - 1);
          if (y + 1 < h) pushIfMatch(x, y + 1);
        }
      } else {
        for (let p = 0; p < data.length; p += 4) {
          const d = colorDist(data[p], data[p + 1], data[p + 2], targetColor);
          if (d <= tolerance) {
            data[p + 3] = 0;
          } else if (d <= softMax) {
            const alphaScale = (d - tolerance) / Math.max(1, feather);
            data[p + 3] = Math.round(data[p + 3] * Math.min(1, Math.max(0, alphaScale)));
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob((blob) => {
        if (!cancelled && blob) {
          setOutputUrl(URL.createObjectURL(blob));
        }
      }, "image/png");
    };
    img.src = source.url;
    return () => {
      cancelled = true;
    };
  }, [source, targetColor, tolerance, feather, edgeFloodOnly]);

  const pickColorFromPreview = (e: MouseEvent<HTMLImageElement>) => {
    if (!source) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const img = new window.Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const x = Math.min(c.width - 1, Math.max(0, Math.floor(rx * c.width)));
      const y = Math.min(c.height - 1, Math.max(0, Math.floor(ry * c.height)));
      const px = ctx.getImageData(x, y, 1, 1).data;
      setTargetColor([px[0], px[1], px[2]]);
      showToast({ body: `Sampled background color rgb(${px[0]}, ${px[1]}, ${px[2]}).` });
    };
    img.src = source.url;
  };

  const downloadPng = () => {
    if (!outputUrl || !source) return;
    const base = source.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = outputUrl;
    a.download = `${base}-no-bg.png`;
    a.click();
  };

  const swatch = `rgb(${targetColor[0]}, ${targetColor[1]}, ${targetColor[2]})`;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-surface p-6 text-center transition-colors hover:border-accent">
            <Upload className="size-6 text-accent" aria-hidden />
            <span className="text-[15px] font-medium text-primary">
              {source ? `Loaded: ${source.name} (click to change)` : "Upload PNG, JPEG, or WEBP image"}
            </span>
            <span className="text-[13px] text-secondary">
              Click anywhere on the preview below to pick the background color to remove.
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleUpload}
              className="sr-only"
            />
          </label>

          {outputUrl && (
            <div
              className="flex flex-col items-center gap-2 rounded-xl border border-border/80 p-4"
              style={{
                backgroundImage:
                  "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
                backgroundSize: "16px 16px",
                backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local transparent PNG preview */}
              <img
                src={outputUrl}
                alt="Background removed preview"
                onClick={pickColorFromPreview}
                className="max-h-[360px] max-w-full cursor-crosshair rounded-lg object-contain"
              />
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Removal settings</h2>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
              <span className="size-4 rounded-full border border-border" style={{ backgroundColor: swatch }} />
              Sampled
            </span>
          </HStack>

          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">
            <span>Color tolerance: {tolerance}</span>
            <input
              type="range"
              min={5}
              max={130}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="w-full accent-accent-bg"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">
            <span>Edge feathering: {feather}</span>
            <input
              type="range"
              min={0}
              max={40}
              value={feather}
              onChange={(e) => setFeather(Number(e.target.value))}
              className="w-full accent-accent-bg"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-primary">
            <input
              type="checkbox"
              checked={edgeFloodOnly}
              onChange={(e) => setEdgeFloodOnly(e.target.checked)}
              className="size-4 accent-accent-bg"
            />
            <span>Remove connected outer background only</span>
          </label>

          {source ? (
            <Button
              label="Download transparent PNG"
              variant="primary"
              width="100%"
              isDisabled={!outputUrl}
              icon={<Download className="size-4" aria-hidden />}
              onClick={downloadPng}
            />
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <Eraser className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>Great for clean signatures, ID photos, and white/solid-color cutouts.</span>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
}
