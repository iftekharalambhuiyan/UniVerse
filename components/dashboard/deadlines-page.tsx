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
  PostDialog,
  SearchBox,
  errorOf,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useProfile } from "@/components/dashboard/profile-store";

const CATEGORIES = [
  "All",
  "Academic",
  "Fees & Admin",
  "Coursework",
  "Campus & Events",
] as const;

type DeadlineCategory = Exclude<(typeof CATEGORIES)[number], "All">;

type DeadlineItem = {
  id: string;
  date: string;
  inDays: number;
  title: string;
  category: DeadlineCategory;
  source: string;
  notes: string;
};

const INITIAL_DEADLINES: DeadlineItem[] = [
  {
    id: "dl1",
    date: "12 Dec",
    inDays: 4,
    title: "Course registration closes",
    category: "Academic",
    source: "Registrar",
    notes: "Finalize add/drop selections with your advisor before 5:00 pm.",
  },
  {
    id: "dl2",
    date: "18 Dec",
    inDays: 10,
    title: "Tuition fee, second instalment",
    category: "Fees & Admin",
    source: "Accounts office",
    notes: "Pay via bank portal or campus booth to avoid late fine.",
  },
  {
    id: "dl3",
    date: "20 Dec",
    inDays: 12,
    title: "CSE 205 Lab Report 4 submission",
    category: "Coursework",
    source: "CSE 205",
    notes: "Upload zipped code and PDF report on the course portal.",
  },
  {
    id: "dl4",
    date: "26 Dec",
    inDays: 18,
    title: "Merit scholarship renewal form",
    category: "Fees & Admin",
    source: "Student welfare",
    notes: "Attach last semester transcript printout and hall clearance.",
  },
  {
    id: "dl5",
    date: "2 Jan",
    inDays: 25,
    title: "Inter-university Hackathon team registration",
    category: "Campus & Events",
    source: "CS Club",
    notes: "Teams of 2–4 verified students; abstract due at midnight.",
  },
  {
    id: "dl6",
    date: "5 Jan",
    inDays: 28,
    title: "Term final exam form",
    category: "Academic",
    source: "Controller of exams",
    notes: "Verify your registered course list and exam seat clearance.",
  },
];

export function DeadlinesPage() {
  const profile = useProfile();
  const showToast = useToast();
  const [tab, setTab] = useState<"upcoming" | "done">("upcoming");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [q, setQ] = useState("");
  const [mine, setMine] = useStored<DeadlineItem[]>("deadlines-mine", []);
  const [done, setDone] = useStored<string[]>("deadlines-done", []);
  const [open, setOpen] = useState(false);

  const myIds = new Set(mine.map((d) => d.id));
  const all = [...mine, ...INITIAL_DEADLINES].sort(
    (a, b) => a.inDays - b.inDays,
  );

  const upcomingCount = all.filter((d) => !done.includes(d.id)).length;
  const doneCount = all.filter((d) => done.includes(d.id)).length;

  const filtered = all.filter((d) => {
    const isDone = done.includes(d.id);
    if (tab === "upcoming" && isDone) return false;
    if (tab === "done" && !isDone) return false;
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
    const already = done.includes(d.id);
    setDone((prev) =>
      already ? prev.filter((x) => x !== d.id) : [...prev, d.id],
    );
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
            label="Completed"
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

        {filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((d) => {
                const isDone = done.includes(d.id);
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
                            onClick={() =>
                              setMine((m) => m.filter((x) => x.id !== d.id))
                            }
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
                ? "Nothing completed yet"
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
          setMine((m) => [item, ...m]);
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
