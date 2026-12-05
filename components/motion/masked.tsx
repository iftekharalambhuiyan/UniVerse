import type { CSSProperties } from "react";

/** Splits text into words that each rise from behind a clip box (.line in globals.css). Plays when an ancestor gets .is-in. */
export function Masked({
  text,
  delay = 0,
  stagger = 70,
  accent = [],
}: {
  text: string;
  delay?: number;
  stagger?: number;
  /** Words shown in Campus Blue */
  accent?: string[];
}) {
  const words = text.split(" ");
  return words.map((w, i) => (
    <span key={i}>
      <span className="line">
        <span
          style={
            { "--l": 0, "--d": `${delay + i * stagger}ms` } as CSSProperties
          }
          className={accent.includes(w) ? "text-accent-bg" : undefined}
        >
          {w}
        </span>
      </span>
      {i < words.length - 1 && " "}
    </span>
  ));
}
