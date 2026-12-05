"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Scroll-driven effects (GSAP ScrollTrigger), mounted once; all skipped under reduced motion.
 * [data-scrub] its .scrub-word children fill in as the block crosses the viewport
 * [data-grow]  a panel grows to full width as it arrives
 */
export function ScrollFx() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-scrub]").forEach((el) =>
        gsap.to(el.querySelectorAll(".scrub-word"), {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 80%",
            // Last thing on the page and partly cut off by the footer's edge: finish at the final scroll position
            end: () => ScrollTrigger.maxScroll(window),
            scrub: true,
          },
        }),
      );

      gsap.utils.toArray<HTMLElement>("[data-grow]").forEach((el) =>
        gsap.from(el, {
          scale: 0.94,
          borderRadius: "3rem",
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "top 35%",
            scrub: true,
          },
        }),
      );
    });

    return () => mm.revert();
  }, []);

  return null;
}
