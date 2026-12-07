"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Megaphone,
  Plus,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Users,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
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
import {
  INITIAL_SPACE_POSTS,
  isOfficialSpace,
  readDemoSpaces,
  writeDemoSpaces,
  type Space,
  type SpacePost,
  type SpacePostKind,
  type SpaceScope,
} from "@/components/dashboard/spaces-store";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { photoOf } from "@/lib/people";
import { SPACE_KINDS } from "@/lib/space-options";

const KINDS = ["All", "Notice", "Class update", "Event", "Resource"] as const;

export function SpaceDetailPage({ spaceId }: { spaceId: string }) {
  const profile = useProfile();
  const showToast = useToast();
  const [space, setSpace] = useState<Space | null | undefined>(undefined);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const [mine, setMine] = useStored<SpacePost[]>("spaces-mine", []);
  const [helpful, setHelpful] = useStored<string[]>("spaces-helpful", []);
  const [saved, setSaved] = useStored<string[]>("spaces-saved", []);
  const [openPost, setOpenPost] = useState(false);

  const loadSpace = useCallback(() => {
    if (isDemo) {
      const found = readDemoSpaces().find((s) => s.id === spaceId) ?? null;
      setSpace(found);
      return;
    }
    api<Space[]>("/spaces").then(
      (list) => setSpace(list.find((s) => s.id === spaceId) ?? null),
      (e) => {
        showToast({ body: (e as Error).message });
        setSpace(null);
      },
    );
  }, [spaceId, showToast]);

  useEffect(() => {
    loadSpace();
  }, [loadSpace]);

  const joinSpace = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id
          ? { ...x, status: "active" as const, role: "member" as const, members: x.members + 1 }
          : x,
      );
      writeDemoSpaces(next);
      showToast({ body: `Joined ${s.name}.` });
      loadSpace();
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "POST" }).then(
      () => {
        showToast({ body: `Request sent to ${s.name}.` });
        loadSpace();
      },
      (e) => showToast({ body: (e as Error).message }),
    );
  };

  const leaveSpace = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id
          ? {
              ...x,
              status: null,
              role: null,
              members: Math.max(0, x.members - (x.status === "active" ? 1 : 0)),
            }
          : x,
      );
      writeDemoSpaces(next);
      loadSpace();
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "DELETE" }).then(loadSpace, (e) =>
      showToast({ body: (e as Error).message }),
    );
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const myIds = new Set(mine.map((p) => p.id));
  const allPosts = [...mine, ...INITIAL_SPACE_POSTS];
  const spacePosts = space
    ? allPosts.filter(
        (p) =>
          p.spaceId === space.id ||
          p.spaceName.toLowerCase() === space.name.toLowerCase(),
      )
    : [];

  const filtered = spacePosts.filter((p) => {
    const matchesKind = kind === "All" || p.kind === kind;
    const needle = q.trim().toLowerCase();
    const matchesQ =
      !needle ||
      `${p.title} ${p.body} ${p.from} ${p.kind}`.toLowerCase().includes(needle);
    return matchesKind && matchesQ;
  });

  const pages = usePaged(filtered, 6, `${spaceId}|${kind}|${q}`);

  if (space === undefined) {
    return (
      <FeaturePage id="spaces" title="Space" description="Loading space details…">
        <Meta>Loading…</Meta>
      </FeaturePage>
    );
  }

  if (space === null) {
    return (
      <FeaturePage id="spaces" title="Space not found" description="This space may have been removed or is unavailable.">
        <VStack gap={4}>
          <div>
            <Link href="/spaces" className="inline-flex">
              <Button label="Back to Spaces" variant="secondary" icon={<ArrowLeft className="size-4" />} />
            </Link>
          </div>
          <Empty title="Space not found" body="Return to Spaces to browse official authorities and student spaces." />
        </VStack>
      </FeaturePage>
    );
  }

  const official = isOfficialSpace(space);
  const isInternal = Boolean(
    space.university && space.university.toLowerCase() === profile.university.toLowerCase(),
  );
  const kindLabel =
    SPACE_KINDS.find((k) => k.value === space.kind)?.label ??
    (space.kind === "official" ? "Authority" : space.kind);

  return (
    <FeaturePage
      id="spaces"
      title={space.name}
      description={space.description || "Announcements and updates for this space."}
      action={
        <Button
          label="Post announcement"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setOpenPost(true)}
        />
      }
    >
      <VStack gap={5}>
        <div>
          <Link href="/spaces" className="inline-flex">
            <Button
              label="Back to Spaces"
              size="sm"
              variant="ghost"
              icon={<ArrowLeft className="size-4" />}
            />
          </Link>
        </div>

        {/* Space overview banner */}
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="start" gap={3} wrap="wrap">
              <HStack gap={2} vAlign="center">
                <div
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl border border-border ${
                    official
                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  {official ? (
                    <ShieldCheck className="size-5" aria-hidden />
                  ) : (
                    <Sparkles className="size-5" aria-hidden />
                  )}
                </div>
                <VStack gap={0}>
                  <HStack gap={1.5} wrap="wrap">
                    {official ? (
                      <Badge
                        label={space.authority ? `Official · ${space.authority}` : "Official"}
                        variant="blue"
                      />
                    ) : (
                      <Badge label={`Student · ${kindLabel}`} />
                    )}
                    <Badge
                      label={
                        isInternal
                          ? `Internal · ${space.university}`
                          : space.university
                            ? `External · ${space.university}`
                            : "External · Cross-campus"
                      }
                      variant={isInternal ? "green" : undefined}
                    />
                    {space.role === "admin" && <Badge label="Admin" variant="green" />}
                    {space.role === "moderator" && <Badge label="Moderator" variant="green" />}
                  </HStack>
                </VStack>
              </HStack>

              <HStack gap={2} vAlign="center">
                <HStack gap={1.5} vAlign="center">
                  <Users className="size-4 text-secondary" aria-hidden />
                  <Meta>
                    {space.members} member{space.members === 1 ? "" : "s"}
                  </Meta>
                </HStack>
                {space.status === "active" && space.role !== "admin" && space.role !== "moderator" && (
                  <Button
                    label="Joined"
                    size="sm"
                    variant="secondary"
                    icon={<Check className="size-3.5" />}
                    onClick={() => leaveSpace(space)}
                  />
                )}
                {space.status === "pending" && (
                  <Button
                    label="Requested · Cancel"
                    size="sm"
                    variant="ghost"
                    onClick={() => leaveSpace(space)}
                  />
                )}
                {!space.status && (
                  <Button
                    label={official ? "Join" : "Request to join"}
                    size="sm"
                    variant="primary"
                    onClick={() => joinSpace(space)}
                  />
                )}
              </HStack>
            </HStack>

            <Text type="supporting" color="secondary">
              {space.description || "No description yet."}
            </Text>
          </VStack>
        </Card>

        {/* Announcements section */}
        <div className="flex items-center justify-between border-b border-border pb-2">
          <HStack gap={2} vAlign="center">
            <Megaphone className="size-4 text-primary" aria-hidden />
            <h2 className="text-[17px] font-semibold text-primary">
              Announcements in {space.name}
            </h2>
          </HStack>
          <Badge label={`${spacePosts.length} ${spacePosts.length === 1 ? "post" : "posts"}`} />
        </div>

        <SearchBox
          label="Search announcements"
          placeholder={`Search announcements in ${space.name}…`}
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
                            <Meta>{p.time}</Meta>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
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
            title="No announcements yet"
            body={`There are no announcements matching your filter in ${space.name}.`}
          />
        )}
      </VStack>

      <NewSpaceAnnouncementDialog
        open={openPost}
        onOpenChange={setOpenPost}
        space={space}
        author={profile.name}
        onAdd={(post) => {
          setMine((m) => [post, ...m]);
          showToast({ body: `Posted to ${space.name}.` });
        }}
      />
    </FeaturePage>
  );
}

function NewSpaceAnnouncementDialog({
  open,
  onOpenChange,
  space,
  author,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  space: Space;
  author: string;
  onAdd: (post: SpacePost) => void;
}) {
  const [f, setF] = useState({
    scope: (space.authority === "Department" ? "Department" : "University") as SpaceScope,
    kind: "Notice" as SpacePostKind,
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
    if (!f.body.trim()) next.body = "Write the announcement details.";
    setErrors(next);
    if (Object.keys(next).length) return false;

    onAdd({
      id: `sp-${Date.now()}`,
      spaceId: space.id,
      scope: f.scope,
      kind: f.kind,
      from: author,
      spaceName: space.name,
      official: isOfficialSpace(space),
      authority: space.authority,
      university: space.university,
      title: f.title.trim(),
      body: f.body.trim(),
      time: "Just now",
    });
    setF({
      scope: space.authority === "Department" ? "Department" : "University",
      kind: "Notice",
      title: "",
      body: "",
    });
    return true;
  };

  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title={`Post to ${space.name}`}
      subtitle="Share an announcement, update, event, or resource with members of this space."
      submitLabel="Publish announcement"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Scope"
          options={["University", "Department", "Batch"]}
          value={f.scope}
          onChange={(v) => set("scope")(v ?? "University")}
        />
        <Selector
          label="Category"
          options={["Notice", "Class update", "Event", "Resource"]}
          value={f.kind}
          onChange={(v) => set("kind")(v ?? "Notice")}
        />
      </div>
      <TextInput
        label="Title"
        placeholder="e.g. Room change or upcoming workshop"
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
