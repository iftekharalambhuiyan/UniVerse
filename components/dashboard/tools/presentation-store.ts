// The presentation recorder lives here, outside any React page, so a recording keeps running while you
// browse other pages of the app (client-side navigation never reloads this module). A full page reload still ends it.
import { useSyncExternalStore } from "react";

export type Corner = "bottom-right" | "bottom-left" | "top-right" | "top-left";
export type CamShape = "circle" | "rounded";
export type CamSize = "sm" | "md" | "lg";

// Containers the browser's own recorder can write; only the ones this browser supports are offered
export const FORMATS = [
  { id: "webm-vp9", label: "WebM · VP9", mime: "video/webm;codecs=vp9,opus", ext: "webm" },
  { id: "webm-vp8", label: "WebM · VP8", mime: "video/webm;codecs=vp8,opus", ext: "webm" },
  { id: "mp4", label: "MP4 · H.264", mime: "video/mp4;codecs=avc1,mp4a.40.2", ext: "mp4" },
  { id: "mkv", label: "MKV · H.264", mime: "video/x-matroska;codecs=avc1", ext: "mkv" },
] as const;
export type FormatId = (typeof FORMATS)[number]["id"];

export type Settings = {
  corner: Corner;
  shape: CamShape;
  camSize: CamSize;
  mirrorCam: boolean;
  includeCam: boolean;
  includeMic: boolean;
  formatId: FormatId | null;
};
export type Recorded = { url: string; blob: Blob; size: number; mime: string; ext: string; seconds: number };
export type RecState = {
  status: "idle" | "ready" | "recording" | "paused";
  elapsed: number;
  error: string | null;
  recorded: Recorded | null;
  settings: Settings;
};

const SIZE_RATIO: Record<CamSize, number> = { sm: 0.16, md: 0.21, lg: 0.27 };

let state: RecState = {
  status: "idle",
  elapsed: 0,
  error: null,
  recorded: null,
  settings: { corner: "bottom-right", shape: "rounded", camSize: "md", mirrorCam: true, includeCam: true, includeMic: true, formatId: null },
};
const listeners = new Set<() => void>();
const noticeListeners = new Set<(msg: string) => void>();
const set = (patch: Partial<RecState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const notify = (msg: string) => noticeListeners.forEach((l) => l(msg));

export const getState = () => state;
export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
/** Whoever is mounted for the whole signed-in session (the recording dock) shows these as toasts */
export const onNotice = (l: (msg: string) => void) => {
  noticeListeners.add(l);
  return () => void noticeListeners.delete(l);
};
export const useRecorder = () => useSyncExternalStore(subscribe, getState, getState);
export const updateSettings = (patch: Partial<Settings>) => set({ settings: { ...state.settings, ...patch } });

// Browser resources
let canvas: HTMLCanvasElement | null = null;
let screenVideo: HTMLVideoElement | null = null;
let camVideo: HTMLVideoElement | null = null;
let screenStream: MediaStream | null = null;
let camStream: MediaStream | null = null;
let micStream: MediaStream | null = null;
let recorder: MediaRecorder | null = null;
let chunks: Blob[] = [];
let raf: number | null = null;
let audioCtx: AudioContext | null = null;
let audioTracks: MediaStreamTrack[] = [];
let timer: number | null = null;

/** The stage canvas; the page mounts this element so the preview survives navigation */
export function getCanvas() {
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
  }
  return canvas;
}

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function drawLoop() {
  const cv = canvas;
  if (cv && screenVideo) {
    const ctx = cv.getContext("2d");
    if (ctx) {
      const w = cv.width;
      const h = cv.height;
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

      const cfg = state.settings;
      if (cfg.includeCam && camVideo && camVideo.readyState >= 2) {
        const pad = Math.round(Math.min(w, h) * 0.032);
        const isCircle = cfg.shape === "circle";
        const camW = Math.round(w * SIZE_RATIO[cfg.camSize]);
        const camH = isCircle ? camW : Math.round(camW * (9 / 16));
        const x = cfg.corner.includes("right") ? w - camW - pad : pad;
        const y = cfg.corner.includes("bottom") ? h - camH - pad : pad;
        const frame = () => {
          if (isCircle) {
            ctx.beginPath();
            ctx.arc(x + camW / 2, y + camH / 2, camW / 2, 0, Math.PI * 2);
            ctx.closePath();
          } else drawRoundedRect(ctx, x, y, camW, camH, Math.round(camW * 0.08));
        };

        ctx.save();
        ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        frame();
        ctx.fillStyle = "#0f172a";
        ctx.fill();
        ctx.restore();

        ctx.save();
        frame();
        ctx.clip();
        // Center-crop camera into the PiP frame
        const cvw = camVideo.videoWidth || 16;
        const cvh = camVideo.videoHeight || 9;
        const cScale = Math.max(camW / cvw, camH / cvh);
        const cdw = cvw * cScale;
        const cdh = cvh * cScale;
        if (cfg.mirrorCam) {
          ctx.translate(x + camW / 2, y + camH / 2);
          ctx.scale(-1, 1);
          ctx.drawImage(camVideo, -cdw / 2, -cdh / 2, cdw, cdh);
        } else {
          ctx.drawImage(camVideo, x + (camW - cdw) / 2, y + (camH - cdh) / 2, cdw, cdh);
        }
        ctx.restore();

        ctx.save();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        frame();
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  raf = requestAnimationFrame(drawLoop);
}

function cleanupStreams() {
  if (raf !== null) cancelAnimationFrame(raf);
  raf = null;
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  for (const s of [screenStream, camStream, micStream]) s?.getTracks().forEach((t) => t.stop());
  screenStream = camStream = micStream = null;
  if (audioCtx) void audioCtx.close().catch(() => {});
  audioCtx = null;
}

/** Step 1: ask for screen, camera and mic and show the stage. Nothing is recorded yet. */
export async function prepare() {
  set({ error: null });
  if (!navigator.mediaDevices?.getDisplayMedia) {
    set({ error: "Screen recording is not supported in this browser. Try Chrome, Edge, or Firefox." });
    return;
  }
  try {
    screenStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 30 } }, audio: true });
    const sTrack = screenStream.getVideoTracks()[0];
    const s = sTrack.getSettings();
    const cv = getCanvas();
    cv.width = Math.min(1920, s.width || 1280);
    cv.height = Math.min(1080, s.height || 720);

    screenVideo ??= document.createElement("video");
    screenVideo.srcObject = screenStream;
    screenVideo.muted = true;
    await screenVideo.play();

    if (state.settings.includeCam) {
      try {
        camStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: "user" },
          audio: false,
        });
        camVideo ??= document.createElement("video");
        camVideo.srcObject = camStream;
        camVideo.muted = true;
        await camVideo.play();
      } catch {
        notify("Camera unavailable — recording screen only.");
      }
    }

    if (state.settings.includeMic) {
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch {
        notify("Microphone unavailable — recording without mic audio.");
      }
    }

    // Mix screen audio + mic audio via Web Audio if both exist
    audioTracks = [];
    const hasScreenAudio = screenStream.getAudioTracks().length > 0;
    const hasMicAudio = Boolean(micStream?.getAudioTracks().length);
    if (hasScreenAudio && hasMicAudio && micStream) {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      audioCtx.createMediaStreamSource(new MediaStream(screenStream.getAudioTracks())).connect(dest);
      audioCtx.createMediaStreamSource(new MediaStream(micStream.getAudioTracks())).connect(dest);
      audioTracks.push(...dest.stream.getAudioTracks());
    } else if (hasMicAudio && micStream) {
      audioTracks.push(...micStream.getAudioTracks());
    } else if (hasScreenAudio) {
      audioTracks.push(...screenStream.getAudioTracks());
    }

    // The browser's own "Stop sharing" button ends the recording, or cancels setup if it hasn't started
    sTrack.onended = () => {
      if (recorder && recorder.state !== "inactive") recorder.stop();
      else {
        cleanupStreams();
        set({ status: "idle" });
      }
    };

    recorder = null;
    raf = requestAnimationFrame(drawLoop);
    set({ status: "ready", elapsed: 0 });
  } catch (err) {
    cleanupStreams();
    const msg = err instanceof Error ? err.message : "Could not start presentation recording.";
    set({ status: "idle", error: /cancel|abort|denied/i.test(msg) ? null : msg });
  }
}

/** Step 2: only when the user presses Start does the recorder begin */
export function beginRecording(supported: readonly (typeof FORMATS)[number][]) {
  if (!canvas || !screenStream) return;
  try {
    const stream = canvas.captureStream(30);
    for (const t of audioTracks) stream.addTrack(t);
    const fmt = supported.find((x) => x.id === state.settings.formatId) ?? supported[0];
    const mimeType = fmt?.mime ?? "";
    const rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 3_500_000 } : undefined);
    chunks = [];
    rec.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    rec.onstop = () => {
      const mime = rec.mimeType || mimeType || "video/webm";
      const ext = mime.includes("matroska") ? "mkv" : mime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mime });
      if (state.recorded) URL.revokeObjectURL(state.recorded.url);
      const seconds = state.elapsed;
      cleanupStreams();
      set({ status: "idle", recorded: { url: URL.createObjectURL(blob), blob, size: blob.size, mime, ext, seconds } });
      notify("Presentation recording ready. Open the Presentation Recorder to preview and download it.");
    };
    recorder = rec;
    rec.start(1000);
    if (state.recorded) URL.revokeObjectURL(state.recorded.url);
    set({ status: "recording", elapsed: 0, recorded: null });
    timer = window.setInterval(() => {
      if (state.status === "recording") set({ elapsed: state.elapsed + 1 });
    }, 1000);
  } catch (err) {
    cleanupStreams();
    set({ status: "idle", error: err instanceof Error ? err.message : "Could not start presentation recording." });
  }
}

export function cancelSetup() {
  cleanupStreams();
  set({ status: "idle" });
}

export function togglePause() {
  if (!recorder) return;
  if (recorder.state === "recording") {
    recorder.pause();
    set({ status: "paused" });
  } else if (recorder.state === "paused") {
    recorder.resume();
    set({ status: "recording" });
  }
}

export function stopRecording() {
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

/** Sign-out / session end: stop any capture and drop the finished recording so nothing outlives the session */
export function resetRecorder() {
  if (recorder && recorder.state !== "inactive") {
    recorder.onstop = null; // skip the "ready" toast and result; the recording is being discarded
    recorder.stop();
  }
  recorder = null;
  chunks = [];
  audioTracks = [];
  cleanupStreams();
  if (state.recorded) URL.revokeObjectURL(state.recorded.url);
  set({ status: "idle", elapsed: 0, error: null, recorded: null });
}
