"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { lenis } from "@/components/motion/motion-root";

const MIN_VISIBLE_MS = 1400;
const MAX_VISIBLE_MS = 2600;
const EXIT_MS = 850;

// Module-level flag resets on full page load / browser refresh, but persists across client-side route navigations
let seenIntro = false;

/**
 * Covers the first paint, then slides up and sets html.ready, which releases the hero entrance and scrolling.
 * Shown only when JS runs (.js); the inline script in the layout releases it after 4s if this never mounts.
 */
export function IntroLoader() {
  const [gone, setGone] = useState(() => seenIntro);

  useEffect(() => {
    const root = document.documentElement;
    if (seenIntro || root.classList.contains("ready")) {
      seenIntro = true;
      try {
        sessionStorage.setItem("universe:intro-seen", "1");
      } catch {}
      root.classList.add("ready");
      lenis?.start();
      queueMicrotask(() => setGone(true));
      return;
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let done = false;
    let removeTimer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      seenIntro = true;
      try {
        sessionStorage.setItem("universe:intro-seen", "1");
      } catch {}
      root.classList.add("ready");
      lenis?.start();
      removeTimer = window.setTimeout(
        () => setGone(true),
        reduce ? 0 : EXIT_MS,
      );
    };

    let minTimer = 0;
    const begin = () =>
      (minTimer = window.setTimeout(finish, reduce ? 200 : MIN_VISIBLE_MS));
    if (document.readyState === "complete") begin();
    else addEventListener("load", begin, { once: true });
    const maxTimer = window.setTimeout(finish, MAX_VISIBLE_MS);

    return () => {
      removeEventListener("load", begin);
      [minTimer, maxTimer, removeTimer].forEach(clearTimeout);
    };
  }, []);

  if (gone) return null;
  return (
    <div
      aria-hidden
      className="loader fixed inset-0 z-[200] items-center justify-center bg-[light-dark(#ffffff,var(--color-ink))] text-[light-dark(var(--color-ink),var(--color-on-ink))]"
    >
      {/* Same oversized title as the footer sign-off, written one letter at a time */}
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <p className="select-none text-[clamp(4rem,15vw,13rem)] font-semibold leading-[0.9] tracking-[-0.06em]">
          {Array.from("UniVerse").map((ch, i) => (
            <span
              key={i}
              className={`loader-letter inline-block ${i >= 3 ? "text-accent-bg" : ""}`}
              style={{ "--i": i } as CSSProperties}
            >
              {ch}
            </span>
          ))}
        </p>
        <p className="select-none text-[clamp(0.875rem,1.4vw,1.125rem)] font-medium tracking-[0.04em] opacity-70">
          One Nation · Every Campus · One Network
        </p>
      </div>
    </div>
  );
}
