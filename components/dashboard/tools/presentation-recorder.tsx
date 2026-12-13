"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Download,
  Gauge,
  Loader2,
  Mic,
  MicOff,
  MonitorUp,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { useToast } from "@astryxdesign/core/Toast";
import {
  RECORD_FORMAT_OPTIONS,
  extForFormat,
  formatDuration,
  pickSupportedMime,
  usePresentationRecorder,
  type CamShape,
  type CamSize,
  type Corner,
  type RecordFormat,
  type RecordedClip,
} from "@/components/dashboard/presentation-recorder-context";

const SPEEDS = [1, 1.25, 1.5, 1.75, 2] as const;

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatClock(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function RecordedPreviewCard({
  recorded,
  format,
  onDownloadOriginal,
  onDiscard,
}: {
  recorded: RecordedClip;
  format: RecordFormat;
  onDownloadOriginal: () => void;
  onDiscard: () => void;
}) {
  const showToast = useToast();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(recorded.duration || 0);
  const [speed, setSpeed] = useState<number>(1);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
    } else {
      v.pause();
    }
  };

  const seek = (nextTime: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(duration || v.duration || 0, nextTime));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  /** Re-encodes the recorded clip at the chosen playback speed (e.g. 1.5x or 2x) */
  const exportAtSpeed = async () => {
    if (speed === 1 || exporting) {
      onDownloadOriginal();
      return;
    }
    setExporting(true);
    setExportPct(0);
    try {
      const source = document.createElement("video");
      source.src = recorded.url;
      source.playsInline = true;
      source.muted = true;
      await new Promise<void>((resolve, reject) => {
        source.onloadedmetadata = () => resolve();
        source.onerror = () => reject(new Error("Could not decode recorded video."));
      });

      const canvas = document.createElement("canvas");
      canvas.width = source.videoWidth || 1280;
      canvas.height = source.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");

      const stream = canvas.captureStream(30);
      const mimeType = pickSupportedMime(format);
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType, videoBitsPerSecond: 3_500_000 } : undefined,
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || "video/webm" }));
        };
      });

      source.playbackRate = speed;
      recorder.start(500);
      await source.play();

      const totalDur = Number.isFinite(source.duration) && source.duration > 0 ? source.duration : duration || 1;
      let raf = 0;
      const render = () => {
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
        setExportPct(Math.min(99, Math.round((source.currentTime / totalDur) * 100)));
        if (!source.ended && !source.paused) {
          raf = requestAnimationFrame(render);
        }
      };
      raf = requestAnimationFrame(render);

      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
      });
      cancelAnimationFrame(raf);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      recorder.stop();
      setExportPct(100);

      const blob = await done;
      const ext = extForFormat(format, blob.type);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `presentation-${speed}x-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ body: `Exported presentation at ${speed}× speed (${formatBytes(blob.size)}).` });
    } catch (err) {
      showToast({
        body: err instanceof Error ? err.message : "Could not export sped-up video.",
      });
    } finally {
      setExporting(false);
      setExportPct(0);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <Card padding={5} width="100%">
      <VStack gap={4}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <h2 className="text-[17px] font-semibold text-primary">Recorded Presentation Preview</h2>
            <Badge
              label={`${formatClock(duration)} · ${formatBytes(recorded.size)}`}
              variant="blue"
            />
            {speed !== 1 && (
              <Badge label={`${speed}× speed`} variant="green" />
            )}
          </HStack>
          <HStack gap={2} wrap="wrap">
            {speed !== 1 && (
              <Button
                label={exporting ? `Exporting ${exportPct}%…` : `Download at ${speed}×`}
                variant="primary"
                size="sm"
                isDisabled={exporting}
                icon={exporting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Gauge className="size-4" aria-hidden />}
                onClick={() => void exportAtSpeed()}
              />
            )}
            <Button
              label={speed === 1 ? `Download .${recorded.ext.toUpperCase()}` : `Download original`}
              variant={speed === 1 ? "primary" : "secondary"}
              size="sm"
              isDisabled={exporting}
              icon={<Download className="size-4" aria-hidden />}
              onClick={onDownloadOriginal}
            />
            <Button
              label="Discard"
              variant="ghost"
              size="sm"
              isDisabled={exporting}
              icon={<Trash2 className="size-4 text-red-500" aria-hidden />}
              onClick={onDiscard}
              className="!text-red-600 dark:!text-red-400"
            />
          </HStack>
        </HStack>

        <div className="overflow-hidden rounded-2xl border border-border bg-black">
          <video
            ref={videoRef}
            src={recorded.url}
            onClick={togglePlay}
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            className="max-h-[620px] w-full cursor-pointer bg-black"
          />

          {/* Custom Liquid Glass timeline & playback controls */}
          <div className="flex flex-col gap-2.5 border-t border-white/10 bg-[#0b1120]/95 px-4 py-3 text-white">
            {/* Scrubber bar */}
            <div className="flex items-center gap-3">
              <span className="w-11 shrink-0 font-mono text-[12px] text-white/80">
                {formatClock(currentTime)}
              </span>
              <div className="relative flex flex-1 items-center">
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2b63f0] to-[#38bdf8] transition-[width] duration-75"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  aria-label="Video timeline"
                  min={0}
                  max={duration || 0}
                  step={0.05}
                  value={Math.min(currentTime, duration || 0)}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#2b63f0] shadow-md"
                  style={{ left: `${progressPct}%` }}
                />
              </div>
              <span className="w-11 shrink-0 text-right font-mono text-[12px] text-white/60">
                {formatClock(duration)}
              </span>
            </div>

            {/* Playback & Speed controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "Pause preview" : "Play preview"}
                  className="grid size-8 place-items-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
                >
                  {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-0.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => seek(currentTime - 5)}
                  aria-label="Back 5 seconds"
                  title="Back 5s"
                  className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seek(currentTime + 5)}
                  aria-label="Forward 5 seconds"
                  title="Forward 5s"
                  className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <RotateCw className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? "Unmute preview" : "Mute preview"}
                  className="grid size-8 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="mr-1 text-[12px] text-white/60">Speed</span>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`rounded-full px-2.5 py-1 text-[12px] font-semibold transition-all ${
                      speed === s
                        ? "bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </VStack>
    </Card>
  );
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
                {rec.status === "idle"
                  ? "Stage preview"
                  : rec.status === "ready"
                    ? "Preview ready — press Start Recording"
                    : "Live recording"}
              </h2>
              {rec.status === "ready" && (
                <Badge label="READY · Not recording" variant="blue" />
              )}
              {(rec.status === "recording" || rec.status === "paused") && (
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
                    <MonitorUp className="size-7 text-blue-500 dark:text-blue-400" aria-hidden />
                  </span>
                  <div className="max-w-sm">
                    <div className="text-[16px] font-semibold text-white">
                      Screen + Camera in one video
                    </div>
                    <p className="mt-1 text-[13px] text-white/70">
                      Click <strong>Share Screen & Preview</strong> to pick a tab, window, or full screen and check your camera corner before pressing <strong>Start Recording</strong>. Recording keeps running even if you browse elsewhere in UniVerse.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {rec.error && <Banner status="error" title="Recording error" description={rec.error} />}

            <HStack gap={2} wrap="wrap">
              {rec.status === "idle" ? (
                <Button
                  label="Share Screen & Preview"
                  variant="primary"
                  icon={<MonitorUp className="size-4" aria-hidden />}
                  onClick={() => void rec.preparePreview()}
                />
              ) : rec.status === "ready" ? (
                <>
                  <Button
                    label="Start Recording"
                    variant="primary"
                    icon={<Video className="size-4" aria-hidden />}
                    onClick={rec.startRecording}
                  />
                  <Button
                    label="Stop Sharing"
                    variant="secondary"
                    icon={<Square className="size-4" aria-hidden />}
                    onClick={rec.cancelPreview}
                  />
                </>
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
            <h2 className="text-[17px] font-semibold text-primary">Layout, format & audio</h2>

            <VStack gap={2}>
              <Text type="supporting" color="secondary">
                Recording format
              </Text>
              <div className="grid grid-cols-2 gap-2">
                {RECORD_FORMAT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    disabled={rec.status === "recording" || rec.status === "paused"}
                    onClick={() => rec.setFormat(f.id)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors disabled:opacity-50 ${
                      rec.format === f.id
                        ? "border-accent-bg bg-accent-bg/12 text-accent"
                        : "border-border/80 tool-glass text-primary hover:border-accent/50"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </VStack>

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
                  disabled={rec.status === "recording" || rec.status === "paused"}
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
        <RecordedPreviewCard
          recorded={rec.recorded}
          format={rec.format}
          onDownloadOriginal={rec.downloadRecording}
          onDiscard={rec.discardRecording}
        />
      )}
    </VStack>
  );
}
