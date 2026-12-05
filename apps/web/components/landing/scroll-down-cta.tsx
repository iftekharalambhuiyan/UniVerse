"use client";

import { ArrowDown } from "lucide-react";
import { MotionConfig, motion } from "motion/react";

/** Dynamic hero scroll-down CTA in blue with a gently bouncing arrow on the right. */
export function ScrollDownCta() {
  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#features"
        className="group inline-flex w-fit items-center gap-2 text-[15px] font-medium text-accent-bg transition-opacity duration-150 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
      >
        <span>Scroll down</span>
        <motion.span
          aria-hidden="true"
          animate={{ y: [-1.5, 2.5, -1.5] }}
          transition={{
            duration: 1.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="inline-flex"
        >
          <ArrowDown className="size-4" strokeWidth={2.2} />
        </motion.span>
      </a>
    </MotionConfig>
  );
}
