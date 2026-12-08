import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** The mark: a Campus Blue disc, a U for university, and a small body in orbit for the verse */
export function LogoMark({
  className,
  inverse = false,
}: {
  className?: string;
  inverse?: boolean;
}) {
  // Full class names: Tailwind only generates classes it can read in the source
  const [stroke, fill] = inverse
    ? ["stroke-accent-bg", "fill-accent-bg"]
    : ["stroke-on-accent", "fill-on-accent"];
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("shrink-0", className)}>
      <circle
        cx="16"
        cy="16"
        r="16"
        className={inverse ? "fill-on-accent" : "fill-accent-bg"}
      />
      <path
        d="M10.25 11v5.75a5.75 5.75 0 0 0 11.5 0V11"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className={stroke}
      />
      <circle cx="25" cy="7" r="2.1" className={fill} />
    </svg>
  );
}

const letter = (i: number) => ({ "--i": i }) as CSSProperties;

// Mark plus wordmark, "Verse" in Campus Blue; letters settle in once with the hero entrance (.reveal), static under reduced motion.
// inverse: white version for blue backgrounds, where the blue parts would vanish
export function Wordmark({
  className,
  animate = false,
  inverse = false,
}: {
  className?: string;
  animate?: boolean;
  inverse?: boolean;
}) {
  const blue = inverse ? "text-on-accent/75" : "text-accent";
  const badge = (
    <span
      className={cn(
        "ml-[1em] mt-[1.7em] self-start rounded-[0.35em] border border-current py-[0.2em] pl-[0.5em] pr-[0.32em] font-mono text-[0.25em] font-semibold leading-none tracking-[0.18em]",
        blue,
      )}
    >
      BD
    </span>
  );
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[0.4em] font-semibold leading-none tracking-[-0.035em]",
        inverse ? "text-on-accent" : "text-primary",
        className,
      )}
    >
      <LogoMark
        inverse={inverse}
        className={cn("size-[1.3em]", animate && "reveal")}
      />
      {animate ? (
        <>
          <span className="sr-only">UniVerse BD</span>
          <span aria-hidden className="inline-flex items-baseline">
            {Array.from("UniVerse").map((ch, i) => (
              <span
                key={i}
                className={cn("inline-block", i >= 3 && blue, "reveal")}
                style={letter(i + 1)}
              >
                {ch}
              </span>
            ))}
            {/* As in logo.png: a small outlined badge, its top level with the capitals (they start 0.425em into the line box) */}
            {badge}
          </span>
        </>
      ) : (
        <span className="inline-flex items-baseline">
          <span>
            Uni<span className={blue}>Verse</span>
          </span>
          <span className="sr-only"> </span>
          {badge}
        </span>
      )}
    </span>
  );
}
