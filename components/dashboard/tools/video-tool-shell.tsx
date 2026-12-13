"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, Film, X } from "lucide-react";
import { ToolDropzone } from "@/components/dashboard/tools/tool-dropzone";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import {
  formatBytes,
  formatDuration,
  loadVideoMetadata,
  processVideoInRealtime,
  type ProcessVideoOptions,
  type VideoMetadata,
} from "@/components/dashboard/tools/video-processor";

export type LoadedVideo = {
  name: string;
  size: number;
  url: string;
  meta: VideoMetadata;
};

export function VideoToolShell({
  actionLabel,
  outputSuffix,
  emptyHint,
  onVideoLoaded,
  renderControls,
  buildOptions,
}: {
  actionLabel: string;
  outputSuffix: string;
  emptyHint: string;
  onVideoLoaded?: (video: LoadedVideo) => void;
  renderControls: (video: LoadedVideo) => ReactNode;
  buildOptions: (video: LoadedVideo) => Omit<ProcessVideoOptions, "fileUrl" | "onProgress" | "signal">;
}) {
  const showToast = useToast();
  const [source, setSource] = useState<LoadedVideo | null>(null);
  const [output, setOutput] = useState<{ url: string; size: number; ext: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (source?.url) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  useEffect(() => {
    return () => {
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [output]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const handleUpload = async (selected: File[]) => {
    const file = selected[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const meta = await loadVideoMetadata(url);
      const next: LoadedVideo = { name: file.name, size: file.size, url, meta };
      setSource(next);
      setOutput(null);
      setProgress(0);
      onVideoLoaded?.(next);
    } catch (err) {
      URL.revokeObjectURL(url);
      showToast({ body: err instanceof Error ? err.message : "Could not read video file." });
    }
  };

  const run = async () => {
    if (!source || busy) return;
    const ac = new AbortController();
    abortRef.current = ac;
    setBusy(true);
    setProgress(0);
    setOutput(null);
    try {
      const opts = buildOptions(source);
      const res = await processVideoInRealtime({
        ...opts,
        fileUrl: source.url,
        onProgress: setProgress,
        signal: ac.signal,
      });
      setOutput({ url: URL.createObjectURL(res.blob), size: res.blob.size, ext: res.ext });
      showToast({ body: "Video processed and ready to download." });
    } catch (err) {
      if (!ac.signal.aborted) {
        showToast({ body: err instanceof Error ? err.message : "Video processing failed." });
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const download = () => {
    if (!output || !source) return;
    const base = source.name.replace(/\.[^.]+$/, "");
    const a = document.createElement("a");
    a.href = output.url;
    a.download = `${base}-${outputSuffix}.${output.ext}`;
    a.click();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <ToolDropzone
            accept="video/*"
            disabled={busy}
            title={source ? `Loaded: ${source.name}` : "Drag & drop MP4, WebM, or MOV video"}
            subtitle="Re-encoded in real time locally in your browser — nothing is uploaded."
            onFiles={(selected) => void handleUpload(selected)}
          />

          {source && (
            <div className="flex flex-col gap-2 rounded-xl border border-border/80 tool-glass p-3">
              <HStack hAlign="between" vAlign="center">
                <span className="text-[13px] font-medium text-secondary">Source video</span>
                <Button
                  label="Close preview"
                  variant="ghost"
                  size="sm"
                  isDisabled={busy}
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    if (output) URL.revokeObjectURL(output.url);
                    URL.revokeObjectURL(source.url);
                    setOutput(null);
                    setSource(null);
                  }}
                />
              </HStack>
              <video src={source.url} controls className="max-h-[500px] w-full rounded-lg bg-black" />
              <Text type="supporting" color="secondary">
                Source: {source.meta.width} × {source.meta.height} · {formatDuration(source.meta.duration)} ·{" "}
                {formatBytes(source.size)}
              </Text>
            </div>
          )}

          {output && (
            <div className="flex flex-col gap-2 rounded-xl border border-border/80 tool-glass p-3">
              <HStack hAlign="between" vAlign="center">
                <HStack gap={2} vAlign="center">
                  <span className="text-[14px] font-semibold text-primary">Processed output</span>
                  <Badge
                    label={`${formatBytes(source?.size ?? 0)} -> ${formatBytes(output.size)}`}
                    variant={output.size <= (source?.size ?? 0) ? "green" : "blue"}
                  />
                </HStack>
                <Button
                  label="Close"
                  variant="ghost"
                  size="sm"
                  icon={<X className="size-3.5" aria-hidden />}
                  onClick={() => {
                    URL.revokeObjectURL(output.url);
                    setOutput(null);
                  }}
                />
              </HStack>
              <video src={output.url} controls className="max-h-[500px] w-full rounded-lg bg-black" />
              <Button
                label={`Download .${output.ext}`}
                variant="primary"
                width="100%"
                icon={<Download className="size-4" aria-hidden />}
                onClick={download}
              />
            </div>
          )}
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <h2 className="text-[17px] font-semibold text-primary">Settings</h2>
          {source ? (
            <>
              {renderControls(source)}
              {busy && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-[12px] text-secondary">
                    <span>Encoding in real time…</span>
                    <span>{Math.round(progress)}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-accent-bg transition-[width] duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
              <HStack gap={2}>
                <Button
                  label={busy ? "Processing…" : actionLabel}
                  variant="primary"
                  width="100%"
                  isDisabled={busy}
                  onClick={run}
                />
                {busy && (
                  <Button
                    label="Cancel"
                    variant="ghost"
                    icon={<X className="size-4" aria-hidden />}
                    onClick={() => abortRef.current?.abort()}
                  />
                )}
              </HStack>
            </>
          ) : (
            <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
              <Film className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <span>{emptyHint}</span>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
}

