"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { encodeWav } from "@/components/dashboard/tools/audio-wav";
import { RecordingPlayer } from "@/components/dashboard/tools/recording-player";
import {
  FORMATS,
  beginRecording,
  cancelSetup,
  getCanvas,
  getState,
  prepare,
  stopRecording,
  togglePause,
  updateSettings,
  useRecorder,
  type CamShape,
  type CamSize,
  type Corner,
  type FormatId,
} from "@/components/dashboard/tools/presentation-store";

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// MediaRecorder only exists in the browser; a joined string is a stable snapshot ("" on the server)
const supportedIds = () =>
  typeof MediaRecorder === "undefined" ? "" : FORMATS.filter((f) => MediaRecorder.isTypeSupported(f.mime)).map((f) => f.id).join(",");
const noSubscribe = () => () => {};

export function PresentationRecorderTool() {
  const showToast = useToast();
  const { status, elapsed, error, recorded, settings } = useRecorder();
  const { corner, shape, camSize, mirrorCam, includeCam, includeMic } = settings;
  const setCorner = (v: Corner) => updateSettings({ corner: v });
  const setShape = (v: CamShape) => updateSettings({ shape: v });
  const setCamSize = (v: CamSize) => updateSettings({ camSize: v });
  const setMirrorCam = (v: boolean) => updateSettings({ mirrorCam: v });
  const setIncludeCam = (v: boolean) => updateSettings({ includeCam: v });
  const setIncludeMic = (v: boolean) => updateSettings({ includeMic: v });
  const setFormatId = (v: FormatId) => updateSettings({ formatId: v });

  const supported = useSyncExternalStore(noSubscribe, supportedIds, () => "");
  const formats = FORMATS.filter((f) => supported.split(",").includes(f.id));
  const formatId = (settings.formatId && formats.some((f) => f.id === settings.formatId) ? settings.formatId : formats[0]?.id) ?? "webm-vp9";

  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewRef = useRef<HTMLVideoElement | null>(null);

  // The recording itself lives in presentation-store, so it keeps going if this page unmounts.
  // This page only shows the shared canvas, and drops a not-yet-started setup when you leave.
  useEffect(() => {
    const host = stageRef.current;
    const cv = getCanvas();
    cv.className = "h-full w-full object-contain";
    host?.appendChild(cv);
    return () => {
      if (cv.parentNode === host) host?.removeChild(cv);
      if (getState().status === "ready") cancelSetup();
    };
  }, []);
  useEffect(() => {
    getCanvas().style.opacity = status === "idle" ? "0" : "1";
  }, [status]);

  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const save = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `presentation-${stamp()}.${name}`;
    a.click();
  };

  const [speed, setSpeed] = useState(1);
  const [fastPct, setFastPct] = useState<number | null>(null);

  // Faster download: plays the recording at 1.5x/2x and records that playback again, so it takes length / speed to finish.
  // shortcut: re-encodes in real time (quality = one extra generation), and Chromium-only (video.captureStream); use ffmpeg.wasm if that matters
  const downloadRecording = async () => {
    if (!recorded) return;
    if (speed === 1) return save(recorded.url, recorded.ext);
    const v = document.createElement("video");
    v.src = recorded.url;
    v.muted = false;
    v.playbackRate = speed;
    v.preservesPitch = true;
    const ctx = new AudioContext();
    try {
      await new Promise<void>((ok, bad) => {
        v.onloadeddata = () => ok();
        v.onerror = () => bad(new Error("load"));
      });
      const cap = (v as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.();
      if (!cap) throw new Error("unsupported");
      const dest = ctx.createMediaStreamDestination();
      ctx.createMediaElementSource(v).connect(dest); // audio goes to the recorder only, not the speakers
      const out = new MediaStream([...cap.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(out, { mimeType: recorded.mime, videoBitsPerSecond: 3_500_000 });
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      const done = new Promise<void>((ok) => (rec.onstop = () => ok()));
      setFastPct(0);
      const total = recorded.seconds || 1;
      const tick = setInterval(() => setFastPct(Math.min(99, Math.round((v.currentTime / total) * 100))), 250);
      v.onended = () => rec.stop();
      rec.start(1000);
      await v.play();
      await done;
      clearInterval(tick);
      const url = URL.createObjectURL(new Blob(parts, { type: recorded.mime }));
      save(url, recorded.ext);
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      showToast({ body: "Couldn't make the faster video in this browser. Download at 1x instead." });
    } finally {
      setFastPct(null);
      v.pause();
      void ctx.close().catch(() => {});
    }
  };

  // shortcut: decodes the whole recording in memory, fine for talks, slow for hour-long files
  const downloadAudio = async () => {
    if (!recorded) return;
    const ctx = new AudioContext();
    try {
      const buf = await ctx.decodeAudioData(await recorded.blob.arrayBuffer());
      const url = URL.createObjectURL(encodeWav(buf));
      save(url, "wav");
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      showToast({ body: "This recording has no audio to export." });
    } finally {
      void ctx.close().catch(() => {});
    }
  };

  // The frame the preview player is paused on
  const downloadFrame = (type: "image/png" | "image/jpeg") => {
    const v = previewRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (!b) return;
        const url = URL.createObjectURL(b);
        save(url, type === "image/png" ? "png" : "jpg");
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      },
      type,
      0.92,
    );
  };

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
                {status === "idle" ? "Stage preview" : status === "ready" ? "Ready to record" : "Live recording"}
              </h2>
              {status !== "idle" && (
                <Badge
                  label={status === "ready" ? "READY" : `${status === "paused" ? "PAUSED" : "REC"} · ${formatDuration(elapsed)}`}
                  variant={status === "recording" ? "red" : "blue"}
                />
              )}
            </HStack>

            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-[#0b1120]">
              <div ref={stageRef} className="h-full w-full" />
              {status === "idle" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
                  <span className="grid size-14 place-items-center rounded-2xl bg-white/10">
                    <MonitorUp className="size-7 text-sky-400" aria-hidden />
                  </span>
                  <div className="max-w-sm">
                    <div className="text-[16px] font-semibold text-white">
                      Screen + Camera in one video
                    </div>
                    <p className="mt-1 text-[13px] text-white/70">
                      Click <strong>Share screen</strong> to pick a tab, window, or full screen. You get a preview first, and recording only begins when you press <strong>Start recording</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {error && <Banner status="error" title="Recording error" description={error} />}

            <HStack gap={2} wrap="wrap">
              {status === "idle" ? (
                <Button
                  label="Share screen"
                  variant="primary"
                  icon={<MonitorUp className="size-4" aria-hidden />}
                  onClick={() => void prepare()}
                />
              ) : status === "ready" ? (
                <>
                  <Button
                    label="Start recording"
                    variant="primary"
                    icon={<Video className="size-4" aria-hidden />}
                    onClick={() => beginRecording(formats)}
                  />
                  <Button label="Cancel" variant="ghost" onClick={cancelSetup} />
                </>
              ) : (
                <>
                  <Button
                    label={status === "paused" ? "Resume" : "Pause"}
                    variant="secondary"
                    icon={status === "paused" ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
                    onClick={togglePause}
                  />
                  <Button
                    label="Stop & Preview"
                    variant="primary"
                    icon={<Square className="size-4" aria-hidden />}
                    onClick={stopRecording}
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
                    onClick={() => setCorner(c.id)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors ${
                      corner === c.id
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
                    onClick={() => setShape(s)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium capitalize transition-colors ${
                      shape === s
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
                    onClick={() => setCamSize(s.id)}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors ${
                      camSize === s.id
                        ? "border-accent-bg bg-accent-bg/12 text-accent"
                        : "border-border/80 tool-glass text-primary hover:border-accent/50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </VStack>

            {formats.length > 0 && (
              <VStack gap={2}>
                <Text type="supporting" color="secondary">
                  Recording format
                </Text>
                <div className="grid grid-cols-2 gap-2">
                  {formats.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      disabled={status === "recording" || status === "paused"}
                      onClick={() => setFormatId(x.id)}
                      className={`rounded-xl border px-3 py-2 text-[13px] font-medium transition-colors disabled:opacity-60 ${
                        formatId === x.id
                          ? "border-accent-bg bg-accent-bg/12 text-accent"
                          : "border-border/80 tool-glass text-primary hover:border-accent/50"
                      }`}
                    >
                      {x.label}
                    </button>
                  ))}
                </div>
              </VStack>
            )}

            <div className="flex flex-col gap-2.5 rounded-xl border border-border/80 p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span className="flex items-center gap-2">
                  {includeCam ? <Camera className="size-4 text-accent" aria-hidden /> : <CameraOff className="size-4 text-secondary" aria-hidden />}
                  Include camera overlay
                </span>
                <input
                  type="checkbox"
                  checked={includeCam}
                  onChange={(e) => setIncludeCam(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span className="flex items-center gap-2">
                  {includeMic ? <Mic className="size-4 text-accent" aria-hidden /> : <MicOff className="size-4 text-secondary" aria-hidden />}
                  Include microphone
                </span>
                <input
                  type="checkbox"
                  checked={includeMic}
                  disabled={status !== "idle"}
                  onChange={(e) => setIncludeMic(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-primary">
                <span>Mirror camera horizontally</span>
                <input
                  type="checkbox"
                  checked={mirrorCam}
                  onChange={(e) => setMirrorCam(e.target.checked)}
                  className="size-4 accent-accent-bg"
                />
              </label>
            </div>
          </VStack>
        </Card>
      </div>

      {recorded && (
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <h2 className="text-[17px] font-semibold text-primary">Recorded Presentation Preview</h2>
                <Badge
                  label={`${formatDuration(recorded.seconds)} · ${formatBytes(recorded.size)}`}
                  variant="blue"
                />
              </HStack>
            </HStack>
            <HStack gap={2} wrap="wrap">
              <Button
                label={fastPct === null ? `Video .${recorded.ext.toUpperCase()}${speed === 1 ? "" : ` · ${speed}x`}` : `Making ${speed}x video… ${fastPct}%`}
                variant="primary"
                size="sm"
                isDisabled={fastPct !== null}
                icon={<Download className="size-4" aria-hidden />}
                onClick={() => void downloadRecording()}
              />
              <Button label="Audio .WAV" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => void downloadAudio()} />
              <Button label="Frame .PNG" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => downloadFrame("image/png")} />
              <Button label="Frame .JPG" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => downloadFrame("image/jpeg")} />
            </HStack>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="supporting" color="secondary">Video download speed</Text>
              {[1, 1.5, 2].map((x) => (
                <Button
                  key={x}
                  label={`${x}x`}
                  size="sm"
                  variant={speed === x ? "primary" : "secondary"}
                  isDisabled={fastPct !== null}
                  onClick={() => setSpeed(x)}
                />
              ))}
              <Text type="supporting" color="secondary">
                {speed === 1 ? "Original length." : `Finishes in about ${formatDuration(Math.ceil(recorded.seconds / speed))} and the saved video is that long.`}
              </Text>
            </HStack>
            <Text type="supporting" color="secondary">
              Frame saves the picture the player is paused on. Pause the preview where you want it first.
            </Text>
            <RecordingPlayer src={recorded.url} seconds={recorded.seconds} onVideo={(v) => { previewRef.current = v; }} />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
