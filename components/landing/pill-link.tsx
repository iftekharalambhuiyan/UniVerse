import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const sizes = {
  md: { link: "h-11 gap-3 pl-5 pr-1.5 text-sm", dot: "size-8", icon: "size-4" },
  lg: {
    link: "h-14 gap-4 pl-7 pr-2 text-base",
    dot: "size-10",
    icon: "size-5",
  },
};

const tones = {
  accent: {
    link: "bg-accent-bg text-on-accent focus-visible:outline-accent",
    dot: "bg-on-accent/15",
  },
  inverse: {
    link: "bg-on-accent text-accent focus-visible:outline-on-accent",
    dot: "bg-accent-bg text-on-accent",
  },
};

/** The page's one primary action style: a pill with an arrow that nudges on hover */
export function PillLink({
  href,
  children,
  size = "md",
  tone = "accent",
}: {
  href: string;
  children: ReactNode;
  size?: keyof typeof sizes;
  tone?: keyof typeof tones;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group inline-flex w-fit shrink-0 items-center rounded-full font-semibold transition-[scale] duration-120 focus-visible:outline-2 focus-visible:outline-offset-4 active:scale-[0.98]",
        sizes[size].link,
        tones[tone].link,
      )}
    >
      {children}
      <span
        className={cn(
          "grid place-items-center rounded-full transition-transform duration-200 ease-(--ease-out) group-hover:translate-x-0.5",
          sizes[size].dot,
          tones[tone].dot,
        )}
      >
        <ArrowRight className={sizes[size].icon} strokeWidth={2} aria-hidden />
      </span>
    </a>
  );
}
