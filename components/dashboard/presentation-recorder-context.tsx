"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CheckCircle2, Download, ExternalLink, Pause, Play, Square, X } from "lucide-react";

export type Corner = "bottom-right" | "bottom-left" | "top-right" | "top-left";
export type CamShape = "circle" | "rounded";
export type CamSize = "sm" | "md" | "lg";
export type RecordFormat = "auto" | "webm-vp9" | "webm-vp8" | "mp4" | "mov" | "mkv";

export const RECORD_FORMAT_OPTIONS: { id: RecordFormat; label: string; ext: string; mime: string[] }[] = [
  { id: "auto", label: "Auto (Best)", ext: "webm", mime: ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"] },
  { id: "webm-vp9", label: "WebM (VP9)", ext: "webm", mime: ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp9", "video/webm"] },
  { id: "webm-vp8", label: "WebM (VP8)", ext: "webm", mime: ["video/webm;codecs=vp8,opus", "video/webm;codecs=vp8", "video/webm"] },
  { id: "mp4", label: "MP4 (H.264)", ext: "mp4", mime: ["video/mp4;codecs=avc1,mp4a.40.2", "video/mp4"] },
  { id: "mov", label: "MOV (QuickTime)", ext: "mov", mime: ["video/quicktime", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4"] },
  { id: "mkv", label: "MKV (Matroska)", ext: "mkv", mime: ["video/x-matroska;codecs=avc1,opus", "video/x-matroska", "video/webm;codecs=vp9,opus", "video/webm"] },
];

export function pickSupportedMime(format: RecordFormat): string {
  if (typeof MediaRecorder === "undefined") return "";
  const entry = RECORD_FORMAT_OPTIONS.find((o) => o.id === format) ?? RECORD_FORMAT_OPTIONS[0];
  return (
    entry.mime.find((m) => MediaRecorder.isTypeSupported(m)) ??
    RECORD_FORMAT_OPTIONS[0].mime.find((m) => MediaRecorder.isTypeSupported(m)) ??
    ""
  );
}

export function extForFormat(format: RecordFormat, mime: string): string {
  if (format !== "auto") {
    return RECORD_FORMAT_OPTIONS.find((o) => o.id === format)?.ext ?? "webm";
  }
  if (mime.includes("quicktime")) return "mov";
  if (mime.includes("matroska")) return "mkv";
  if (mime.includes("mp4")) return "mp4";
  return "webm";
}

export type RecordedClip = {
  url: string;
  size: number;
  mime: string;
  ext: string;
  duration: number;
};

type RecorderCtx = {
  corner: Corner;
  setCorner: (c: Corner) => void;
  shape: CamShape;
  setShape: (s: CamShape) => void;
  camSize: CamSize;
  setCamSize: (s: CamSize) => void;
  mirrorCam: boolean;
  setMirrorCam: (v: boolean) => void;
  includeCam: boolean;
  setIncludeCam: (v: boolean) => void;
  includeMic: boolean;
  setIncludeMic: (v: boolean) => void;
  format: RecordFormat;
  setFormat: (f: RecordFormat) => void;
  status: "idle" | "ready" | "recording" | "paused";
  elapsed: number;
  error: string | null;
  recorded: RecordedClip | null;
  notice: string | null;
  clearNotice: () => void;
  preparePreview: () => Promise<void>;
  startRecording: () => void;
  cancelPreview: () => void;
  togglePause: () => void;
  stopRecording: () => void;
  discardRecording: () => void;
  downloadRecording: () => void;
  attachPreviewCanvas: (el: HTMLCanvasElement | null) => void;
};

const SIZE_RATIO: Record<CamSize, number> = {
  sm: 0.16,
  md: 0.21,
  lg: 0.27,
};

export function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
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

const PresentationRecorderContext = createContext<RecorderCtx | null>(null);

export function PresentationRecorderProvider({ children }: { children: ReactNode }) {
  const [corner, setCorner] = useState<Corner>("bottom-right");
  const [shape, setShape] = useState<CamShape>("rounded");
  const [camSize, setCamSize] = useState<CamSize>("md");
  const [mirrorCam, setMirrorCam] = useState(true);
  const [includeCam, setIncludeCam] = useState(true);
  const [includeMic, setIncludeMic] = useState(true);
  const [format, setFormat] = useState<RecordFormat>("auto");

  const [status, setStatus] = useState<"idle" | "ready" | "recording" | "paused">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recorded, setRecorded] = useState<RecordedClip | null>(null);
  const [finishedBanner, setFinishedBanner] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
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
  const elapsedRef = useRef(0);

  const settingsRef = useRef({ corner, shape, camSize, mirrorCam, includeCam });
  useEffect(() => {
    settingsRef.current = { corner, shape, camSize, mirrorCam, includeCam };
  }, [corner, shape, camSize, mirrorCam, includeCam]);

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  useEffect(() => {
    return () => {
      if (recorded?.url) URL.revokeObjectURL(recorded.url);
    };
  }, [recorded?.url]);

  useEffect(() => {
    if (status !== "recording") return;
    const id = window.setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const cleanupStreams = useCallback(() => {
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
  }, []);

  useEffect(() => cleanupStreams, [cleanupStreams]);

  const drawLoop = useCallback(function drawLoop() {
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

        // Mirror composite frame onto the visible tool preview canvas if mounted
        const preview = previewCanvasRef.current;
        if (preview) {
          if (preview.width !== w || preview.height !== h) {
            preview.width = w;
            preview.height = h;
          }
          const pctx = preview.getContext("2d");
          if (pctx) pctx.drawImage(canvas, 0, 0);
        }
      }
    }
    rafRef.current = requestAnimationFrame(drawLoop);
  }, []);

  const attachPreviewCanvas = useCallback((el: HTMLCanvasElement | null) => {
    previewCanvasRef.current = el;
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const preparePreview = useCallback(async () => {
    setError(null);
    setNotice(null);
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
      if (!canvasRef.current) canvasRef.current = document.createElement("canvas");
      const canvas = canvasRef.current;
      canvas.width = Math.min(1920, settings.width || 1280);
      canvas.height = Math.min(1080, settings.height || 720);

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
          setNotice("Camera unavailable — previewing screen only.");
        }
      }

      let micStream: MediaStream | null = null;
      if (includeMic) {
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micStreamRef.current = micStream;
        } catch {
          setNotice("Microphone unavailable — recording will have no mic audio.");
        }
      }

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

      rafRef.current = requestAnimationFrame(drawLoop);

      sTrack.onended = () => {
        const rec = recorderRef.current;
        if (rec && rec.state !== "inactive") {
          rec.stop();
        } else {
          cleanupStreams();
          setStatus("idle");
        }
      };

      setElapsed(0);
      elapsedRef.current = 0;
      setFinishedBanner(false);
      setStatus("ready");
    } catch (err) {
      cleanupStreams();
      setStatus("idle");
      const msg = err instanceof Error ? err.message : "Could not start screen preview.";
      if (!/cancel|abort|denied/i.test(msg)) setError(msg);
    }
  }, [cleanupStreams, drawLoop, includeCam, includeMic]);

  const startRecording = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const compositeStream = canvas.captureStream(30);
      for (const t of audioTracksRef.current) compositeStream.addTrack(t);

      const mimeType = pickSupportedMime(format);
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
        const ext = extForFormat(format, mime);
        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        const dur = elapsedRef.current;
        setRecorded((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return { url, size: blob.size, mime, ext, duration: dur };
        });
        recorderRef.current = null;
        cleanupStreams();
        setStatus("idle");
        setFinishedBanner(true);
        setNotice("Presentation recording ready for preview and download.");
      };

      recorderRef.current = recorder;
      recorder.start(1000);
      setElapsed(0);
      elapsedRef.current = 0;
      setFinishedBanner(false);
      setRecorded((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return null;
      });
      setStatus("recording");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start recording.");
    }
  }, [cleanupStreams, format]);

  const cancelPreview = useCallback(() => {
    cleanupStreams();
    recorderRef.current = null;
    audioTracksRef.current = [];
    setStatus("idle");
  }, [cleanupStreams]);

  const togglePause = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === "recording") {
      rec.pause();
      setStatus("paused");
    } else if (rec.state === "paused") {
      rec.resume();
      setStatus("recording");
    }
  }, []);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
  }, []);

  const discardRecording = useCallback(() => {
    setRecorded((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    setFinishedBanner(false);
    setElapsed(0);
    elapsedRef.current = 0;
  }, []);

  const downloadRecording = useCallback(() => {
    if (!recorded) return;
    const a = document.createElement("a");
    a.href = recorded.url;
    a.download = `presentation-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${recorded.ext}`;
    a.click();
  }, [recorded]);

  return (
    <PresentationRecorderContext.Provider
      value={{
        corner,
        setCorner,
        shape,
        setShape,
        camSize,
        setCamSize,
        mirrorCam,
        setMirrorCam,
        includeCam,
        setIncludeCam,
        includeMic,
        setIncludeMic,
        format,
        setFormat,
        status,
        elapsed,
        error,
        recorded,
        notice,
        clearNotice,
        preparePreview,
        startRecording,
        cancelPreview,
        togglePause,
        stopRecording,
        discardRecording,
        downloadRecording,
        attachPreviewCanvas,
      }}
    >
      {children}
      {(status === "recording" || status === "paused") && (
        <Suspense fallback={null}>
          <FloatingRecorderBar
            status={status}
            elapsed={elapsed}
            togglePause={togglePause}
            stopRecording={stopRecording}
          />
        </Suspense>
      )}
      {finishedBanner && recorded && status === "idle" && (
        <Suspense fallback={null}>
          <RecordingFinishedPopup
            recorded={recorded}
            onDownload={downloadRecording}
            onClose={() => setFinishedBanner(false)}
          />
        </Suspense>
      )}
    </PresentationRecorderContext.Provider>
  );
}

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function RecordingFinishedPopup({
  recorded,
  onDownload,
  onClose,
}: {
  recorded: RecordedClip;
  onDownload: () => void;
  onClose: () => void;
}) {
  const pathname = usePathname();
  if (pathname === "/tools/presentation-recorder") return null;

  return (
    <div
      role="dialog"
      aria-label="Recording saved"
      className="glass-popover fixed right-4 bottom-4 z-[95] w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/40 bg-surface/95 p-4 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.45)] backdrop-blur-xl dark:border-white/15"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <CheckCircle2 className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[14px] font-semibold text-primary">Recording saved!</div>
              <div className="mt-0.5 text-[12px] text-secondary">
                {formatDuration(recorded.duration)} · {formatSize(recorded.size)} · .{recorded.ext.toUpperCase()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss"
              className="grid size-7 place-items-center rounded-full text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <NextLink
              href="/tools/presentation-recorder"
              onClick={onClose}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_4px_12px_-4px_rgba(29,78,216,0.45)] transition-all hover:brightness-110"
            >
              <ExternalLink className="size-3.5" aria-hidden />
              Open Recorder
            </NextLink>
            <button
              type="button"
              onClick={onDownload}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-white/60 px-3 py-2 text-[12.5px] font-medium text-primary transition-colors hover:bg-wash dark:bg-white/[0.08]"
            >
              <Download className="size-3.5" aria-hidden />
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FloatingRecorderBar({
  status,
  elapsed,
  togglePause,
  stopRecording,
}: {
  status: "recording" | "paused";
  elapsed: number;
  togglePause: () => void;
  stopRecording: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  if (pathname === "/tools/presentation-recorder") return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="glass-popover fixed right-4 bottom-4 z-[90] flex items-center gap-2.5 rounded-full border border-border px-3.5 py-2 shadow-xl backdrop-blur-xl"
    >
      <span
        className={`size-2.5 rounded-full ${
          status === "paused" ? "bg-amber-400" : "animate-pulse bg-red-500"
        }`}
        aria-hidden
      />
      <span className="font-mono text-[13px] font-semibold text-primary">
        {status === "paused" ? "PAUSED" : "REC"} · {formatDuration(elapsed)}
      </span>
      <button
        type="button"
        onClick={togglePause}
        aria-label={status === "paused" ? "Resume recording" : "Pause recording"}
        className="grid size-7 place-items-center rounded-full text-primary transition-colors hover:bg-wash"
      >
        {status === "paused" ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
      </button>
      <button
        type="button"
        onClick={() => {
          stopRecording();
          router.push("/tools/presentation-recorder");
        }}
        aria-label="Stop recording and view preview"
        className="grid size-7 place-items-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600"
      >
        <Square className="size-3 fill-current" />
      </button>
      <button
        type="button"
        onClick={() => router.push("/tools/presentation-recorder")}
        aria-label="Open Presentation Recorder"
        title="Open Presentation Recorder"
        className="grid size-7 place-items-center rounded-full text-accent transition-colors hover:bg-accent-bg/12"
      >
        <ExternalLink className="size-3.5" />
      </button>
    </div>
  );
}

export function usePresentationRecorder() {
  const ctx = useContext(PresentationRecorderContext);
  if (!ctx) {
    throw new Error("usePresentationRecorder must be used inside PresentationRecorderProvider");
  }
  return ctx;
}
