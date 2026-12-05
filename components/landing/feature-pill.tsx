"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Bus,
  Home,
  MessagesSquare,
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
        Campus updates, shared rides, accommodation, peer connections and a
        marketplace
      </span>
      <span
        aria-hidden="true"
        className="mr-2.5 inline-grid items-center justify-items-center overflow-hidden rounded-full bg-accent-bg px-3.5 py-1.5 align-middle text-[14px] leading-none font-semibold text-on-accent shadow-[0_1px_2px_rgb(0_0_0/0.08)] sm:text-[15px]"
      >
        {/* Invisible sizer locks pill width to the widest label + icon so surrounding text never moves */}
        <span className="invisible col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap">
          <Users className="size-3.5 shrink-0 sm:size-4" strokeWidth={2.2} />
          <span>Peer connections</span>
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={label}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Icon className="size-3.5 shrink-0 sm:size-4" strokeWidth={2.2} />
            <span>{label}</span>
          </motion.span>
        </AnimatePresence>
      </span>
    </MotionConfig>
  );
}
