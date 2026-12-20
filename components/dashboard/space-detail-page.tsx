"use client";

import { OfficialBadge } from "@/components/dashboard/official-badge";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Megaphone,
  Plus,
  Settings2,
  ThumbsUp,
  UserPlus,
  Users,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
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
import { useProfile } from "@/components/dashboard/profile-store";
import {
  INITIAL_SPACE_POSTS,
  isOfficialSpace,
  isOwnOfficialSpace,
  readDemoSpaces,
  writeDemoSpaces,
  type Space,
  type SpacePost,
  type SpacePostKind,
  type SpaceScope,
} from "@/components/dashboard/spaces-store";
import { api } from "@/lib/api";
import { fetchCached, useCachedValue } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { fileAvatarUrl, photoOf } from "@/lib/people";
import { SPACE_KINDS } from "@/lib/space-options";

// Official spaces add Events; Announcements are the Notice posts, Posts is everything
const TABS = ["Posts", "Announcements", "Events"] as const;
const TAB_KIND = { Announcements: "Notice", Events: "Event" } as const;

/** Real timestamp when the server has one, else the seed text ("Yesterday") */
const when = (p: SpacePost) => formatRelativeTime(p._createdAt, p.time);
const DEMO_SPACES_EVENT = "universe:demo-spaces-changed";

const subscribeDemo = (cb: () => void) => {
  addEventListener(DEMO_SPACES_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_SPACES_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

type Member = {
  username: string;
  name: string;
  university: string;
  avatarV: string | null;
  role: string;
  status: string;
};

export function SpaceDetailPage({ spaceId }: { spaceId: string }) {
  const profile = useProfile();
  const showToast = useToast();
  const cachedSpaces = useCachedValue<Space[]>("spaces");
  const apiSpace =
    cachedSpaces === null
      ? undefined
      : (cachedSpaces.find((s) => s.id === spaceId) ?? null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof TABS)[number]>("Posts");
  const [mine, setMine] = useStored<SpacePost[]>("spaces-mine", []);
  const [helpful, setHelpful] = useStored<string[]>("spaces-helpful", []);
  const [saved, setSaved] = useStored<string[]>("spaces-saved", []);
  const apiPosts = useItemKind<SpacePost>("spaces");
  const [openPost, setOpenPost] = useState(false);
  const [managing, setManaging] = useState<"requests" | "members" | null>(null);

  const demoRaw = useSyncExternalStore(
    subscribeDemo,
    () => (isDemo ? JSON.stringify(readDemoSpaces()) : null),
    () => null,
  );

  const loadApiSpace = useCallback(
    (force = false) => {
      if (isDemo) return;
      fetchCached<Space[]>(
        "spaces",
        () => api<Space[]>("/spaces"),
        force ? 0 : 20_000,
      ).catch((e) => showToast({ body: (e as Error).message }));
    },
    [showToast],
  );

  useEffect(() => {
    if (!isDemo) loadApiSpace();
  }, [loadApiSpace]);

  const space: Space | null | undefined = isDemo
    ? demoRaw === null
      ? undefined
      : ((JSON.parse(demoRaw) as Space[]).find((s) => s.id === spaceId) ?? null)
    : apiSpace;

  const joinSpace = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id
          ? { ...x, status: "active" as const, role: "member" as const, members: x.members + 1 }
          : x,
      );
      writeDemoSpaces(next);
      dispatchEvent(new Event(DEMO_SPACES_EVENT));
      showToast({ body: `Joined ${s.name}.` });
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "POST" }).then(
      () => {
        showToast({ body: `Request sent to ${s.name}.` });
        loadApiSpace(true);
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
      dispatchEvent(new Event(DEMO_SPACES_EVENT));
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "DELETE" }).then(() => loadApiSpace(true), (e) =>
      showToast({ body: (e as Error).message }),
    );
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const allPosts: SpacePost[] = isDemo ? [...mine, ...INITIAL_SPACE_POSTS] : (apiPosts.rows ?? []);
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
  const spacePosts = space
    ? allPosts.filter(
        (p) =>
          p.spaceId === space.id ||
          p.spaceName.toLowerCase() === space.name.toLowerCase(),
      )
    : [];

  const filtered = spacePosts.filter((p) => {
    const matchesKind = kind === "Posts" || p.kind === TAB_KIND[kind];
    const needle = q.trim().toLowerCase();
    const matchesQ =
      !needle ||
      `${p.title} ${p.body} ${p.from} ${p.kind}`.toLowerCase().includes(needle);
    return matchesKind && matchesQ;
  });

  const pages = usePaged(filtered, 6, `${spaceId}|${kind}|${q}`);

  if (space === undefined) {
    return (
      <FeaturePage id="space" title="Space" description="Loading space details…">
        <PageLoader variant="grid" label="Loading space…" />
      </FeaturePage>
    );
  }

  if (space === null) {
    return (
      <FeaturePage
        id="space"
        title="Space not found"
        description="This space may have been removed or is unavailable."
      >
        <VStack gap={4}>
          <div>
            <Link href="/spaces" className="inline-flex">
              <Button
                label="Back to Spaces"
                variant="secondary"
                icon={<ArrowLeft className="size-4" />}
              />
            </Link>
          </div>
          <Empty
            title="Space not found"
            body="Return to Spaces to browse official authorities and student spaces."
          />
        </VStack>
      </FeaturePage>
    );
  }

  const official = isOfficialSpace(space);
  const mod = space.role === "admin" || space.role === "moderator";
  const isInternal = Boolean(
    space.university && space.university.toLowerCase() === profile.university.toLowerCase(),
  );
  const kindLabel =
    SPACE_KINDS.find((k) => k.value === space.kind)?.label ??
    (space.kind === "official" ? "Authority" : space.kind);

  return (
    <FeaturePage
      id="space"
      title={space.name}
      titleBadge={official ? <OfficialBadge authority={space.authority} /> : undefined}
      description={space.description || "Announcements and updates for this space."}
      meta={
        <HStack gap={2} vAlign="center" wrap="wrap">
          <HStack gap={1.5} wrap="wrap">
                    {!official && (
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
                    {space.role === "admin" && <Badge label="Admin" variant="blue" />}
                    {space.role === "moderator" && <Badge label="Moderator" variant="blue" />}
                  </HStack>
          <HStack gap={1.5} vAlign="center">
                  <Users className="size-4 text-secondary" aria-hidden />
                  <Meta>
                    {space.members} follower{space.members === 1 ? "" : "s"}
                  </Meta>
                </HStack>
        </HStack>
      }
      action={
        <HStack gap={2} vAlign="center" wrap="wrap">
          {mod && !isDemo && (
                  <Button
                    label={space.pending ? `Requests · ${space.pending}` : "Requests"}
                    size="sm"
                    variant={space.pending ? "primary" : "secondary"}
                    icon={<UserPlus className="size-3.5" />}
                    onClick={() => setManaging("requests")}
                  />
                )}
                {space.status === "active" && (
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
                {!space.status && isOwnOfficialSpace(space, profile) && <Badge label="Your university" variant="blue" />}
                {!space.status && !isOwnOfficialSpace(space, profile) && (
                  <Button
                    label={official ? "Join" : "Request to join"}
                    size="sm"
                    variant="primary"
                    onClick={() => joinSpace(space)}
                  />
                )}
                {mod && !isDemo && (
                  <Button
                    label="Manage"
                    size="sm"
                    variant="secondary"
                    icon={<Settings2 className="size-3.5" />}
                    onClick={() => setManaging("members")}
                  />
                )}
          {!official && space.status === "active" && (
            <Button
              label="New post"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => setOpenPost(true)}
            />
          )}
        </HStack>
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

        {/* Announcements section */}
        <div className="flex items-center justify-between border-b border-border pb-2">
          <HStack gap={2} vAlign="center">
            <Megaphone className="size-4 text-primary" aria-hidden />
            <h2 className="text-[17px] font-semibold text-primary">
              Posts in {space.name}
            </h2>
          </HStack>
          <Badge label={`${spacePosts.length} ${spacePosts.length === 1 ? "post" : "posts"}`} />
        </div>

        <SearchBox
          label="Search posts"
          placeholder={`Search posts in ${space.name}…`}
          value={q}
          onChange={setQ}
        />

        <Chips options={official ? TABS : TABS.slice(0, 2)} value={kind} onChange={setKind} />

        {!isDemo && apiPosts.rows === null ? (
          <PageLoader variant="grid" label="Loading posts…" />
        ) : filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((p) => {
                const isHelpful = helpfulIds.has(p.id);
                const isSaved = savedIds.has(p.id);
                return (
                  <Card key={p.id} padding={5} width="100%">
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={2} vAlign="center">
                          <Avatar name={p.from} src={photoOf(p.from)} size="md" />
                          <VStack gap={0}>
                            <Text type="body">{p.from}</Text>
                            <Meta>{when(p)}</Meta>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
                          <Badge label={p.kind} />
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
            title="Nothing here yet"
            body={`Nothing matches this tab in ${space.name}.`}
          />
        )}
      </VStack>

      <NewSpaceAnnouncementDialog
        open={openPost}
        onOpenChange={setOpenPost}
        space={space}
        author={profile.name}
        mod={mod}
        onAdd={(post) => {
          if (isDemo) setMine((m) => [post, ...m]);
          else void apiPosts.create(post);
          showToast({ body: `Posted to ${space.name}.` });
        }}
      />
      {managing && <ManageDialog space={space} mode={managing} onClose={() => (setManaging(null), loadApiSpace(true))} />}
    </FeaturePage>
  );
}

type Candidate = { username: string; name: string; university: string; avatarV: string | null; state: "moderator" | "invited" | "none" };

/** "requests": people asking to join, for admins and moderators. "members": the member list, and for the admin of a student space, moderator invites to their connections */
function ManageDialog({ space, mode, onClose }: { space: Space; mode: "requests" | "members"; onClose: () => void }) {
  const showToast = useToast();
  const [list, setList] = useState<Member[] | null>(null);
  const load = useCallback(
    () =>
      api<Member[]>(`/spaces/${space.id}/members`).then(setList, (e) =>
        showToast({ body: (e as Error).message }),
      ),
    [space.id, showToast],
  );
  const admin = space.role === "admin";
  const canInvite = admin && mode === "members" && !isOfficialSpace(space);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const loadCandidates = useCallback(
    () =>
      api<Candidate[]>(`/spaces/${space.id}/moderators`).then(setCandidates, (e) =>
        showToast({ body: (e as Error).message }),
      ),
    [space.id, showToast],
  );
  useEffect(() => {
    load();
    if (canInvite) loadCandidates();
  }, [load, loadCandidates, canInvite]);
  const invite = (c: Candidate) =>
    api(`/spaces/${space.id}/moderators`, { method: "POST", body: { username: c.username } }).then(
      () => (showToast({ body: `Moderator invite sent to ${c.name}.` }), loadCandidates()),
      (e) => showToast({ body: (e as Error).message }),
    );
  const act = (m: Member, action: string) =>
    api(`/spaces/${space.id}/members/${encodeURIComponent(m.username)}`, {
      method: "PATCH",
      body: { action },
    }).then(
      () => {
        load();
        if (canInvite) loadCandidates();
      },
      (e) => showToast({ body: (e as Error).message }),
    );
  const row = (m: Member) => (
    <HStack key={m.username} gap={3} vAlign="center" hAlign="between">
      <HStack gap={2} vAlign="center">
        <Avatar name={m.name} src={fileAvatarUrl(m.username, m.avatarV)} size="md" />
        <VStack gap={0}>
          <Text type="body">{m.name}</Text>
          <Meta>
            {m.university}
            {m.status === "active" && m.role !== "member" ? ` · ${m.role}` : ""}
          </Meta>
        </VStack>
      </HStack>
      <HStack gap={1.5}>
        {m.status === "pending" ? (
          <>
            <Button label="Approve" size="sm" variant="primary" onClick={() => act(m, "approve")} />
            <Button label="Decline" size="sm" variant="ghost" onClick={() => act(m, "decline")} />
          </>
        ) : m.role === "admin" ? null : (
          <>
            {admin && m.role === "moderator" && (
              <Button label="Demote" size="sm" variant="ghost" onClick={() => act(m, "demote")} />
            )}
            {(admin || m.role === "member") && (
              <Button label="Remove" size="sm" variant="ghost" onClick={() => act(m, "remove")} />
            )}
          </>
        )}
      </HStack>
    </HStack>
  );
  const pending = list?.filter((m) => m.status === "pending") ?? [];
  const active = list?.filter((m) => m.status === "active") ?? [];
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={560}>
      <DialogHeader
        title={space.name}
        subtitle={mode === "requests" ? "Join requests" : "Members and moderators"}
        onOpenChange={onClose}
      />
      <div className="max-h-[calc(70vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pr-2 pt-4">
        <VStack gap={4}>
          {mode === "requests" ? (
            <VStack gap={2}>
              <Text type="body">Waiting for approval ({pending.length})</Text>
              {list === null ? <Meta>Loading…</Meta> : pending.length ? pending.map(row) : <Meta>No requests right now.</Meta>}
            </VStack>
          ) : (
            <>
              {canInvite && (
                <VStack gap={2}>
                  <Text type="body">Invite moderators from your connections</Text>
                  {candidates === null ? (
                    <Meta>Loading…</Meta>
                  ) : candidates.length ? (
                    candidates.map((c) => (
                      <HStack key={c.username} gap={3} vAlign="center" hAlign="between">
                        <HStack gap={2} vAlign="center">
                          <Avatar name={c.name} src={fileAvatarUrl(c.username, c.avatarV)} size="md" />
                          <VStack gap={0}>
                            <Text type="body">{c.name}</Text>
                            <Meta>{c.university}</Meta>
                          </VStack>
                        </HStack>
                        {c.state === "none" ? (
                          <Button label="Invite" size="sm" variant="secondary" onClick={() => invite(c)} />
                        ) : (
                          <Badge label={c.state === "invited" ? "Invited" : "Moderator"} variant={c.state === "moderator" ? "blue" : undefined} />
                        )}
                      </HStack>
                    ))
                  ) : (
                    <Meta>Connect with people in Find Peers to invite them as moderators.</Meta>
                  )}
                </VStack>
              )}
              <VStack gap={2}>
                <Text type="body">Members ({active.length})</Text>
                {active.map(row)}
              </VStack>
            </>
          )}
        </VStack>
      </div>
    </Dialog>
  );
}

function NewSpaceAnnouncementDialog({
  open,
  onOpenChange,
  space,
  author,
  mod,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  space: Space;
  author: string;
  mod: boolean;
  onAdd: (post: SpacePost) => void;
}) {
  const [f, setF] = useState({
    scope: (space.authority === "Department" ? "Department" : "University") as SpaceScope,
    kind: "Post" as SpacePostKind,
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
      _createdAt: new Date().toISOString(),
    });
    setF({
      scope: space.authority === "Department" ? "Department" : "University",
      kind: "Post",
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
      subtitle="Share a post with members of this space."
      submitLabel="Publish"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Scope"
          options={["University", "Department", "Batch"]}
          value={f.scope}
          onChange={(v) => set("scope")(v ?? "University")}
        />
        {mod && (
          <Selector
            label="Type"
            options={["Post", "Notice"]}
            value={f.kind}
            onChange={(v) => set("kind")(v ?? "Post")}
          />
        )}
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
