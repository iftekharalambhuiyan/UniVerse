"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import NextLink from "next/link";
import { Pause, Play, Square } from "lucide-react";
import { useToast } from "@astryxdesign/core/Toast";
import { onNotice, stopRecording, togglePause, useRecorder } from "@/components/dashboard/tools/presentation-store";

/** Keeps the presentation recorder visible and stoppable from every page, and shows its messages as toasts */
export function RecordingDock() {
  const showToast = useToast();
  const { status, elapsed } = useRecorder();
  const path = usePathname();
  const active = status === "recording" || status === "paused";

  useEffect(() => onNotice((body) => showToast({ body })), [showToast]);

  // Closing or reloading the tab ends the recording, so ask first
  useEffect(() => {
    if (!active) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [active]);

  if (!active || path === "/tools/presentation-recorder") return null;
  const m = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const s = String(elapsed % 60).padStart(2, "0");
  return (
    <div
      role="status"
      className="fixed bottom-4 right-4 z-[100] flex items-center gap-3 rounded-full border border-[var(--lg-border)] px-4 py-2 text-[13px] text-primary [background:var(--lg-surface-strong)] [backdrop-filter:var(--lg-blur-heavy)] [box-shadow:var(--lg-specular),var(--lg-shadow)]"
    >
      <span className={`size-2.5 rounded-full ${status === "paused" ? "bg-amber-400" : "animate-pulse bg-red-500"}`} aria-hidden />
      <NextLink href="/tools/presentation-recorder" className="font-medium hover:underline">
        {status === "paused" ? "Paused" : "Recording"} · {m}:{s}
      </NextLink>
      <button type="button" onClick={togglePause} aria-label={status === "paused" ? "Resume recording" : "Pause recording"} className="grid size-7 place-items-center rounded-full hover:bg-wash">
        {status === "paused" ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
      </button>
      <button type="button" onClick={stopRecording} aria-label="Stop recording" className="grid size-7 place-items-center rounded-full bg-red-500 text-white hover:bg-red-600">
        <Square className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
