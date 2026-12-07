"use client";

// Discover spaces: clubs and groups, open to everyone or to one university. Joining is a request that an admin or
// moderator of the space approves; admins and moderators manage requests and members from "Manage".
import { useCallback, useEffect, useState } from "react";
import { Check, Plus, Settings2, Users } from "lucide-react";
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

type Space = {
  id: string; name: string; description: string; kind: string; scope: string; university: string | null;
  official?: boolean;
  role: "admin" | "moderator" | "member" | null; status: "pending" | "active" | null; members: number; pending: number | null;
};
type Member = { username: string; name: string; university: string; avatarV: string | null; role: string; status: string };

const FILTERS = ["All", "Internal", "External", "Joined"] as const;
const photo = (m: Member) => (m.avatarV ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(m.username)}/avatar?v=${m.avatarV}` : undefined);

const DEMO_SPACES_KEY = "universe:demo-spaces-v2";
const INITIAL_DEMO_SPACES: Space[] = [
  {
    id: "ds-off-1",
    name: "BUET Registrar & Academic Office",
    description: "Official academic calendars, registration windows, exam schedules, and fee notices.",
    kind: "official",
    scope: "university",
    university: "BUET",
    official: true,
    role: "member",
    status: "active",
    members: 1420,
    pending: null,
  },
  {
    id: "ds-off-2",
    name: "BUET CSE Department",
    description: "Departmental notices, lab schedules, thesis deadlines, and faculty announcements.",
    kind: "official",
    scope: "university",
    university: "BUET",
    official: true,
    role: "member",
    status: "active",
    members: 640,
    pending: null,
  },
  {
    id: "ds-off-3",
    name: "University of Dhaka Academic Portal",
    description: "Official notices, seminar schedules, and central library updates from DU.",
    kind: "official",
    scope: "university",
    university: "DU",
    official: true,
    role: null,
    status: null,
    members: 2150,
    pending: null,
  },
  {
    id: "ds-off-4",
    name: "Bangladesh Inter-University Olympiad Board",
    description: "Official national contest circulars, ICPC/NCPC qualifiers, and inter-campus schedules.",
    kind: "official",
    scope: "cross",
    university: null,
    official: true,
    role: null,
    status: null,
    members: 980,
    pending: null,
  },
  {
    id: "ds1",
    name: "BUET Robotics Society",
    description: "Line-followers, autonomous rovers, PCB workshops, and national robotics contest prep.",
    kind: "club",
    scope: "university",
    university: "BUET",
    official: false,
    role: "member",
    status: "active",
    members: 184,
    pending: null,
  },
  {
    id: "ds2",
    name: "Bangladesh Competitive Programming Circle",
    description: "ICPC regional prep, weekly virtual contests, and editorials shared across campuses.",
    kind: "study",
    scope: "cross",
    university: null,
    official: false,
    role: null,
    status: null,
    members: 412,
    pending: null,
  },
  {
    id: "ds3",
    name: "Dhaka University Research & Data Guild",
    description: "Peer reviews for undergraduate theses, Stata/R/Python clinics, and seminar announcements.",
    kind: "academic",
    scope: "university",
    university: "DU",
    official: false,
    role: null,
    status: null,
    members: 96,
    pending: null,
  },
  {
    id: "ds4",
    name: "Campus Founders & Startup Network",
    description: "Find technical and business co-founders, pitch practice, and startup internship leads.",
    kind: "interest",
    scope: "cross",
    university: null,
    official: false,
    role: null,
    status: null,
    members: 238,
    pending: null,
  },
];

const readDemoSpaces = (): Space[] => {
  try {
    const raw = localStorage.getItem(DEMO_SPACES_KEY);
    return raw ? (JSON.parse(raw) as Space[]) : INITIAL_DEMO_SPACES;
  } catch {
    return INITIAL_DEMO_SPACES;
  }
};
const writeDemoSpaces = (next: Space[]) => {
  try {
    localStorage.setItem(DEMO_SPACES_KEY, JSON.stringify(next));
  } catch {}
};

export function DiscoverSpaces() {
  const profile = useProfile();
  const showToast = useToast();
  const [spaces, setSpaces] = useState<Space[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState<Space | null>(null);
  const fail = useCallback((e: unknown) => showToast({ body: (e as Error).message }), [showToast]);
  const load = useCallback(() => {
    if (isDemo) {
      const needle = q.trim().toLowerCase();
      const list = readDemoSpaces().filter(
        (s) => !needle || `${s.name} ${s.description} ${s.university ?? ""}`.toLowerCase().includes(needle),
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
  const isOfficial = (s: Space) => Boolean(s.official || s.kind === "official");

  const shown = (spaces ?? []).filter(
    (s) =>
      filter === "All" ||
      (filter === "Joined"
        ? s.status === "active"
        : filter === "Internal"
          ? isInternal(s)
          : !isInternal(s)),
  );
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
    api(`/spaces/${s.id}/join`, { method: "POST" }).then(() => (showToast({ body: `Request sent to ${s.name}. An admin or moderator will review it.` }), load()), fail);
  };
  const leave = (s: Space) => {
    if (isDemo) {
      const next = readDemoSpaces().map((x) =>
        x.id === s.id ? { ...x, status: null, role: null, members: Math.max(0, x.members - (x.status === "active" ? 1 : 0)) } : x,
      );
      writeDemoSpaces(next);
      load();
      return;
    }
    api(`/spaces/${s.id}/join`, { method: "DELETE" }).then(load, fail);
  };

  const renderCard = (s: Space) => {
    const mod = s.role === "admin" || s.role === "moderator";
    return (
      <Card key={s.id} padding={5} width="100%">
        <VStack gap={3}>
          <HStack gap={1.5} wrap="wrap">
            {isOfficial(s) && <Badge label="Official" variant="blue" />}
            <Badge label={SPACE_KINDS.find((k) => k.value === s.kind)?.label ?? (s.kind === "official" ? "Official" : s.kind)} />
            <Badge
              label={isInternal(s) ? `Internal · ${s.university}` : s.university ? `External · ${s.university}` : "External · Cross-university"}
              variant={isInternal(s) ? "green" : undefined}
            />
            {s.role === "admin" && <Badge label="Admin" variant="green" />}
            {s.role === "moderator" && <Badge label="Moderator" variant="green" />}
          </HStack>
          <span className="text-[17px] font-semibold leading-snug text-primary">{s.name}</span>
          <Text type="supporting" color="secondary">{s.description || "No description yet."}</Text>
          <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
            <HStack gap={1.5} vAlign="center"><Users className="size-4 text-secondary" aria-hidden /><Meta>{s.members} member{s.members === 1 ? "" : "s"}</Meta></HStack>
            <HStack gap={2}>
              {mod && <Button label={s.pending ? `Manage · ${s.pending} request${s.pending === 1 ? "" : "s"}` : "Manage"} size="sm" variant="secondary" icon={<Settings2 className="size-3.5" />} onClick={() => setManaging(s)} />}
              {s.status === "active" && !mod && <Button label="Joined" size="sm" variant="ghost" icon={<Check className="size-3.5" />} onClick={() => leave(s)} />}
              {s.status === "pending" && <Button label="Requested · Cancel" size="sm" variant="ghost" onClick={() => leave(s)} />}
              {!s.status && <Button label="Request to join" size="sm" variant="primary" onClick={() => ask(s)} />}
            </HStack>
          </HStack>
        </VStack>
      </Card>
    );
  };

  const renderGroup = (title: string, list: Space[]) => {
    const internal = list.filter(isInternal);
    const external = list.filter((s) => !isInternal(s));
    return (
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between border-b border-border pb-2">
          <h2 className="text-[18px] font-semibold text-primary">{title}</h2>
          <Meta>{list.length} {list.length === 1 ? "space" : "spaces"}</Meta>
        </div>
        {list.length === 0 ? (
          <Meta>No spaces in this section.</Meta>
        ) : (
          <div className="flex flex-col gap-5">
            {(filter === "All" || filter === "Joined" || filter === "Internal") && (
              <div className="flex flex-col gap-3">
                <span className="text-[13px] font-semibold tracking-wide text-secondary uppercase">
                  Internal ({profile.university}) · {internal.length}
                </span>
                {internal.length ? (
                  <div className="grid gap-4 md:grid-cols-2">{internal.map(renderCard)}</div>
                ) : (
                  <Meta>No internal spaces for {profile.university} yet.</Meta>
                )}
              </div>
            )}
            {(filter === "All" || filter === "Joined" || filter === "External") && (
              <div className="flex flex-col gap-3">
                <span className="text-[13px] font-semibold tracking-wide text-secondary uppercase">
                  External (Other campuses) · {external.length}
                </span>
                {external.length ? (
                  <div className="grid gap-4 md:grid-cols-2">{external.map(renderCard)}</div>
                ) : (
                  <Meta>No external spaces match.</Meta>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    );
  };

  const officialList = shown.filter(isOfficial);
  const unofficialList = shown.filter((s) => !isOfficial(s));

  return (
    <VStack gap={4}>
      <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
        <div className="min-w-60 flex-1"><SearchBox label="Search spaces" placeholder="Search clubs and groups…" value={q} onChange={setQ} /></div>
        <Button label="Create space" variant="primary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)} />
      </HStack>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />
      {spaces === null ? null : shown.length === 0 ? (
        <Empty title="No spaces found" body="Try another search, or create the first one." />
      ) : (
        <VStack gap={6}>
          {renderGroup("Official Spaces", officialList)}
          {renderGroup("Unofficial Spaces", unofficialList)}
        </VStack>
      )}
      <CreateDialog open={creating} onOpenChange={setCreating} onDone={load} />
      {managing && <ManageDialog space={managing} onClose={() => (setManaging(null), load())} />}
    </VStack>
  );
}

function CreateDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const showToast = useToast();
  const [f, setF] = useState({ name: "", description: "", kind: "club", scope: "university" });
  const [err, setErr] = useState("");
  const submit = () => {
    if (f.name.trim().length < 3) return setErr("Give it a name (3+ letters)."), false;
    if (isDemo) {
      const next: Space = {
        id: `ds-${Date.now()}`,
        name: f.name.trim(),
        description: f.description.trim(),
        kind: f.kind,
        scope: f.scope,
        university: f.scope === "university" ? "BUET" : null,
        role: "admin",
        status: "active",
        members: 1,
        pending: 0,
      };
      writeDemoSpaces([next, ...readDemoSpaces()]);
      setF({ name: "", description: "", kind: "club", scope: "university" });
      onDone();
      showToast({ body: "Space created. You are its admin." });
      return true;
    }
    api("/spaces", { method: "POST", body: f }).then(() => (setF({ name: "", description: "", kind: "club", scope: "university" }), onDone(), showToast({ body: "Space created. You are its admin." })), (e) => showToast({ body: (e as Error).message }));
    return true;
  };
  return (
    <PostDialog isOpen={open} onOpenChange={onOpenChange} title="Create a space" subtitle="You become its admin and approve who joins." submitLabel="Create space" onSubmit={submit}>
      <TextInput label="Name" placeholder="e.g. BUET Photography Club" value={f.name} onChange={(v) => (setErr(""), setF({ ...f, name: v }))} status={errorOf(err)} />
      <TextArea label="Description" rows={3} value={f.description} onChange={(v) => setF({ ...f, description: v.slice(0, 500) })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector label="Type" options={[...SPACE_KINDS]} value={f.kind} onChange={(v) => setF({ ...f, kind: v ?? "club" })} />
        <Selector label="Who can join" options={[...SPACE_SCOPES]} value={f.scope} onChange={(v) => setF({ ...f, scope: v ?? "university" })} />
      </div>
    </PostDialog>
  );
}

function ManageDialog({ space, onClose }: { space: Space; onClose: () => void }) {
  const showToast = useToast();
  const [list, setList] = useState<Member[] | null>(null);
  const load = useCallback(() => api<Member[]>(`/spaces/${space.id}/members`).then(setList, (e) => showToast({ body: (e as Error).message })), [space.id, showToast]);
  useEffect(() => { load(); }, [load]);
  const act = (m: Member, action: string) => api(`/spaces/${space.id}/members/${encodeURIComponent(m.username)}`, { method: "PATCH", body: { action } }).then(load, (e) => showToast({ body: (e as Error).message }));
  const admin = space.role === "admin";
  const row = (m: Member) => (
    <HStack key={m.username} gap={3} vAlign="center" hAlign="between">
      <HStack gap={2} vAlign="center">
        <Avatar name={m.name} src={photo(m)} size="md" />
        <VStack gap={0}><Text type="body">{m.name}</Text><Meta>{m.university}{m.status === "active" && m.role !== "member" ? ` · ${m.role}` : ""}</Meta></VStack>
      </HStack>
      <HStack gap={1.5}>
        {m.status === "pending" ? (
          <>
            <Button label="Approve" size="sm" variant="primary" onClick={() => act(m, "approve")} />
            <Button label="Decline" size="sm" variant="ghost" onClick={() => act(m, "decline")} />
          </>
        ) : m.role === "admin" ? null : (
          <>
            {admin && <Button label={m.role === "moderator" ? "Demote" : "Make moderator"} size="sm" variant="ghost" onClick={() => act(m, m.role === "moderator" ? "demote" : "promote")} />}
            {(admin || m.role === "member") && <Button label="Remove" size="sm" variant="ghost" onClick={() => act(m, "remove")} />}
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
