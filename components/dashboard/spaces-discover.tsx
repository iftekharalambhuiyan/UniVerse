"use client";

// Discover spaces: Official Spaces (university, department, and club authorities)
// vs Regular Spaces (created by students), with Internal and External filtering.
import { OfficialBadge } from "@/components/dashboard/official-badge";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import { Chips, Empty, Meta, PageLoader, PostDialog, SearchBox, errorOf } from "@/components/dashboard/feature-ui";
import { api } from "@/lib/api";
import { fetchCached, useCachedValue } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { SPACE_KINDS, SPACE_SCOPES } from "@/lib/space-options";
import { useProfile } from "@/components/dashboard/profile-store";
import {
  isOfficialSpace,
  readDemoSpaces,
  writeDemoSpaces,
  type Space,
} from "@/components/dashboard/spaces-store";

const FILTERS = ["All", "Internal", "External"] as const;
const DEMO_SPACES_EVENT = "universe:demo-spaces-changed";

const subscribeDemo = (cb: () => void) => {
  addEventListener(DEMO_SPACES_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_SPACES_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function DiscoverSpaces({
  createOpenExternal,
  onCreateOpenChange,
}: {
  createOpenExternal?: boolean;
  onCreateOpenChange?: (o: boolean) => void;
} = {}) {
  const profile = useProfile();
  const showToast = useToast();
  const cachedSpaces = useCachedValue<Space[]>("spaces");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [creatingInternal, setCreatingInternal] = useState(false);

  const creating = createOpenExternal ?? creatingInternal;
  const setCreating = onCreateOpenChange ?? setCreatingInternal;

  const fail = useCallback((e: unknown) => showToast({ body: (e as Error).message }), [showToast]);

  const demoRaw = useSyncExternalStore(
    subscribeDemo,
    () => (isDemo ? JSON.stringify(readDemoSpaces()) : null),
    () => null,
  );

  const loadApi = useCallback(
    (force = false) => {
      if (isDemo) return;
      fetchCached<Space[]>(
        "spaces",
        () => api<Space[]>("/spaces"),
        force ? 0 : 20_000,
      ).catch(fail);
    },
    [fail],
  );

  useEffect(() => {
    if (!isDemo) loadApi();
  }, [loadApi]);

  const rawSpaces: Space[] | null = isDemo
    ? demoRaw === null
      ? null
      : (JSON.parse(demoRaw) as Space[])
    : cachedSpaces;

  const spaces: Space[] | null = rawSpaces
    ? rawSpaces.filter((s) => {
        const needle = q.trim().toLowerCase();
        return (
          !needle ||
          `${s.name} ${s.description} ${s.university ?? ""} ${s.authority ?? ""}`
            .toLowerCase()
            .includes(needle)
        );
      })
    : null;

  const isInternal = (s: Space) =>
    Boolean(s.university && s.university.toLowerCase() === profile.university.toLowerCase());

  const shown = (spaces ?? []).filter((s) => {
    if (isOfficialSpace(s) && !isInternal(s)) return false;
    return filter === "All" || (filter === "Internal" ? isInternal(s) : !isInternal(s));
  });

  const renderCard = (s: Space) => {
    const official = isOfficialSpace(s);
    const kindLabel =
      SPACE_KINDS.find((k) => k.value === s.kind)?.label ??
      (s.kind === "official" ? "Authority" : s.kind);
    const typeLabel = `Student · ${kindLabel}`;

    return (
      <Link href={`/spaces/${encodeURIComponent(s.id)}`} key={s.id} className="block">
        <Card padding={5} width="100%">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center" gap={2}>
              {official ? <Badge label={s.authority ? `Official · ${s.authority}` : "Official Space"} variant="blue" /> : <Badge label={typeLabel} />}
              <HStack gap={1.5} vAlign="center">
                <Users className="size-4 text-secondary" aria-hidden />
                <Meta>
                  {s.members} follower{s.members === 1 ? "" : "s"}
                </Meta>
              </HStack>
            </HStack>
            <HStack gap={3} vAlign="center">
              <Avatar name={s.name} src={s.avatar} size="md" />
              <span className="flex min-w-0 flex-wrap items-center gap-1.5 text-[16px] font-semibold leading-snug text-primary">
                <span>{s.name}</span>
                {official && <OfficialBadge authority={s.authority} />}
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
  ) => (
    <section className="border flex flex-col gap-4 rounded-2xl tool-glass p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border tool-glass text-primary">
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

  const officialList = shown.filter(isOfficialSpace);
  const unofficialList = shown.filter((s) => !isOfficialSpace(s));

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <div className="min-w-60 flex-1">
          <SearchBox
            label="Search spaces"
            placeholder="Search official authorities or student spaces…"
            value={q}
            onChange={setQ}
          />
        </div>
        <Button
          label="Create student space"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setCreating(true)}
        />
      </HStack>

      <Chips options={FILTERS} value={filter} onChange={setFilter} />

      {spaces === null ? (
        <PageLoader variant="grid" label="Loading spaces…" />
      ) : shown.length === 0 ? (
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

      <CreateDialog
        open={creating}
        onOpenChange={setCreating}
        onDone={() => {
          if (isDemo) dispatchEvent(new Event(DEMO_SPACES_EVENT));
          else loadApi(true);
        }}
        university={profile.university}
      />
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
      subtitle="Regular spaces are created by students. You become its admin and approve who joins."
      submitLabel="Create space"
      onSubmit={submit}
    >
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-primary">
          Space profile picture <span className="text-red-500">*</span>
        </span>
        <div className="flex items-center gap-3">
          <Avatar name={f.name || "Space"} src={f.avatar || undefined} size="lg" />
          <label className="glass-pill cursor-pointer rounded-full border border-border px-3.5 py-1.5 text-[13px] font-medium text-primary">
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
