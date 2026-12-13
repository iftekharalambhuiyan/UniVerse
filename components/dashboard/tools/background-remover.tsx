"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Download, Eraser, Loader2, Sparkles, X } from "lucide-react";
import { ToolDropzone } from "@/components/dashboard/tools/tool-dropzone";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Button } from "@astryxdesign/core/Button";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";

type Rgb = [number, number, number];
type Mode = "ai" | "color";

function colorDist(r1: number, g1: number, b1: number, [r2, g2, b2]: Rgb) {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

const CHECKER_STYLE = {
  backgroundImage:
    "linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #cbd5e1 75%), linear-gradient(-45deg, transparent 75%, #cbd5e1 75%)",
  backgroundSize: "16px 16px",
  backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0",
};

export function BackgroundRemoverTool() {
  const showToast = useToast();
  const [mode, setMode] = useState<Mode>("ai");
  const [source, setSource] = useState<{ name: string; file: File; url: string; width: number; height: number } | null>(null);
  const [targetColor, setTargetColor] = useState<Rgb>([255, 255, 255]);
  const [tolerance, setTolerance] = useState(38);
  const [feather, setFeather] = useState(14);
  const [edgeFloodOnly, setEdgeFloodOnly] = useState(true);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [stage, setStage] = useState("");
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

  const runAiRemoval = async (file: File) => {
    setBusy(true);
    setProgress(5);
    setStage("Loading subject model…");
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await removeBackground(file, {
        progress: (key: string, current: number, total: number) => {
          const pct = total > 0 ? Math.min(99, Math.round((current / total) * 100)) : 50;
          setProgress(Math.max(5, pct));
          if (key.includes("fetch")) setStage("Downloading AI model (cached after first use)…");
          else if (key.includes("compute")) setStage("Isolating subject & cutting background…");
          else setStage("Refining transparent edges…");
        },
      });
      setOutputUrl(URL.createObjectURL(blob));
      setProgress(100);
      setStage("Done");
      showToast({ body: "Background removed! Subject is ready as transparent PNG." });
    } catch (err) {
      showToast({ body: `AI removal failed: ${(err as Error).message}. Try Solid color mode.` });
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const px = ctx.getImageData(0, 0, 1, 1).data;
        setTargetColor([px[0], px[1], px[2]]);
      }
      setOutputUrl(null);
      setProgress(0);
      setStage("");
      setSource({
        name: file.name,
        file,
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
  };

  // Solid-color mode updates preview live
  useEffect(() => {
    if (mode !== "color" || !source) return;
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
  }, [mode, source, targetColor, tolerance, feather, edgeFloodOnly]);

  const pickColorFromPreview = (e: MouseEvent<HTMLImageElement>) => {
    if (mode !== "color" || !source) return;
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
          <SegmentedControl
            label="Removal mode"
            value={mode}
            onChange={(v) => setMode((v as Mode) || "ai")}
          >
            <SegmentedControlItem value="ai" label="1-Click Subject Cutout" />
            <SegmentedControlItem value="color" label="Solid Color" />
          </SegmentedControl>

          <ToolDropzone
            accept="image/png,image/jpeg,image/webp"
            title={source ? `Loaded: ${source.name}` : "Drag & drop PNG, JPEG, or WEBP image"}
            subtitle={
              mode === "ai"
                ? "Runs privately in your browser and keeps only the main subject on a transparent background."
                : "Click anywhere on the preview below to pick the solid background color to remove."
            }
            onFiles={handleUpload}
          />

          {source && (
            <VStack gap={2}>
              <HStack hAlign="between" vAlign="center">
                <span className="text-[13px] font-medium text-secondary">Preview</span>
                <Button
                  label="Close preview"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    if (outputUrl) URL.revokeObjectURL(outputUrl);
                    URL.revokeObjectURL(source.url);
                    setOutputUrl(null);
                    setSource(null);
                  }}
                />
              </HStack>
              <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-secondary">Original</span>
                <div className="flex min-h-[440px] items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-black/5 p-3 dark:bg-white/5">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local image preview */}
                  <img
                    src={source.url}
                    alt="Original upload"
                    onClick={pickColorFromPreview}
                    className={`max-h-[440px] max-w-full rounded-lg object-contain ${mode === "color" ? "cursor-crosshair" : ""}`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-secondary">Result (transparent PNG)</span>
                <div
                  className="flex min-h-[440px] items-center justify-center overflow-hidden rounded-xl border border-border/80 p-3"
                  style={CHECKER_STYLE}
                >
                  {busy ? (
                    <div className="flex flex-col items-center gap-2 rounded-2xl bg-surface/90 px-5 py-4 text-center backdrop-blur">
                      <Loader2 className="size-6 animate-spin text-accent" aria-hidden />
                      <span className="text-[13px] font-medium text-primary">{stage || "Processing…"}</span>
                      <span className="text-[12px] tabular-nums text-secondary">{progress}%</span>
                    </div>
                  ) : outputUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- local transparent PNG preview
                    <img
                      src={outputUrl}
                      alt="Background removed preview"
                      className="max-h-[440px] max-w-full rounded-lg object-contain"
                    />
                  ) : (
                    <span className="rounded-xl bg-surface/80 px-4 py-2 text-[13px] text-secondary backdrop-blur">
                      Click &ldquo;Remove background&rdquo; to preview
                    </span>
                  )}
                </div>
              </div>
            </div>
            </VStack>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">
              {mode === "ai" ? "1-Click Cutout" : "Color settings"}
            </h2>
            {mode === "color" && (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
                <span className="size-4 rounded-full border border-border" style={{ backgroundColor: swatch }} />
                Sampled
              </span>
            )}
          </HStack>

          {mode === "ai" ? (
            <>
              <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <span>
                  Automatically detects the main subject (people, products, pets, objects) and erases everything else into a crisp transparent PNG.
                </span>
              </div>
              {source && (
                <Button
                  label={busy ? `Removing… ${progress}%` : outputUrl ? "Run again" : "Remove background"}
                  variant="primary"
                  width="100%"
                  isDisabled={busy}
                  icon={busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
                  onClick={() => void runAiRemoval(source.file)}
                />
              )}
              {outputUrl && (
                <Button
                  label="Download transparent PNG"
                  variant="secondary"
                  width="100%"
                  icon={<Download className="size-4" aria-hidden />}
                  onClick={downloadPng}
                />
              )}
            </>
          ) : (
            <>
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
                  <span>Fast offline cutout for signatures, logos, and solid-color backdrops.</span>
                </div>
              )}
            </>
          )}
        </VStack>
      </Card>
    </div>
  );
}
