"use client";

// Spaces: university, department, and batch announcements, class updates, and resources.
import { photoOf } from "@/lib/people";
import { useState } from "react";
import {
  Bookmark,
  Check,
  Megaphone,
  Plus,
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

const SCOPES = ["All", "University", "Department", "Batch"] as const;
const KINDS = [
  "All",
  "Notice",
  "Class update",
  "Event",
  "Resource",
] as const;

type Scope = Exclude<(typeof SCOPES)[number], "All">;
type Kind = Exclude<(typeof KINDS)[number], "All">;

type SpacePost = {
  id: string;
  scope: Scope;
  kind: Kind;
  from: string;
  official: boolean;
  university: string;
  title: string;
  body: string;
  time: string;
};

const INITIAL_POSTS: SpacePost[] = [
  {
    id: "sp1",
    scope: "Department",
    kind: "Notice",
    from: "Department office",
    official: true,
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
    official: false,
    university: "BUET",
    title:
      "Lab report 4 is due Sunday. Submit on the course page, not by email",
    body: "Zip your source code and PDF report together using your student ID as the filename.",
    time: "Yesterday",
  },
  {
    id: "sp4",
    scope: "University",
    kind: "Event",
    from: "Department office",
    official: true,
    university: "BUET",
    title: "Industry talk on cloud careers, Friday 3 pm, ECE auditorium",
    body: "Alumni engineers from Dhaka and Singapore will share internship prep tips and Q&A.",
    time: "2 days ago",
  },
  {
    id: "sp5",
    scope: "University",
    kind: "Notice",
    from: "Registrar office",
    official: true,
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
    from: "Robotics Society",
    official: false,
    university: "BUET",
    title: "Intro to PCB design & KiCad workshop — Saturday 4 pm",
    body: "Open to all batches. Bring a laptop with KiCad 8 installed; starter templates provided.",
    time: "5 days ago",
  },
];

export function SpacesPage() {
  const profile = useProfile();
  const showToast = useToast();
  const [scope, setScope] = useState<(typeof SCOPES)[number]>("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [q, setQ] = useState("");
  const [mine, setMine] = useStored<SpacePost[]>("spaces-mine", []);
  const [helpful, setHelpful] = useStored<string[]>("spaces-helpful", []);
  const [saved, setSaved] = useStored<string[]>("spaces-saved", []);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"posts" | "discover">("posts");

  const myIds = new Set(mine.map((p) => p.id));
  const all = [...mine, ...INITIAL_POSTS];
  const filtered = all.filter(
    (p) =>
      (scope === "All" || p.scope === scope) &&
      (kind === "All" || p.kind === kind) &&
      (!q.trim() ||
        `${p.title} ${p.body} ${p.from} ${p.kind} ${p.scope}`
          .toLowerCase()
          .includes(q.trim().toLowerCase())),
  );
  const pages = usePaged(filtered, 6, `${scope}|${kind}|${q}`);

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <FeaturePage
      id="spaces"
      title="Spaces"
      description={`Official notices, class updates, and shared resources for ${profile.university} · ${profile.department.replace(/\s*\(.*\)$/, "")}.`}
      action={
        view === "discover" ? undefined : <Button
          label="Post"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setOpen(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList value={view} onChange={(v) => setView(v as "posts" | "discover")} hasDivider>
          <Tab value="posts" label="Announcements" />
          <Tab value="discover" label="Discover spaces" />
        </TabList>
        {view === "discover" ? <DiscoverSpaces /> : <>
        <TabList
          value={scope}
          onChange={(v) => setScope(v as (typeof SCOPES)[number])}
          hasDivider
        >
          {SCOPES.map((s) => (
            <Tab
              key={s}
              value={s}
              label={s === "All" ? "All spaces" : `${s} space`}
              icon={s === "All" ? <Megaphone className="size-4" /> : undefined}
              endContent={
                <Badge
                  label={String(
                    s === "All"
                      ? all.length
                      : all.filter((p) => p.scope === s).length,
                  )}
                />
              }
            />
          ))}
        </TabList>

        <SearchBox
          label="Search Spaces"
          placeholder="Search notices, courses or events…"
          value={q}
          onChange={setQ}
        />

        <Chips options={KINDS} value={kind} onChange={setKind} />

        {filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((p) => {
                const isHelpful = helpful.includes(p.id);
                const isSaved = saved.includes(p.id);
                return (
                  <Card key={p.id} padding={5} width="100%">
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={2} vAlign="center">
                          <Avatar name={p.from} src={photoOf(p.from)} size="md" />
                          <VStack gap={0}>
                            <Text type="body">{p.from}</Text>
                            <Meta>
                              {p.scope} · {p.time}
                            </Meta>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
                          {p.official && <Badge label="Official" variant="blue" />}
                          <Badge label={p.kind} />
                          {myIds.has(p.id) && (
                            <Badge label="Your post" variant="green" />
                          )}
                        </HStack>
                      </HStack>

                      <span className="text-[17px] font-semibold leading-snug text-primary">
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
                            onClick={() =>
                              setMine((m) => m.filter((x) => x.id !== p.id))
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
            title="No posts match"
            body="Try another space, category, or search term."
          />
        )}
        </>}
      </VStack>

      <NewSpacePostDialog
        open={open}
        onOpenChange={setOpen}
        university={profile.university}
        author={profile.name}
        onAdd={(post) => {
          setMine((m) => [post, ...m]);
          showToast({ body: `Posted to ${post.scope} space.` });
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
      official: false,
      university,
      title: f.title.trim(),
      body: f.body.trim(),
      time: "Just now",
    });
    setF({ scope: "Batch", kind: "Class update", title: "", body: "" });
    return true;
  };

  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title="Post to Spaces"
      subtitle={`Visible to verified ${university} students in this space.`}
      submitLabel="Publish post"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Space"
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
