"use client";

import { useEffect, useRef } from "react";
import {
  Camera,
  CameraOff,
  Download,
  Mic,
  MicOff,
  MonitorUp,
  Pause,
  Play,
  Square,
  Video,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { useToast } from "@astryxdesign/core/Toast";
import {
  formatDuration,
  usePresentationRecorder,
  type CamShape,
  type CamSize,
  type Corner,
} from "@/components/dashboard/presentation-recorder-context";

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function PresentationRecorderTool() {
  const showToast = useToast();
  const rec = usePresentationRecorder();
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    rec.attachPreviewCanvas(previewRef.current);
    return () => rec.attachPreviewCanvas(null);
  }, [rec]);

  useEffect(() => {
    if (rec.notice) {
      showToast({ body: rec.notice });
      rec.clearNotice();
    }
  }, [rec, showToast]);

  const corners: { id: Corner; label: string }[] = [
    { id: "top-left", label: "Top left" },
    { id: "top-right", label: "Top right" },
    { id: "bottom-left", label: "Bottom left" },
    { id: "bottom-right", label: "Bottom right" },
  ];

  return (
    <VStack gap={6}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,1fr)] lg:items-start">
        <Card padding={5} width="100%">
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <h2 className="text-[17px] font-semibold text-primary">
                {rec.status === "idle" ? "Stage preview" : "Live recording"}
              </h2>
              {rec.status !== "idle" && (
                <Badge
                  label={`${rec.status === "paused" ? "PAUSED" : "REC"} · ${formatDuration(rec.elapsed)}`}
                  variant={rec.status === "paused" ? "blue" : "red"}
                />
              )}
            </HStack>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-[#0b1120]">
              <canvas
                ref={previewRef}
                width={1280}
                height={720}
                className={`h-full w-full object-contain ${rec.status === "idle" ? "opacity-0" : "opacity-100"}`}
              />
              {rec.status === "idle" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
                  <span className="grid size-14 place-items-center rounded-2xl bg-white/10">
                    <MonitorUp className="size-7 text-sky-400" aria-hidden />
                  </span>
                  <div className="max-w-sm">
                    <div className="text-[16px] font-semibold text-white">
                      Screen + Camera in one video
                    </div>
                    <p className="mt-1 text-[13px] text-white/70">
                      Click <strong>Start Presentation</strong> to share a tab, window, or full screen. Recording keeps running even if you browse elsewhere in UniVerse.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {rec.error && <Banner status="error" title="Recording error" description={rec.error} />}

            <HStack gap={2} wrap="wrap">
              {rec.status === "idle" ? (
                <Button
                  label="Start Presentation"
                  variant="primary"
                  icon={<Video className="size-4" aria-hidden />}
                  onClick={() => void rec.startRecording()}
                />
              ) : (
                <>
                  <Button
                    label={rec.status === "paused" ? "Resume" : "Pause"}
                    variant="secondary"
                    icon={rec.status === "paused" ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                    onClick={rec.togglePause}
                  />
                  <Button
                    label="Stop & Preview"
                    variant="primary"
                    icon={<Square className="size-4" aria-hidden />}
                    onClick={rec.stopRecording}
                  />
                </>
              )}
            </HStack>
          </VStack>
        </Card>

        <Card padding={5} width="100%">
          <VStack gap={4}>
            <h2 className="text-[17px] font-semibold text-primary">Layout & audio</h2>

            <VStack gap={2}>
              <Text type="supporting" color="secondary">
                Camera corner
              </Text>
              <div className="grid grid-cols-2 gap-2">
                {corners.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => rec.setCorner(c.id)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors ${
                      rec.corner === c.id
                        ? "border-accent-bg bg-accent-bg/12 text-accent"
                        : "border-border/80 tool-glass text-primary hover:border-accent/50"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </VStack>

            <VStack gap={2}>
              <Text type="supporting" color="secondary">
                Camera shape
              </Text>
              <div className="grid grid-cols-2 gap-2">
                {(["rounded", "circle"] as CamShape[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => rec.setShape(s)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium capitalize transition-colors ${
                      rec.shape === s
                        ? "border-accent-bg bg-accent-bg/12 text-accent"
                        : "border-border/80 tool-glass text-primary hover:border-accent/50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </VStack>

            <VStack gap={2}>
              <Text type="supporting" color="secondary">
                Camera size
              </Text>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: "sm", label: "Small" },
                  { id: "md", label: "Medium" },
                  { id: "lg", label: "Large" },
                ] as { id: CamSize; label: string }[]).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => rec.setCamSize(s.id)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors ${
                      rec.camSize === s.id
                        ? "border-accent-bg bg-accent-bg/12 text-accent"
                        : "border-border/80 tool-glass text-primary hover:border-accent/50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </VStack>

            <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span className="flex items-center gap-2">
                  {rec.includeCam ? <Camera className="size-4 text-accent" aria-hidden /> : <CameraOff className="size-4 text-secondary" aria-hidden />}
                  Include camera overlay
                </span>
                <input
                  type="checkbox"
                  checked={rec.includeCam}
                  onChange={(e) => rec.setIncludeCam(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span className="flex items-center gap-2">
                  {rec.includeMic ? <Mic className="size-4 text-accent" aria-hidden /> : <MicOff className="size-4 text-secondary" aria-hidden />}
                  Include microphone
                </span>
                <input
                  type="checkbox"
                  checked={rec.includeMic}
                  disabled={rec.status !== "idle"}
                  onChange={(e) => rec.setIncludeMic(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span>Mirror camera horizontally</span>
                <input
                  type="checkbox"
                  checked={rec.mirrorCam}
                  onChange={(e) => rec.setMirrorCam(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
            </div>
          </VStack>
        </Card>
      </div>

      {rec.recorded && (
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <h2 className="text-[17px] font-semibold text-primary">Recorded Presentation Preview</h2>
                <Badge
                  label={`${formatDuration(rec.recorded.duration)} · ${formatBytes(rec.recorded.size)}`}
                  variant="blue"
                />
              </HStack>
              <Button
                label={`Download .${rec.recorded.ext.toUpperCase()}`}
                variant="primary"
                size="sm"
                icon={<Download className="size-4" aria-hidden />}
                onClick={rec.downloadRecording}
              />
            </HStack>
            <video
              src={rec.recorded.url}
              controls
              className="max-h-[620px] w-full rounded-xl border border-border bg-black"
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
