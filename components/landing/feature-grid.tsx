import type { CSSProperties, ReactNode } from "react";
import {
  Briefcase,
  Bus,
  CalendarDays,
  Home,
  MessagesSquare,
  NotebookPen,
  PackageSearch,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  icon: LucideIcon;
  name: string;
  does: string;
};

// The core six
const features: Feature[] = [
  {
    icon: MessagesSquare,
    name: "Spaces",
    does: "Your department and batch in one place: notices, class updates and shared notes.",
  },
  {
    icon: Bus,
    name: "Commute groups",
    does: "Find students on your route and share the ride to campus. Same-gender groups if you prefer.",
  },
  {
    icon: Home,
    name: "Accommodation",
    does: "List or find a seat, room or flat near campus, and choose which universities can see it.",
  },
  {
    icon: Users,
    name: "Find Peers",
    does: "Find teammates for hackathons, projects and competitions, by skill, at any university.",
  },
  {
    icon: ShoppingBag,
    name: "Marketplace",
    does: "Buy and sell books, calculators and lab gear with verified students. Deals happen in person.",
  },
  {
    icon: Briefcase,
    name: "Job Board",
    does: "Browse full-time, part-time and remote roles from verified employers, and apply with your student profile.",
  },
  {
    icon: PackageSearch,
    name: "Lost & Found",
    does: "Post lost or found items on your campus. Claimers describe the item first so it goes back to the real owner.",
  },
  {
    icon: NotebookPen,
    name: "Notes & Sharing",
    does: "Organize course notes and PDFs in workspaces, and share folders or notes directly with your connections.",
  },
  {
    icon: CalendarDays,
    name: "My Routine",
    does: "Track your weekly class schedule and see which of your friends are in class or free on campus right now.",
  },
];

// One hue per card (degrees), fed to .feature-card as --h
const HUES = [215, 160, 38, 280, 335, 190, 8, 255, 135];

/** Static 3 by 2 grid on the ink panel */
export function FeatureGrid({ heading }: { heading: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-5 sm:gap-14 sm:px-10 lg:px-16">
      {heading}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <li
            key={f.name}
            style={{ "--h": HUES[i % HUES.length] } as CSSProperties}
            className="feature-card flex flex-col justify-start gap-8 rounded-[24px] p-6 sm:min-h-[15rem] sm:rounded-[28px] sm:p-7"
          >
            <div>
              <span className="feature-card-icon grid size-14 place-items-center">
                <f.icon className="size-9" strokeWidth={1.6} aria-hidden />
              </span>
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-[1.25rem] font-semibold leading-tight tracking-[-0.025em] text-on-ink sm:text-[1.5rem]">
                {f.name}
              </h3>
              <p className="text-pretty text-[15px] leading-relaxed text-on-ink-muted">
                {f.does}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
