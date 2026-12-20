"use client";

import { fileAvatarUrl, photoOf } from "@/lib/people";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowLeft, Check, Send, Undo2, UserPlus, Users } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { InlineLoader } from "@/components/dashboard/feature-ui";
import { usePeople } from "@/components/dashboard/use-peers";
import { avatarUrl, useMe } from "@/components/dashboard/use-me";
import { pushDemoNotification } from "@/components/dashboard/use-notifications";
import { useProfile } from "@/components/dashboard/profile-store";
import { api } from "@/lib/api";
import { readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { visibleInterval } from "@/lib/visible-interval";

export type ChatGroup = {
  id: string;
  name: string;
  ownerUsername: string;
  ownerName: string;
  memberCount: number;
  lastBody?: string | null;
  lastAt?: string | null;
  lastSender?: string | null;
  members?: { username: string; name: string }[] | null;
};

export type ChatGroupInvite = {
  groupId: string;
  groupName: string;
  invitedByUsername?: string | null;
  invitedByName?: string | null;
  createdAt: string;
};

export type GroupMessage = {
  id: string | number;
  body: string;
  createdAt: string;
  senderUsername: string;
  senderName: string;
  senderAvatarV?: string | null;
  mine: boolean;
};

type DemoGroupStore = {
  groups: (ChatGroup & {
    pendingUsernames: string[];
    acceptedUsernames: string[];
    declinedUsernames?: string[];
  })[];
  messages: Record<string, GroupMessage[]>;
};

export type GroupMemberCounts = {
  accepted: number;
  pending: number;
  declined: number;
};

export type GroupMemberEntry = {
  username: string;
  name: string;
  university?: string;
  status: "accepted" | "pending" | "declined";
};

const DEMO_GROUPS_KEY = "universe:demo-chat-groups-v1";
const DEMO_GROUPS_EVENT = "universe:demo-chat-groups-updated";

function readDemoGroups(): DemoGroupStore {
  if (typeof window === "undefined") return { groups: [], messages: {} };
  try {
    const raw = localStorage.getItem(DEMO_GROUPS_KEY);
    return raw ? (JSON.parse(raw) as DemoGroupStore) : { groups: [], messages: {} };
  } catch {
    return { groups: [], messages: {} };
  }
}

function writeDemoGroups(next: DemoGroupStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_GROUPS_KEY, JSON.stringify(next));
    dispatchEvent(new Event(DEMO_GROUPS_EVENT));
  } catch {}
}

const subscribeDemo = (cb: () => void) => {
  addEventListener(DEMO_GROUPS_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_GROUPS_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function clockTime(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}

export function useChatGroups() {
  const profile = useProfile();
  const me = useMe();
  const myUser = (me?.username ?? profile.username).toLowerCase();
  const [apiData, setApiData] = useState<{ groups: ChatGroup[]; invites: ChatGroupInvite[] }>({
    groups: [],
    invites: [],
  });
  const demoRaw = useSyncExternalStore(
    subscribeDemo,
    () => (isDemo ? JSON.stringify(readDemoGroups()) : ""),
    () => "",
  );

  const refresh = useCallback(async () => {
    if (isDemo) return;
    try {
      const res = await api<{ groups: ChatGroup[]; invites: ChatGroupInvite[] }>("/chats/groups");
      setApiData({ groups: res.groups ?? [], invites: res.invites ?? [] });
    } catch {}
  }, []);

  useEffect(() => {
    if (isDemo) return;
    const t = window.setTimeout(() => void refresh(), 0);
    const stop = visibleInterval(() => void refresh(), 8000);
    const onSync = () => void refresh();
    addEventListener("universe:groups-sync", onSync);
    return () => {
      window.clearTimeout(t);
      stop();
      removeEventListener("universe:groups-sync", onSync);
    };
  }, [refresh]);

  const respondInvite = async (groupId: string, action: "accept" | "decline") => {
    if (isDemo) {
      const store = readDemoGroups();
      store.groups = store.groups.map((g) => {
        if (g.id !== groupId) return g;
        const pendingUsernames = g.pendingUsernames.filter((u) => u.toLowerCase() !== myUser);
        const acceptedUsernames =
          action === "accept" && !g.acceptedUsernames.some((u) => u.toLowerCase() === myUser)
            ? [...g.acceptedUsernames, me?.username ?? profile.username]
            : g.acceptedUsernames;
        const declinedUsernames =
          action === "decline"
            ? [...new Set([...(g.declinedUsernames ?? []), me?.username ?? profile.username])]
            : (g.declinedUsernames ?? []).filter((u) => u.toLowerCase() !== myUser);
        return {
          ...g,
          pendingUsernames,
          acceptedUsernames,
          declinedUsernames,
          memberCount: acceptedUsernames.length,
        };
      });
      writeDemoGroups(store);
      return;
    }
    await api(`/chats/groups/${encodeURIComponent(groupId)}/respond`, {
      method: "POST",
      body: { action },
    });
    await refresh();
  };

  if (isDemo) {
    const store: DemoGroupStore = demoRaw
      ? (JSON.parse(demoRaw) as DemoGroupStore)
      : { groups: [], messages: {} };
    const groups = store.groups.filter((g) =>
      g.acceptedUsernames.some((u) => u.toLowerCase() === myUser),
    );
    const invites: ChatGroupInvite[] = store.groups
      .filter((g) => g.pendingUsernames.some((u) => u.toLowerCase() === myUser))
      .map((g) => ({
        groupId: g.id,
        groupName: g.name,
        invitedByUsername: g.ownerUsername,
        invitedByName: g.ownerName,
        createdAt: new Date().toISOString(),
      }));
    return { groups, invites, refresh, respondInvite };
  }

  return { groups: apiData.groups, invites: apiData.invites, refresh, respondInvite };
}

export function CreateGroupDialog({
  isOpen,
  onClose,
  onCreated,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (groupId: string) => void;
}) {
  const showToast = useToast();
  const people = usePeople();
  const me = useMe();
  const profile = useProfile();
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const connections = people?.connections ?? [];

  const toggle = (username: string) => {
    setSelected((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username],
    );
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    setBusy(true);
    try {
      if (isDemo) {
        const store = readDemoGroups();
        const myUsername = me?.username ?? profile.username;
        const myName = me?.name ?? profile.name;
        const id = `dg-${Date.now()}`;
        store.groups.unshift({
          id,
          name: clean,
          ownerUsername: myUsername,
          ownerName: myName,
          memberCount: 1,
          pendingUsernames: selected,
          acceptedUsernames: [myUsername],
          members: [{ username: myUsername, name: myName }],
        });
        writeDemoGroups(store);
        for (const u of selected) {
          pushDemoNotification(u, {
            kind: "group_invite",
            actorUsername: myUsername,
            title: `${myName} invited you to join "${clean}"`,
            href: `/chat?invite=${id}`,
          });
        }
        showToast({
          body: selected.length
            ? `Group "${clean}" created. Invites sent to ${selected.length} ${selected.length === 1 ? "person" : "people"}.`
            : `Group "${clean}" created.`,
        });
        setName("");
        setSelected([]);
        onClose();
        onCreated(id);
        return;
      }

      const created = await api<{ id: string; name: string }>("/chats/groups", {
        method: "POST",
        body: { name: clean, members: selected },
      });
      showToast({
        body: selected.length
          ? `Group "${clean}" created. Invites sent to ${selected.length} ${selected.length === 1 ? "person" : "people"}.`
          : `Group "${clean}" created.`,
      });
      setName("");
      setSelected([]);
      onClose();
      onCreated(created.id);
    } catch (err) {
      showToast({ body: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width={460}>
      <DialogHeader title="New chat group" onOpenChange={() => onClose()} />
      <form onSubmit={submit}>
        <VStack gap={4}>
          <TextInput
            label="Group name"
            placeholder="e.g. CSE 220 Study Group"
            value={name}
            onChange={(v) => setName(v.slice(0, 60))}
            width="100%"
            isRequired
            hasAutoFocus
          />

          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-medium text-primary">
              Invite connections ({selected.length} selected)
            </span>
            <Text type="supporting" color="secondary">
              Members receive a notification and are only added once they accept.
            </Text>
            {connections.length === 0 ? (
              <div className="rounded-xl border border-border p-3 text-[13px] text-secondary">
                No connections yet. Add peers from Find Peers to invite them.
              </div>
            ) : (
              <div className="slim-scroll flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
                {connections.map((p) => {
                  const picked = selected.includes(p.username);
                  return (
                    <button
                      key={p.username}
                      type="button"
                      onClick={() => toggle(p.username)}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        picked
                          ? "border-accent-bg bg-accent-bg/12"
                          : "border-border hover:border-accent-bg/40"
                      }`}
                    >
                      <Avatar name={p.name} src={p.photo} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-primary">{p.name}</div>
                        <div className="truncate text-[12px] text-secondary">
                          {p.university} · {p.department}
                        </div>
                      </div>
                      <span
                        className={`grid size-5 shrink-0 place-items-center rounded-full border ${
                          picked
                            ? "border-accent-bg bg-accent-bg text-white"
                            : "border-border"
                        }`}
                      >
                        {picked && <Check className="size-3" aria-hidden />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="ghost" onClick={onClose} isDisabled={busy} />
            <Button
              label={busy ? "Creating…" : "Create group"}
              type="submit"
              variant="primary"
              isDisabled={!name.trim() || busy}
            />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

function InviteMembersDialog({
  groupId,
  groupName,
  existingStatuses,
  isOpen,
  onClose,
  onInvited,
}: {
  groupId: string;
  groupName: string;
  existingStatuses: Map<string, "accepted" | "pending" | "declined">;
  isOpen: boolean;
  onClose: () => void;
  onInvited: () => void;
}) {
  const showToast = useToast();
  const people = usePeople();
  const me = useMe();
  const profile = useProfile();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const candidates = (people?.connections ?? []).filter((p) => {
    const st = existingStatuses.get(p.username.toLowerCase());
    return st !== "accepted" && st !== "pending";
  });

  const toggle = (username: string) => {
    setSelected((prev) =>
      prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username],
    );
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected.length) return;
    setBusy(true);
    try {
      if (isDemo) {
        const store = readDemoGroups();
        const myUsername = me?.username ?? profile.username;
        const myName = me?.name ?? profile.name;
        store.groups = store.groups.map((g) => {
          if (g.id !== groupId) return g;
          const pending = [...new Set([...g.pendingUsernames, ...selected])];
          const declined = (g.declinedUsernames ?? []).filter(
            (u) => !selected.some((s) => s.toLowerCase() === u.toLowerCase()),
          );
          return { ...g, pendingUsernames: pending, declinedUsernames: declined };
        });
        writeDemoGroups(store);
        for (const u of selected) {
          pushDemoNotification(u, {
            kind: "group_invite",
            actorUsername: myUsername,
            title: `${myName} invited you to join "${groupName}"`,
            href: `/chat?invite=${groupId}`,
          });
        }
        showToast({
          body: `Sent invites to ${selected.length} ${selected.length === 1 ? "person" : "people"}.`,
        });
        setSelected([]);
        onClose();
        onInvited();
        return;
      }

      const res = await api<{ ok: boolean; invited: number }>(
        `/chats/groups/${encodeURIComponent(groupId)}/invite`,
        { method: "POST", body: { members: selected } },
      );
      showToast({
        body: `Sent ${res.invited} ${res.invited === 1 ? "invite" : "invites"}.`,
      });
      setSelected([]);
      onClose();
      onInvited();
    } catch (err) {
      showToast({ body: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={(o) => !o && onClose()} width={460}>
      <DialogHeader title={`Add members to ${groupName}`} onOpenChange={() => onClose()} />
      <form onSubmit={submit}>
        <VStack gap={4}>
          <Text type="supporting" color="secondary">
            Invited members receive a notification and are only added once they accept.
          </Text>
          {candidates.length === 0 ? (
            <div className="rounded-xl border border-border p-3 text-[13px] text-secondary">
              All of your connections are already in this group or have pending invites.
            </div>
          ) : (
            <div className="slim-scroll flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
              {candidates.map((p) => {
                const picked = selected.includes(p.username);
                const prevDeclined = existingStatuses.get(p.username.toLowerCase()) === "declined";
                return (
                  <button
                    key={p.username}
                    type="button"
                    onClick={() => toggle(p.username)}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                      picked
                        ? "border-accent-bg bg-accent-bg/12"
                        : "border-border hover:border-accent-bg/40"
                    }`}
                  >
                    <Avatar name={p.name} src={p.photo} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-primary">
                        {p.name}
                        {prevDeclined && (
                          <span className="ml-1.5 text-[11px] font-normal text-amber-500">
                            (previously declined)
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[12px] text-secondary">
                        {p.university} · {p.department}
                      </div>
                    </div>
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-full border ${
                        picked ? "border-accent-bg bg-accent-bg text-white" : "border-border"
                      }`}
                    >
                      {picked && <Check className="size-3" aria-hidden />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="ghost" onClick={onClose} isDisabled={busy} />
            <Button
              label={busy ? "Inviting…" : `Invite (${selected.length})`}
              type="submit"
              variant="primary"
              isDisabled={!selected.length || busy}
            />
          </HStack>
        </VStack>
      </form>
    </Dialog>
  );
}

export function GroupConversation({
  group,
  onBack,
  onSent,
}: {
  group: ChatGroup;
  onBack: () => void;
  onSent: () => void;
}) {
  const me = useMe();
  const profile = useProfile();
  const groupMsgKey = `chat:group:${group.id}`;
  const [messages, setMessages] = useState<GroupMessage[] | null>(() =>
    isDemo ? null : readCache<GroupMessage[]>(groupMsgKey),
  );
  const [counts, setCounts] = useState<GroupMemberCounts>({
    accepted: group.memberCount,
    pending: 0,
    declined: 0,
  });
  const [allMembers, setAllMembers] = useState<GroupMemberEntry[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmUnsendId, setConfirmUnsendId] = useState<string | number | null>(null);
  const [unsendingId, setUnsendingId] = useState<string | number | null>(null);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (isDemo) {
      const store = readDemoGroups();
      setMessages(store.messages[group.id] ?? []);
      const dg = store.groups.find((g) => g.id === group.id);
      if (dg) {
        const accepted = dg.acceptedUsernames.length;
        const pending = dg.pendingUsernames.length;
        const declined = dg.declinedUsernames?.length ?? 0;
        setCounts({ accepted, pending, declined });
        setAllMembers([
          ...dg.acceptedUsernames.map((u) => ({ username: u, name: u, status: "accepted" as const })),
          ...dg.pendingUsernames.map((u) => ({ username: u, name: u, status: "pending" as const })),
          ...(dg.declinedUsernames ?? []).map((u) => ({ username: u, name: u, status: "declined" as const })),
        ]);
      }
      return;
    }
    try {
      const res = await api<{
        messages: GroupMessage[];
        counts?: GroupMemberCounts;
        allMembers?: GroupMemberEntry[];
      }>(`/chats/groups/${encodeURIComponent(group.id)}/messages`);
      const list = res.messages ?? [];
      writeCache(groupMsgKey, list);
      setMessages(list);
      if (res.counts) setCounts(res.counts);
      if (res.allMembers) setAllMembers(res.allMembers);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [group.id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    const stop = visibleInterval(() => void load(), 4000);
    const onSync = () => void load();
    addEventListener("universe:groups-sync", onSync);
    return () => {
      window.clearTimeout(t);
      stop();
      removeEventListener("universe:groups-sync", onSync);
    };
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages?.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      if (isDemo) {
        const store = readDemoGroups();
        const msg: GroupMessage = {
          id: `dgm-${Date.now()}`,
          body,
          createdAt: new Date().toISOString(),
          senderUsername: me?.username ?? profile.username,
          senderName: me?.name ?? profile.name,
          mine: true,
        };
        store.messages[group.id] = [...(store.messages[group.id] ?? []), msg];
        store.groups = store.groups.map((g) =>
          g.id === group.id
            ? { ...g, lastBody: body, lastAt: msg.createdAt, lastSender: msg.senderName }
            : g,
        );
        writeDemoGroups(store);
        setMessages(store.messages[group.id]);
        setText("");
        onSent();
        return;
      }
      const msg = await api<GroupMessage>(
        `/chats/groups/${encodeURIComponent(group.id)}/messages`,
        { method: "POST", body: { body } },
      );
      setMessages((prev) => [...(prev ?? []), msg]);
      setText("");
      onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const unsend = async (messageId: string | number) => {
    if (unsendingId !== null) return;
    if (isDemo) {
      const store = readDemoGroups();
      const nextMsgs = (store.messages[group.id] ?? []).filter((x) => x.id !== messageId);
      store.messages[group.id] = nextMsgs;
      const last = nextMsgs[nextMsgs.length - 1];
      store.groups = store.groups.map((g) =>
        g.id === group.id
          ? {
              ...g,
              lastBody: last?.body ?? null,
              lastAt: last?.createdAt ?? null,
              lastSender: last?.senderName ?? null,
            }
          : g,
      );
      writeDemoGroups(store);
      setMessages(nextMsgs);
      setConfirmUnsendId(null);
      onSent();
      return;
    }
    setUnsendingId(messageId);
    try {
      await api(`/chats/groups/${encodeURIComponent(group.id)}/messages?id=${encodeURIComponent(String(messageId))}`, {
        method: "DELETE",
      });
      setMessages((prev) => (prev ? prev.filter((x) => x.id !== messageId) : prev));
      setConfirmUnsendId(null);
      setError("");
      onSent();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUnsendingId(null);
    }
  };

  const existingStatuses = new Map<string, "accepted" | "pending" | "declined">(
    allMembers.map((m) => [m.username.toLowerCase(), m.status]),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-3.5 border-b border-border px-5 py-3.5">
        <button type="button" onClick={onBack} aria-label="Back to all chats" className="md:hidden">
          <ArrowLeft className="size-6" aria-hidden />
        </button>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-bg/15 text-accent">
          <Users className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-semibold text-primary">{group.name}</div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-secondary">
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              {counts.accepted} accepted
            </span>
            {counts.pending > 0 && (
              <>
                <span aria-hidden>·</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">
                  {counts.pending} invited
                </span>
              </>
            )}
            {counts.declined > 0 && (
              <>
                <span aria-hidden>·</span>
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {counts.declined} declined
                </span>
              </>
            )}
          </div>
        </div>
        <Button
          label="Add members"
          size="sm"
          variant="secondary"
          icon={<UserPlus className="size-3.5" aria-hidden />}
          onClick={() => setInviteOpen(true)}
        />
      </div>

      <InviteMembersDialog
        groupId={group.id}
        groupName={group.name}
        existingStatuses={existingStatuses}
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={() => {
          dispatchEvent(new Event("universe:groups-sync"));
          void load();
          onSent();
        }}
      />

      <div
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        aria-live="polite"
      >
        {messages === null ? (
          <InlineLoader label="Loading group chat…" />
        ) : messages.length === 0 ? (
          <p className="text-[14px] text-secondary">
            No messages yet. Say hello to {group.name}.
          </p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`group flex items-end gap-2.5 ${m.mine ? "flex-row-reverse self-end" : "self-start"}`}
            >
              <Avatar
                name={m.mine ? (me?.name ?? profile.name) : m.senderName}
                src={m.mine ? avatarUrl(me) : (fileAvatarUrl(m.senderUsername, m.senderAvatarV) ?? photoOf(m.senderName))}
                size="md"
              />
              <div className="flex flex-col">
                {!m.mine && (
                  <span className="mb-0.5 pl-1 text-[12px] font-medium text-secondary">
                    {m.senderName}
                  </span>
                )}
                <div className={`flex items-center gap-1.5 ${m.mine ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`max-w-[36rem] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15.5px] leading-relaxed ${
                      m.mine
                        ? "rounded-br-md bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_-4px_rgba(29,78,216,0.45)]"
                        : "glass-pill rounded-bl-md border border-border text-primary"
                    }`}
                  >
                    {m.body}
                  </div>
                  {m.mine &&
                    (confirmUnsendId === m.id ? (
                      <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface/90 px-2.5 py-1 text-[12px] shadow-sm backdrop-blur-md">
                        <button
                          type="button"
                          disabled={unsendingId === m.id}
                          onClick={() => void unsend(m.id)}
                          className="font-semibold text-red-500 hover:underline disabled:opacity-50"
                        >
                          {unsendingId === m.id ? "Removing…" : "Unsend"}
                        </button>
                        <span className="text-secondary/50">·</span>
                        <button
                          type="button"
                          onClick={() => setConfirmUnsendId(null)}
                          className="text-secondary hover:text-primary"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmUnsendId(m.id)}
                        aria-label="Unsend message"
                        title="Unsend message"
                        className="grid size-8 shrink-0 place-items-center rounded-full text-secondary opacity-50 transition-opacity hover:bg-wash hover:text-red-500 hover:opacity-100 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100"
                      >
                        <Undo2 className="size-4" aria-hidden />
                      </button>
                    ))}
                </div>
                <div className={`mt-1 text-[12px] text-secondary ${m.mine ? "pr-1 text-right" : "pl-1"}`}>
                  {clockTime(m.createdAt)}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2.5 border-t border-border p-3.5">
        <div className="flex-1">
          <TextInput label="Message" isLabelHidden placeholder={`Message ${group.name}`} value={text} onChange={setText} width="100%" />
        </div>
        <Button label="Send" type="submit" variant="primary" icon={<Send className="size-[18px]" />} isDisabled={!text.trim() || sending} />
      </form>
      {error && <div role="alert" className="px-5 pb-3 text-[13px] text-danger">{error}</div>}
    </div>
  );
}
