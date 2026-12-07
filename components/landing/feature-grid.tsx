import type { ReactNode } from "react";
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

/** Static 3 by 2 grid on the ink panel */
export function FeatureGrid({ heading }: { heading: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-5 sm:gap-14 sm:px-10 lg:px-16">
      {heading}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <li
            key={f.name}
            className="flex flex-col justify-between gap-6 rounded-[24px] bg-on-ink/[0.045] p-5 ring-1 sm:min-h-[16rem] sm:gap-10 sm:rounded-[28px] sm:p-7 ring-on-ink/[0.08] transition-colors duration-200 hover:bg-on-ink/[0.07]"
          >
            <div>
              <span className="grid size-12 place-items-center rounded-2xl bg-ink-accent/15 text-ink-accent">
                <f.icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
              </span>
            </div>
            <div className="flex flex-col gap-3">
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
