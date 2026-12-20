"use client";

// Deadlines: academic calendar dates, tuition windows, coursework, and personal campus reminders.
import { useState } from "react";
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  List,
  Plus,
  X,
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
  const [view, setView] = useState<"list" | "calendar">("list");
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
        <HStack gap={2} vAlign="center">
          <Button
            label={view === "calendar" ? "List view" : "Calendar view"}
            variant="secondary"
            icon={
              view === "calendar" ? (
                <List className="size-4" />
              ) : (
                <Calendar className="size-4" />
              )
            }
            onClick={() => setView((v) => (v === "calendar" ? "list" : "calendar"))}
          />
          <Button
            label="Add deadline"
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setOpen(true)}
          />
        </HStack>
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
        ) : view === "calendar" ? (
          <DeadlinesCalendarView
            items={filtered}
            doneIds={doneIds}
            myIds={myIds}
            onToggleDone={toggleDone}
            onRemove={(id) => {
              if (isDemo) setMine((m) => m.filter((x) => x.id !== id));
              else void apiDeadlines.remove(id);
            }}
          />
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

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function resolveDeadlineDate(d: DeadlineItem): Date {
  const base = startOfDay(new Date());
  base.setDate(base.getDate() + Math.round(d.inDays));
  return base;
}

function DeadlinesCalendarView({
  items,
  doneIds,
  myIds,
  onToggleDone,
  onRemove,
}: {
  items: DeadlineItem[];
  doneIds: Set<string>;
  myIds: Set<string>;
  onToggleDone: (d: DeadlineItem) => void;
  onRemove: (id: string) => void;
}) {
  const today = startOfDay(new Date());
  const [viewYear, setViewYear] = useState(() => today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => today.getMonth());
  const [selectedKey, setSelectedKey] = useState(() => {
    if (items.length) {
      return dateKey(resolveDeadlineDate(items[0]));
    }
    return dateKey(today);
  });

  const byDay = new Map<string, DeadlineItem[]>();
  for (const item of items) {
    const k = dateKey(resolveDeadlineDate(item));
    const list = byDay.get(k);
    if (list) list.push(item);
    else byDay.set(k, [item]);
  }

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

  const selectedDate = (() => {
    const [y, m, d] = selectedKey.split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  })();
  const selectedItems = byDay.get(selectedKey) ?? [];
  const todayKey = dateKey(today);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden
                className="grid size-9 place-items-center rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400"
              >
                <Calendar className="size-4" />
              </span>
              <h2 className="text-[18px] font-semibold tracking-tight text-primary">
                {MONTHS_FULL[viewMonth]}{" "}
                <span className="font-normal text-secondary">{viewYear}</span>
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                label="Today"
                size="sm"
                variant="secondary"
                onClick={() => {
                  setViewYear(today.getFullYear());
                  setViewMonth(today.getMonth());
                  setSelectedKey(todayKey);
                }}
              />
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="glass-pill grid size-8 place-items-center rounded-xl border border-blue-500/20 text-blue-700 transition-colors hover:border-blue-500/45 hover:bg-blue-500/12 dark:text-blue-300"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="glass-pill grid size-8 place-items-center rounded-xl border border-blue-500/20 text-blue-700 transition-colors hover:border-blue-500/45 hover:bg-blue-500/12 dark:text-blue-300"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 rounded-xl bg-blue-500/[0.06] py-2 text-center dark:bg-blue-400/[0.08]">
            {WEEKDAYS.map((w) => (
              <span
                key={w}
                className="text-[11px] font-semibold uppercase tracking-wider text-blue-700/80 dark:text-blue-300/80"
              >
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="min-h-[76px]" />;
              const k = dateKey(cell);
              const dayItems = byDay.get(k) ?? [];
              const isSelected = k === selectedKey;
              const isToday = k === todayKey;
              const hasUrgent = dayItems.some((d) => !doneIds.has(d.id) && d.inDays <= 5);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelectedKey(k)}
                  className={`flex min-h-[76px] flex-col items-start gap-1 rounded-2xl border p-2 text-left transition-all focus-visible:outline-2 focus-visible:outline-accent ${
                    isSelected
                      ? "border-blue-500/80 bg-gradient-to-br from-blue-600/18 via-blue-500/12 to-indigo-500/10 shadow-[0_6px_18px_-10px_rgba(37,99,235,0.55)] ring-1 ring-blue-500/30"
                      : isToday
                        ? "border-blue-500/45 bg-blue-500/[0.09] hover:bg-blue-500/[0.14]"
                        : dayItems.length > 0
                          ? "border-blue-500/20 bg-white/75 hover:border-blue-500/45 hover:bg-blue-500/[0.08] dark:bg-white/[0.05] dark:hover:bg-blue-500/[0.12]"
                          : "border-blue-500/10 bg-white/45 hover:border-blue-500/30 hover:bg-blue-500/[0.06] dark:bg-white/[0.02] dark:hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`grid size-6 place-items-center rounded-full text-[12px] font-semibold leading-none ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-sm"
                          : isToday
                            ? "bg-blue-500/20 text-blue-700 dark:text-blue-300"
                            : "text-primary"
                      }`}
                    >
                      {cell.getDate()}
                    </span>
                    {hasUrgent && (
                      <span
                        aria-hidden
                        className="size-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]"
                      />
                    )}
                  </div>
                  <div className="flex w-full flex-col gap-0.5 overflow-hidden">
                    {dayItems.slice(0, 2).map((item) => {
                      const isDone = doneIds.has(item.id);
                      const urgent = !isDone && item.inDays <= 5;
                      return (
                        <span
                          key={item.id}
                          className={`block truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold leading-tight ${
                            isDone
                              ? "bg-blue-500/10 text-secondary line-through"
                              : urgent
                                ? "bg-rose-500/16 text-rose-700 dark:text-rose-300"
                                : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                          }`}
                        >
                          {item.title}
                        </span>
                      );
                    })}
                    {dayItems.length > 2 && (
                      <span className="px-1 text-[10px] font-medium text-blue-700/80 dark:text-blue-300/80">
                        +{dayItems.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={3}>
          <div className="flex items-center justify-between gap-2 border-b border-blue-500/15 pb-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Selected Day
              </p>
              <h3 className="text-[17px] font-semibold text-primary">
                {formatDeadlineDate(selectedDate)} {selectedDate.getFullYear()}
              </h3>
            </div>
            <Badge label={String(selectedItems.length)} variant="blue" />
          </div>

          {selectedItems.length ? (
            <VStack gap={2}>
              {selectedItems.map((d) => {
                const isDone = doneIds.has(d.id);
                const urgent = !isDone && d.inDays <= 5;
                return (
                  <div
                    key={d.id}
                    className="flex flex-col gap-2 rounded-2xl border border-blue-500/20 bg-blue-500/[0.05] p-3.5 backdrop-blur-sm dark:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-snug text-primary">
                          {d.title}
                        </p>
                        <Meta>
                          {d.source}
                          {d.time ? ` · ${d.time}` : ""}
                        </Meta>
                      </div>
                      <HStack gap={1}>
                        {urgent && <Badge label="Soon" variant="red" />}
                        <Badge label={d.category} variant="blue" />
                      </HStack>
                    </div>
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
                        onClick={() => onToggleDone(d)}
                      />
                      {myIds.has(d.id) && (
                        <Button
                          label="Remove"
                          size="sm"
                          variant="ghost"
                          onClick={() => onRemove(d.id)}
                        />
                      )}
                    </HStack>
                  </div>
                );
              })}
            </VStack>
          ) : (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <span className="grid size-11 place-items-center rounded-2xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
                <Calendar className="size-5" aria-hidden />
              </span>
              <p className="text-[14px] font-semibold text-primary">
                No deadlines on this day
              </p>
              <p className="max-w-[24ch] text-[12.5px] text-secondary">
                Pick another highlighted date or add a new deadline.
              </p>
            </div>
          )}
        </VStack>
      </Card>
    </div>
  );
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
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-primary">Date</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-[14px] backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
          error
            ? "border-red-500/70 bg-white/80 dark:bg-white/[0.06]"
            : open
              ? "border-blue-500/60 bg-blue-500/[0.08]"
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

      {open && (
        <div
          role="region"
          aria-label="Pick a deadline date"
          className="mt-1 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3 backdrop-blur-md"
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
        </div>
      )}
    </div>
  );
}

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55", "59"];

function TimePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (hhmm: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const parsed = value && value.includes(":") ? value.split(":") : null;
  const h24 = parsed ? Number(parsed[0]) : 23;
  const mStr = parsed ? parsed[1] : "59";
  const period: "AM" | "PM" = h24 >= 12 ? "PM" : "AM";
  const hour12 = h24 % 12 || 12;

  const setParts = (h: number, m: string, p: "AM" | "PM") => {
    let nextH = h % 12;
    if (p === "PM") nextH += 12;
    onChange(`${String(nextH).padStart(2, "0")}:${m}`);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-primary">
        Time <span className="font-normal text-secondary">(optional)</span>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className={`flex h-10 flex-1 items-center justify-between gap-2 rounded-xl border px-3 text-left text-[14px] backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
            open
              ? "border-blue-500/60 bg-blue-500/[0.08]"
              : "border-blue-500/20 bg-white/85 hover:border-blue-500/50 dark:bg-white/[0.06]"
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <Clock className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
            <span className={value ? "font-medium text-primary" : "text-secondary"}>
              {value ? formatTime12h(value) : "Add a time"}
            </span>
          </span>
          <ChevronRight
            className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-90" : ""}`}
            aria-hidden
          />
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear time"
            title="Clear time"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-blue-500/20 bg-white/85 text-secondary transition-colors hover:border-red-500/40 hover:text-red-500 dark:bg-white/[0.06]"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {open && (
        <div
          role="region"
          aria-label="Pick a deadline time"
          className="mt-1 rounded-2xl border border-blue-500/25 bg-blue-500/[0.06] p-3 backdrop-blur-md"
        >
          <div className="mb-2 flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
              Period
            </span>
            <div className="flex gap-1">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setParts(hour12, mStr, p)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    value && period === p
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-blue-500/10 text-blue-700 hover:bg-blue-500/20 dark:text-blue-300"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Hour
          </p>
          <div className="mb-2.5 grid grid-cols-6 gap-1">
            {HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setParts(h, mStr, period)}
                className={`rounded-lg py-1 text-[12px] font-medium transition-colors ${
                  value && hour12 === h
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {h}
              </button>
            ))}
          </div>

          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-secondary">
            Minute
          </p>
          <div className="mb-2.5 grid grid-cols-7 gap-1">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setParts(hour12, m, period)}
                className={`rounded-lg py-1 text-[11px] font-medium transition-colors ${
                  value && mStr === m
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-primary hover:bg-blue-500/15"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-blue-500/15 pt-2">
            {[
              { label: "9:00 AM", val: "09:00" },
              { label: "12:00 PM", val: "12:00" },
              { label: "5:00 PM", val: "17:00" },
              { label: "11:59 PM", val: "23:59" },
            ].map((q) => (
              <button
                key={q.val}
                type="button"
                onClick={() => {
                  onChange(q.val);
                  setOpen(false);
                }}
                className="flex-1 rounded-lg bg-blue-500/10 px-2 py-1 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-500/20 dark:text-blue-300"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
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
      <CalendarDatePicker
        value={pickedDate}
        onSelect={handlePickDate}
        error={errors.date}
      />
      <TimePicker value={f.time} onChange={set("time")} />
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
