"use client";

// Dishari AI: ask about rules, fees and deadlines; each answer shows the document and page it came from.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, FileText, RotateCcw } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { LogoMark } from "@/components/landing/wordmark";
import { FeaturePage } from "@/components/dashboard/feature-ui";
import { useProfile } from "@/components/dashboard/profile-store";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

type Source = { doc: string; page: number; quote: string; url?: string };
type Message =
  | { from: "you"; text: string }
  | { from: "dishari"; text: string; sources?: Source[]; sample?: boolean };

// Demo mode only: illustrative answers, not any real university's policy. Signed-in students get /api/dishari.
const answers: Record<string, { text: string; source: Source }> = {
  "What happens if I miss the course registration deadline?": {
    text: "You can still register in the late registration week, with a late fee of ৳1,000. After that week you need your head of department's approval and a written application to the registrar.",
    source: {
      doc: "Undergraduate Handbook",
      page: 18,
      quote:
        "Students who fail to register within the scheduled period may register during the late registration period on payment of a late fee.",
    },
  },
  "How many credits can I take in one term?": {
    text: "A regular load is 15 to 18 credits. You can take up to 21 with a CGPA of 3.50 or above and your advisor's approval. On academic probation the limit is 12.",
    source: {
      doc: "Undergraduate Handbook",
      page: 21,
      quote:
        "The maximum load for a student on academic probation shall not exceed 12 credit hours.",
    },
  },
  "How do I apply for a semester drop?": {
    text: "Apply to the registrar with your advisor's and head of department's signatures before the end of week 9. Fees already paid for that term aren't refunded.",
    source: {
      doc: "Undergraduate Handbook",
      page: 27,
      quote:
        "An application for semester drop must be submitted before the end of the ninth week of the term.",
    },
  },
  "When is the last day to pay tuition fees?": {
    text: "Term fees are due by the end of week 2. After that a late fee of ৳500 is added for each week, and you can't sit the term final until the fees are paid.",
    source: {
      doc: "Fee Schedule",
      page: 2,
      quote:
        "A late fee shall be charged for each week of delay after the due date.",
    },
  },
};
const suggestions = Object.keys(answers);

function reply(question: string): Message {
  const hit = answers[question];
  return hit
    ? { from: "dishari", text: hit.text, sources: [hit.source], sample: true }
    : {
        from: "dishari",
        text: "I can't answer that one yet. I only answer from your university's own documents, and they aren't connected here yet. Try one of the suggested questions.",
      };
}

export function DishariPage() {
  const { university } = useProfile();
  const [thread, setThread] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [thinking, setThinking] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length, thinking]);

  const ask = (e?: FormEvent, text = question) => {
    e?.preventDefault();
    const q = text.trim();
    if (!q || thinking) return;
    setThread((t) => [...t, { from: "you", text: q }]);
    setQuestion("");
    setThinking(true);
    if (isDemo) {
      setTimeout(() => {
        setThread((t) => [...t, reply(q)]);
        setThinking(false);
      }, 900);
      return;
    }
    // Recent turns let Dishari understand follow-ups; sources stay out to keep the request small
    const history = thread.slice(-6).map((m) => ({ from: m.from, text: m.text }));
    api<{ text: string; sources: Source[] }>("/dishari", { method: "POST", body: { question: q, history } })
      .then((r) => setThread((t) => [...t, { from: "dishari", text: r.text, sources: r.sources }]))
      .catch((err) => setThread((t) => [...t, { from: "dishari", text: (err as Error).message }]))
      .finally(() => setThinking(false));
  };

  return (
    <FeaturePage
      id="dishari"
      title="Dishari AI"
      description={`Ask about rules, fees and deadlines at ${university}. Every answer shows the page it came from.`}
      action={
        <span className="flex items-end gap-4">
          {thread.length > 0 && (
            <Button
              label="New chat"
              variant="secondary"
              icon={<RotateCcw className="size-4" aria-hidden />}
              onClick={() => setThread([])}
              isDisabled={thinking}
            />
          )}
          {/* Dishari's mascot; same cutout and idle animation as on the dashboard */}
          <span className="dishari-robot-body inline-flex size-20 shrink-0 items-center justify-center sm:size-24">
            {/* eslint-disable-next-line @next/next/no-img-element -- transparent 256px WebP mascot cutout */}
            <img
              src="/dishari-robot.webp?v=3"
              alt=""
              width={96}
              height={96}
              className="dishari-robot-tilt size-full object-contain drop-shadow-[0_8px_18px_rgba(37,99,235,0.3)]"
            />
          </span>
        </span>
      }
    >
      <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-6">
        {thread.length === 0 ? (
          <div className="flex flex-col items-center gap-6 py-10 text-center">
            <LogoMark className="size-14" />
            <div className="flex flex-col gap-2">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-primary">
                What do you want to know?
              </h2>
              <p className="mx-auto max-w-[30rem] text-[15px] leading-relaxed text-secondary">
                Dishari reads {university}&rsquo;s handbook, academic calendar
                and fee schedule, and quotes the passage behind each answer.
              </p>
            </div>
            <div className="grid w-full gap-3 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(undefined, s)}
                  className="glass-pill rounded-2xl border border-border px-4 py-3.5 text-left text-[15px] leading-snug text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol
            className="flex flex-col gap-6 py-2"
            aria-live="polite"
            aria-busy={thinking}
          >
            {thread.map((m, i) =>
              m.from === "you" ? (
                <li
                  key={i}
                  className="ml-auto max-w-[85%] rounded-[22px] rounded-br-md bg-accent-bg px-5 py-3 text-[15px] font-medium text-on-accent"
                >
                  {m.text}
                </li>
              ) : (
                <li key={i} className="flex gap-3.5">
                  <LogoMark className="mt-0.5 size-7 shrink-0" />
                  <div className="flex min-w-0 flex-col gap-3">
                    {/* Model output: react-markdown never renders raw HTML, so this is safe */}
                    <div className="text-pretty text-[16px] leading-relaxed text-primary [&_a]:underline [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+*]:mt-2 [&_strong]:font-semibold [&_table]:my-2 [&_table]:w-full [&_table]:text-[14px] [&_td]:border-t [&_td]:border-border [&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_ul]:list-disc [&_ul]:pl-5">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                    </div>
                    {m.sources?.map((source) => (
                      <blockquote
                        key={`${source.doc}-${source.page}`}
                        className="glass-pill flex flex-col gap-2.5 rounded-2xl border border-border p-4"
                      >
                        <p className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="flex items-center gap-2 font-medium text-primary">
                            <FileText
                              className="size-4 text-secondary"
                              strokeWidth={1.5}
                              aria-hidden
                            />
                            {source.url ? (
                              <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                                {source.doc}
                              </a>
                            ) : (
                              source.doc
                            )}
                            {m.sample && (
                              <span className="font-normal text-secondary">
                                · sample
                              </span>
                            )}
                          </span>
                          {/* web pages have no page numbers */}
                          {(!source.url || /\.pdf$/i.test(source.url)) && (
                            <span className="rounded-full bg-official/10 px-2.5 py-0.5 font-medium text-official">
                              Page {source.page}
                            </span>
                          )}
                        </p>
                        <p className="text-[14px] leading-relaxed text-secondary">
                          &ldquo;{source.quote}&rdquo;
                        </p>
                      </blockquote>
                    ))}
                  </div>
                </li>
              ),
            )}
            {thinking && (
              <li className="flex items-center gap-3.5">
                <LogoMark className="size-7 shrink-0" />
                <span className="flex gap-1" aria-label="Dishari is looking">
                  {[0, 1, 2].map((d) => (
                    <span
                      key={d}
                      className="size-1.5 rounded-full bg-secondary motion-safe:animate-bounce"
                      style={{ animationDelay: `${d * 150}ms` }}
                    />
                  ))}
                </span>
              </li>
            )}
          </ol>
        )}

        {/* The question box stays at the bottom of the screen while the thread scrolls */}
        <form
          onSubmit={ask}
          className="glass-pill sticky bottom-4 mt-auto flex items-center gap-2 rounded-full border border-border p-1.5 pl-5 focus-within:border-accent-bg/60 focus-within:ring-2 focus-within:ring-accent-bg/20"
        >
          <label htmlFor="dishari-question" className="sr-only">
            Your question
          </label>
          <input
            id="dishari-question"
            type="text"
            placeholder="Ask about rules, fees or deadlines"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-primary placeholder:text-secondary/80 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Ask"
            disabled={!question.trim() || thinking}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_-6px_rgba(29,78,216,0.5)] transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ArrowUp className="size-4" strokeWidth={2.25} />
          </button>
        </form>
        <div ref={end} />
      </div>
    </FeaturePage>
  );
}
