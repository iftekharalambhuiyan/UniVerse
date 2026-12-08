export type VideoMetadata = {
  width: number;
  height: number;
  duration: number;
};

export type ProcessVideoOptions = {
  fileUrl: string;
  startSec?: number;
  endSec?: number;
  crop?: { sx: number; sy: number; sw: number; sh: number };
  targetWidth: number;
  targetHeight: number;
  videoBitsPerSecond?: number;
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
};

export function pickVideoMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mimeType: "video/webm", ext: "webm" },
    { mimeType: "video/mp4", ext: "mp4" },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "", ext: "webm" };
}

export function loadVideoMetadata(url: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.playsInline = true;
    v.onloadedmetadata = () => {
      resolve({
        width: v.videoWidth || 1280,
        height: v.videoHeight || 720,
        duration: Number.isFinite(v.duration) ? v.duration : 0,
      });
    };
    v.onerror = () => reject(new Error("Could not read video metadata."));
    v.src = url;
  });
}

export async function processVideoInRealtime({
  fileUrl,
  startSec = 0,
  endSec,
  crop,
  targetWidth,
  targetHeight,
  videoBitsPerSecond = 2_500_000,
  onProgress,
  signal,
}: ProcessVideoOptions): Promise<{ blob: Blob; ext: string }> {
  const video = document.createElement("video");
  video.src = fileUrl;
  video.muted = false;
  video.volume = 0.0001; // keep audio track active without blasting speakers
  video.playsInline = true;
  video.crossOrigin = "anonymous";

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Could not load video for processing."));
  });

  const clipStart = Math.max(0, startSec);
  const clipEnd = Math.min(
    video.duration || clipStart + 1,
    endSec !== undefined && endSec > clipStart ? endSec : video.duration,
  );
  const clipDuration = Math.max(0.1, clipEnd - clipStart);

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(2, Math.round(targetWidth / 2) * 2);
  canvas.height = Math.max(2, Math.round(targetHeight / 2) * 2);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  video.currentTime = clipStart;
  await new Promise<void>((resolve) => {
    const done = () => {
      video.removeEventListener("seeked", done);
      resolve();
    };
    video.addEventListener("seeked", done);
  });

  const canvasStream = canvas.captureStream(30);
  const mediaStream = new MediaStream(canvasStream.getVideoTracks());

  // Attach audio track if browser exposes captureStream on HTMLMediaElement
  try {
    const videoWithCapture = video as HTMLVideoElement & {
      captureStream?: () => MediaStream;
      mozCaptureStream?: () => MediaStream;
    };
    const srcStream = videoWithCapture.captureStream?.() ?? videoWithCapture.mozCaptureStream?.();
    if (srcStream) {
      for (const track of srcStream.getAudioTracks()) {
        mediaStream.addTrack(track);
      }
    }
  } catch {}

  const { mimeType, ext } = pickVideoMimeType();
  const recorder = new MediaRecorder(
    mediaStream,
    mimeType ? { mimeType, videoBitsPerSecond } : { videoBitsPerSecond },
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  return new Promise<{ blob: Blob; ext: string }>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      video.pause();
      mediaStream.getTracks().forEach((t) => t.stop());
      signal?.removeEventListener("abort", onAbort);
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== "inactive") recorder.stop();
    };

    const onAbort = () => {
      cleanup();
      reject(new Error("Video processing cancelled."));
    };
    signal?.addEventListener("abort", onAbort);

    recorder.onstop = () => {
      cleanup();
      resolve({
        blob: new Blob(chunks, { type: mimeType || "video/webm" }),
        ext,
      });
    };
    recorder.onerror = () => {
      cleanup();
      reject(new Error("MediaRecorder failed while encoding video."));
    };

    const draw = () => {
      if (finished || signal?.aborted) return;
      const sx = crop?.sx ?? 0;
      const sy = crop?.sy ?? 0;
      const sw = crop?.sw ?? video.videoWidth;
      const sh = crop?.sh ?? video.videoHeight;
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      const pct = Math.min(100, Math.max(0, ((video.currentTime - clipStart) / clipDuration) * 100));
      onProgress?.(pct);

      if (video.currentTime >= clipEnd || video.ended) {
        onProgress?.(100);
        finish();
        return;
      }
      rafId = requestAnimationFrame(draw);
    };

    recorder.start(250);
    video.play().then(() => {
      rafId = requestAnimationFrame(draw);
    }).catch((err) => {
      cleanup();
      reject(err instanceof Error ? err : new Error("Could not play video for encoding."));
    });
  });
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(sec: number) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = (s % 60).toFixed(1).padStart(4, "0");
  return `${m}:${rem}`;
}

