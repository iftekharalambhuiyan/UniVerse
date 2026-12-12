"use client";

import { photoOf } from "@/lib/people";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowLeft, Check, Send, Undo2, Users } from "lucide-react";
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
import { isDemo } from "@/lib/auth";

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
  mine: boolean;
};

type DemoGroupStore = {
  groups: (ChatGroup & { pendingUsernames: string[]; acceptedUsernames: string[] })[];
  messages: Record<string, GroupMessage[]>;
};

const DEMO_GROUPS_KEY = "universe:demo-chat-groups-v1";
const DEMO_GROUPS_EVENT = "universe:demo-chat-groups-updated";

function readDemoGroups(): DemoGroupStore {
  try {
    const raw = localStorage.getItem(DEMO_GROUPS_KEY);
    return raw ? (JSON.parse(raw) as DemoGroupStore) : { groups: [], messages: {} };
  } catch {
    return { groups: [], messages: {} };
  }
}

function writeDemoGroups(next: DemoGroupStore) {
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
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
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
    const id = window.setInterval(() => void refresh(), 8000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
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
        return {
          ...g,
          pendingUsernames,
          acceptedUsernames,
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
  const [messages, setMessages] = useState<GroupMessage[] | null>(null);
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
      return;
    }
    try {
      const res = await api<{ messages: GroupMessage[] }>(
        `/chats/groups/${encodeURIComponent(group.id)}/messages`,
      );
      setMessages(res.messages ?? []);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [group.id]);

  useEffect(() => {
    const t = window.setTimeout(() => void load(), 0);
    const id = window.setInterval(() => void load(), 4000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back to all chats" className="md:hidden">
          <ArrowLeft className="size-5" aria-hidden />
        </button>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-bg/15 text-accent">
          <Users className="size-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold text-primary">{group.name}</div>
          <div className="truncate text-[12px] text-secondary">
            {group.memberCount} {group.memberCount === 1 ? "member" : "members"}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages === null ? (
          <InlineLoader label="Loading group chat…" />
        ) : messages.length === 0 ? (
          <Text type="supporting" color="secondary">
            No messages yet. Say hello to {group.name}.
          </Text>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`group flex items-end gap-2 ${m.mine ? "flex-row-reverse self-end" : "self-start"}`}
            >
              <Avatar
                name={m.mine ? (me?.name ?? profile.name) : m.senderName}
                src={m.mine ? avatarUrl(me) : photoOf(m.senderName)}
                size="sm"
              />
              <div className="flex flex-col">
                {!m.mine && (
                  <span className="mb-0.5 pl-1 text-[11px] font-medium text-secondary">
                    {m.senderName}
                  </span>
                )}
                <div className={`flex items-center gap-1.5 ${m.mine ? "flex-row-reverse" : ""}`}>
                  <div
                    className={`max-w-[34rem] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-[14px] leading-snug ${
                      m.mine
                        ? "rounded-br-md bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_-4px_rgba(29,78,216,0.45)]"
                        : "glass-pill rounded-bl-md border border-border text-primary"
                    }`}
                  >
                    {m.body}
                  </div>
                  {m.mine &&
                    (confirmUnsendId === m.id ? (
                      <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface/90 px-2 py-1 text-[11px] shadow-sm backdrop-blur-md">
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
                        className="grid size-7 shrink-0 place-items-center rounded-full text-secondary opacity-50 transition-opacity hover:bg-wash hover:text-red-500 hover:opacity-100 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100"
                      >
                        <Undo2 className="size-3.5" aria-hidden />
                      </button>
                    ))}
                </div>
                <div className={`mt-0.5 text-[11px] text-secondary ${m.mine ? "pr-1 text-right" : "pl-1"}`}>
                  {clockTime(m.createdAt)}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-end gap-2 border-t border-border p-3">
        <div className="flex-1">
          <TextInput label="Message" isLabelHidden placeholder={`Message ${group.name}`} value={text} onChange={setText} width="100%" />
        </div>
        <Button label="Send" type="submit" variant="primary" icon={<Send className="size-4" />} isDisabled={!text.trim() || sending} />
      </form>
      {error && <div role="alert" className="px-4 pb-3 text-[12px] text-danger">{error}</div>}
    </div>
  );
}
