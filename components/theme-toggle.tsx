"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useColorMode } from "@/components/theme-mode";

/** Round sun/moon button, sized and styled like the landing nav's menu button */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { isDark, toggle } = useColorMode();
  const Icon = isDark ? Sun : Moon;
  return (
    <MotionConfig reducedMotion="user">
      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
        className={`grid size-10 place-items-center overflow-hidden rounded-full text-primary transition-[background-color,transform] duration-200 hover:bg-muted active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${className}`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? "sun" : "moon"}
            initial={{ rotate: -60, scale: 0.65, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 60, scale: 0.65, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="grid place-items-center"
          >
            <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
          </motion.span>
        </AnimatePresence>
      </button>
    </MotionConfig>
  );
}

