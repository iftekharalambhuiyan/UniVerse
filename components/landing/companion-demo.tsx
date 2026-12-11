import type { CSSProperties } from "react";
import { ArrowUp, FileText } from "lucide-react";
import { LogoMark } from "@/components/landing/wordmark";

const order = (i: number) => ({ "--i": i }) as CSSProperties;

// Illustrative exchange and excerpt, not a real university's policy. A picture of the product, so nothing in it is interactive.
export function CompanionDemo() {
  return (
    <figure className="flex flex-col overflow-hidden rounded-[1.75rem] border border-[var(--lg-border)] [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)]">
      <figcaption className="sr-only">
        Example answer from Dishari AI, with the handbook passage it cites
      </figcaption>

      <div
        aria-hidden
        className="flex items-center justify-between gap-4 border-b border-border px-6 py-4"
      >
        <span className="flex items-center gap-3">
          <LogoMark className="size-8" />
          <span className="flex flex-col">
            <span className="text-[15px] font-semibold text-primary">
              Dishari AI
            </span>
            <span className="text-[13px] text-secondary">
              Reads your university&rsquo;s documents
            </span>
          </span>
        </span>
        <span className="flex items-center gap-2 rounded-full bg-official/10 px-3 py-1 text-[13px] font-medium text-official">
          <span className="size-1.5 rounded-full bg-official" />
          Cites sources
        </span>
      </div>

      <div data-reveal="rise" className="flex flex-col gap-6 px-6 py-7">
        <p
          style={order(0)}
          className="ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-accent-bg px-5 py-3.5 text-[15px] font-medium text-on-accent"
        >
          Can I retake a course to improve my grade?
        </p>
        <div style={order(1)} className="flex gap-3.5">
          <LogoMark className="mt-0.5 size-7 shrink-0" />
          <div className="flex min-w-0 flex-col gap-4">
            <p className="text-pretty text-lg leading-relaxed text-primary">
              Yes, once per course. The higher of the two grades counts toward
              your CGPA. Apply through the registrar before the add/drop
              deadline.
            </p>
            <blockquote className="flex flex-col gap-3 rounded-2xl border border-[var(--lg-border-muted)] [background:var(--lg-surface)] p-5">
              <p className="flex items-center justify-between gap-4 text-sm">
                <span className="flex items-center gap-2 font-medium text-primary">
                  <FileText
                    className="size-4 text-secondary"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  Undergraduate Handbook
                </span>
                <span className="rounded-full bg-official/10 px-2.5 py-1 font-medium text-official">
                  Page 24
                </span>
              </p>
              <p className="text-[15px] leading-relaxed text-secondary">
                A student may{" "}
                <mark className="rounded-sm bg-accent-muted px-0.5 text-primary">
                  repeat a course once to improve the grade, and the higher
                  grade is counted
                </mark>{" "}
                in the cumulative GPA.
              </p>
            </blockquote>
          </div>
        </div>
      </div>

      <div aria-hidden className="px-4 pb-4">
        <span className="flex items-center justify-between gap-3 rounded-full border border-[var(--lg-border-muted)] [background:var(--lg-surface)] py-2 pl-5 pr-2 text-[15px] text-secondary">
          Ask about rules, fees or deadlines
          <span className="grid size-9 place-items-center rounded-full bg-accent-bg text-on-accent">
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </span>
        </span>
      </div>
    </figure>
  );
}
