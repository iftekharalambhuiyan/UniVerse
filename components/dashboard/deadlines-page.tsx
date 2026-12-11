"use client";

// Deadlines: academic calendar dates, tuition windows, coursework, and personal campus reminders.
import { useState } from "react";
import { CalendarClock, CheckCircle2, Circle, Plus } from "lucide-react";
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
    inDays: "",
    source: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = (): boolean => {
    const next: Record<string, string> = {};
    if (!f.title.trim()) next.title = "Add a title.";
    if (!f.date.trim()) next.date = "e.g. 15 Dec";
    const days = Number(f.inDays);
    if (!f.inDays.trim() || Number.isNaN(days) || days < 0) {
      next.inDays = "Enter days remaining (0 or more).";
    }
    setErrors(next);
    if (Object.keys(next).length) return false;

    onAdd({
      id: `dl-${Date.now()}`,
      title: f.title.trim(),
      category: f.category,
      date: f.date.trim(),
      inDays: Math.round(days),
      source: f.source.trim() || "Personal",
      notes: f.notes.trim() || "Added to your personal calendar.",
    });
    setF({
      title: "",
      category: "Coursework",
      date: "",
      inDays: "",
      source: "",
      notes: "",
    });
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
        <TextInput
          label="Date"
          placeholder="e.g. 15 Dec"
          value={f.date}
          onChange={set("date")}
          status={errorOf(errors.date)}
        />
        <TextInput
          label="Days from now"
          placeholder="e.g. 7"
          value={f.inDays}
          onChange={set("inDays")}
          status={errorOf(errors.inDays)}
        />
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
