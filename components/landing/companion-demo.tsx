"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { ArrowUp, FileText, RotateCcw } from "lucide-react";
import { LogoMark } from "@/components/landing/wordmark";

const QUESTION = "Can I retake a course to improve my grade?";
const ANSWER =
  "Yes, once per course. The higher of the two grades counts toward your CGPA. Apply through the registrar before the add/drop deadline.";

type Phase = "idle" | "typing-q" | "thinking" | "streaming" | "done";

// Illustrative exchange and excerpt, not a real university's policy.
export function CompanionDemo() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.45 });
  const [phase, setPhase] = useState<Phase>("idle");
  const [typedQ, setTypedQ] = useState("");
  const [typedA, setTypedA] = useState("");
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (!inView && runId === 0) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setTypedQ(QUESTION);
      setTypedA(ANSWER);
      setPhase("done");
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const wait = (ms: number, fn: () => void) => {
      const t = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timers.push(t);
    };

    setTypedQ("");
    setTypedA("");
    setPhase("typing-q");

    // 1. Type the user's question into the input box
    let qi = 0;
    const typeNextQ = () => {
      if (cancelled) return;
      qi += 1;
      setTypedQ(QUESTION.slice(0, qi));
      if (qi < QUESTION.length) {
        wait(28 + (QUESTION[qi] === " " ? 18 : 0), typeNextQ);
      } else {
        // 2. Brief pause, then send & show thinking state
        wait(380, () => {
          setPhase("thinking");
          // 3. After thinking, stream the answer
          wait(1150, () => {
            setPhase("streaming");
            let ai = 0;
            const streamNextA = () => {
              if (cancelled) return;
              ai += 2;
              setTypedA(ANSWER.slice(0, ai));
              if (ai < ANSWER.length) {
                wait(18, streamNextA);
              } else {
                setTypedA(ANSWER);
                wait(220, () => setPhase("done"));
              }
            };
            streamNextA();
          });
        });
      }
    };
    wait(300, typeNextQ);

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [inView, runId]);

  const replay = () => setRunId((r) => r + 1);
  const sent = phase === "thinking" || phase === "streaming" || phase === "done";

  return (
    <figure
      ref={ref}
      className="flex flex-col overflow-hidden rounded-[1.75rem] border border-[var(--lg-border)] [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)]"
    >
      <figcaption className="sr-only">
        Example answer from Dishari AI, with the handbook passage it cites
      </figcaption>

      <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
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
        {phase === "done" && (
          <button
            type="button"
            onClick={replay}
            aria-label="Replay Dishari AI demo"
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[12px] font-medium text-secondary transition-colors hover:border-blue-500/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
          >
            <RotateCcw className="size-3" aria-hidden />
            <span>Replay</span>
          </button>
        )}
      </div>

      <div className="flex min-h-[290px] flex-col justify-end gap-5 px-6 py-7">
        {sent && (
          <p className="ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-accent-bg px-5 py-3.5 text-[15px] font-medium text-on-accent motion-safe:animate-[reveal_280ms_var(--ease-out)_both]">
            {QUESTION}
          </p>
        )}

        {phase === "thinking" && (
          <div className="flex items-center gap-3.5 motion-safe:animate-[reveal_240ms_var(--ease-out)_both]">
            <LogoMark className="size-7 shrink-0" />
            <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--lg-border-muted)] px-4 py-2.5 text-[13.5px] text-secondary [background:var(--lg-surface)]">
              <span className="inline-flex items-center gap-1" aria-hidden>
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:0ms]" />
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]" />
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]" />
              </span>
              <span>Searching your university handbook…</span>
            </div>
          </div>
        )}

        {(phase === "streaming" || phase === "done") && (
          <div className="flex gap-3.5">
            <LogoMark className="mt-0.5 size-7 shrink-0" />
            <div className="flex min-w-0 flex-col gap-4">
              <p className="text-pretty text-[16.5px] leading-relaxed text-primary sm:text-lg">
                {typedA}
                {phase === "streaming" && (
                  <span
                    aria-hidden
                    className="ml-0.5 inline-block h-4 w-[2px] animate-pulse bg-blue-500 align-middle"
                  />
                )}
              </p>
              {phase === "done" && (
                <blockquote className="flex flex-col gap-2.5 rounded-2xl border border-[var(--lg-border-muted)] p-4 [background:var(--lg-surface)] motion-safe:animate-[reveal_360ms_var(--ease-out)_both] sm:p-5">
                  <p className="flex items-center justify-between gap-4 text-sm">
                    <span className="flex items-center gap-2 font-medium text-primary">
                      <FileText
                        className="size-4 text-secondary"
                        strokeWidth={1.5}
                        aria-hidden
                      />
                      Undergraduate Handbook
                    </span>
                    <span className="rounded-full bg-official/10 px-2.5 py-0.5 text-[12px] font-medium text-official">
                      Page 24
                    </span>
                  </p>
                  <p className="text-[14px] leading-relaxed text-secondary sm:text-[15px]">
                    A student may{" "}
                    <mark className="rounded-sm bg-accent-muted px-0.5 text-primary">
                      repeat a course once to improve the grade, and the higher
                      grade is counted
                    </mark>{" "}
                    in the cumulative GPA.
                  </p>
                </blockquote>
              )}
            </div>
          </div>
        )}
      </div>

      <div aria-hidden className="px-4 pb-4">
        <span className="flex items-center justify-between gap-3 rounded-full border border-[var(--lg-border-muted)] py-2 pl-5 pr-2 text-[14.5px] [background:var(--lg-surface)]">
          <span className={`truncate ${phase === "typing-q" ? "text-primary" : "text-secondary"}`}>
            {phase === "typing-q" ? (
              <>
                {typedQ}
                <span className="ml-0.5 inline-block h-4 w-[1.5px] animate-pulse bg-blue-500 align-middle" />
              </>
            ) : (
              "Ask about rules, fees or deadlines"
            )}
          </span>
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-full bg-accent-bg text-on-accent transition-transform ${
              phase === "typing-q" && typedQ.length === QUESTION.length
                ? "scale-90"
                : ""
            }`}
          >
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </span>
        </span>
      </div>
    </figure>
  );
}
