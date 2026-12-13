"use client";

// Your weekly class routine, one row per day with the free time between classes left empty, and below it which of your
// friends are in class or free on campus right now. With the API the routine is saved on your profile (so friends can see
// it); in demo mode it stays in this browser and there are no friends to show.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Plus, X } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage, InlineLoader, PostDialog, errorOf } from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { saveMe, useMe, type Me, type Slot } from "@/components/dashboard/use-me";
import { api } from "@/lib/api";
import { fetchCached, useCachedValue } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { photoOf } from "@/lib/people";
import { DAYS } from "@/lib/profile-options";

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
/** "13:30" shown as "1:30 PM" (times are stored as 24-hour HH:MM) */
export const ampm = (t: string) => {
  const h = Math.floor(mins(t) / 60);
  return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? "AM" : "PM"}`;
};
const TIMES = Array.from({ length: 19 }, (_, i) => {
  const m = 8 * 60 + i * 30;
  const value = `${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`;
  return { value, label: ampm(value) };
});
const START_TIMES = TIMES.slice(0, -1);
const END_TIMES = TIMES.slice(1);

/** The current minute, read in the browser only (0 while the page is built); ticks so "now" stays right */
export const useMinute = () =>
  useSyncExternalStore(
    (cb) => {
      const t = setInterval(cb, 30000);
      return () => clearInterval(t);
    },
    () => Math.floor(Date.now() / 60000),
    () => 0,
  );

// Classes on the same day take these in turn, so neighbouring boxes never share a colour (full class names so Tailwind finds them)
const COLORS = [
  "border-accent/60 bg-accent/15",
  "border-emerald-500/60 bg-emerald-500/15",
  "border-violet-500/60 bg-violet-500/15",
  "border-amber-500/60 bg-amber-500/15",
  "border-rose-500/60 bg-rose-500/15",
  "border-blue-500/60 bg-blue-500/15",
];

type Friend = { username: string; name: string; avatarV: string | null; routine: Slot[] };

export function RoutinePage() {
  const me = useMe();
  const showToast = useToast();
  const [local, setLocal] = useStored<Slot[]>("routine", []);
  const slots = isDemo ? local : (me?.profile.routine ?? []);
  const [adding, setAdding] = useState(false);
  const minute = useMinute();
  const now = minute ? new Date(minute * 60000) : null;
  const today = now ? DAYS[now.getDay()] : "";

  const save = async (next: Slot[]) => {
    if (isDemo) return setLocal(next);
    try {
      saveMe(await api<Me>("/me", { method: "PATCH", body: { profile: { routine: next } } }));
    } catch (e) {
      showToast({ body: (e as Error).message });
    }
  };

  // The routine grid runs strictly from 8:00 AM to 5:00 PM
  const from = 8;
  const to = 17;
  const span = (to - from) * 60;
  const pct = (t: string) => `${((mins(t) - from * 60) / span) * 100}%`;
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);

  return (
    <FeaturePage
      id="routine"
      title="My Routine"
      description="Your weekly classes, and which friends are in class or free right now."
      action={<Button label="Add a class" variant="primary" icon={<Plus className="size-4" />} onClick={() => setAdding(true)} />}
    >
      <div className="rounded-[var(--radius-card,1rem)] border border-border">
        <div className="p-3 sm:p-4">
          <div className="flex">
            <div className="w-14 shrink-0 sm:w-28" />
            <div className="relative h-6 flex-1">
              {hours.map((h) => (
                <span key={h} style={{ left: `${((h - from) * 60 * 100) / span}%` }} className={`absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-secondary sm:text-[12px] ${(h - from) % 2 ? "max-md:hidden" : ""}`}>
                  {ampm(`${String(h).padStart(2, "0")}:00`)}
                </span>
              ))}
            </div>
          </div>
          {DAYS.map((day) => (
            <div key={day} className="flex items-stretch border-t border-border">
              <div className="flex w-14 shrink-0 items-center gap-1 text-[12px] font-medium text-primary sm:w-28 sm:gap-2 sm:text-[14px]">
                <span className="sm:hidden">{day.slice(0, 3)}</span>
                <span className="max-sm:hidden">{day}</span>
                {day === today && <span className="size-2 rounded-full bg-accent" title="Today" />}
              </div>
              <div className="relative h-16 flex-1">
                {hours.map((h) => (
                  <span key={h} style={{ left: `${((h - from) * 60 * 100) / span}%` }} className="absolute inset-y-0 border-l border-border/50" />
                ))}
                {slots
                  .filter((s) => s.day === day)
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .map((s, i) => (
                    <div
                      key={s.id}
                      title={`${s.course} · ${ampm(s.start)} – ${ampm(s.end)}${s.room ? ` · ${s.room}` : ""}`}
                      style={{ left: pct(s.start), width: `calc(${pct(s.end)} - ${pct(s.start)})` }}
                      className={`absolute inset-y-1.5 flex flex-col overflow-hidden rounded-lg border px-2 py-1 ${COLORS[i % COLORS.length]}`}
                    >
                      <span className="truncate pr-4 text-[12px] font-semibold text-primary">{s.course}</span>
                      <span className="truncate text-[11px] text-secondary">
                        {ampm(s.start)} – {ampm(s.end)}
                        {s.room ? ` · ${s.room}` : ""}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove ${s.course} on ${day}`}
                        onClick={() => save(slots.filter((x) => x.id !== s.id))}
                        className="absolute right-1 top-1 rounded p-0.5 text-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <X className="size-3" aria-hidden />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <FriendsNow now={now} today={today} />

      <AddDialog isOpen={adding} onOpenChange={setAdding} today={today} slots={slots} onAdd={(s) => save([...slots, s])} />
    </FeaturePage>
  );
}

/** Friends in class now, and friends on campus today (between their first and last class) who are free */
function FriendsNow({ now, today }: { now: Date | null; today: string }) {
  const apiFriends = useCachedValue<Friend[]>("routine");
  const demoFriends = useMemo<Friend[] | null>(() => {
    if (!isDemo) return null;
    return [
      {
        username: "nafisa.r",
        name: "Nafisa Rahman",
        avatarV: null,
        routine: [
          { id: "fn1", day: today, start: "08:30", end: "10:30", course: "CSE 205 · Data Structures", room: "ECE 302" },
          { id: "fn2", day: today, start: "11:00", end: "13:00", course: "CSE 207 · Algorithms", room: "ECE 304" },
          { id: "fn3", day: today, start: "14:00", end: "16:30", course: "CSE 215 · Database Lab", room: "Lab 2" },
        ],
      },
      {
        username: "rafi_h",
        name: "Rafi Hasan",
        avatarV: null,
        routine: [
          { id: "fr1", day: today, start: "09:00", end: "11:00", course: "EEE 201 · Circuits II", room: "OAB 204" },
          { id: "fr2", day: today, start: "13:30", end: "16:00", course: "EEE 203 · Signals Lab", room: "Lab 4" },
        ],
      },
      {
        username: "sadia.islam",
        name: "Sadia Islam",
        avatarV: null,
        routine: [
          { id: "fs1", day: today, start: "09:30", end: "11:30", course: "ECON 301 · Econometrics", room: "FBS 210" },
          { id: "fs2", day: today, start: "12:30", end: "14:30", course: "STAT 204 · Applied Stats", room: "Arts 401" },
          { id: "fs3", day: today, start: "15:00", end: "17:00", course: "Research Seminar", room: "Hall 3" },
        ],
      },
    ];
  }, [today]);
  useEffect(() => {
    if (isDemo) return;
    fetchCached<Friend[]>("routine", () => api<Friend[]>("/routine"), 20_000).catch(() => {});
  }, []);
  const friends = isDemo ? demoFriends : apiFriends;
  const [openList, setOpenList] = useState<string | null>(null);
  if (!now) return null;
  if (!friends) return <InlineLoader label="Checking friends' classes…" />;

  const t = now.getHours() * 60 + now.getMinutes();
  const inClass: { f: Friend; s: Slot }[] = [];
  const free: { f: Friend; next: Slot }[] = [];
  for (const f of friends) {
    const day = f.routine.filter((s) => s.day === today).sort((a, b) => a.start.localeCompare(b.start));
    const cur = day.find((s) => mins(s.start) <= t && t < mins(s.end));
    const next = day.find((s) => mins(s.start) > t);
    if (cur) inClass.push({ f, s: cur });
    else if (next && t >= mins(day[0].start)) free.push({ f, next }); // on campus: the day's classes have started, and another is still to come
  }
  const photo = (f: Friend) =>
    f.avatarV
      ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(f.username)}/avatar?v=${f.avatarV}`
      : photoOf(f.name);
  const PREVIEW = 4; // the card shows the first few; See all opens everyone
  const person = ({ f, line }: { f: Friend; line: string }) => (
    <HStack key={f.username} gap={3} vAlign="center">
      <Avatar name={f.name} src={photo(f)} size="md" />
      <VStack gap={0}>
        <span className="text-[14px] font-medium text-primary">{f.name}</span>
        <Text type="supporting" color="secondary">{line}</Text>
      </VStack>
    </HStack>
  );
  const column = (title: string, empty: string, rows: { f: Friend; line: string }[]) => (
    <section className="flex flex-col gap-3 rounded-[var(--radius-card,1rem)] border border-border p-4">
      <HStack hAlign="between" vAlign="center">
        <span className="text-[16px] font-semibold text-primary">
          {title} <span className="text-secondary">· {rows.length}</span>
        </span>
        <Button label="See all" size="sm" variant="secondary" onClick={() => setOpenList(title)} />
      </HStack>
      {rows.length === 0 ? (
        <Text type="supporting" color="secondary">{empty}</Text>
      ) : (
        rows.slice(0, PREVIEW).map(person)
      )}
      <Dialog isOpen={openList === title} onOpenChange={(o) => setOpenList(o ? title : null)} width={480}>
        <DialogHeader title={`${title} · ${rows.length}`} subtitle="Friends from your connections" onOpenChange={(o) => setOpenList(o ? title : null)} />
        <div className="slim-scroll flex max-h-[calc(60vh/var(--ui-zoom,1))] flex-col gap-4 overflow-y-auto overscroll-contain pt-5">{rows.length === 0 ? <Text type="supporting" color="secondary">{empty}</Text> : rows.map(person)}</div>
      </Dialog>
    </section>
  );
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {column("In class now", "None of your friends are in class right now.", inClass.map(({ f, s }) => ({ f, line: `${s.course}${s.room ? ` · ${s.room}` : ""} · until ${ampm(s.end)}` })))}
      {column("Free now", "No friend on campus is free right now.", free.map(({ f, next }) => ({ f, line: `Next: ${next.course} at ${ampm(next.start)}` })))}
    </div>
  );
}

function AddDialog({ isOpen, onOpenChange, onAdd, today, slots }: { isOpen: boolean; onOpenChange: (o: boolean) => void; onAdd: (s: Slot) => void; today: string; slots: Slot[] }) {
  const empty = { course: "", day: "", start: "09:00", end: "10:30", room: "" };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const day = f.day || today || DAYS[0];
  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.course.trim()) e.course = "Which course?";
    if (f.start < "08:00" || f.end > "17:00") e.end = "Classes must be between 8:00 AM and 5:00 PM.";
    else if (f.end <= f.start) e.end = "Must be after the start.";
    else {
      const clash = slots.find((s) => s.day === day && s.start < f.end && f.start < s.end);
      if (clash) e.end = `Overlaps ${clash.course} (${ampm(clash.start)} – ${ampm(clash.end)}).`;
    }
    setErrors(e);
    if (Object.keys(e).length) return false;
    onAdd({ id: Date.now().toString(36), day, start: f.start, end: f.end, course: f.course.trim(), room: f.room.trim() });
    setF(empty);
    return true;
  };
  return (
    <PostDialog isOpen={isOpen} onOpenChange={onOpenChange} title="Add a class" subtitle="Repeats every week. Friends you are connected to can see when you are in class." submitLabel="Add" onSubmit={submit}>
      <TextInput label="Course" placeholder="e.g. CSE 205 Data Structures" value={f.course} onChange={set("course")} status={errorOf(errors.course)} />
      <Selector label="Day" options={DAYS} value={day} onChange={set("day")} />
      <div className="grid grid-cols-2 gap-4">
        <Selector label="From" options={START_TIMES} value={f.start} onChange={set("start")} />
        <Selector label="To" options={END_TIMES} value={f.end} onChange={set("end")} status={errorOf(errors.end)} />
      </div>
      <TextInput label="Room" isOptional placeholder="e.g. Room 302" value={f.room} onChange={set("room")} />
    </PostDialog>
  );
}

/** The next class that has not started yet (within the coming week), and the minutes until it starts */
export function nextClass(routine: Slot[], minute: number) {
  const now = new Date(minute * 60000);
  const t = now.getHours() * 60 + now.getMinutes();
  let best: { slot: Slot; wait: number } | null = null;
  for (const s of routine) {
    let wait = ((DAYS.indexOf(s.day) - now.getDay() + 7) % 7) * 1440 + mins(s.start) - t;
    if (wait <= 0) wait += 7 * 1440;
    if (!best || wait < best.wait) best = { slot: s, wait };
  }
  return best;
}
