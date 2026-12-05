import type { ReactNode } from "react";
import {
  Briefcase,
  Bus,
  Home,
  MessagesSquare,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  icon: LucideIcon;
  name: string;
  audience: string;
  does: string;
};

// The core six
const features: Feature[] = [
  {
    icon: MessagesSquare,
    name: "Campus Spaces",
    audience: "Your campus",
    does: "Your department and batch in one place: notices, class updates and shared notes.",
  },
  {
    icon: Bus,
    name: "Commute groups",
    audience: "Your campus",
    does: "Find students on your route and share the ride to campus. Same-gender groups if you prefer.",
  },
  {
    icon: Home,
    name: "Accommodation",
    audience: "You decide",
    does: "List or find a seat, room or flat near campus, and choose which universities can see it.",
  },
  {
    icon: Users,
    name: "Find Peers",
    audience: "Every campus",
    does: "Find teammates for hackathons, projects and competitions, by skill, at any university.",
  },
  {
    icon: ShoppingBag,
    name: "Marketplace",
    audience: "Every campus",
    does: "Buy and sell books, calculators and lab gear with verified students. Deals happen in person.",
  },
  {
    icon: Briefcase,
    name: "Job Board",
    audience: "Every campus",
    does: "Browse full-time, part-time and remote roles from verified employers, and apply with your student profile.",
  },
];

/** Static 3 by 2 grid on the ink panel */
export function FeatureGrid({ heading }: { heading: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-14 px-6 sm:px-10 lg:px-16">
      {heading}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <li
            key={f.name}
            className="flex min-h-[16rem] flex-col justify-between gap-10 rounded-[28px] bg-on-ink/[0.045] p-7 ring-1 ring-on-ink/[0.08] transition-colors duration-200 hover:bg-on-ink/[0.07]"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="grid size-12 place-items-center rounded-2xl bg-ink-accent/15 text-ink-accent">
                <f.icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="rounded-full px-3 py-1 text-[13px] font-medium text-on-ink-muted ring-1 ring-on-ink/15">
                {f.audience}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-on-ink">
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
