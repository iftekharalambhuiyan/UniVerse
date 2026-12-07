"use client";

// Spaces: unified hub for Official Spaces (university, department, and club authorities)
// and Unofficial Spaces (student-created groups, batch updates, and shared resources).
import { photoOf } from "@/lib/people";
import { useState } from "react";
import {
  Bookmark,
  Check,
  Compass,
  Megaphone,
  Plus,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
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
import { DiscoverSpaces } from "@/components/dashboard/spaces-discover";

const SOURCES = ["All", "Official authorities", "Student spaces", "Saved"] as const;
const SCOPES = ["University", "Department", "Batch"] as const;
const KINDS = [
  "All",
  "Notice",
  "Class update",
  "Event",
  "Resource",
] as const;

type SourceFilter = (typeof SOURCES)[number];
type Scope = (typeof SCOPES)[number];
type Kind = Exclude<(typeof KINDS)[number], "All">;

type SpacePost = {
  id: string;
  scope: Scope;
  kind: Kind;
  from: string;
  spaceName: string;
  official: boolean;
  authority?: "University" | "Department" | "Club";
  university: string | null;
  title: string;
  body: string;
  time: string;
};

const INITIAL_POSTS: SpacePost[] = [
  {
    id: "sp1",
    scope: "Department",
    kind: "Notice",
    from: "BUET CSE Department",
    spaceName: "BUET CSE Department",
    official: true,
    authority: "Department",
    university: "BUET",
    title: "CSE 205 class test moved to Thursday, 10:00 in Room 302",
    body: "Bring your scientific calculator (non-programmable). Syllabus covers chapters 1 to 4.",
    time: "35 min ago",
  },
  {
    id: "sp3",
    scope: "Batch",
    kind: "Class update",
    from: "Class representative",
    spaceName: "BUET '22 CSE Study & Notes Circle",
    official: false,
    university: "BUET",
    title: "Lab report 4 is due Sunday. Submit on the course page, not by email",
    body: "Zip your source code and PDF report together using your student ID as the filename.",
    time: "Yesterday",
  },
  {
    id: "sp4",
    scope: "University",
    kind: "Event",
    from: "BUET CSE Department",
    spaceName: "BUET CSE Department",
    official: true,
    authority: "Department",
    university: "BUET",
    title: "Industry talk on cloud careers, Friday 3 pm, ECE auditorium",
    body: "Alumni engineers from Dhaka and Singapore will share internship prep tips and Q&A.",
    time: "2 days ago",
  },
  {
    id: "sp5",
    scope: "University",
    kind: "Notice",
    from: "BUET Registrar & Academic Office",
    spaceName: "BUET Registrar & Academic Office",
    official: true,
    authority: "University",
    university: "BUET",
    title: "Library extended hours start next Monday (open until 10:30 pm)",
    body: "Reading rooms on floors 2 and 3 remain open for exam prep. Carry your student ID card.",
    time: "3 days ago",
  },
  {
    id: "sp6",
    scope: "Department",
    kind: "Resource",
    from: "Rafi Hasan",
    spaceName: "BUET '22 CSE Study & Notes Circle",
    official: false,
    university: "BUET",
    title: "Past 5 years of EEE & CSE term final question bank",
    body: "Organized by course code and semester with marking schemes where available.",
    time: "4 days ago",
  },
  {
    id: "sp7",
    scope: "University",
    kind: "Event",
    from: "BUET Robotics Society",
    spaceName: "BUET Robotics Society",
    official: true,
    authority: "Club",
    university: "BUET",
    title: "Intro to PCB design & KiCad workshop — Saturday 4 pm",
    body: "Official club workshop open to all batches. Bring a laptop with KiCad 8 installed; starter templates provided.",
    time: "5 days ago",
  },
];

export function SpacesPage() {
  const profile = useProfile();
  const showToast = useToast();
  const [view, setView] = useState<"posts" | "discover">("posts");
  const [source, setSource] = useState<SourceFilter>("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [q, setQ] = useState("");
  const [mine, setMine] = useStored<SpacePost[]>("spaces-mine", []);
  const [helpful, setHelpful] = useStored<string[]>("spaces-helpful", []);
  const [saved, setSaved] = useStored<string[]>("spaces-saved", []);
  const [openPost, setOpenPost] = useState(false);

  const myIds = new Set(mine.map((p) => p.id));
  const all = [...mine, ...INITIAL_POSTS];

  const officialCount = all.filter((p) => p.official).length;
  const studentCount = all.filter((p) => !p.official).length;

  const filtered = all.filter((p) => {
    const matchesSource =
      source === "All" ||
      (source === "Official authorities"
        ? p.official
        : source === "Student spaces"
          ? !p.official
          : saved.includes(p.id));
    const matchesKind = kind === "All" || p.kind === kind;
    const needle = q.trim().toLowerCase();
    const matchesQuery =
      !needle ||
      `${p.title} ${p.body} ${p.from} ${p.spaceName ?? ""} ${p.kind} ${p.scope}`
        .toLowerCase()
        .includes(needle);
    return matchesSource && matchesKind && matchesQuery;
  });

  const pages = usePaged(filtered, 6, `${source}|${kind}|${q}`);

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <FeaturePage
      id="spaces"
      title="Spaces"
      description={`Official university, department & club authorities alongside student-created spaces for ${profile.university}.`}
      action={
        view === "posts" ? (
          <Button
            label="Post to student space"
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setOpenPost(true)}
          />
        ) : undefined
      }
    >
      <VStack gap={5}>
        {/* Overview strip distinguishing Official vs Unofficial Spaces */}
        <div className="grid gap-3 md:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setView("posts");
              setSource("Official authorities");
            }}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface/60 p-4 text-left transition hover:border-blue-500/40 hover:bg-surface"
          >
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <ShieldCheck className="size-5" aria-hidden />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-primary">Official Spaces</span>
                <Badge label={`${officialCount} updates`} variant="blue" />
              </div>
              <Text type="supporting" color="secondary">
                University offices, academic departments, and recognized club authorities.
              </Text>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setView("posts");
              setSource("Student spaces");
            }}
            className="flex items-start gap-3 rounded-xl border border-border bg-surface/60 p-4 text-left transition hover:border-primary/30 hover:bg-surface"
          >
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Sparkles className="size-5" aria-hidden />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-primary">Unofficial Spaces</span>
                <Badge label={`${studentCount} updates`} />
              </div>
              <Text type="supporting" color="secondary">
                Spaces created by students for study circles, batch updates, and shared notes.
              </Text>
            </div>
          </button>
        </div>

        <TabList value={view} onChange={(v) => setView(v as "posts" | "discover")} hasDivider>
          <Tab
            value="posts"
            label="Feed & updates"
            icon={<Megaphone className="size-4" />}
            endContent={<Badge label={String(all.length)} />}
          />
          <Tab
            value="discover"
            label="Spaces directory"
            icon={<Compass className="size-4" />}
          />
        </TabList>

        {view === "discover" ? (
          <DiscoverSpaces />
        ) : (
          <VStack gap={4}>
            <div className="flex flex-col gap-3">
              <SearchBox
                label="Search Spaces feed"
                placeholder="Search official notices, club events, or student updates…"
                value={q}
                onChange={setQ}
              />
              <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
                <Chips options={SOURCES} value={source} onChange={setSource} />
                <Chips options={KINDS} value={kind} onChange={setKind} />
              </HStack>
            </div>

            {filtered.length ? (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {pages.page.map((p) => {
                    const isHelpful = helpful.includes(p.id);
                    const isSaved = saved.includes(p.id);
                    const isInternal =
                      Boolean(p.university && p.university.toLowerCase() === profile.university.toLowerCase());
                    return (
                      <Card key={p.id} padding={5} width="100%">
                        <VStack gap={3}>
                          <HStack hAlign="between" vAlign="start" gap={3}>
                            <HStack gap={2} vAlign="center">
                              <Avatar name={p.from} src={photoOf(p.from)} size="md" />
                              <VStack gap={0}>
                                <Text type="body">{p.from}</Text>
                                <Meta>
                                  {p.spaceName || p.scope} · {p.time}
                                </Meta>
                              </VStack>
                            </HStack>
                            <HStack gap={1.5} wrap="wrap">
                              {p.official ? (
                                <Badge
                                  label={p.authority ? `Official · ${p.authority}` : "Official"}
                                  variant="blue"
                                />
                              ) : (
                                <Badge label="Student space" />
                              )}
                              <Badge
                                label={isInternal ? `Internal · ${p.university}` : p.university ? `External · ${p.university}` : "Cross-campus"}
                                variant={isInternal ? "green" : undefined}
                              />
                              <Badge label={p.kind} />
                              {myIds.has(p.id) && <Badge label="Your post" variant="green" />}
                            </HStack>
                          </HStack>

                          <span className="text-[16px] font-semibold leading-snug text-primary">
                            {p.title}
                          </span>

                          <Text type="supporting" color="secondary">
                            {p.body}
                          </Text>

                          <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
                            <HStack gap={2}>
                              <Button
                                label={isHelpful ? "Helpful ✓" : "Helpful"}
                                size="sm"
                                variant={isHelpful ? "secondary" : "ghost"}
                                icon={<ThumbsUp className="size-3.5" />}
                                onClick={() => setHelpful((h) => toggle(h, p.id))}
                              />
                              <Button
                                label={isSaved ? "Saved" : "Save"}
                                size="sm"
                                variant={isSaved ? "secondary" : "ghost"}
                                icon={
                                  isSaved ? (
                                    <Check className="size-3.5" />
                                  ) : (
                                    <Bookmark className="size-3.5" />
                                  )
                                }
                                onClick={() => {
                                  setSaved((s) => toggle(s, p.id));
                                  if (!isSaved) {
                                    showToast({ body: "Saved to your Space bookmarks." });
                                  }
                                }}
                              />
                            </HStack>
                            {myIds.has(p.id) && (
                              <Button
                                label="Remove"
                                size="sm"
                                variant="ghost"
                                onClick={() => setMine((m) => m.filter((x) => x.id !== p.id))}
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
                title="No updates match"
                body="Try another filter, or switch to the Spaces directory to join more spaces."
              />
            )}
          </VStack>
        )}
      </VStack>

      <NewSpacePostDialog
        open={openPost}
        onOpenChange={setOpenPost}
        university={profile.university}
        author={profile.name}
        onAdd={(post) => {
          setMine((m) => [post, ...m]);
          showToast({ body: `Posted to ${post.spaceName}.` });
        }}
      />
    </FeaturePage>
  );
}

function NewSpacePostDialog({
  open,
  onOpenChange,
  university,
  author,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  university: string;
  author: string;
  onAdd: (post: SpacePost) => void;
}) {
  const [f, setF] = useState({
    scope: "Batch" as Scope,
    kind: "Class update" as Kind,
    spaceName: `${university} Student Circle`,
    title: "",
    body: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = (): boolean => {
    const next: Record<string, string> = {};
    if (!f.title.trim()) next.title = "Add a clear title.";
    if (!f.body.trim()) next.body = "Write the details for your classmates.";
    setErrors(next);
    if (Object.keys(next).length) return false;

    onAdd({
      id: `sp-${Date.now()}`,
      scope: f.scope,
      kind: f.kind,
      from: author,
      spaceName: f.spaceName.trim() || `${university} Student Circle`,
      official: false,
      university,
      title: f.title.trim(),
      body: f.body.trim(),
      time: "Just now",
    });
    setF({
      scope: "Batch",
      kind: "Class update",
      spaceName: `${university} Student Circle`,
      title: "",
      body: "",
    });
    return true;
  };

  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title="Post to a student space"
      subtitle={`Publishes as an unofficial student update for ${university}.`}
      submitLabel="Publish post"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Scope"
          options={["University", "Department", "Batch"]}
          value={f.scope}
          onChange={(v) => set("scope")(v ?? "Batch")}
        />
        <Selector
          label="Category"
          options={["Notice", "Class update", "Event", "Resource"]}
          value={f.kind}
          onChange={(v) => set("kind")(v ?? "Class update")}
        />
      </div>
      <TextInput
        label="Student space name"
        placeholder={`e.g. ${university} '22 CSE Study Circle`}
        value={f.spaceName}
        onChange={set("spaceName")}
      />
      <TextInput
        label="Title"
        placeholder="e.g. CSE 205 lab rescheduled to Monday 2 pm"
        value={f.title}
        onChange={set("title")}
        status={errorOf(errors.title)}
      />
      <TextArea
        label="Details"
        placeholder="Share links, room numbers, or instructions…"
        rows={3}
        value={f.body}
        onChange={set("body")}
        status={errorOf(errors.body)}
      />
    </PostDialog>
  );
}
