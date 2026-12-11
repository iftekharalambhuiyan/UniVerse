"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { useStored } from "@/components/dashboard/local-store";

const TYPES = ["Quiz", "Assignment", "Lab Test", "Theory Project", "Lab Project", "Midterm", "Final", "Presentation", "Other"] as const;

// Only these are numbered (Quiz 1, Quiz 2...); a course usually has one project, midterm and final
const NUMBERED: readonly string[] = ["Quiz", "Assignment", "Lab Test"];

type Item = { id: string; type: (typeof TYPES)[number]; name: string; got: string; out: string };
// drop[type] = the course counts only the best n-1 of that type (the weakest one is ignored)
type Course = { id: string; name: string; items: Item[]; drop?: Record<string, boolean> };

const field =
  "h-10 w-full rounded-xl border border-border px-3 text-[14px] text-primary tool-glass focus-visible:outline-2 focus-visible:outline-accent";

/** Swap the item at index i with its neighbour (dir -1 up, +1 down); out-of-range moves are ignored */
function move<T>(list: T[], i: number, dir: -1 | 1) {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

const mover =
  "grid size-8 place-items-center rounded-lg text-secondary transition-colors hover:bg-muted hover:text-primary disabled:opacity-30 disabled:hover:bg-transparent";

const num = (s: string) => (s.trim() === "" || !Number.isFinite(Number(s)) ? null : Number(s));

const ratio = (i: Item) => {
  const g = num(i.got);
  const o = num(i.out);
  return g === null || o === null || o <= 0 ? null : g / o;
};

/** For each type marked n-1, the id of its lowest-scoring entry (needs at least two scored entries) */
function droppedIds(c: Course) {
  const out = new Set<string>();
  for (const t of TYPES) {
    if (!c.drop?.[t]) continue;
    const scored = c.items.filter((i) => i.type === t && ratio(i) !== null);
    if (scored.length < 2) continue;
    out.add(scored.reduce((lo, i) => (ratio(i)! < ratio(lo)! ? i : lo)).id);
  }
  return out;
}

function summary(c: Course) {
  const dropped = droppedIds(c);
  let got = 0;
  let out = 0;
  for (const i of c.items) {
    if (dropped.has(i.id) || ratio(i) === null) continue;
    got += num(i.got)!;
    out += num(i.out)!;
  }
  return { got, out, pct: out > 0 ? (got / out) * 100 : null, dropped };
}

export function MarksTrackerTool() {
  const [stored, setCourses] = useStored<Course[]>("marks-tracker", []);
  // Earlier saves used "Lab" and "Project"; map them to the current names
  const RENAMED: Record<string, Item["type"]> = { Lab: "Lab Test", Project: "Theory Project" };
  const courses = stored.map((c) => ({
    ...c,
    items: c.items.map((i) => (RENAMED[i.type] ? { ...i, type: RENAMED[i.type] } : i)),
    drop: c.drop && Object.fromEntries(Object.entries(c.drop).map(([k, v]) => [RENAMED[k] ?? k, v])),
  }));
  const [name, setName] = useState("");

  const addCourse = () => {
    if (!name.trim()) return;
    setCourses((p) => [...p, { id: crypto.randomUUID(), name: name.trim(), items: [] }]);
    setName("");
  };
  const patchCourse = (id: string, fn: (c: Course) => Course) =>
    setCourses((p) => p.map((c) => (c.id === id ? fn(c) : c)));
  const addItem = (id: string, type: Item["type"]) =>
    patchCourse(id, (c) => ({
      ...c,
      items: [...c.items, { id: crypto.randomUUID(), type, name: "", got: "", out: "" }],
    }));
  const patchItem = (cid: string, iid: string, patch: Partial<Item>) =>
    patchCourse(cid, (c) => ({ ...c, items: c.items.map((i) => (i.id === iid ? { ...i, ...patch } : i)) }));

  return (
    <VStack gap={5}>
      <Card padding={5} width="100%">
        <HStack gap={3} vAlign="end" wrap="wrap">
          <label className="flex min-w-[220px] flex-1 flex-col gap-1.5 text-[13px] text-secondary">
            <span>Add a course</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCourse()}
              placeholder="e.g. CSE 205 Data Structures"
              className={field}
            />
          </label>
          <Button
            label="Add course"
            variant="primary"
            icon={<Plus className="size-4" aria-hidden />}
            isDisabled={!name.trim()}
            onClick={addCourse}
          />
        </HStack>
      </Card>

      {courses.length === 0 && (
        <Text type="body" color="secondary">
          Add a course, then log each quiz, assignment, lab, project and exam with the marks you got.
        </Text>
      )}

      {courses.map((c, ci) => {
        const s = summary(c);
        return (
          <Card key={c.id} padding={5} width="100%">
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                <input
                  aria-label="Course title"
                  value={c.name}
                  onChange={(e) => patchCourse(c.id, (x) => ({ ...x, name: e.target.value }))}
                  className="min-w-[200px] flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-[17px] font-semibold text-primary transition-colors hover:border-border focus-visible:border-accent focus-visible:outline-none"
                />
                <HStack gap={2} vAlign="center">
                  {s.pct !== null ? (
                    <Badge
                      label={`${s.got} / ${s.out} · ${s.pct.toFixed(1)}%`}
                      variant={s.pct >= 80 ? "green" : s.pct >= 60 ? "blue" : "orange"}
                    />
                  ) : (
                    <Badge label="No marks yet" />
                  )}
                  <button
                    type="button"
                    aria-label={`Move ${c.name} up`}
                    disabled={ci === 0}
                    onClick={() => setCourses((p) => move(p, ci, -1))}
                    className={mover}
                  >
                    <ChevronUp className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${c.name} down`}
                    disabled={ci === courses.length - 1}
                    onClick={() => setCourses((p) => move(p, ci, 1))}
                    className={mover}
                  >
                    <ChevronDown className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${c.name}`}
                    onClick={() => setCourses((p) => p.filter((x) => x.id !== c.id))}
                    className="grid size-9 place-items-center rounded-lg text-secondary transition-colors hover:bg-muted hover:text-primary"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </HStack>
              </HStack>

              {c.items.map((i, ii) => {
                const same = c.items.filter((x) => x.type === i.type);
                const n = same.indexOf(i) + 1;
                const isDropped = s.dropped.has(i.id);
                const label = NUMBERED.includes(i.type) ? `${i.type} ${n}` : i.type; // numbered per type; follows reordering and deletes
                return (
                <div
                  key={i.id}
                  className={`grid items-end gap-2.5 rounded-xl border border-border/80 tool-glass p-3 sm:grid-cols-[170px_minmax(0,1fr)_90px_90px_auto_auto] ${isDropped ? "opacity-60" : ""}`}
                >
                  <span className="flex items-center gap-2">
                    <select
                      aria-label="Type"
                      value={i.type}
                      onChange={(e) => patchItem(c.id, i.id, { type: e.target.value as Item["type"] })}
                      className={field}
                    >
                      {TYPES.map((t) => (
                        <option key={t} value={t}>{t === i.type ? label : t}</option>
                      ))}
                    </select>
                    {isDropped && (
                      <span className="shrink-0">
                        <Badge label="Dropped" variant="orange" />
                      </span>
                    )}
                  </span>
                  <input
                    aria-label="Title"
                    value={i.name}
                    onChange={(e) => patchItem(c.id, i.id, { name: e.target.value })}
                    placeholder="Title, e.g. Stacks and Queues"
                    className={field}
                  />
                  <input
                    aria-label="Marks obtained"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={i.got}
                    onChange={(e) => patchItem(c.id, i.id, { got: e.target.value })}
                    placeholder="Got"
                    className={field}
                  />
                  <input
                    aria-label="Total marks"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={i.out}
                    onChange={(e) => patchItem(c.id, i.id, { out: e.target.value })}
                    placeholder="Out of"
                    className={field}
                  />
                  <span className="flex gap-0.5">
                    <button
                      type="button"
                      aria-label="Move entry up"
                      disabled={ii === 0}
                      onClick={() => patchCourse(c.id, (x) => ({ ...x, items: move(x.items, ii, -1) }))}
                      className={mover}
                    >
                      <ChevronUp className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label="Move entry down"
                      disabled={ii === c.items.length - 1}
                      onClick={() => patchCourse(c.id, (x) => ({ ...x, items: move(x.items, ii, 1) }))}
                      className={mover}
                    >
                      <ChevronDown className="size-4" aria-hidden />
                    </button>
                  </span>
                  <button
                    type="button"
                    aria-label="Remove entry"
                    onClick={() => patchCourse(c.id, (x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) }))}
                    className="grid size-10 place-items-center rounded-lg text-secondary transition-colors hover:bg-muted hover:text-primary"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                );
              })}

              <HStack gap={2} wrap="wrap">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addItem(c.id, t)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-border tool-glass px-3 text-[13px] font-medium text-primary transition-colors hover:border-accent"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {t}
                  </button>
                ))}
              </HStack>

              <HStack gap={4} wrap="wrap">
                {TYPES.filter((t) => c.items.filter((i) => i.type === t).length > 1).map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2 text-[14px] text-primary">
                    <input
                      type="checkbox"
                      checked={!!c.drop?.[t]}
                      onChange={(e) => {
                        const on = e.target.checked; // read now: the updater runs after React resets the DOM
                        patchCourse(c.id, (x) => ({ ...x, drop: { ...x.drop, [t]: on } }));
                      }}
                      className="size-4 accent-accent-bg"
                    />
                    Count n−1 {t === "Quiz" ? "Quizzes" : `${t}s`}
                  </label>
                ))}
              </HStack>
            </VStack>
          </Card>
        );
      })}
    </VStack>
  );
}
