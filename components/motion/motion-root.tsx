"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

/** The page's Lenis instance, for the loader to release scrolling */
export let lenis: Lenis | undefined;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Page-wide motion, mounted once:
 * - Lenis smooth scrolling (skipped under reduced motion), anchor links included
 * - [data-reveal] elements get .is-in the first time they enter the viewport (CSS does the rest)
 * - [data-px] / [data-py] elements drift between two percentages as they cross the viewport
 */
export function MotionRoot() {
  useEffect(() => {
    const root = document.documentElement;

    let frame = 0;
    if (!reduced()) {
      lenis = new Lenis({
        anchors: { offset: -88 },
        // Dropdown result lists and modal dialogs scroll natively, not the page
        prevent: (node) => !!node.closest('[role="listbox"], dialog, [data-lenis-prevent]'),
      });
      if (!root.classList.contains("ready")) lenis.stop();
      const raf = (t: number) => {
        lenis?.raf(t);
        frame = requestAnimationFrame(raf);
      };
      frame = requestAnimationFrame(raf);
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px 80px 0px" },
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    const drifters = reduced()
      ? []
      : Array.from(
          document.querySelectorAll<HTMLElement>("[data-px], [data-py]"),
        );
    const range = (el: HTMLElement, key: "px" | "py") =>
      (el.dataset[key] ?? "0 0").split(" ").map(Number);
    const drift = () => {
      const vh = innerHeight;
      for (const el of drifters) {
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        const [x0, x1] = range(el, "px");
        const [y0, y1] = range(el, "py");
        el.style.translate = `${x0 + (x1 - x0) * p}% ${y0 + (y1 - y0) * p}%`;
      }
    };
    drift();
    addEventListener("scroll", drift, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      lenis?.destroy();
      lenis = undefined;
      io.disconnect();
      removeEventListener("scroll", drift);
    };
  }, []);

  return null;
}
