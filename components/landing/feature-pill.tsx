"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Briefcase,
  Bus,
  CalendarDays,
  Home,
  MessagesSquare,
  NotebookPen,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";

const FEATURES: { label: string; icon: LucideIcon }[] = [
  { label: "Campus updates", icon: MessagesSquare },
  { label: "Shared rides", icon: Bus },
  { label: "Accommodation", icon: Home },
  { label: "Peer connections", icon: Users },
  { label: "Marketplace", icon: ShoppingBag },
  { label: "Job Board", icon: Briefcase },
  { label: "Routines", icon: CalendarDays },
  { label: "Class Notes", icon: NotebookPen },
];

const INTERVAL_MS = 2400;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Fixed-width blue rounded pill that slides through each core UniVerse feature inline. */
export function FeaturePill() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % FEATURES.length);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  const { label, icon: Icon } = FEATURES[index];

  return (
    <MotionConfig reducedMotion="user">
      <span className="sr-only">
        Campus updates, shared rides, accommodation, peer connections, a
        marketplace, a job board, class routines and class notes
      </span>
      <span
        aria-hidden="true"
        className="mr-2.5 inline-grid items-center justify-items-center overflow-hidden rounded-full bg-accent-bg px-5 py-2.5 align-middle text-[18px] leading-none font-semibold text-on-accent shadow-[0_6px_20px_-6px_var(--color-accent)] sm:px-6 sm:py-3 sm:text-[22px]"
      >
        {/* Invisible sizer locks pill width to the widest label + icon so surrounding text never moves */}
        <span className="invisible col-start-1 row-start-1 inline-flex items-center gap-2 whitespace-nowrap">
          <Users className="size-5 shrink-0 sm:size-6" strokeWidth={2.2} />
          <span>Peer connections</span>
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="col-start-1 row-start-1 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Icon className="size-5 shrink-0 sm:size-6" strokeWidth={2.2} />
            <span>{label}</span>
          </motion.span>
        </AnimatePresence>
      </span>
    </MotionConfig>
  );
}
