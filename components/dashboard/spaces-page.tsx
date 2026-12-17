"use client";

// Spaces: unified hub for Official Spaces (university, department, and club authorities)
// and Unofficial Spaces (student-created groups, batch updates, and shared resources).
import { OfficialBadge } from "@/components/dashboard/official-badge";
import Link from "next/link";
import { photoOf } from "@/lib/people";
import { useState } from "react";
import {
  Bookmark,
  Check,
  Compass,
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
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  formatRelativeTime,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import { DiscoverSpaces } from "@/components/dashboard/spaces-discover";
import {
  INITIAL_SPACE_POSTS,
  type SpacePost,
  type SpacePostKind,
  type SpaceScope,
} from "@/components/dashboard/spaces-store";

const SOURCES = ["All", "Official Spaces", "Regular Spaces", "Saved"] as const;
const KINDS = [
  "All",
  "Notice",
  "Class update",
  "Event",
  "Resource",
] as const;

type SourceFilter = (typeof SOURCES)[number];
type Scope = SpaceScope;
type Kind = SpacePostKind;

export function SpacesPage() {
  const profile = useProfile();
  const showToast = useToast();
  const [view, setView] = useState<"posts" | "discover">("discover");
  const [source, setSource] = useState<SourceFilter>("All");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [q, setQ] = useState("");
  const [mine, setMine] = useStored<SpacePost[]>("spaces-mine", []);
  const [helpful, setHelpful] = useStored<string[]>("spaces-helpful", []);
  const [saved, setSaved] = useStored<string[]>("spaces-saved", []);
  const apiPosts = useItemKind<SpacePost>("spaces");
  const [openPost, setOpenPost] = useState(false);

  const all: SpacePost[] = isDemo ? [...mine, ...INITIAL_SPACE_POSTS] : (apiPosts.rows ?? []);
  const loading = !isDemo && apiPosts.rows === null;
  const myIds = new Set(
    isDemo
      ? mine.map((p) => p.id)
      : (apiPosts.rows ?? []).filter((p) => p._mine).map((p) => p.id),
  );
  const helpfulIds = new Set(
    isDemo
      ? helpful
      : (apiPosts.rows ?? []).filter((p) => p._responded.includes("helpful")).map((p) => p.id),
  );
  const savedIds = new Set(
    isDemo
      ? saved
      : (apiPosts.rows ?? []).filter((p) => p._responded.includes("save")).map((p) => p.id),
  );

  const filtered = all.filter((p) => {
    const matchesSource =
      source === "All" ||
      (source === "Official Spaces"
        ? p.official
        : source === "Regular Spaces"
          ? !p.official
          : savedIds.has(p.id));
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
      id="space"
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
        <TabList value={view} onChange={(v) => setView(v as "posts" | "discover")} hasDivider>
          <Tab
            value="discover"
            label="Spaces"
            icon={<Compass className="size-4" />}
          />
          <Tab
            value="posts"
            label="All announcements"
            icon={<Megaphone className="size-4" />}
            endContent={<Badge label={String(all.length)} />}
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

            {loading ? (
              <PageLoader variant="grid" label="Loading announcements…" />
            ) : filtered.length ? (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {pages.page.map((p) => {
                    const isHelpful = helpfulIds.has(p.id);
                    const isSaved = savedIds.has(p.id);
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
                                  {p.spaceId ? (
                                    <Link
                                      href={`/spaces/${encodeURIComponent(p.spaceId)}`}
                                      className="underline decoration-border underline-offset-2 hover:text-primary"
                                    >
                                      {p.spaceName || p.scope}
                                    </Link>
                                  ) : (
                                    p.spaceName || p.scope
                                  )}{" "}
                                  · {formatRelativeTime(p._createdAt, p.time)}
                                </Meta>
                              </VStack>
                            </HStack>
                            <HStack gap={1.5} wrap="wrap">
                              {p.official ? (
                                <OfficialBadge authority={p.authority} />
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
                                onClick={() => {
                                  if (isDemo) setHelpful((h) => toggle(h, p.id));
                                  else void (isHelpful ? apiPosts.unrespond(p.id, "helpful") : apiPosts.respond(p.id, "helpful"));
                                }}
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
                                  if (isDemo) setSaved((s) => toggle(s, p.id));
                                  else void (isSaved ? apiPosts.unrespond(p.id, "save") : apiPosts.respond(p.id, "save"));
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
                                onClick={() => {
                                  if (isDemo) setMine((m) => m.filter((x) => x.id !== p.id));
                                  else void apiPosts.remove(p.id);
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
          if (isDemo) setMine((m) => [post, ...m]);
          else void apiPosts.create(post);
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
      _createdAt: new Date().toISOString(),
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
