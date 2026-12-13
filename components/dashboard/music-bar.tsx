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
  X,
} from "lucide-react";

type TrackId =
  | "midnight-desk"
  | "campus-rain"
  | "dawn-exams"
  | "lofi"
  | "rain"
  | "piano"
  | "focus"
  | "ocean"
  | "coffeehouse"
  | "synthwave"
  | "forest"
  | "jazz"
  | "space"
  | "fireplace"
  | "strings";

type Track = {
  id: TrackId;
  title: string;
  genre: string;
  mood: string;
  lyrics?: string[];
  lyricMs?: number;
};

const TRACKS: Track[] = [
  {
    id: "midnight-desk",
    title: "Midnight Desk",
    genre: "Lyrics",
    mood: "Original study song with synced lyrics",
    lyricMs: 3600,
    lyrics: [
      "Desk lamp glowing past midnight blue,",
      "Turning pages, chasing what we knew.",
      "City quiet underneath the rain,",
      "Coffee cooling by the windowpane.",
      "Step by step we find the brighter line,",
      "Every late night turning into shine.",
      "Close the notebook, take a breath and see,",
      "Morning's waiting where we're meant to be.",
    ],
  },
  {
    id: "campus-rain",
    title: "Campus Rain",
    genre: "Lyrics",
    mood: "Acoustic melody with synced lyrics",
    lyricMs: 3800,
    lyrics: [
      "Footsteps echo down the covered hall,",
      "Monsoon silver painting every wall.",
      "Laughing softly underneath the eaves,",
      "Watching raindrops dance upon the leaves.",
      "Shared umbrellas crossing through the square,",
      "Promises of brighter days are there.",
      "Hold the moment while the thunder fades,",
      "Memories live inside these sunlit shades.",
    ],
  },
  {
    id: "dawn-exams",
    title: "Dawn After Exams",
    genre: "Lyrics",
    mood: "Chill synth melody with synced lyrics",
    lyricMs: 3400,
    lyrics: [
      "Last bell rings and shadows start to clear,",
      "Golden sky says summer's finally here.",
      "Heavy backpacks lighter on the walk,",
      "Rooftop breezes, endless quiet talk.",
      "Every worry drifting out of sight,",
      "City waking slowly into light.",
      "Take it easy, breathe the morning air,",
      "Nothing left to rush—we're finally there.",
    ],
  },
  { id: "lofi", title: "Lo-Fi Study", genre: "Lo-Fi", mood: "Warm electric keys & subtle hiss" },
  { id: "jazz", title: "Jazz Lounge", genre: "Jazz", mood: "Mellow late-night extended chords" },
  { id: "piano", title: "Calm Piano", genre: "Acoustic", mood: "Gentle arpeggiated notes" },
  { id: "strings", title: "Classical Strings", genre: "Classical", mood: "Slow swelling warm ensemble" },
  { id: "synthwave", title: "Synthwave Chill", genre: "Electronic", mood: "Dreamy analog pulse & arp" },
  { id: "space", title: "Ambient Space", genre: "Ambient", mood: "Drifting cosmic shimmer" },
  { id: "focus", title: "Deep Focus", genre: "Drone", mood: "Soothing harmonic study pad" },
  { id: "rain", title: "Midnight Rain", genre: "Nature", mood: "Soft rainfall ambience" },
  { id: "ocean", title: "Ocean Breeze", genre: "Nature", mood: "Rolling wave swells" },
  { id: "forest", title: "Forest Dawn", genre: "Nature", mood: "Soft breeze & airy chimes" },
  { id: "fireplace", title: "Fireplace", genre: "Cozy", mood: "Warm crackling hearth embers" },
  { id: "coffeehouse", title: "Coffeehouse", genre: "Cozy", mood: "Warm room hum & soft chords" },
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
  cutoff = 1100,
) {
  const now = ctx.currentTime;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoff, now);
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
  trackGain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 0.4);
  trackGain.connect(master);

  if (id === "midnight-desk" || id === "campus-rain" || id === "dawn-exams") {
    const prog =
      id === "midnight-desk"
        ? [
            [174.61, 220.0, 261.63, 329.63],
            [146.83, 220.0, 261.63, 349.23],
            [196.0, 246.94, 293.66, 392.0],
            [130.81, 196.0, 246.94, 329.63],
          ]
        : id === "campus-rain"
          ? [
              [196.0, 246.94, 293.66],
              [164.81, 196.0, 246.94],
              [130.81, 164.81, 196.0],
              [146.83, 220.0, 293.66],
            ]
          : [
              [220.0, 261.63, 329.63, 392.0],
              [174.61, 220.0, 261.63, 349.23],
              [130.81, 196.0, 261.63, 329.63],
              [196.0, 246.94, 293.66, 349.23],
            ];
    const melody =
      id === "midnight-desk"
        ? [329.63, 392.0, 349.23, 329.63, 293.66, 329.63, 261.63, 293.66]
        : id === "campus-rain"
          ? [392.0, 440.0, 392.0, 329.63, 293.66, 329.63, 392.0, 293.66]
          : [440.0, 392.0, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
    let cStep = 0;
    let mStep = 0;
    const playChord = () => {
      playSoftChord(ctx, trackGain, prog[cStep % prog.length], 3.7, 0.22, "sine", 950);
      cStep++;
    };
    const playLead = () => {
      const f = melody[mStep % melody.length];
      playSoftChord(ctx, trackGain, [f], 1.15, 0.12, "triangle", 1500);
      mStep++;
    };
    playChord();
    playLead();
    intervals.push(window.setInterval(playChord, 3500));
    intervals.push(window.setInterval(playLead, 875));
  } else if (id === "lofi") {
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
    stops.push(() => { try { noise.stop(); } catch {} });
  } else if (id === "jazz") {
    // Smooth ii-V-I-vi extended jazz chords (Dm9 -> G13 -> Cmaj9 -> A7alt)
    const chords = [
      [146.83, 174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 329.63, 349.23],
      [130.81, 164.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 196.0, 261.63],
    ];
    let step = 0;
    const hit = () => {
      playSoftChord(ctx, trackGain, chords[step % chords.length], 3.4, 0.22, "triangle", 820);
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 3000));
  } else if (id === "piano") {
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
  } else if (id === "strings") {
    const chords = [
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
      [146.83, 220.0, 293.66, 349.23],
      [123.47, 196.0, 246.94, 329.63],
    ];
    let step = 0;
    const hit = () => {
      playSoftChord(ctx, trackGain, chords[step % chords.length], 5.6, 0.18, "sawtooth", 440);
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 4800));
  } else if (id === "synthwave") {
    const arp = [220.0, 261.63, 329.63, 392.0, 329.63, 261.63];
    const basses = [55.0, 65.41, 73.42, 49.0];
    let step = 0;
    const hit = () => {
      playSoftChord(ctx, trackGain, [arp[step % arp.length]], 0.55, 0.12, "sawtooth", 900);
      if (step % 8 === 0) {
        playSoftChord(ctx, trackGain, [basses[Math.floor(step / 8) % basses.length]], 2.6, 0.18, "triangle", 320);
      }
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 320));
  } else if (id === "space") {
    const shimmer = [220.0, 329.63, 392.0, 440.0, 523.25, 659.25];
    let step = 0;
    const hit = () => {
      const a = shimmer[step % shimmer.length];
      const b = shimmer[(step + 2) % shimmer.length];
      playSoftChord(ctx, trackGain, [a, b, a * 0.5], 6.4, 0.16, "sine", 700);
      step++;
    };
    hit();
    intervals.push(window.setInterval(hit, 4200));
  } else if (id === "focus") {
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
      oscs.forEach((o) => { try { o.stop(); } catch {} });
      try { lfo.stop(); } catch {}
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
  } else if (id === "forest") {
    const breeze = ctx.createBufferSource();
    breeze.buffer = makeNoiseBuffer(ctx, 6, false);
    breeze.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 620;
    bp.Q.value = 1.4;
    const bg = ctx.createGain();
    bg.gain.value = 0.08;
    breeze.connect(bp).connect(bg).connect(trackGain);
    breeze.start();
    stops.push(() => { try { breeze.stop(); } catch {} });

    const chimes = [587.33, 659.25, 783.99, 880.0, 1046.5];
    intervals.push(
      window.setInterval(() => {
        if (Math.random() > 0.35) {
          const f = chimes[Math.floor(Math.random() * chimes.length)];
          playSoftChord(ctx, trackGain, [f], 1.8, 0.045, "sine", 1800);
        }
      }, 1700),
    );
  } else if (id === "fireplace") {
    const rumble = ctx.createBufferSource();
    rumble.buffer = makeNoiseBuffer(ctx, 5, true);
    rumble.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 260;
    const rg = ctx.createGain();
    rg.gain.value = 0.32;
    rumble.connect(lp).connect(rg).connect(trackGain);
    rumble.start();
    stops.push(() => { try { rumble.stop(); } catch {} });

    // Soft occasional ember crackles
    intervals.push(
      window.setInterval(() => {
        if (Math.random() > 0.4) {
          const pop = ctx.createOscillator();
          const pg = ctx.createGain();
          pop.type = "triangle";
          pop.frequency.setValueAtTime(120 + Math.random() * 520, ctx.currentTime);
          pg.gain.setValueAtTime(0.03 + Math.random() * 0.03, ctx.currentTime);
          pg.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.045);
          pop.connect(pg).connect(trackGain);
          pop.start();
          pop.stop(ctx.currentTime + 0.05);
        }
      }, 280),
    );
  } else if (id === "coffeehouse") {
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
    stops.push(() => { try { noise.stop(); } catch {} });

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
    intervals.forEach((tid) => window.clearInterval(tid));
    const now = ctx.currentTime;
    try {
      trackGain.gain.cancelScheduledValues(now);
      trackGain.gain.setValueAtTime(Math.max(trackGain.gain.value, 0.0001), now);
      trackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    } catch {}
    window.setTimeout(() => {
      stops.forEach((fn) => fn());
      try { trackGain.disconnect(); } catch {}
    }, 260);
  };
}

let sharedCtx: AudioContext | null = null;
let sharedMaster: GainNode | null = null;
let sharedStop: CleanupFn | null = null;

function ensureAudio(volume: number, muted: boolean) {
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function speakLine(text: string, volume: number, muted: boolean) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  stopSpeech();
  if (muted || volume <= 0.01) return;
  try {
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          /en/i.test(v.lang) &&
          /natural|samantha|aria|jenny|google uk english female|google us english/i.test(v.name),
      ) || voices.find((v) => /^en(-|_)/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    utter.lang = preferred?.lang || "en-US";
    utter.rate = 0.86;
    utter.pitch = 1.02;
    utter.volume = Math.min(1, Math.max(0, volume));
    window.speechSynthesis.speak(utter);
  } catch {}
}

function stopCurrent() {
  stopSpeech();
  if (sharedStop) {
    sharedStop();
    sharedStop = null;
  }
}

/** Small circular music button that expands smoothly to the LEFT as a sleek pill without shifting header items. */
export function MusicBar() {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [muted, setMuted] = useState(false);
  const [lyricLine, setLyricLine] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const track = TRACKS[trackIndex];

  useEffect(() => {
    if (!playing || !track.lyrics?.length) {
      stopSpeech();
      return;
    }
    const lines = track.lyrics;
    const stepMs = track.lyricMs ?? 3800;
    let idx = 0;
    const id = window.setInterval(() => {
      idx = (idx + 1) % lines.length;
      setLyricLine(idx);
      speakLine(lines[idx], volume, muted);
    }, stepMs);
    return () => {
      window.clearInterval(id);
      stopSpeech();
    };
  // Re-start only when track or playing toggles; volume/mute updates are handled below
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, track]);

  useEffect(() => {
    if (sharedMaster && sharedCtx) {
      sharedMaster.gain.setTargetAtTime(muted ? 0 : volume, sharedCtx.currentTime, 0.06);
    }
    if (muted || volume <= 0.01) {
      stopSpeech();
    }
  }, [volume, muted]);

  useEffect(() => {
    if (!expanded && !menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setExpanded(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setExpanded(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [expanded, menuOpen]);

  const startTrackAt = (index: number) => {
    const next = (index + TRACKS.length) % TRACKS.length;
    setTrackIndex(next);
    setLyricLine(0);
    stopCurrent();
    const { ctx, master } = ensureAudio(volume, muted);
    sharedStop = startTrack(ctx, master, TRACKS[next].id);
    if (TRACKS[next].lyrics?.length) {
      speakLine(TRACKS[next].lyrics![0], volume, muted);
    }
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
    if (playing) startTrackAt(next);
    else setTrackIndex(next);
  };

  return (
    <div ref={wrapRef} className="relative h-9 w-9 shrink-0">
      {/* Anchored at right:0 so expanding to the left NEVER shifts surrounding header items */}
      <div
        role="group"
        aria-label="Focus music player"
        className={`glass-pill absolute right-0 top-0 z-40 flex h-9 items-center justify-end overflow-hidden rounded-full border transition-[width,padding,border-color,box-shadow] duration-300 ease-out ${
          expanded
            ? "w-[244px] max-w-[calc(100vw-2rem)] gap-1 px-1.5 sm:w-[264px]"
            : "w-9 gap-0 px-0"
        } ${
          playing
            ? "border-blue-500/45 text-blue-700 shadow-sm dark:text-blue-300"
            : "border-border text-secondary"
        }`}
      >
        {expanded && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 pl-0.5">
            <button
              type="button"
              onClick={() => skip(-1)}
              aria-label="Previous track"
              title="Previous"
              className="grid size-6 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              <SkipBack className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? `Pause ${track.title}` : `Play ${track.title}`}
              title={playing ? "Pause" : "Play"}
              className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors ${
                playing
                  ? "bg-blue-600 text-white hover:bg-blue-700"
                  : "bg-blue-500/15 text-blue-600 hover:bg-blue-500/25 dark:text-blue-400"
              }`}
            >
              {playing ? (
                <Pause className="size-3 fill-current" />
              ) : (
                <Play className="size-3 translate-x-[0.5px] fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={() => skip(1)}
              aria-label="Next track"
              title="Next"
              className="grid size-6 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              <SkipForward className="size-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full px-1.5 py-1 text-left transition-colors hover:bg-wash"
            >
              {playing && (
                <span aria-hidden className="inline-flex h-2.5 shrink-0 items-end gap-[1.5px]">
                  <span className="h-1.5 w-[1.5px] animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
                  <span className="h-2.5 w-[1.5px] animate-pulse rounded-full bg-blue-500 [animation-delay:150ms] dark:bg-blue-300" />
                  <span className="h-1 w-[1.5px] animate-pulse rounded-full bg-blue-600 [animation-delay:300ms] dark:bg-blue-400" />
                </span>
              )}
              <span className="min-w-0 flex-1 truncate text-[12px] font-medium leading-none text-primary">
                {track.title}
              </span>
              <ChevronDown
                className={`size-3 shrink-0 text-secondary transition-transform ${menuOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
          </div>
        )}

        {/* Fixed circular toggle button on the right */}
        <button
          type="button"
          onClick={() => {
            if (expanded) {
              setMenuOpen(false);
              setExpanded(false);
            } else {
              setExpanded(true);
            }
          }}
          aria-label={expanded ? "Collapse music player" : "Open music player"}
          aria-expanded={expanded}
          title={expanded ? "Collapse" : playing ? `Playing: ${track.title}` : "Focus music"}
          className={`relative grid size-7 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            expanded
              ? "mr-0 text-secondary hover:bg-wash hover:text-primary"
              : "mx-auto text-blue-600 hover:bg-blue-500/15 dark:text-blue-400"
          }`}
        >
          {expanded ? <X className="size-3.5" /> : <Music2 className="size-4" />}
          {!expanded && playing && (
            <span
              aria-hidden
              className="absolute right-0.5 top-0.5 size-2 rounded-full bg-blue-500 ring-2 ring-surface"
            />
          )}
        </button>
      </div>

      {expanded && menuOpen && (
        <div
          role="menu"
          aria-label="Copyright-free music tracks"
          className="glass-popover absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[280px] overflow-hidden rounded-2xl border p-2 sm:w-[316px]"
        >
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <div>
              <p className="text-[13px] font-semibold text-primary">Focus Music</p>
              <p className="text-[11px] text-secondary">{TRACKS.length} copyright-free tracks &amp; lyrics</p>
            </div>
            <span className="rounded-full bg-blue-500/12 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:text-blue-300">
              {playing ? "Playing" : "Paused"}
            </span>
          </div>

          {track.lyrics && (
            <div className="mx-1 mb-1.5 rounded-xl border border-blue-500/20 bg-blue-500/[0.08] px-3 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                Lyrics · {track.title}
              </p>
              <p className="mt-0.5 text-[12px] font-medium leading-snug text-primary">
                {track.lyrics[lyricLine % track.lyrics.length]}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-secondary">
                {track.lyrics[(lyricLine + 1) % track.lyrics.length]}
              </p>
            </div>
          )}

          <div className="my-1 border-t border-border/60" />

          <div className="slim-scroll grid max-h-64 grid-cols-1 gap-0.5 overflow-y-auto pr-1 sm:grid-cols-2">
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
                    <span className="block truncate text-[12px] font-medium leading-tight">
                      {t.title}
                    </span>
                    <span className="block truncate text-[10px] leading-tight text-secondary">
                      {t.genre} · {t.mood}
                    </span>
                  </span>
                  {active && playing ? (
                    <span aria-hidden className="inline-flex h-2.5 shrink-0 items-end gap-[1.5px]">
                      <span className="h-1.5 w-[1.5px] animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
                      <span className="h-2.5 w-[1.5px] animate-pulse rounded-full bg-blue-500 [animation-delay:150ms] dark:bg-blue-300" />
                      <span className="h-1 w-[1.5px] animate-pulse rounded-full bg-blue-600 [animation-delay:300ms] dark:bg-blue-400" />
                    </span>
                  ) : (
                    <Music2
                      className={`size-3 shrink-0 ${active ? "text-blue-600 dark:text-blue-400" : "text-secondary/50"}`}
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
              {muted || volume === 0 ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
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
