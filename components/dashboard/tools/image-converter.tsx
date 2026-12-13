"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, X } from "lucide-react";
import { ToolDropzone } from "@/components/dashboard/tools/tool-dropzone";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";

type TargetFormat = "WEBP" | "JPEG" | "PNG";

const MIME: Record<TargetFormat, string> = {
  WEBP: "image/webp",
  JPEG: "image/jpeg",
  PNG: "image/png",
};

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageConverterTool() {
  const showToast = useToast();
  const [source, setSource] = useState<{
    name: string;
    size: number;
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const [format, setFormat] = useState<TargetFormat>("WEBP");
  const [quality, setQuality] = useState(88);
  const [converted, setConverted] = useState<{ url: string; size: number } | null>(null);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  useEffect(() => {
    return () => {
      if (converted?.url) URL.revokeObjectURL(converted.url);
    };
  }, [converted]);

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = source.width;
      canvas.height = source.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (format === "JPEG") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, source.width, source.height);
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) return;
          setConverted({ url: URL.createObjectURL(blob), size: blob.size });
        },
        MIME[format],
        quality / 100,
      );
    };
    img.src = source.url;
    return () => {
      cancelled = true;
    };
  }, [source, format, quality]);

  const handleUpload = (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      setSource({
        name: file.name,
        size: file.size,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast({ body: "Could not decode that image file." });
    };
    img.src = url;
  };

  const download = () => {
    if (!source || !converted) return;
    const base = source.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = converted.url;
    a.download = `${base}.${format.toLowerCase()}`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <ToolDropzone
            accept="image/png,image/jpeg,image/webp,image/avif"
            title={source ? `Loaded: ${source.name}` : "Drag & drop PNG, JPEG, WEBP, or AVIF image"}
            subtitle="Converts formats cleanly in your browser and strips camera EXIF metadata."
            onFiles={handleUpload}
          />

          {converted && source && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-border/80 tool-glass p-4">
              <div className="flex w-full items-center justify-between">
                <span className="text-[13px] font-medium text-secondary">Converted preview</span>
                <Button
                  label="Close preview"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    URL.revokeObjectURL(converted.url);
                    URL.revokeObjectURL(source.url);
                    setConverted(null);
                    setSource(null);
                  }}
                />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img
                src={converted.url}
                alt="Converted preview"
                className="max-h-[480px] max-w-full rounded-lg object-contain"
              />
              <Text type="supporting" color="secondary">
                {source.width} × {source.height} px · EXIF metadata stripped
              </Text>
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Target format</h2>
            {source && converted && (
              <Badge
                label={`${formatBytes(source.size)} -> ${formatBytes(converted.size)}`}
                variant={converted.size < source.size ? "green" : "blue"}
              />
            )}
          </HStack>

          <Selector
            label="Convert to"
            options={["WEBP", "JPEG", "PNG"]}
            value={format}
            onChange={(v) => setFormat((v as TargetFormat) || "WEBP")}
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

          {source ? (
            <Button
              label={`Download ${format}`}
              variant="primary"
              width="100%"
              isDisabled={!converted}
              icon={<Download className="size-4" aria-hidden />}
              onClick={download}
            />
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <RefreshCw className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>Pick an image to convert between WEBP, JPEG, and PNG.</span>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
}

