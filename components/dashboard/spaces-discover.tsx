"use client";

// Discover spaces: Official Spaces (university, department, and club authorities)
// vs Unofficial Spaces (created by students), each split into Internal and External.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Building2, Check, Globe, Plus, Settings2, ShieldCheck, Sparkles, Users } from "lucide-react";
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
import { Chips, Empty, Meta, PostDialog, SearchBox, errorOf } from "@/components/dashboard/feature-ui";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { SPACE_KINDS, SPACE_SCOPES } from "@/lib/space-options";
import { useProfile } from "@/components/dashboard/profile-store";
import {
  isOfficialSpace,
  readDemoSpaces,
  writeDemoSpaces,
  type Space,
} from "@/components/dashboard/spaces-store";

export type { Space };

type Member = {
  username: string;
  name: string;
  university: string;
  avatarV: string | null;
  role: string;
  status: string;
};

const FILTERS = ["All", "Internal", "External"] as const;
const photo = (m: Member) =>
  m.avatarV ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(m.username)}/avatar?v=${m.avatarV}` : undefined;

export function DiscoverSpaces({
  createOpenExternal,
  onCreateOpenChange,
}: {
  createOpenExternal?: boolean;
  onCreateOpenChange?: (o: boolean) => void;
} = {}) {
  const profile = useProfile();
  const showToast = useToast();
  const [spaces, setSpaces] = useState<Space[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [creatingInternal, setCreatingInternal] = useState(false);
  const [managing, setManaging] = useState<Space | null>(null);

  const creating = createOpenExternal ?? creatingInternal;
  const setCreating = onCreateOpenChange ?? setCreatingInternal;

  const fail = useCallback((e: unknown) => showToast({ body: (e as Error).message }), [showToast]);

  const load = useCallback(() => {
    if (isDemo) {
      const needle = q.trim().toLowerCase();
      const list = readDemoSpaces().filter(
        (s) =>
          !needle ||
          `${s.name} ${s.description} ${s.university ?? ""} ${s.authority ?? ""}`
            .toLowerCase()
            .includes(needle),
      );
      setSpaces(list);
      return;
    }
    api<Space[]>(`/spaces?q=${encodeURIComponent(q)}`).then(setSpaces, fail);
  }, [q, fail]);

  useEffect(() => {
    if (isDemo) {
      load();
      return;
    }
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const isInternal = (s: Space) =>
    Boolean(s.university && s.university.toLowerCase() === profile.university.toLowerCase());
  const isOfficial = isOfficialSpace;

  const shown = (spaces ?? []).filter((s) => {
    if (isOfficial(s) && !isInternal(s)) return false;
    return (
      filter === "All" ||
      (filter === "Internal" ? isInternal(s) : !isInternal(s))
    );
  });

  const ask = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id ? { ...x, status: "active" as const, role: "member" as const, members: x.members + 1 } : x,
      );
      writeDemoSpaces(next);
      showToast({ body: `Joined ${s.name}.` });
      load();
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "POST" }).then(
      () => (showToast({ body: `Request sent to ${s.name}. An admin or moderator will review it.` }), load()),
      fail,
    );
  };

  const leave = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id
          ? { ...x, status: null, role: null, members: Math.max(0, x.members - (x.status === "active" ? 1 : 0)) }
          : x,
      );
      writeDemoSpaces(next);
      load();
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "DELETE" }).then(load, fail);
  };

  const renderCard = (s: Space) => {
    const official = isOfficial(s);
    const kindLabel =
      SPACE_KINDS.find((k) => k.value === s.kind)?.label ??
      (s.kind === "official" ? "Authority" : s.kind);
    const typeLabel = official
      ? s.authority
        ? `Official · ${s.authority}`
        : "Official"
      : `Student · ${kindLabel}`;

    return (
      <Link href={`/spaces/${encodeURIComponent(s.id)}`} key={s.id} className="block">
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              <Badge label={typeLabel} variant={official ? "blue" : undefined} />
              <HStack gap={1.5} vAlign="center">
                <Users className="size-4 text-secondary" aria-hidden />
                <Meta>
                  {s.members} follower{s.members === 1 ? "" : "s"}
                </Meta>
              </HStack>
            </HStack>
            <HStack gap={3} vAlign="center">
              <Avatar name={s.name} src={s.avatar} size="md" />
              <span className="text-[16px] font-semibold leading-snug text-primary">
                {s.name}
              </span>
            </HStack>
          </VStack>
        </Card>
      </Link>
    );
  };

  const renderGroup = (
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    list: Space[],
  ) => {
    const internal = list.filter(isInternal);
    const external = list.filter((s) => !isInternal(s));
    return (
      <section className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-surface/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 pb-3">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
              {icon}
            </div>
            <div className="flex flex-col">
              <h2 className="text-[17px] font-semibold text-primary">{title}</h2>
              <Meta>{subtitle}</Meta>
            </div>
          </div>
          <Badge label={`${list.length} ${list.length === 1 ? "space" : "spaces"}`} />
        </div>

        {list.length === 0 ? (
          <Meta>No spaces match this filter.</Meta>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{list.map(renderCard)}</div>
        )}
      </section>
    );
  };

  const officialList = shown.filter(isOfficial);
  const unofficialList = shown.filter((s) => !isOfficial(s));

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <div className="min-w-60 flex-1">
          <SearchBox label="Search spaces" placeholder="Search official authorities or student spaces…" value={q} onChange={setQ} />
        </div>
        <Button label="Create student space" variant="primary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)} />
      </HStack>

      <Chips options={FILTERS} value={filter} onChange={setFilter} />

      {spaces === null ? null : shown.length === 0 ? (
        <Empty title="No spaces found" body="Try another search, or create a new student space." />
      ) : (
        <VStack gap={6}>
          {filter !== "External" &&
            renderGroup(
              "Official Spaces",
              "Verified university offices, academic departments, and official club authorities.",
              <ShieldCheck className="size-4 text-blue-600 dark:text-blue-400" />,
              officialList,
            )}
          {renderGroup(
            "Regular Spaces",
            "Student-created study circles, batch groups, and campus communities.",
            <Sparkles className="size-4 text-primary" />,
            unofficialList,
          )}
        </VStack>
      )}

      <CreateDialog open={creating} onOpenChange={setCreating} onDone={load} university={profile.university} />
      {managing && <ManageDialog space={managing} onClose={() => (setManaging(null), load())} />}
    </VStack>
  );
}

function CreateDialog({
  open,
  onOpenChange,
  onDone,
  university,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onDone: () => void;
  university: string;
}) {
  const showToast = useToast();
  const [f, setF] = useState({ name: "", description: "", kind: "group", scope: "university", avatar: "" });
  const [err, setErr] = useState("");
  const [avatarErr, setAvatarErr] = useState("");
  const onPickAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      if (typeof r.result === "string") {
        setF((prev) => ({ ...prev, avatar: r.result as string }));
        setAvatarErr("");
      }
    };
    r.readAsDataURL(file);
  };
  const submit = () => {
    if (!f.avatar) return setAvatarErr("Upload a profile picture for this space."), false;
    if (f.name.trim().length < 3) return setErr("Give it a name (3+ letters)."), false;
    if (isDemo) {
      const next: Space = {
        id: `ds-${Date.now()}`,
        name: f.name.trim(),
        description: f.description.trim(),
        avatar: f.avatar,
        kind: f.kind,
        scope: f.scope,
        university: f.scope === "university" ? university : null,
        official: false,
        role: "admin",
        status: "active",
        members: 1,
        pending: 0,
      };
      writeDemoSpaces([next, ...readDemoSpaces()]);
      setF({ name: "", description: "", kind: "group", scope: "university", avatar: "" });
      onDone();
      showToast({ body: "Student space created. You are its admin." });
      return true;
    }
    api("/spaces", { method: "POST", body: f }).then(
      () => (
        setF({ name: "", description: "", kind: "group", scope: "university", avatar: "" }),
        onDone(),
        showToast({ body: "Student space created. You are its admin." })
      ),
      (e) => showToast({ body: (e as Error).message }),
    );
    return true;
  };
  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title="Create a student space"
      subtitle="Unofficial spaces are created by students. You become its admin and approve who joins."
      submitLabel="Create space"
      onSubmit={submit}
    >
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-primary">
          Space profile picture <span className="text-red-500">*</span>
        </span>
        <div className="flex items-center gap-3">
          <Avatar name={f.name || "Space"} src={f.avatar || undefined} size="lg" />
          <label className="cursor-pointer rounded-lg border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-primary transition hover:bg-surface/80">
            {f.avatar ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/*" className="sr-only" onChange={onPickAvatar} />
          </label>
        </div>
        {avatarErr && <span className="text-[12px] text-red-500">{avatarErr}</span>}
      </div>
      <TextInput
        label="Name"
        placeholder="e.g. BUET '23 ML Study Circle"
        value={f.name}
        onChange={(v) => (setErr(""), setF({ ...f, name: v }))}
        status={errorOf(err)}
      />
      <TextArea
        label="Description"
        placeholder="What is this student space for?"
        rows={3}
        value={f.description}
        onChange={(v) => setF({ ...f, description: v.slice(0, 500) })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector label="Type" options={[...SPACE_KINDS]} value={f.kind} onChange={(v) => setF({ ...f, kind: v ?? "group" })} />
        <Selector label="Who can join" options={[...SPACE_SCOPES]} value={f.scope} onChange={(v) => setF({ ...f, scope: v ?? "university" })} />
      </div>
    </PostDialog>
  );
}

function ManageDialog({ space, onClose }: { space: Space; onClose: () => void }) {
  const showToast = useToast();
  const [list, setList] = useState<Member[] | null>(null);
  const load = useCallback(
    () => api<Member[]>(`/spaces/${space.id}/members`).then(setList, (e) => showToast({ body: (e as Error).message })),
    [space.id, showToast],
  );
  useEffect(() => {
    load();
  }, [load]);
  const act = (m: Member, action: string) =>
    api(`/spaces/${space.id}/members/${encodeURIComponent(m.username)}`, { method: "PATCH", body: { action } }).then(
      load,
      (e) => showToast({ body: (e as Error).message }),
    );
  const admin = space.role === "admin";
  const row = (m: Member) => (
    <HStack key={m.username} gap={3} vAlign="center" hAlign="between">
      <HStack gap={2} vAlign="center">
        <Avatar name={m.name} src={photo(m)} size="md" />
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
            {admin && (
              <Button
                label={m.role === "moderator" ? "Demote" : "Make moderator"}
                size="sm"
                variant="ghost"
                onClick={() => act(m, m.role === "moderator" ? "demote" : "promote")}
              />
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
      <DialogHeader title={space.name} subtitle="Requests and members" onOpenChange={onClose} />
      <div className="max-h-[70vh] overflow-y-auto overscroll-contain pr-2 pt-4">
        <VStack gap={4}>
          <VStack gap={2}>
            <Text type="body">Waiting for approval ({pending.length})</Text>
            {pending.length ? pending.map(row) : <Meta>No requests right now.</Meta>}
          </VStack>
          <VStack gap={2}>
            <Text type="body">Members ({active.length})</Text>
            {active.map(row)}
          </VStack>
        </VStack>
      </div>
    </Dialog>
  );
}
