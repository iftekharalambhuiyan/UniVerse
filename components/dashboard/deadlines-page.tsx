"use client";

// Deadlines: academic calendar dates, tuition windows, coursework, and personal campus reminders.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Plus,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
  Meta,
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import {
  DEADLINE_CATEGORIES as CATEGORIES,
  INITIAL_DEADLINES,
  type DeadlineCategory,
  type DeadlineItem,
} from "@/lib/data/platform-data";

export function DeadlinesPage() {
  const profile = useProfile();
  const showToast = useToast();
  const [tab, setTab] = useState<"upcoming" | "done">("upcoming");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [q, setQ] = useState("");
  const [mine, setMine] = useStored<DeadlineItem[]>("deadlines-mine", []);
  const [done, setDone] = useStored<string[]>("deadlines-done", []);
  const apiDeadlines = useItemKind<DeadlineItem>("deadlines");
  const [open, setOpen] = useState(false);

  const myIds = new Set(
    isDemo
      ? mine.map((d) => d.id)
      : (apiDeadlines.rows ?? []).filter((d) => d._mine).map((d) => d.id),
  );
  const doneIds = new Set(
    isDemo
      ? done
      : (apiDeadlines.rows ?? [])
          .filter((d) => d._responded.includes("done"))
          .map((d) => d.id),
  );
  const all = (
    isDemo ? [...mine, ...INITIAL_DEADLINES] : (apiDeadlines.rows ?? [])
  ).sort((a, b) => a.inDays - b.inDays);
  const loading = !isDemo && apiDeadlines.rows === null;

  const isPast = (d: DeadlineItem) => d.inDays < 0 || doneIds.has(d.id);
  const upcomingCount = all.filter((d) => !isPast(d)).length;
  const doneCount = all.filter((d) => isPast(d)).length;

  const filtered = all.filter((d) => {
    const past = isPast(d);
    if (tab === "upcoming" && past) return false;
    if (tab === "done" && !past) return false;
    if (cat !== "All" && d.category !== cat) return false;
    if (
      q.trim() &&
      !`${d.title} ${d.source} ${d.notes} ${d.date}`
        .toLowerCase()
        .includes(q.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const pages = usePaged(filtered, 6, `${tab}|${cat}|${q}`);

  const toggleDone = (d: DeadlineItem) => {
    const already = doneIds.has(d.id);
    if (isDemo) {
      setDone((prev) =>
        already ? prev.filter((x) => x !== d.id) : [...prev, d.id],
      );
    } else {
      void (already
        ? apiDeadlines.unrespond(d.id, "done")
        : apiDeadlines.respond(d.id, "done"));
    }
    showToast({
      body: already
        ? `Moved "${d.title}" back to Upcoming.`
        : `Marked "${d.title}" as done.`,
    });
  };

  return (
    <FeaturePage
      id="deadlines"
      title="Deadlines"
      description={`Academic calendar, fee windows, and coursework due dates for ${profile.university}.`}
      action={
        <Button
          label="Add deadline"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setOpen(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as "upcoming" | "done")}
          hasDivider
        >
          <Tab
            value="upcoming"
            label="Upcoming"
            icon={<CalendarClock className="size-4" />}
            endContent={<Badge label={String(upcomingCount)} />}
          />
          <Tab
            value="done"
            label="Past"
            icon={<CheckCircle2 className="size-4" />}
            endContent={<Badge label={String(doneCount)} />}
          />
        </TabList>

        <SearchBox
          label="Search deadlines"
          placeholder="Search by title, course, or office…"
          value={q}
          onChange={setQ}
        />

        <Chips options={CATEGORIES} value={cat} onChange={setCat} />

        {loading ? (
          <PageLoader variant="grid" label="Loading deadlines…" />
        ) : filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((d) => {
                const isDone = doneIds.has(d.id);
                const [day, month] = d.date.split(" ");
                const urgent = !isDone && d.inDays <= 5;
                return (
                  <Card key={d.id} padding={5} width="100%">
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={3} vAlign="center">
                          <span className="grid w-12 shrink-0 place-items-center rounded-xl bg-accent-bg/12 py-1.5 text-center text-[13px] font-semibold leading-tight text-accent">
                            {day}
                            <span className="text-[11px] font-medium uppercase">
                              {month ?? ""}
                            </span>
                          </span>
                          <VStack gap={0.5}>
                            <span className="text-[17px] font-semibold leading-snug text-primary">
                              {d.title}
                            </span>
                            <Meta>
                              {d.source} ·{" "}
                              {d.inDays === 0
                                ? "Due today"
                                : d.inDays === 1
                                  ? "In 1 day"
                                  : `In ${d.inDays} days`}
                              {d.time ? ` · ${d.time}` : ""}
                            </Meta>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
                          {urgent && <Badge label="Soon" variant="red" />}
                          <Badge label={d.category} variant="blue" />
                          {myIds.has(d.id) && (
                            <Badge label="Personal" variant="green" />
                          )}
                        </HStack>
                      </HStack>

                      <Text type="supporting" color="secondary">
                        {d.notes}
                      </Text>

                      <HStack hAlign="between" vAlign="center" gap={2}>
                        <Button
                          label={isDone ? "Mark upcoming" : "Mark done"}
                          size="sm"
                          variant={isDone ? "secondary" : "primary"}
                          icon={
                            isDone ? (
                              <Circle className="size-3.5" />
                            ) : (
                              <CheckCircle2 className="size-3.5" />
                            )
                          }
                          onClick={() => toggleDone(d)}
                        />
                        {myIds.has(d.id) && (
                          <Button
                            label="Remove"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (isDemo) setMine((m) => m.filter((x) => x.id !== d.id));
                              else void apiDeadlines.remove(d.id);
                            }}
                          />
                        )}
                      </HStack>
                    </VStack>
                  </Card>
                );
              })}
            </div>
            {pages.pager}
          </>
        ) : (
          <Empty
            title={
              tab === "done"
                ? "No past deadlines yet"
                : "No matching deadlines"
            }
            body={
              tab === "done"
                ? "Deadlines you mark as done will show up here."
                : "Try another category or add your own reminder."
            }
          />
        )}
      </VStack>

      <NewDeadlineDialog
        open={open}
        onOpenChange={setOpen}
        onAdd={(item) => {
          if (isDemo) setMine((m) => [item, ...m]);
          else void apiDeadlines.create(item);
          showToast({ body: `Added "${item.title}" to your deadlines.` });
        }}
      />
    </FeaturePage>
  );
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function diffDaysFromToday(target: Date) {
  const today = startOfDay(new Date());
  const dest = startOfDay(target);
  return Math.round((dest.getTime() - today.getTime()) / 86_400_000);
}

function formatDeadlineDate(d: Date) {
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

function formatTime12h(hhmm: string) {
  if (!hhmm || !hhmm.includes(":")) return "";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return "";
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

function CalendarDatePicker({
  value,
  onSelect,
  error,
}: {
  value: Date | null;
  onSelect: (date: Date) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = startOfDay(new Date());
  const [viewYear, setViewYear] = useState(() => (value ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState(() => (value ?? today).getMonth());
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const updatePos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popW = 280;
    const popH = 328;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - popW - 8);
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow < popH && rect.top > popH ? rect.top - popH - 6 : rect.bottom + 6;
    setPos({ top, left });
  };

  useEffect(() => {
    if (!open) return;
    updatePos();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !triggerRef.current?.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onMove = () => updatePos();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(viewYear, viewMonth, i + 1)),
  ];

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const pickDate = (d: Date) => {
    onSelect(startOfDay(d));
    setOpen(false);
  };

  const isSameDay = (a: Date | null, b: Date) =>
    !!a &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  return (
    <div className="relative flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-primary">Date</span>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!open) updatePos();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-[14px] backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          error
            ? "border-red-500/70 bg-white/80 dark:bg-white/[0.06]"
            : "border-blue-500/20 bg-white/85 hover:border-blue-500/50 dark:bg-white/[0.06]"
        }`}
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
          <span className={value ? "font-medium text-primary" : "text-secondary"}>
            {value ? `${formatDeadlineDate(value)} ${value.getFullYear()}` : "Select a date"}
          </span>
        </span>
        <ChevronRight
          className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-90" : ""}`}
          aria-hidden
        />
      </button>
      {error && <span className="text-[12px] text-red-500">{error}</span>}

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Pick a deadline date"
            style={{ top: pos.top, left: pos.left }}
            className="glass-popover fixed z-[9999] w-[280px] rounded-2xl border border-blue-500/25 p-3 shadow-2xl"
          >
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="grid size-7 place-items-center rounded-lg text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-[13px] font-semibold text-primary">
              {MONTHS_FULL[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="grid size-7 place-items-center rounded-lg text-secondary transition-colors hover:bg-wash hover:text-primary"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((w) => (
              <span key={w} className="text-[11px] font-medium text-secondary">
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />;
              const isPastDay = cell.getTime() < today.getTime();
              const selected = isSameDay(value, cell);
              const isToday = isSameDay(today, cell);
              return (
                <button
                  key={cell.toISOString()}
                  type="button"
                  disabled={isPastDay}
                  onClick={() => pickDate(cell)}
                  className={`grid size-8 place-items-center rounded-lg text-[12px] font-medium transition-colors ${
                    selected
                      ? "bg-blue-600 text-white shadow-sm"
                      : isPastDay
                        ? "cursor-not-allowed text-secondary/40"
                        : isToday
                          ? "bg-blue-500/12 text-blue-700 ring-1 ring-blue-500/40 hover:bg-blue-500/20 dark:text-blue-300"
                          : "text-primary hover:bg-wash"
                  }`}
                >
                  {cell.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center gap-1.5 border-t border-border/60 pt-2">
            {[
              { label: "Today", days: 0 },
              { label: "Tomorrow", days: 1 },
              { label: "+7 days", days: 7 },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  const d = new Date(today);
                  d.setDate(d.getDate() + q.days);
                  setViewYear(d.getFullYear());
                  setViewMonth(d.getMonth());
                  pickDate(d);
                }}
                className="flex-1 rounded-lg bg-blue-500/10 px-2 py-1 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-500/20 dark:text-blue-300"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>,
          document.body,
        )}
    </div>
  );
}

function NewDeadlineDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (item: DeadlineItem) => void;
}) {
  const [f, setF] = useState({
    title: "",
    category: "Coursework" as DeadlineCategory,
    date: "",
    time: "",
    inDays: "",
    source: "",
    notes: "",
  });
  const [pickedDate, setPickedDate] = useState<Date | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const handlePickDate = (d: Date) => {
    const days = Math.max(0, diffDaysFromToday(d));
    setPickedDate(d);
    setF((prev) => ({
      ...prev,
      date: formatDeadlineDate(d),
      inDays: String(days),
    }));
    setErrors((e) => ({ ...e, date: "", inDays: "" }));
  };

  const submit = (): boolean => {
    const next: Record<string, string> = {};
    if (!f.title.trim()) next.title = "Add a title.";
    if (!pickedDate || !f.date.trim()) next.date = "Choose a date from the calendar.";
    const days = Number(f.inDays);
    if (!f.inDays.trim() || Number.isNaN(days) || days < 0) {
      next.inDays = "Select a date to calculate days remaining.";
    }
    setErrors(next);
    if (Object.keys(next).length) return false;

    onAdd({
      id: `dl-${Date.now()}`,
      title: f.title.trim(),
      category: f.category,
      date: f.date.trim(),
      time: f.time ? formatTime12h(f.time) : undefined,
      inDays: Math.round(days),
      source: f.source.trim() || "Personal",
      notes: f.notes.trim() || "Added to your personal calendar.",
    });
    setF({
      title: "",
      category: "Coursework",
      date: "",
      time: "",
      inDays: "",
      source: "",
      notes: "",
    });
    setPickedDate(null);
    return true;
  };

  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title="Add a deadline"
      subtitle="Saved locally to your Deadlines list."
      submitLabel="Save deadline"
      onSubmit={submit}
    >
      <TextInput
        label="Title"
        placeholder="e.g. EEE 201 lab quiz"
        value={f.title}
        onChange={set("title")}
        status={errorOf(errors.title)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Category"
          options={["Academic", "Fees & Admin", "Coursework", "Campus & Events"]}
          value={f.category}
          onChange={(v) => set("category")(v ?? "Coursework")}
        />
        <TextInput
          label="Course or office"
          placeholder="e.g. EEE 201"
          value={f.source}
          onChange={set("source")}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <CalendarDatePicker
          value={pickedDate}
          onSelect={handlePickDate}
          error={errors.date}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-primary">
            Time <span className="font-normal text-secondary">(optional)</span>
          </span>
          <div className="flex h-10 items-center gap-2 rounded-xl border border-blue-500/20 bg-white/85 px-3 backdrop-blur-md transition-colors focus-within:border-blue-500/50 dark:bg-white/[0.06]">
            <Clock className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
            <input
              type="time"
              value={f.time}
              onChange={(e) => set("time")(e.target.value)}
              aria-label="Deadline time (optional)"
              className="w-full bg-transparent text-[14px] text-primary outline-none"
            />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-primary">Days from now</span>
        <div className="flex h-10 items-center rounded-xl border border-blue-500/20 bg-white/85 px-3 text-[14px] backdrop-blur-md dark:bg-white/[0.06]">
          {f.inDays === "" ? (
            <span className="text-secondary">Auto-calculated from date</span>
          ) : (
            <span className="font-medium text-blue-700 dark:text-blue-300">
              {Number(f.inDays) === 0
                ? "Due today (0 days)"
                : Number(f.inDays) === 1
                  ? "Tomorrow (1 day)"
                  : `In ${f.inDays} days`}
              {f.time ? ` · ${formatTime12h(f.time)}` : ""}
            </span>
          )}
        </div>
        {errors.inDays && <span className="text-[12px] text-red-500">{errors.inDays}</span>}
      </div>
      <TextArea
        label="Notes"
        placeholder="Submission link, room number, or checklist…"
        rows={2}
        value={f.notes}
        onChange={set("notes")}
      />
    </PostDialog>
  );
}
