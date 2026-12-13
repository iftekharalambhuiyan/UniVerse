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
    without: "Anyone can join Facebook groups and pose as a student.",
    title: "Verified campus community only",
    body: "Every member is confirmed by university email or student ID.",
  },
  {
    icon: Megaphone,
    without: "Exam notices and deadlines get buried under random posts.",
    title: "Notices that actually reach you",
    body: "Campus-scoped updates, reminders, and deadlines in one feed.",
  },
  {
    icon: Car,
    without: "Splitting rides with strangers from unmoderated comment threads.",
    title: "Trusted commute groups",
    body: "Verified students only, with strict same-gender ride options.",
  },
  {
    icon: EyeOff,
    without: "Sharing your phone number publicly just to ask a question.",
    title: "Built-in privacy & anonymous posting",
    body: "Chat securely in-app and post anonymously whenever you need.",
  },
  {
    icon: Sparkles,
    without: "Digging through 80-page handbooks for one policy or date.",
    title: "Dishari AI cites the exact page",
    body: "Instant answers pulled straight from your university's documents.",
  },
  {
    icon: LayoutGrid,
    without: "Juggling 10+ apps, scattered Drive links, and messy group chats.",
    title: "Everything campus life needs in one hub",
    body: "Notes, study tools, peers, jobs, marketplace, and group chat together.",
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

/** Comparison table where each "Without UniVerse" point is crossed out row by row on scroll while staying clearly readable. */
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
            <col className="w-[44%]" />
            <col />
          </colgroup>
          <thead>
            <tr className="border-b border-on-ink/10 text-sm font-semibold">
              <th
                scope="col"
                className="bg-on-ink/[0.04] px-5 py-4 text-center text-on-ink sm:px-7"
              >
                <span className="flex items-center justify-center gap-2">
                  <X className="size-4 text-red-500" strokeWidth={2.25} aria-hidden />
                  Without UniVerse
                </span>
              </th>
              <th
                scope="col"
                className="border-l border-on-ink/10 bg-ink-accent/[0.10] px-5 py-4 text-center text-on-ink sm:px-7"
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
                <td className="px-5 py-4 text-center align-middle text-[14px] font-medium leading-snug text-on-ink sm:px-7 sm:text-[15px]">
                  <motion.span
                    initial={{ backgroundSize: "0% 1.5px", opacity: 1 }}
                    animate={
                      inView
                        ? { backgroundSize: "100% 1.5px", opacity: 0.92 }
                        : { backgroundSize: "0% 1.5px", opacity: 1 }
                    }
                    transition={{
                      duration: 0.55,
                      delay: 0.4 + i * 0.3,
                      ease: EASE,
                    }}
                    style={{
                      backgroundImage:
                        "linear-gradient(rgba(220, 38, 38, 0.58), rgba(220, 38, 38, 0.58))",
                      backgroundRepeat: "no-repeat",
                      backgroundPosition: "0 54%",
                      boxDecorationBreak: "clone",
                      WebkitBoxDecorationBreak: "clone",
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
