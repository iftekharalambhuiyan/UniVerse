import type { CSSProperties, ReactNode } from "react";
import {
  Briefcase,
  Bus,
  CalendarClock,
  CalendarDays,
  Home,
  MessageCircle,
  MessagesSquare,
  NotebookPen,
  PackageSearch,
  ShoppingBag,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  icon: LucideIcon;
  name: string;
  does: string;
};

// Ordered by everyday student importance across 3 balanced rows of 4 cards
const features: Feature[] = [
  {
    icon: MessagesSquare,
    name: "Spaces",
    does: "Department and batch hubs for official notices, class updates, and clubs.",
  },
  {
    icon: MessageCircle,
    name: "Messages",
    does: "Direct messages and group chats with instant invites and live unread counts.",
  },
  {
    icon: CalendarClock,
    name: "Deadlines",
    does: "Track assignments, quizzes, and exam countdowns with custom date and time.",
  },
  {
    icon: CalendarDays,
    name: "My Routine",
    does: "Keep your weekly class timetable handy and see your next class live.",
  },
  {
    icon: NotebookPen,
    name: "Notes & Sharing",
    does: "Write notes with photos, organize PDFs, and share folders with classmates.",
  },
  {
    icon: Wrench,
    name: "Tools",
    does: "Built-in PDF Splitter, Presentation Recorder, Background Remover, and more.",
  },
  {
    icon: Users,
    name: "Find Peers",
    does: "Connect with teammates by skill, interest, department, or university.",
  },
  {
    icon: Bus,
    name: "Commute Groups",
    does: "Share rides on your route with verified students and same-gender options.",
  },
  {
    icon: Home,
    name: "Accommodation",
    does: "Find or list seats, rooms, and flats near campus with photo galleries.",
  },
  {
    icon: ShoppingBag,
    name: "Marketplace",
    does: "Buy and sell books, calculators, and lab gear with verified students.",
  },
  {
    icon: PackageSearch,
    name: "Lost & Found",
    does: "Post lost or found items on campus so they return to the real owner.",
  },
  {
    icon: Briefcase,
    name: "Job Board",
    does: "Internships, part-time, and graduate roles from verified employers.",
  },
];

// One hue per card (degrees), fed to .feature-card as --h
const HUES = [215, 200, 350, 265, 38, 160, 235, 145, 325, 285, 18, 220];

/** Compact 3 × 4 grid on the liquid-glass Features band */
export function FeatureGrid({ heading }: { heading: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-5 sm:gap-12 sm:px-10 lg:px-14">
      {heading}
      <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f, i) => (
          <li
            key={f.name}
            style={{ "--h": HUES[i % HUES.length] } as CSSProperties}
            className="feature-card flex min-h-[11rem] flex-col justify-start gap-4 rounded-[20px] p-5 sm:rounded-[22px] sm:p-5"
          >
            <div>
              <span className="feature-card-icon grid size-11 place-items-center">
                <f.icon className="size-6" strokeWidth={1.7} aria-hidden />
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="text-[1.08rem] font-semibold leading-tight tracking-[-0.02em] text-on-ink sm:text-[1.15rem]">
                {f.name}
              </h3>
              <p className="text-pretty text-[13.5px] leading-relaxed text-on-ink-muted">
                {f.does}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
