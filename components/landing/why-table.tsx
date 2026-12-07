"use client";

import { useRef } from "react";
import { MotionConfig, motion, useInView } from "motion/react";
import {
  BadgeCheck,
  Car,
  Check,
  EyeOff,
  LayoutGrid,
  Megaphone,
  Sparkles,
  X,
  type LucideIcon,
} from "lucide-react";

type Reason = {
  icon: LucideIcon;
  without: string;
  title: string;
  body: string;
};

const REASONS: Reason[] = [
  {
    icon: BadgeCheck,
    without: "Anyone can claim to be a student.",
    title: "Only verified students",
    body: "Checked by university email or ID.",
  },
  {
    icon: Megaphone,
    without: "Notices get lost in crowded groups.",
    title: "Notices reach your batch",
    body: "And never leave your campus.",
  },
  {
    icon: Car,
    without: "Rides with strangers from the comments.",
    title: "Rides with verified students",
    body: "Same-gender groups if you prefer.",
  },
  {
    icon: EyeOff,
    without: "Phone numbers posted for everyone.",
    title: "Your number stays private",
    body: "Shared only when you accept.",
  },
  {
    icon: Sparkles,
    without: "Rules buried in long PDFs.",
    title: "Answers with the page",
    body: "Dishari quotes your university's documents.",
  },
  {
    icon: LayoutGrid,
    without: "A dozen groups for everything.",
    title: "One app for campus life",
    body: "Rides, rooms, peers, the market, lost & found.",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** Comparison table where each "Without UniVerse" point is gradually crossed out row by row on scroll. */
export function WhyTable() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={ref}
        className="overflow-hidden rounded-[1.5rem] ring-1 ring-on-ink/10"
      >
        <table className="w-full table-fixed border-collapse text-left">
          <caption className="sr-only">
            Student life without UniVerse and with UniVerse
          </caption>
          <colgroup>
            <col className="w-[42%]" />
            <col />
          </colgroup>
          <thead>
            <tr className="border-b border-on-ink/10 text-sm font-semibold">
              <th
                scope="col"
                className="bg-on-ink/[0.03] px-5 py-4 text-center text-on-ink-muted sm:px-7"
              >
                <span className="flex items-center justify-center gap-2">
                  <X className="size-4" strokeWidth={2} aria-hidden />
                  Without UniVerse
                </span>
              </th>
              <th
                scope="col"
                className="border-l border-on-ink/10 bg-ink-accent/[0.08] px-5 py-4 text-center text-on-ink sm:px-7"
              >
                <span className="flex items-center justify-center gap-2">
                  <Check
                    className="size-4 text-ink-accent"
                    strokeWidth={2.25}
                    aria-hidden
                  />
                  <span>
                    With Uni<span className="text-ink-accent">Verse</span>
                  </span>
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {REASONS.map((r, i) => (
              <motion.tr
                key={r.title}
                initial={{ opacity: 0, y: 18 }}
                animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
                transition={{
                  duration: 0.35,
                  delay: i * 0.04,
                  ease: EASE,
                }}
                className="border-b border-on-ink/10 last:border-b-0"
              >
                <td className="px-5 py-4 text-center align-middle text-[14px] leading-snug text-on-ink-muted sm:px-7 sm:text-[15px]">
                  <motion.span
                    initial={{ backgroundSize: "0% 1.5px", opacity: 1 }}
                    animate={
                      inView
                        ? { backgroundSize: "100% 1.5px", opacity: 0.5 }
                        : { backgroundSize: "0% 1.5px", opacity: 1 }
                    }
                    transition={{
                      duration: 0.6,
                      delay: 0.45 + i * 0.35,
                      ease: EASE,
                    }}
                    style={{
                      backgroundImage:
                        "linear-gradient(currentColor, currentColor)",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "0 55%",
                    }}
                  >
                    {r.without}
                  </motion.span>
                </td>
                <td className="border-l border-on-ink/10 bg-ink-accent/[0.04] px-5 py-4 text-center align-middle sm:px-7">
                  <span className="flex flex-col items-center gap-1">
                    <span className="flex items-center justify-center gap-2 text-[15px] font-semibold leading-snug text-on-ink sm:text-[16px]">
                      <r.icon
                        className="hidden size-4 shrink-0 text-ink-accent sm:block"
                        strokeWidth={2}
                        aria-hidden
                      />
                      {r.title}
                    </span>
                    <span className="text-[13px] leading-snug text-on-ink-muted sm:text-[14px]">
                      {r.body}
                    </span>
                  </span>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </MotionConfig>
  );
}
