"use client";

import { useState, useSyncExternalStore } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { useStored } from "@/components/dashboard/local-store";

type Exam = { id: string; name: string; at: string };

// Second clock read in the browser only (0 on the server), so no time is baked into the prerender
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
};
const snapshot = () => Math.floor(Date.now() / 1000) * 1000;
const useNow = () => useSyncExternalStore(subscribe, snapshot, () => 0);

const field =
  "h-11 w-full rounded-xl border border-border px-3 text-[15px] text-primary tool-glass focus-visible:outline-2 focus-visible:outline-accent";

const p2 = (n: number) => String(n).padStart(2, "0");

function left(ms: number) {
  if (ms <= 0) return "Started";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${d > 0 ? `${d}d ` : ""}${p2(h)}h ${p2(m)}m ${p2(s % 60)}s`;
}

export function ExamCountdownTool() {
  const now = useNow();
  const [exams, setExams] = useStored<Exam[]>("exam-countdown", []);
  const [name, setName] = useState("");
  const [at, setAt] = useState("");

  const add = () => {
    if (!name.trim() || !at) return;
    setExams((prev) => [...prev, { id: crypto.randomUUID(), name: name.trim(), at }]);
    setName("");
    setAt("");
  };

  const sorted = [...exams].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(280px,1fr)_minmax(0,1.6fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <h2 className="text-[17px] font-semibold text-primary">Add an exam</h2>
          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">
            <span>Exam name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. CSE 205 Midterm"
              className={field}
            />
          </label>
          <DateTimeInput
            label="Date and time"
            value={(at || undefined) as ISODateTimeString | undefined}
            onChange={(v) => setAt(v ?? "")}
            hasSeconds={false}
            hasClear
            presentation="popover"
            numberOfMonths={1}
            width="100%"
          />
          <Button
            label="Add exam"
            variant="primary"
            width="100%"
            icon={<Plus className="size-4" aria-hidden />}
            isDisabled={!name.trim() || !at}
            onClick={add}
          />
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={3}>
          <h2 className="text-[17px] font-semibold text-primary">Upcoming</h2>
          {sorted.length === 0 ? (
            <Text type="body" color="secondary">No exams yet. Add one to start the countdown.</Text>
          ) : (
            sorted.map((e) => {
              const ms = new Date(e.at).getTime() - now;
              return (
                <div
                  key={e.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/80 tool-glass p-4"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-medium text-primary">{e.name}</span>
                    <span className="text-[13px] text-secondary">
                      {new Date(e.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {now > 0 && <Badge label={left(ms)} variant={ms <= 0 ? "red" : ms < 86_400_000 * 3 ? "orange" : "blue"} />}
                    <button
                      type="button"
                      aria-label={`Remove ${e.name}`}
                      onClick={() => setExams((prev) => prev.filter((x) => x.id !== e.id))}
                      className="grid size-9 place-items-center rounded-lg text-secondary transition-colors hover:bg-muted hover:text-primary"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </VStack>
      </Card>
    </div>
  );
}
