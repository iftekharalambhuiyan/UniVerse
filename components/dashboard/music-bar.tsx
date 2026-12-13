"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";

type TrackId =
  | "lofi"
  | "rain"
  | "piano"
  | "focus"
  | "ocean"
  | "coffeehouse";

type Track = {
  id: TrackId;
  title: string;
  mood: string;
};

const TRACKS: Track[] = [
  { id: "lofi", title: "Lo-Fi Study", mood: "Warm electric keys & subtle hiss" },
  { id: "rain", title: "Midnight Rain", mood: "Soft rainfall ambience" },
  { id: "piano", title: "Calm Piano", mood: "Gentle arpeggiated notes" },
  { id: "focus", title: "Deep Focus", mood: "Soothing harmonic pad" },
  { id: "ocean", title: "Ocean Breeze", mood: "Rolling wave swells" },
  { id: "coffeehouse", title: "Coffeehouse", mood: "Cozy room hum & warm chords" },
];

type CleanupFn = () => void;

/** Creates a looping noise AudioBuffer (white or brown-ish) for ambient textures. */
function makeNoiseBuffer(ctx: AudioContext, seconds: number, brown: boolean) {
  const sampleRate = ctx.sampleRate;
  const len = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

function playSoftChord(
  ctx: AudioContext,
  dest: AudioNode,
  freqs: number[],
  duration: number,
  gainPeak: number,
  type: OscillatorType = "triangle",
) {
  const now = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1100, now);
  filter.connect(dest);

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, now);
    osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * 4, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainPeak / freqs.length, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  });
}

function startTrack(ctx: AudioContext, master: GainNode, id: TrackId): CleanupFn {
  const stops: CleanupFn[] = [];
  const intervals: number[] = [];

  const trackGain = ctx.createGain();
  trackGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  trackGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.45);
  trackGain.connect(master);

  if (id === "lofi") {
    // Mellow Fmaj7 -> Dm7 -> Bbmaj7 -> C7 chord loop + light vinyl warmth
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [233.08, 293.66, 349.23, 440.0],
      [196.0, 246.94, 293.66, 349.23],
    ];
    let step = 0;
    const hit = () => {
      playSoftChord(ctx, trackGain, chords[step % chords.length], 3.8, 0.24, "sine");
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 3400));

    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 4, true);
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = 1400;
    nf.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.value = 0.035;
    noise.connect(nf).connect(ng).connect(trackGain);
    noise.start();
    stops.push(() => {
      try { noise.stop(); } catch {}
    });
  } else if (id === "rain") {
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 5, false);
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 950;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 180;
    const ng = ctx.createGain();
    ng.gain.value = 0.22;
    noise.connect(hp).connect(lp).connect(ng).connect(trackGain);
    noise.start();

    const sub = ctx.createBufferSource();
    sub.buffer = makeNoiseBuffer(ctx, 6, true);
    sub.loop = true;
    const sg = ctx.createGain();
    sg.gain.value = 0.14;
    sub.connect(sg).connect(trackGain);
    sub.start();

    stops.push(() => {
      try { noise.stop(); } catch {}
      try { sub.stop(); } catch {}
    });
  } else if (id === "piano") {
    // Gentle pentatonic ambient arpeggio
    const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
    let step = 0;
    const hit = () => {
      const f = notes[step % notes.length];
      playSoftChord(ctx, trackGain, [f, f * 0.5], 2.9, 0.19, "triangle");
      if (step % 4 === 0) {
        playSoftChord(ctx, trackGain, [130.81, 196.0], 4.2, 0.11, "sine");
      }
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 920));
  } else if (id === "focus") {
    // Deep warm harmonic pad drone
    const freqs = [110.0, 164.81, 220.0, 277.18];
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 460;
    filter.connect(trackGain);

    const oscs = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? "sine" : "triangle";
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 4;
      g.gain.value = 0.08 / freqs.length;
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    });

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    stops.push(() => {
      oscs.forEach((o) => {
        try { o.stop(); } catch {}
      });
      try { lfo.stop(); } catch {}
    });
  } else if (id === "ocean") {
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 6, true);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;

    const swell = ctx.createGain();
    swell.gain.value = 0.24;

    const lfo = ctx.createOscillator();
    const lfoAmp = ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoAmp.gain.value = 0.15;
    lfo.connect(lfoAmp).connect(swell.gain);

    noise.connect(filter).connect(swell).connect(trackGain);
    noise.start();
    lfo.start();

    stops.push(() => {
      try { noise.stop(); } catch {}
      try { lfo.stop(); } catch {}
    });
  } else if (id === "coffeehouse") {
    // Cozy warm room murmur + occasional soft chords
    const noise = ctx.createBufferSource();
    noise.buffer = makeNoiseBuffer(ctx, 5, true);
    noise.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 380;
    bp.Q.value = 0.6;
    const ng = ctx.createGain();
    ng.gain.value = 0.28;
    noise.connect(bp).connect(ng).connect(trackGain);
    noise.start();
    stops.push(() => {
      try { noise.stop(); } catch {}
    });

    const chords = [
      [196.0, 246.94, 293.66],
      [164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63],
    ];
    let step = 0;
    const hit = () => {
      playSoftChord(ctx, trackGain, chords[step % chords.length], 4.2, 0.13, "sine");
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 4600));
  }

  return () => {
    intervals.forEach((id) => window.clearInterval(id));
    const now = ctx.currentTime;
    try {
      trackGain.gain.cancelScheduledValues(now);
      trackGain.gain.setValueAtTime(Math.max(trackGain.gain.value, 0.0001), now);
      trackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    } catch {}
    window.setTimeout(() => {
      stops.forEach((fn) => fn());
      try { trackGain.disconnect(); } catch {}
    }, 280);
  };
}

// Module-level audio state so playback never overlaps across re-renders
let sharedCtx: AudioContext | null = null;
let sharedMaster: GainNode | null = null;
let sharedStop: CleanupFn | null = null;

function ensureAudio(volume: number, muted: boolean) {
  if (!sharedCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new AudioCtx();
    sharedMaster = sharedCtx.createGain();
    sharedMaster.gain.value = muted ? 0 : volume;
    sharedMaster.connect(sharedCtx.destination);
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return { ctx: sharedCtx, master: sharedMaster! };
}

function stopCurrent() {
  if (sharedStop) {
    sharedStop();
    sharedStop = null;
  }
}

/** Compact Liquid Glass music bar for playing copyright-free ambient & study music on the dashboard. */
export function MusicBar() {
  const [open, setOpen] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [muted, setMuted] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const track = TRACKS[trackIndex];

  useEffect(() => {
    if (sharedMaster && sharedCtx) {
      sharedMaster.gain.setTargetAtTime(muted ? 0 : volume, sharedCtx.currentTime, 0.06);
    }
  }, [volume, muted]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const startTrackAt = (index: number) => {
    const next = (index + TRACKS.length) % TRACKS.length;
    setTrackIndex(next);
    stopCurrent();
    const { ctx, master } = ensureAudio(volume, muted);
    sharedStop = startTrack(ctx, master, TRACKS[next].id);
    setPlaying(true);
  };

  const togglePlay = () => {
    if (playing) {
      stopCurrent();
      setPlaying(false);
    } else {
      startTrackAt(trackIndex);
    }
  };

  const skip = (dir: -1 | 1) => {
    const next = (trackIndex + dir + TRACKS.length) % TRACKS.length;
    if (playing) {
      startTrackAt(next);
    } else {
      setTrackIndex(next);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <div
        role="group"
        aria-label="Study music player"
        className={`glass-pill flex h-9 items-center gap-1 rounded-full border px-1.5 text-[12px] transition-colors sm:h-10 sm:gap-1.5 sm:px-2 ${
          playing
            ? "border-blue-500/40 text-blue-700 dark:text-blue-300"
            : "border-border text-secondary"
        }`}
      >
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
          title={playing ? "Pause music" : "Play music"}
          className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent sm:size-7 ${
            playing
              ? "bg-blue-600 text-white hover:bg-blue-700"
              : "bg-blue-500/12 text-blue-600 hover:bg-blue-500/20 dark:text-blue-400"
          }`}
        >
          {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 translate-x-[0.5px] fill-current" />}
        </button>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="hidden items-center gap-1.5 rounded-full px-1.5 py-1 text-left transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent sm:flex"
        >
          {playing ? (
            <span aria-hidden className="inline-flex h-3 items-end gap-[2px]">
              <span className="h-2 w-[2px] animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
              <span className="h-3 w-[2px] animate-pulse rounded-full bg-blue-500 [animation-delay:150ms] dark:bg-blue-300" />
              <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-blue-600 [animation-delay:300ms] dark:bg-blue-400" />
            </span>
          ) : (
            <Music2 className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
          )}
          <span className="max-w-[96px] truncate font-medium text-primary">
            {track.title}
          </span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-secondary transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        <button
          type="button"
          onClick={() => skip(1)}
          aria-label="Next track"
          title="Next track"
          className="hidden size-6 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-wash hover:text-primary focus-visible:outline-2 focus-visible:outline-accent md:grid"
        >
          <SkipForward className="size-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Choose music track"
          aria-expanded={open}
          className="grid size-6 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-wash hover:text-primary focus-visible:outline-2 focus-visible:outline-accent sm:hidden"
        >
          <ChevronDown
            className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      </div>

      {open && (
        <div
          role="menu"
          aria-label="Copyright-free music tracks"
          className="glass-popover absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 overflow-hidden rounded-2xl border p-2"
        >
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <div>
              <p className="text-[13px] font-semibold text-primary">Focus Music</p>
              <p className="text-[11px] text-secondary">Copyright-free ambient audio</p>
            </div>
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => skip(-1)}
                aria-label="Previous track"
                className="grid size-7 place-items-center rounded-lg text-secondary transition-colors hover:bg-wash hover:text-primary"
              >
                <SkipBack className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? "Pause" : "Play"}
                className="grid size-7 place-items-center rounded-lg bg-blue-600 text-white transition-colors hover:bg-blue-700"
              >
                {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 translate-x-[0.5px] fill-current" />}
              </button>
              <button
                type="button"
                onClick={() => skip(1)}
                aria-label="Next track"
                className="grid size-7 place-items-center rounded-lg text-secondary transition-colors hover:bg-wash hover:text-primary"
              >
                <SkipForward className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="my-1 border-t border-border/60" />

          <div className="flex flex-col gap-0.5">
            {TRACKS.map((t, i) => {
              const active = i === trackIndex;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => startTrackAt(i)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                    active
                      ? "bg-blue-500/14 text-blue-700 dark:text-blue-300"
                      : "text-primary hover:bg-wash"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium leading-tight">
                      {t.title}
                    </span>
                    <span className="block truncate text-[11px] leading-tight text-secondary">
                      {t.mood}
                    </span>
                  </span>
                  {active && playing ? (
                    <span aria-hidden className="inline-flex h-3 shrink-0 items-end gap-[2px]">
                      <span className="h-2 w-[2px] animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
                      <span className="h-3 w-[2px] animate-pulse rounded-full bg-blue-500 [animation-delay:150ms] dark:bg-blue-300" />
                      <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-blue-600 [animation-delay:300ms] dark:bg-blue-400" />
                    </span>
                  ) : (
                    <Music2
                      className={`size-3.5 shrink-0 ${active ? "text-blue-600 dark:text-blue-400" : "text-secondary/60"}`}
                      aria-hidden
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="my-1 border-t border-border/60" />

          <div className="flex items-center gap-2 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute" : "Mute"}
              className="grid size-7 shrink-0 place-items-center rounded-lg text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              {muted || volume === 0 ? (
                <VolumeX className="size-4" />
              ) : (
                <Volume2 className="size-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                if (v > 0 && muted) setMuted(false);
              }}
              aria-label="Music volume"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-border accent-blue-600"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-secondary">
              {Math.round((muted ? 0 : volume) * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
