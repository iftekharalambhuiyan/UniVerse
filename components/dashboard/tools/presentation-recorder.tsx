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

type Corner = "bottom-right" | "bottom-left" | "top-right" | "top-left";
type CamShape = "circle" | "rounded";
type CamSize = "sm" | "md" | "lg";

// Containers the browser's own recorder can write; only the ones this browser supports are offered
const FORMATS = [
  { id: "webm-vp9", label: "WebM · VP9", mime: "video/webm;codecs=vp9,opus", ext: "webm" },
  { id: "webm-vp8", label: "WebM · VP8", mime: "video/webm;codecs=vp8,opus", ext: "webm" },
  { id: "mp4", label: "MP4 · H.264", mime: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4" },
  { id: "mkv", label: "MKV · H.264", mime: "video/x-matroska;codecs=avc1", ext: "mkv" },
] as const;
type FormatId = (typeof FORMATS)[number]["id"];

// MediaRecorder only exists in the browser; a joined string is a stable snapshot ("" on the server)
const supportedIds = () =>
  typeof MediaRecorder === "undefined" ? "" : FORMATS.filter((f) => MediaRecorder.isTypeSupported(f.mime)).map((f) => f.id).join(",");
const noSubscribe = () => () => {};

const SIZE_RATIO: Record<CamSize, number> = {
  sm: 0.16,
  md: 0.21,
  lg: 0.27,
};

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function PresentationRecorderTool() {
  const showToast = useToast();
  const [corner, setCorner] = useState<Corner>("bottom-right");
  const [shape, setShape] = useState<CamShape>("rounded");
  const [camSize, setCamSize] = useState<CamSize>("md");
  const [mirrorCam, setMirrorCam] = useState(true);
  const [includeCam, setIncludeCam] = useState(true);
  const [includeMic, setIncludeMic] = useState(true);

  const [status, setStatus] = useState<"idle" | "ready" | "recording" | "paused">("idle");
  const supported = useSyncExternalStore(noSubscribe, supportedIds, () => "");
  const formats = FORMATS.filter((f) => supported.split(",").includes(f.id));
  const [picked, setPicked] = useState<FormatId | null>(null);
  const formatId = (picked && formats.some((f) => f.id === picked) ? picked : formats[0]?.id) ?? "webm-vp9";
  const setFormatId = setPicked;
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recorded, setRecorded] = useState<{ url: string; blob: Blob; size: number; mime: string; ext: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenVideoRef = useRef<HTMLVideoElement | null>(null);
  const camVideoRef = useRef<HTMLVideoElement | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTracksRef = useRef<MediaStreamTrack[]>([]);
  const previewRef = useRef<HTMLVideoElement | null>(null);

  const settingsRef = useRef({ corner, shape, camSize, mirrorCam, includeCam });
  useEffect(() => {
    settingsRef.current = { corner, shape, camSize, mirrorCam, includeCam };
  }, [corner, shape, camSize, mirrorCam, includeCam]);

  // Revoke recorded URL on replace/unmount
  useEffect(() => {
    return () => {
      if (recorded?.url) URL.revokeObjectURL(recorded.url);
    };
  }, [recorded?.url]);

  // Recording elapsed timer
  useEffect(() => {
    if (status !== "recording") return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const cleanupStreams = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    for (const s of [screenStreamRef.current, camStreamRef.current, micStreamRef.current]) {
      s?.getTracks().forEach((t) => t.stop());
    }
    screenStreamRef.current = null;
    camStreamRef.current = null;
    micStreamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => cleanupStreams, []);

  const drawLoop = () => {
    const canvas = canvasRef.current;
    const screenVideo = screenVideoRef.current;
    const camVideo = camVideoRef.current;
    if (canvas && screenVideo) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const w = canvas.width;
        const h = canvas.height;
        ctx.fillStyle = "#0b1120";
        ctx.fillRect(0, 0, w, h);

        if (screenVideo.readyState >= 2) {
          const svw = screenVideo.videoWidth || w;
          const svh = screenVideo.videoHeight || h;
          const scale = Math.min(w / svw, h / svh);
          const dw = svw * scale;
          const dh = svh * scale;
          ctx.drawImage(screenVideo, (w - dw) / 2, (h - dh) / 2, dw, dh);
        }

        const cfg = settingsRef.current;
        if (cfg.includeCam && camVideo && camVideo.readyState >= 2) {
          const pad = Math.round(Math.min(w, h) * 0.032);
          const ratio = SIZE_RATIO[cfg.camSize];
          const isCircle = cfg.shape === "circle";
          const camW = Math.round(w * ratio);
          const camH = isCircle ? camW : Math.round(camW * (9 / 16));

          const x = cfg.corner.includes("right") ? w - camW - pad : pad;
          const y = cfg.corner.includes("bottom") ? h - camH - pad : pad;

          ctx.save();
          ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          if (isCircle) {
            ctx.beginPath();
            ctx.arc(x + camW / 2, y + camH / 2, camW / 2, 0, Math.PI * 2);
            ctx.closePath();
          } else {
            drawRoundedRect(ctx, x, y, camW, camH, Math.round(camW * 0.08));
          }
          ctx.fillStyle = "#0f172a";
          ctx.fill();
          ctx.restore();

          ctx.save();
          if (isCircle) {
            ctx.beginPath();
            ctx.arc(x + camW / 2, y + camH / 2, camW / 2, 0, Math.PI * 2);
            ctx.closePath();
          } else {
            drawRoundedRect(ctx, x, y, camW, camH, Math.round(camW * 0.08));
          }
          ctx.clip();

          // Center-crop camera into the PiP frame
          const cvw = camVideo.videoWidth || 16;
          const cvh = camVideo.videoHeight || 9;
          const cScale = Math.max(camW / cvw, camH / cvh);
          const cdw = cvw * cScale;
          const cdh = cvh * cScale;
          const cx = x + (camW - cdw) / 2;
          const cy = y + (camH - cdh) / 2;

          if (cfg.mirrorCam) {
            ctx.translate(x + camW / 2, y + camH / 2);
            ctx.scale(-1, 1);
            ctx.drawImage(camVideo, -cdw / 2, -cdh / 2, cdw, cdh);
          } else {
            ctx.drawImage(camVideo, cx, cy, cdw, cdh);
          }
          ctx.restore();

          // Crisp white/blue rim around webcam PiP
          ctx.save();
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
          if (isCircle) {
            ctx.beginPath();
            ctx.arc(x + camW / 2, y + camH / 2, camW / 2, 0, Math.PI * 2);
            ctx.closePath();
          } else {
            drawRoundedRect(ctx, x, y, camW, camH, Math.round(camW * 0.08));
          }
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    rafRef.current = requestAnimationFrame(drawLoop);
  };

  // Step 1: ask for screen, camera and mic and show the stage. Nothing is recorded yet.
  const prepare = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError("Screen recording is not supported in this browser. Try Chrome, Edge, or Firefox.");
      return;
    }
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30, max: 30 } },
        audio: true,
      });
      screenStreamRef.current = screenStream;

      const sTrack = screenStream.getVideoTracks()[0];
      const settings = sTrack.getSettings();
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.min(1920, settings.width || 1280);
        canvas.height = Math.min(1080, settings.height || 720);
      }

      if (!screenVideoRef.current) screenVideoRef.current = document.createElement("video");
      screenVideoRef.current.srcObject = screenStream;
      screenVideoRef.current.muted = true;
      await screenVideoRef.current.play();

      if (includeCam) {
        try {
          const camStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" },
            audio: false,
          });
          camStreamRef.current = camStream;
          if (!camVideoRef.current) camVideoRef.current = document.createElement("video");
          camVideoRef.current.srcObject = camStream;
          camVideoRef.current.muted = true;
          await camVideoRef.current.play();
        } catch {
          showToast({ body: "Camera unavailable — recording screen only." });
        }
      }

      let micStream: MediaStream | null = null;
      if (includeMic) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = micStream;
        } catch {
          showToast({ body: "Microphone unavailable — recording without mic audio." });
        }
      }

      // Mix screen audio + mic audio via Web Audio if both exist
      const audioTracks: MediaStreamTrack[] = [];
      const hasScreenAudio = screenStream.getAudioTracks().length > 0;
      const hasMicAudio = Boolean(micStream?.getAudioTracks().length);
      if (hasScreenAudio && hasMicAudio && micStream) {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const dest = ctx.createMediaStreamDestination();
        ctx.createMediaStreamSource(new MediaStream(screenStream.getAudioTracks())).connect(dest);
        ctx.createMediaStreamSource(new MediaStream(micStream.getAudioTracks())).connect(dest);
        audioTracks.push(...dest.stream.getAudioTracks());
      } else if (hasMicAudio && micStream) {
        audioTracks.push(...micStream.getAudioTracks());
      } else if (hasScreenAudio) {
        audioTracks.push(...screenStream.getAudioTracks());
      }
      audioTracksRef.current = audioTracks;

      // The browser's own "Stop sharing" button ends the recording, or cancels setup if it hasn't started
      sTrack.onended = () => {
        const rec = recorderRef.current;
        if (rec && rec.state !== "inactive") rec.stop();
        else {
          cleanupStreams();
          setStatus("idle");
        }
      };

      recorderRef.current = null;
      rafRef.current = requestAnimationFrame(drawLoop);
      setElapsed(0);
      setStatus("ready");
    } catch (err) {
      cleanupStreams();
      setStatus("idle");
      const msg = err instanceof Error ? err.message : "Could not start presentation recording.";
      if (!/cancel|abort|denied/i.test(msg)) setError(msg);
    }
  };

  // Step 2: only when the user presses Start does the recorder begin
  const beginRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas || !screenStreamRef.current) return;
    try {
      const compositeStream = canvas.captureStream(30);
      for (const t of audioTracksRef.current) compositeStream.addTrack(t);

      const fmt = formats.find((x) => x.id === formatId);
      const mimeType = fmt?.mime ?? "";
      const recorder = new MediaRecorder(
        compositeStream,
        mimeType ? { mimeType, videoBitsPerSecond: 3_500_000 } : undefined,
      );
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || mimeType || "video/webm";
        const ext = mime.includes("matroska") ? "mkv" : mime.includes("mp4") ? "mp4" : "webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        setRecorded((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { url, blob, size: blob.size, mime, ext };
        });
        cleanupStreams();
        setStatus("idle");
        showToast({ body: "Presentation recording ready for preview and download." });
      };
      recorderRef.current = recorder;
      recorder.start(1000);
      setElapsed(0);
      setRecorded((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return null;
      });
      setStatus("recording");
    } catch (err) {
      cleanupStreams();
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Could not start presentation recording.");
    }
  };

  const cancelSetup = () => {
    cleanupStreams();
    setStatus("idle");
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === "recording") {
      rec.pause();
      setStatus("paused");
    } else if (rec.state === "paused") {
      rec.resume();
      setStatus("recording");
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  };

  const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const save = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = `presentation-${stamp()}.${name}`;
    a.click();
  };

  const downloadRecording = () => recorded && save(recorded.url, recorded.ext);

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
              <canvas
                ref={canvasRef}
                width={1280}
                height={720}
                className={`h-full w-full object-contain ${status === "idle" ? "opacity-0" : "opacity-100"}`}
              />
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
                    onClick={beginRecording}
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
                  label={`${formatDuration(elapsed)} · ${formatBytes(recorded.size)}`}
                  variant="blue"
                />
              </HStack>
            </HStack>
            <HStack gap={2} wrap="wrap">
              <Button
                label={`Video .${recorded.ext.toUpperCase()}`}
                variant="primary"
                size="sm"
                icon={<Download className="size-4" aria-hidden />}
                onClick={downloadRecording}
              />
              <Button label="Audio .WAV" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => void downloadAudio()} />
              <Button label="Frame .PNG" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => downloadFrame("image/png")} />
              <Button label="Frame .JPG" variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={() => downloadFrame("image/jpeg")} />
            </HStack>
            <Text type="supporting" color="secondary">
              Frame saves the picture the player is paused on. Pause the preview where you want it first.
            </Text>
            <video
              ref={previewRef}
              src={recorded.url}
              controls
              className="max-h-[620px] w-full rounded-xl border border-border bg-black"
            />
          </VStack>
        </Card>
      )}
    </VStack>
  );
}
