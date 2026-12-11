"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Pause, Play, RotateCcw, SkipForward, Timer } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import { useStored } from "@/components/dashboard/local-store";

type Phase = "focus" | "short" | "long";

type PomodoroSaved = {
  focusMins: string;
  shortMins: string;
  longMins: string;
  completedSessions: number;
  taskLabel: string;
};

// The running timer lives in storage as an end time, so a refresh or a closed tab keeps counting
type PomodoroRun = {
  phase: Phase;
  endAt: number | null; // set while running
  remaining: number | null; // seconds left while paused; null = a full phase
};

const IDLE: PomodoroRun = { phase: "focus", endAt: null, remaining: null };

// Second clock read in the browser only (0 on the server)
const subscribeClock = (cb: () => void) => {
  const id = setInterval(cb, 250);
  return () => clearInterval(id);
};
const clockNow = () => Math.floor(Date.now() / 1000) * 1000;

const DEFAULT_POMODORO: PomodoroSaved = {
  focusMins: "25",
  shortMins: "5",
  longMins: "15",
  completedSessions: 0,
  taskLabel: "",
};

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.52);
  } catch {}
}

function minsFor(phase: Phase, saved: PomodoroSaved) {
  const raw =
    phase === "focus"
      ? saved.focusMins
      : phase === "short"
        ? saved.shortMins
        : saved.longMins;
  const n = Number.parseInt(raw, 10);
  const fallback = phase === "focus" ? 25 : phase === "short" ? 5 : 15;
  return Number.isFinite(n) && n >= 1 && n <= 120 ? n : fallback;
}

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PomodoroTimerTool() {
  const showToast = useToast();
  const [saved, setSaved] = useStored<PomodoroSaved>("tools-pomodoro-v1", DEFAULT_POMODORO);
  const [run, setRun] = useStored<PomodoroRun>("tools-pomodoro-run-v1", IDLE);
  const now = useSyncExternalStore(subscribeClock, clockNow, () => 0);
  const { phase, endAt } = run;
  const running = endAt !== null;
  const totalSeconds = minsFor(phase, saved) * 60;
  const secondsLeft =
    running && now > 0 ? Math.max(0, Math.ceil((endAt - now) / 1000)) : (run.remaining ?? totalSeconds);
  const progressPct = totalSeconds > 0 ? Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;

  // Phase finished (also catches a timer that ran out while the page was closed)
  useEffect(() => {
    if (endAt === null || now === 0 || now < endAt) return;
    const lateBy = now - endAt;
    if (lateBy < 5000) playChime();
    if (phase === "focus") {
      const nextCount = saved.completedSessions + 1;
      setSaved((s) => ({ ...s, completedSessions: nextCount }));
      const nextPhase: Phase = nextCount % 4 === 0 ? "long" : "short";
      setRun({ phase: nextPhase, endAt: null, remaining: null });
      showToast({
        body: `Focus session complete! Time for a ${nextPhase === "long" ? "long" : "short"} break.`,
      });
    } else {
      setRun({ phase: "focus", endAt: null, remaining: null });
      showToast({ body: "Break finished — ready for your next focus session." });
    }
  }, [endAt, now, phase, saved.completedSessions, setSaved, setRun, showToast]);

  const toggleRunning = () => {
    if (running) {
      setRun({ phase, endAt: null, remaining: Math.max(1, secondsLeft) });
    } else {
      setRun({ phase, endAt: Date.now() + secondsLeft * 1000, remaining: null });
    }
  };

  const switchPhase = (next: Phase) => setRun({ phase: next, endAt: null, remaining: null });

  const resetCurrent = () => setRun({ phase, endAt: null, remaining: null });

  const skipPhase = () => {
    if (phase === "focus") {
      switchPhase((saved.completedSessions + 1) % 4 === 0 ? "long" : "short");
    } else {
      switchPhase("focus");
    }
  };

  const updateMinutes = (key: "focusMins" | "shortMins" | "longMins", value: string) => {
    setSaved({ ...saved, [key]: value });
    const matchesActive =
      (key === "focusMins" && phase === "focus") ||
      (key === "shortMins" && phase === "short") ||
      (key === "longMins" && phase === "long");
    // Only an idle or paused timer is re-based; a running one keeps its end time
    if (!running && matchesActive) setRun({ phase, endAt: null, remaining: null });
  };

  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressPct / 100);
  const ringColor = phase === "focus" ? "url(#pomo-focus)" : "url(#pomo-break)";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={5} hAlign="center">
          <SegmentedControl
            label="Timer mode"
            value={phase}
            onChange={(v) => switchPhase((v as Phase) || "focus")}
          >
            <SegmentedControlItem value="focus" label="Focus" />
            <SegmentedControlItem value="short" label="Short break" />
            <SegmentedControlItem value="long" label="Long break" />
          </SegmentedControl>

          {/* Circular Liquid Glass timer ring */}
          <div className="relative grid size-[276px] place-items-center sm:size-[296px]">
            <svg viewBox="0 0 276 276" className="absolute inset-0 size-full -rotate-90" aria-hidden>
              <defs>
                <linearGradient id="pomo-focus" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="100%" stopColor="#1d4ed8" />
                </linearGradient>
                <linearGradient id="pomo-break" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#34d399" />
                  <stop offset="100%" stopColor="#0d9488" />
                </linearGradient>
              </defs>
              <circle
                cx="138"
                cy="138"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="12"
                className="text-border/70"
              />
              <circle
                cx="138"
                cy="138"
                r={radius}
                fill="none"
                stroke={ringColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="glass-pill flex size-[224px] flex-col items-center justify-center gap-2 rounded-full border border-border px-4 text-center sm:size-[242px]">
              <Badge
                label={
                  phase === "focus"
                    ? "Focus session"
                    : phase === "short"
                      ? "Short break"
                      : "Long break"
                }
                variant={phase === "focus" ? "blue" : "green"}
              />
              <div className="font-mono text-[48px] font-semibold leading-none tracking-tight text-primary tabular-nums sm:text-[54px]">
                {formatClock(secondsLeft)}
              </div>
              {saved.taskLabel.trim() && (
                <Text type="supporting" color="secondary" className="line-clamp-1 max-w-[170px]">
                  {saved.taskLabel.trim()}
                </Text>
              )}
            </div>
          </div>

          <HStack gap={2} wrap="wrap" hAlign="center">
            <Button
              label={running ? "Pause" : "Start"}
              variant="primary"
              icon={running ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
              onClick={toggleRunning}
            />
            <Button
              label="Reset"
              variant="secondary"
              icon={<RotateCcw className="size-4" aria-hidden />}
              onClick={resetCurrent}
            />
            <Button
              label="Skip"
              variant="ghost"
              icon={<SkipForward className="size-4" aria-hidden />}
              onClick={skipPhase}
            />
          </HStack>
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Session settings</h2>
            <Badge
              label={`${saved.completedSessions} completed`}
              variant="green"
            />
          </HStack>

          <TextInput
            label="Current study task (optional)"
            placeholder="e.g. CSE 220 Lab Report"
            value={saved.taskLabel}
            onChange={(v) => setSaved((s) => ({ ...s, taskLabel: v }))}
          />

          <div className="grid grid-cols-3 gap-2.5">
            <TextInput
              label="Focus (m)"
              inputMode="numeric"
              value={saved.focusMins}
              onChange={(v) => updateMinutes("focusMins", v)}
            />
            <TextInput
              label="Short (m)"
              inputMode="numeric"
              value={saved.shortMins}
              onChange={(v) => updateMinutes("shortMins", v)}
            />
            <TextInput
              label="Long (m)"
              inputMode="numeric"
              value={saved.longMins}
              onChange={(v) => updateMinutes("longMins", v)}
            />
          </div>

          <Button
            label="Reset completed count"
            size="sm"
            variant="ghost"
            onClick={() => setSaved((s) => ({ ...s, completedSessions: 0 }))}
          />

          <div className="flex items-start gap-2 rounded-xl border border-border/80 p-3.5 text-[13px] text-secondary">
            <Timer className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
            <span>Every 4th completed focus block automatically suggests a long break.</span>
          </div>
        </VStack>
      </Card>
    </div>
  );
}
