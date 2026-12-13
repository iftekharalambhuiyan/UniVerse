"use client";

import { useEffect, useState } from "react";
import { Download, Image as ImageIcon, X } from "lucide-react";
import { ToolDropzone } from "@/components/dashboard/tools/tool-dropzone";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";

type FormatLabel = "WEBP" | "JPEG" | "PNG";
type PresetLabel =
  | "Custom"
  | "Passport (600x600)"
  | "Avatar (512x512)"
  | "Portal Card (800x450)"
  | "HD 1080p (1920x1080)";

const MIME: Record<FormatLabel, string> = {
  WEBP: "image/webp",
  JPEG: "image/jpeg",
  PNG: "image/png",
};

const PRESET_SIZES: Record<Exclude<PresetLabel, "Custom">, [number, number]> = {
  "Passport (600x600)": [600, 600],
  "Avatar (512x512)": [512, 512],
  "Portal Card (800x450)": [800, 450],
  "HD 1080p (1920x1080)": [1920, 1080],
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageResizerTool() {
  const showToast = useToast();
  const [sourceFile, setSourceFile] = useState<{
    name: string;
    size: number;
    url: string;
    naturalWidth: number;
    naturalHeight: number;
  } | null>(null);
  const [preset, setPreset] = useState<PresetLabel>("Custom");
  const [width, setWidth] = useState("800");
  const [height, setHeight] = useState("800");
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<FormatLabel>("WEBP");
  const [quality, setQuality] = useState(85);
  const [output, setOutput] = useState<{ url: string; size: number } | null>(null);

  useEffect(() => {
    return () => {
      if (sourceFile?.url) URL.revokeObjectURL(sourceFile.url);
    };
  }, [sourceFile]);

  useEffect(() => {
    return () => {
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [output]);

  useEffect(() => {
    if (!sourceFile) return;
    const targetW = Math.max(1, Math.min(8000, Number.parseInt(width, 10) || sourceFile.naturalWidth));
    const targetH = Math.max(1, Math.min(8000, Number.parseInt(height, 10) || sourceFile.naturalHeight));

    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (format === "JPEG") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) return;
          const url = URL.createObjectURL(blob);
          setOutput({ url, size: blob.size });
        },
        MIME[format],
        quality / 100,
      );
    };
    img.src = sourceFile.url;
    return () => {
      cancelled = true;
    };
  }, [sourceFile, width, height, format, quality]);

  const handleUpload = (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setSourceFile({
        name: file.name,
        size: file.size,
        url,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      });
      setPreset("Custom");
      setWidth(String(img.naturalWidth));
      setHeight(String(img.naturalHeight));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast({ body: "Could not decode that image file." });
    };
    img.src = url;
  };

  const applyWidth = (v: string) => {
    setPreset("Custom");
    setWidth(v);
    if (lockAspect && sourceFile) {
      const w = Number.parseInt(v, 10);
      if (Number.isFinite(w) && w > 0) {
        setHeight(String(Math.max(1, Math.round((w * sourceFile.naturalHeight) / sourceFile.naturalWidth))));
      }
    }
  };

  const applyHeight = (v: string) => {
    setPreset("Custom");
    setHeight(v);
    if (lockAspect && sourceFile) {
      const h = Number.parseInt(v, 10);
      if (Number.isFinite(h) && h > 0) {
        setWidth(String(Math.max(1, Math.round((h * sourceFile.naturalWidth) / sourceFile.naturalHeight))));
      }
    }
  };

  const applyPreset = (next: PresetLabel) => {
    setPreset(next);
    if (next !== "Custom") {
      const [w, h] = PRESET_SIZES[next];
      setLockAspect(false);
      setWidth(String(w));
      setHeight(String(h));
    }
  };

  const downloadResized = () => {
    if (!output || !sourceFile) return;
    const ext = format.toLowerCase();
    const base = sourceFile.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = output.url;
    a.download = `${base}-${width}x${height}.${ext}`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <ToolDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            title={sourceFile ? `Loaded: ${sourceFile.name}` : "Drag & drop PNG, JPEG, or WEBP image"}
            subtitle="Resized locally on HTML canvas with instant preview."
            onFiles={handleUpload}
          />

          {output && (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-border/80 tool-glass p-4">
              <div className="flex w-full items-center justify-between">
                <span className="text-[13px] font-medium text-secondary">Resized preview</span>
                <Button
                  label="Close preview"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    URL.revokeObjectURL(output.url);
                    if (sourceFile) URL.revokeObjectURL(sourceFile.url);
                    setOutput(null);
                    setSourceFile(null);
                  }}
                />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img
                src={output.url}
                alt="Resized preview"
                className="max-h-[480px] max-w-full rounded-lg object-contain"
              />
              <Text type="supporting" color="secondary">
                Preview ({width} × {height} px)
              </Text>
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Dimensions &amp; format</h2>
            {sourceFile && output && (
              <Badge
                label={`${formatBytes(sourceFile.size)} -> ${formatBytes(output.size)}`}
                variant="blue"
              />
            )}
          </HStack>

          <Selector
            label="Preset"
            options={[
              "Custom",
              "Passport (600x600)",
              "Avatar (512x512)",
              "Portal Card (800x450)",
              "HD 1080p (1920x1080)",
            ]}
            value={preset}
            onChange={(v) => applyPreset((v as PresetLabel) || "Custom")}
          />

          <div className="grid grid-cols-2 gap-3">
            <TextInput label="Width (px)" inputMode="numeric" value={width} onChange={applyWidth} />
            <TextInput label="Height (px)" inputMode="numeric" value={height} onChange={applyHeight} />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[14px] text-primary">
            <input
              type="checkbox"
              checked={lockAspect}
              onChange={(e) => setLockAspect(e.target.checked)}
              className="size-4 accent-accent-bg"
            />
            <span>Lock aspect ratio</span>
          </label>

          <Selector
            label="Output format"
            options={["WEBP", "JPEG", "PNG"]}
            value={format}
            onChange={(v) => setFormat((v as FormatLabel) || "WEBP")}
          />

          {format !== "PNG" && (
            <label className="flex flex-col gap-1.5 text-[13px] text-secondary">
              <span>Quality: {quality}%</span>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-accent-bg"
              />
            </label>
          )}

          {sourceFile ? (
            <Button
              label={`Download ${format}`}
              variant="primary"
              width="100%"
              isDisabled={!output}
              icon={<Download className="size-4" aria-hidden />}
              onClick={downloadResized}
            />
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <ImageIcon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>Upload an image on the left to resize and download.</span>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
}
