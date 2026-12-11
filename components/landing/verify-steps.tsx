import type { CSSProperties, ReactNode } from "react";
import { BadgeCheck, Mail } from "lucide-react";

// Typing timeline (ms after the steps scroll into view): the email, then the code, then the badge
const EMAIL = "you@du.ac.bd";
const CODE_AT = 1800;
const at = (ms: number) => ({ "--t": `${ms}ms` }) as CSSProperties;

const field =
  "verify-field";

/** Each step shows the piece of the real flow it describes */
const steps: { name: string; body: string; art: ReactNode }[] = [
  {
    name: "Use your university email",
    body: "Pick your university and enter the address it gave you.",
    art: (
      <span
        className={`flex h-12 w-full max-w-[17rem] items-center gap-2.5 rounded-xl px-4 text-[15px] text-primary ${field}`}
      >
        <Mail className="size-4 shrink-0 text-secondary" strokeWidth={1.5} />
        <span>
          {Array.from(EMAIL).map((ch, i) => (
            <span key={i} className="type-char" style={at(500 + i * 85)}>
              {ch}
            </span>
          ))}
        </span>
        <span className="type-caret -ml-1.5 h-5 w-0.5 rounded-full bg-accent-bg" />
      </span>
    ),
  },
  {
    name: "Enter the code",
    body: "No student email? Upload your ID card for a manual review instead.",
    art: (
      <span className="relative flex gap-2">
        {["4", "8", "2", "9", "", ""].map((d, i) => (
          <span
            key={i}
            className={`grid h-13 w-10 place-items-center rounded-lg text-xl font-semibold tabular-nums text-primary ${field}`}
          >
            {d && (
              <span className="type-char" style={at(CODE_AT + (i + 1) * 300)}>
                {d}
              </span>
            )}
          </span>
        ))}
        {/* The focus ring walks box to box as the digits land (one box = 2.5rem + 0.5rem gap); it rests on the fifth */}
        <span
          className="code-cursor pointer-events-none absolute left-0 top-0 h-13 w-10 translate-x-[12rem] rounded-lg ring-2 ring-accent"
          style={at(CODE_AT)}
        />
      </span>
    ),
  },
  {
    name: "Get your verified badge",
    body: "It sits on your profile, so people know they're talking to a student.",
    art: (
      <span
        className={`flex items-center gap-3 rounded-full py-2 pl-2 pr-5 ${field}`}
      >
        <span className="grid size-10 place-items-center rounded-full bg-accent-muted text-sm font-semibold text-accent">
          NJ
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-[15px] font-semibold text-primary">
            Nusrat Jahan
            <BadgeCheck
              className="verify-pop size-4 text-accent"
              strokeWidth={2}
              style={at(CODE_AT + 1500)}
            />
          </span>
          <span className="text-[13px] text-secondary">
            BUET, verified student
          </span>
        </span>
      </span>
    ),
  },
];

export function VerifySteps() {
  return (
    <ol data-reveal="rise" className="grid gap-12 md:grid-cols-3 md:gap-6">
      {steps.map((s, i) => (
        <li
          key={s.name}
          style={{ "--i": i } as CSSProperties}
          className="flex flex-col gap-7"
        >
          <div
            aria-hidden
            className="grid h-52 place-items-center rounded-[28px] border border-[var(--lg-border)] [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)] px-6"
          >
            {s.art}
          </div>
          <div className="flex flex-col gap-2 px-1">
            <p className="text-sm font-medium tabular-nums text-accent">
              Step {i + 1}
            </p>
            <h3 className="text-[1.375rem] font-semibold leading-tight tracking-[-0.02em] text-primary">
              {s.name}
            </h3>
            <p className="max-w-[36ch] text-pretty leading-relaxed text-secondary">
              {s.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
