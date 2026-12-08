"use client";

import { useEffect, useRef, useState } from "react";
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
  const [phase, setPhase] = useState<Phase>("focus");
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(() => minsFor("focus", saved) * 60);
  const phaseRef = useRef(phase);
  const savedRef = useRef(saved);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    savedRef.current = saved;
  }, [saved]);

  const totalSeconds = minsFor(phase, saved) * 60;
  const progressPct = totalSeconds > 0 ? Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100)) : 0;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setRunning(false);
        playChime();
        const curPhase = phaseRef.current;
        const curSaved = savedRef.current;
        if (curPhase === "focus") {
          const nextCount = curSaved.completedSessions + 1;
          setSaved((s) => ({ ...s, completedSessions: nextCount }));
          const nextPhase: Phase = nextCount % 4 === 0 ? "long" : "short";
          setPhase(nextPhase);
          showToast({
            body: `Focus session complete! Time for a ${nextPhase === "long" ? "long" : "short"} break.`,
          });
          return minsFor(nextPhase, curSaved) * 60;
        }
        setPhase("focus");
        showToast({ body: "Break finished — ready for your next focus session." });
        return minsFor("focus", curSaved) * 60;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, setSaved, showToast]);

  const switchPhase = (next: Phase) => {
    setRunning(false);
    setPhase(next);
    setSecondsLeft(minsFor(next, saved) * 60);
  };

  const resetCurrent = () => {
    setRunning(false);
    setSecondsLeft(minsFor(phase, saved) * 60);
  };

  const skipPhase = () => {
    setRunning(false);
    if (phase === "focus") {
      const nextPhase: Phase = (saved.completedSessions + 1) % 4 === 0 ? "long" : "short";
      switchPhase(nextPhase);
    } else {
      switchPhase("focus");
    }
  };

  const updateMinutes = (key: "focusMins" | "shortMins" | "longMins", value: string) => {
    const nextSaved = { ...saved, [key]: value };
    setSaved(nextSaved);
    if (!running) {
      const matchesActive =
        (key === "focusMins" && phase === "focus") ||
        (key === "shortMins" && phase === "short") ||
        (key === "longMins" && phase === "long");
      if (matchesActive) {
        setSecondsLeft(minsFor(phase, nextSaved) * 60);
      }
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={5}>
          <SegmentedControl
            label="Timer mode"
            value={phase}
            onChange={(v) => switchPhase((v as Phase) || "focus")}
          >
            <SegmentedControlItem value="focus" label="Focus" />
            <SegmentedControlItem value="short" label="Short break" />
            <SegmentedControlItem value="long" label="Long break" />
          </SegmentedControl>

          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-surface px-6 py-8 text-center">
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
            <div className="font-mono text-[60px] font-semibold leading-none tracking-tight text-primary tabular-nums sm:text-[72px]">
              {formatClock(secondsLeft)}
            </div>
            <div className="h-2 w-full max-w-[360px] overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-accent-bg transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {saved.taskLabel.trim() && (
              <Text type="supporting" color="secondary">
                Working on: <strong className="text-primary">{saved.taskLabel.trim()}</strong>
              </Text>
            )}

            <HStack gap={2} wrap="wrap" hAlign="center">
              <Button
                label={running ? "Pause" : "Start"}
                variant="primary"
                icon={running ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
                onClick={() => setRunning((r) => !r)}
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
          </div>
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
