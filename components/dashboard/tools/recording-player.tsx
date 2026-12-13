"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Pause, Play } from "lucide-react";

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

/** Video preview with its own seek bar. MediaRecorder files carry no duration, so the native bar can't seek; we know the length from the recorder. */
export function RecordingPlayer({ src, seconds, onVideo }: { src: string; seconds: number; onVideo: (v: HTMLVideoElement | null) => void }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dur, setDur] = useState(seconds);

  useEffect(() => {
    onVideo(ref.current);
    return () => onVideo(null);
  }, [onVideo]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMeta = () => {
      if (Number.isFinite(el.duration)) return setDur(el.duration);
      // shortcut: the known WebM trick to make the browser compute the real length and allow seeking; remux the file if a browser stops honouring it
      el.currentTime = 1e6;
      const back = () => {
        el.removeEventListener("timeupdate", back);
        if (Number.isFinite(el.duration)) setDur(el.duration);
        el.currentTime = 0;
      };
      el.addEventListener("timeupdate", back);
    };
    const onTime = () => setTime(el.currentTime);
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("play", on);
    el.addEventListener("pause", off);
    el.addEventListener("ended", off);
    return () => {
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("play", on);
      el.removeEventListener("pause", off);
      el.removeEventListener("ended", off);
    };
  }, []);

  const toggle = () => {
    const el = ref.current;
    if (el) void (el.paused ? el.play() : el.pause());
  };
  const max = dur || seconds || 1;
  const pct = Math.min(100, (time / max) * 100);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-black">
      <video
        ref={ref}
        src={src}
        playsInline
        onClick={toggle}
        className="max-h-[calc(520px/var(--ui-zoom,1))] w-full cursor-pointer bg-black"
      />
      <div className="flex items-center gap-3 border-t border-border bg-surface px-3 py-2">
        <button
          type="button"
          aria-label={playing ? "Pause" : "Play"}
          onClick={toggle}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-bg text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
        <span className="w-24 shrink-0 text-[13px] tabular-nums text-secondary">
          {clock(time)} / {clock(max)}
        </span>
        <input
          type="range"
          aria-label="Seek"
          min={0}
          max={max}
          step={0.1}
          value={Math.min(time, max)}
          onChange={(e) => {
            const v = Number(e.target.value);
            setTime(v);
            if (ref.current) ref.current.currentTime = v;
          }}
          style={{ background: `linear-gradient(to right, var(--color-accent) ${pct}%, var(--color-border) ${pct}%)` }}
          className="h-1.5 min-w-0 flex-1 cursor-pointer appearance-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent-bg [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent-bg [&::-webkit-slider-thumb]:shadow"
        />
        <button
          type="button"
          aria-label="Full screen"
          onClick={() => void ref.current?.requestFullscreen?.()}
          className="grid size-9 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Maximize2 className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
