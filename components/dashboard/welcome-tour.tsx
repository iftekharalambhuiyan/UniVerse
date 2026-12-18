"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  CalendarClock,
  CalendarDays,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  House,
  LayoutGrid,
  MessageCircle,
  Newspaper,
  NotebookPen,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@astryxdesign/core/Button";

const TOUR_PENDING_KEY = "universe:onboarding-tour";
const TOUR_DONE_KEY = "universe:onboarding-done";

type TourItem = {
  icon: LucideIcon;
  label: string;
  desc: string;
  color: string;
};

type TourStep = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  items: TourItem[];
};

const STEPS: TourStep[] = [
  {
    title: "Welcome to UniVerse BD",
    subtitle:
      "Your verified university network is ready. Here is a quick tour of your Home dashboard and sidebar tabs so you can find everything fast.",
    icon: Sparkles,
    items: [
      {
        icon: House,
        label: "Home Overview",
        desc: "See your live class routine, upcoming deadlines, campus feed highlights, and profile completion at a glance.",
        color: "text-blue-500",
      },
      {
        icon: Sparkles,
        label: "Music & Focus",
        desc: "Play copyright-free study music from the bar next to your profile completion tracker.",
        color: "text-indigo-500",
      },
    ],
  },
  {
    title: "Campus Feed, Spaces & Schedule",
    subtitle: "Stay on top of classes, clubs, and what is happening around campus.",
    icon: LayoutGrid,
    items: [
      {
        icon: Newspaper,
        label: "Feed",
        desc: "Share campus spots, exam thoughts, polls, and food recommendations.",
        color: "text-lime-500",
      },
      {
        icon: LayoutGrid,
        label: "Spaces",
        desc: "Join official university clubs and student-run groups.",
        color: "text-orange-500",
      },
      {
        icon: CalendarClock,
        label: "Deadlines",
        desc: "Track assignments, quizzes, and exam countdowns.",
        color: "text-rose-500",
      },
      {
        icon: CalendarDays,
        label: "Routine",
        desc: "Keep your weekly class and lab timetable organized.",
        color: "text-violet-500",
      },
    ],
  },
  {
    title: "Notes, Student Tools & Dishari AI",
    subtitle: "Everything you need for studying, files, and university questions.",
    icon: NotebookPen,
    items: [
      {
        icon: NotebookPen,
        label: "My Notes",
        desc: "Write personal study notes and attach photos.",
        color: "text-amber-500",
      },
      {
        icon: Share2,
        label: "Shared Notes",
        desc: "Browse and download lecture notes shared by peers.",
        color: "text-teal-500",
      },
      {
        icon: Wrench,
        label: "Tools",
        desc: "PDF Splitter, Presentation Recorder, Background Remover & more.",
        color: "text-emerald-500",
      },
      {
        icon: Sparkles,
        label: "Dishari AI",
        desc: "Ask questions about your university handbooks, notices, and policies.",
        color: "text-blue-500",
      },
    ],
  },
  {
    title: "Campus Life, Peers & Careers",
    subtitle: "Connect with students across universities and manage daily campus life.",
    icon: Users,
    items: [
      {
        icon: Users,
        label: "Find Peers & Messages",
        desc: "Discover students by skills or interests and chat 1-on-1 or in groups.",
        color: "text-blue-500",
      },
      {
        icon: Car,
        label: "Commute & Accommodation",
        desc: "Share rides with classmates and browse verified student housing.",
        color: "text-emerald-500",
      },
      {
        icon: ShoppingBag,
        label: "Marketplace & Lost & Found",
        desc: "Buy/sell textbooks and gear or report lost campus items.",
        color: "text-fuchsia-500",
      },
      {
        icon: Briefcase,
        label: "Job Board",
        desc: "Explore internships and graduate roles tailored for students.",
        color: "text-indigo-500",
      },
    ],
  },
  {
    title: "Complete Your Profile",
    subtitle:
      "Head to Settings anytime to add your profile photo, skills, interests, and bio—and preview how peers and recruiters see you.",
    icon: Settings,
    items: [
      {
        icon: Settings,
        label: "Settings & Profile",
        desc: "Boost your profile completion, customize your theme, and manage active sessions.",
        color: "text-blue-500",
      },
      {
        icon: MessageCircle,
        label: "You're All Set",
        desc: "Explore any tab from the left sidebar whenever you're ready.",
        color: "text-emerald-500",
      },
    ],
  },
];

export function WelcomeTour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    try {
      const pending = localStorage.getItem(TOUR_PENDING_KEY) === "pending";
      const done = localStorage.getItem(TOUR_DONE_KEY) === "1";
      if (pending && !done) {
        setOpen(true);
      }
    } catch {}
  }, []);

  const finish = () => {
    setOpen(false);
    try {
      localStorage.removeItem(TOUR_PENDING_KEY);
      localStorage.setItem(TOUR_DONE_KEY, "1");
    } catch {}
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      else if (e.key === "ArrowRight") {
        if (step < STEPS.length - 1) setStep((s) => s + 1);
        else finish();
      } else if (e.key === "ArrowLeft") {
        setStep((s) => Math.max(0, s - 1));
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open, step]);

  if (!open) return null;

  const current = STEPS[step];
  const HeaderIcon = current.icon;
  const isLast = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-tour-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-3xl border border-blue-200/60 bg-white/95 p-6 shadow-2xl backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/95">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-blue-500/12 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400">
              <HeaderIcon className="size-5" aria-hidden />
            </div>
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Step {step + 1} of {STEPS.length}
              </p>
              <h2
                id="welcome-tour-title"
                className="text-lg font-semibold text-primary sm:text-xl"
              >
                {current.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label="Skip walkthrough"
            className="grid size-8 place-items-center rounded-full text-secondary transition-colors hover:bg-muted hover:text-primary"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-blue-100 dark:bg-white/10">
          <div
            className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-400"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-secondary">
          {current.subtitle}
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {current.items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-start gap-3 rounded-2xl border border-border/80 bg-muted/40 p-3"
              >
                <div className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-surface shadow-xs">
                  <Icon className={`size-4 ${item.color}`} aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-primary">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-[12px] leading-snug text-secondary">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={finish}
            className="text-[13px] font-medium text-secondary transition-colors hover:text-primary"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button
                label="Back"
                size="sm"
                variant="ghost"
                icon={<ChevronLeft className="size-4" aria-hidden />}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              />
            )}
            <Button
              label={isLast ? "Get started" : "Next"}
              size="sm"
              variant="primary"
              icon={
                isLast ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <ChevronRight className="size-4" aria-hidden />
                )
              }
              onClick={() => {
                if (isLast) finish();
                else setStep((s) => s + 1);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
