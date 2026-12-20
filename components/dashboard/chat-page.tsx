"use client";

// Messages: your conversations on the left, the open one on the right. Everything is saved on the server.
import { fileAvatarUrl, photoOf } from "@/lib/people";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, MessageCircle, Plus, Send, Undo2, Users } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { AppFrame } from "@/components/dashboard/app-frame";
import { Empty, InlineLoader, PageLoader, SearchBox } from "@/components/dashboard/feature-ui";
import {
  DEMO_CHATS_EVENT,
  getThreadMessages,
  readDemoMessages,
  useChats,
  writeDemoMessages,
  type Chat,
} from "@/components/dashboard/use-chats";
import { students } from "@/components/dashboard/samples";
import { useProfile } from "@/components/dashboard/profile-store";
import { usePeople } from "@/components/dashboard/use-peers";
import { avatarUrl, useMe } from "@/components/dashboard/use-me";
import { CreateGroupDialog, GroupConversation, useChatGroups } from "@/components/dashboard/chat-groups-ui";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL;
import { api } from "@/lib/api";
import { readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { deptName } from "@/components/auth/departments";
import { visibleInterval } from "@/lib/visible-interval";

type Message = { id: number; mine: boolean; body: string; createdAt: string };
type Thread = { person: Omit<Chat, "lastBody" | "lastAt" | "lastMine" | "unread">; messages: Message[]; typing?: boolean };

/** Their uploaded photo, else the sample photo for their name */
const personPhoto = (p: { username: string; name: string; avatarV?: string | null }) => fileAvatarUrl(p.username, p.avatarV) ?? photoOf(p.name);

const clock = (iso: string) => {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`;
};

function Conversation({
  username,
  initialAbout,
  onBack,
  onSent,
}: {
  username: string;
  initialAbout: string;
  onBack: () => void;
  onSent?: () => void;
}) {
  const profile = useProfile();
  const me = useMe();
  const threadKey = `chat:dm:${username.toLowerCase()}`;
  const [apiThread, setApiThread] = useState<Thread | null>(() =>
    isDemo ? null : readCache<Thread>(threadKey),
  );
  const [error, setError] = useState("");
  // From "Ask about it" on a listing: the first message about the post arrives written, ready to send
  const [text, setText] = useState(initialAbout);
  const [sending, setSending] = useState(false);
  const [confirmUnsendId, setConfirmUnsendId] = useState<number | null>(null);
  const [unsendingId, setUnsendingId] = useState<number | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const lastId = useRef(0);
  const lastTypingPing = useRef(0);

  // Tell the other person we're typing, at most every 2 seconds
  const onType = (v: string) => {
    setText(v);
    if (isDemo || !v.trim() || Date.now() - lastTypingPing.current < 2000) return;
    lastTypingPing.current = Date.now();
    api(`/chats/${encodeURIComponent(username)}`, { method: "PUT" }).catch(() => {});
  };

  const demoMsgRaw = useSyncExternalStore(
    (cb) => {
      if (!isDemo) return () => {};
      const ch = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("universe:chat-ws") : null;
      if (ch) ch.onmessage = cb;
      addEventListener(DEMO_CHATS_EVENT, cb);
      addEventListener("storage", cb);
      return () => {
        ch?.close();
        removeEventListener(DEMO_CHATS_EVENT, cb);
        removeEventListener("storage", cb);
      };
    },
    () => (isDemo ? JSON.stringify(getThreadMessages(profile.username, username)) : null),
    () => null,
  );

  const demoThread = useMemo<Thread | null>(() => {
    if (!isDemo || demoMsgRaw === null) return null;
    const uLower = username.toLowerCase();
    const s =
      uLower === "tanvir_01"
        ? {
            username: "tanvir_01",
            name: "Tanvir Ahmed",
            university: "BUET",
            department: "Computer Science and Engineering (CSE)",
            year: "2nd year",
          }
        : students.find((x) => x.username.toLowerCase() === uLower);
    return {
      person: s
        ? {
            username: s.username,
            name: s.name,
            university: s.university,
            department: s.department,
            year: s.year,
          }
        : {
            username,
            name: username,
            university: "UniVerse",
            department: "Student",
            year: "",
          },
      messages: JSON.parse(demoMsgRaw) as Message[],
    };
  }, [username, demoMsgRaw]);

  const thread = isDemo ? demoThread : apiThread;

  useEffect(() => {
    if (new URLSearchParams(location.search).has("about")) history.replaceState(null, "", `/chat?with=${encodeURIComponent(username)}`);
  }, [username]);

  // Real-time WebSocket when NEXT_PUBLIC_WS_URL is configured, with BroadcastChannel + polling fallback
  useEffect(() => {
    if (WS_URL) {
      let active = true;
      let retry = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const connect = () => {
        if (!active) return;
        const ws = new WebSocket(`${WS_URL}?with=${encodeURIComponent(username)}`);
        wsRef.current = ws;
        ws.onopen = () => {
          retry = 0;
        };
        ws.onmessage = (ev) => {
          try {
            const payload = JSON.parse(String(ev.data)) as {
              type?: string;
              from?: string;
              id?: number;
              body?: string;
              createdAt?: string;
            };
            if (payload.type === "message" && payload.body) {
              const incoming: Message = {
                id: payload.id ?? Date.now(),
                mine: payload.from?.toLowerCase() === profile.username.toLowerCase(),
                body: payload.body,
                createdAt: payload.createdAt ?? new Date().toISOString(),
              };
              setApiThread((t) =>
                t && !t.messages.some((m) => m.id === incoming.id)
                  ? { ...t, messages: [...t.messages, incoming] }
                  : t,
              );
            }
          } catch {}
        };
        ws.onclose = () => {
          wsRef.current = null;
          if (!active) return;
          const delay = Math.min(10000, 1000 * 2 ** retry++);
          timer = setTimeout(connect, delay);
        };
      };
      connect();
      return () => {
        active = false;
        if (timer) clearTimeout(timer);
        wsRef.current?.close();
        wsRef.current = null;
      };
    }
  }, [username, profile.username]);

  // Load the history and refresh every 3 seconds so new and unsent messages stay in sync
  useEffect(() => {
    if (isDemo) return;
    let live = true;
    lastId.current = 0;
    const load = (first: boolean) => {
      if (document.hidden && !first) return;
      api<Thread>(`/chats/${encodeURIComponent(username)}`).then(
        (t) => {
          if (!live) return;
          lastId.current = t.messages.length ? t.messages[t.messages.length - 1].id : 0;
          writeCache(threadKey, t);
          setError("");
          setApiThread(t);
        },
        (e) => live && first && setError(e.message),
      );
    };
    load(true);
    const stop = visibleInterval(() => load(false), 2000);
    return () => {
      live = false;
      stop();
    };
  }, [username]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, thread?.typing]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    if (isDemo) {
      const now = new Date().toISOString();
      const id = Date.now();
      const all = readDemoMessages();
      writeDemoMessages([
        ...all,
        { id, from: profile.username, to: username, body, createdAt: now },
      ]);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: "message", from: profile.username, to: username, body }),
        );
      }
      setText("");
      return;
    }
    setSending(true);
    try {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "message", to: username, body }));
      }
      const m = await api<Message>(`/chats/${encodeURIComponent(username)}`, { method: "POST", body: { body } });
      lastId.current = Math.max(lastId.current, m.id);
      setApiThread((t) => {
        if (!t || t.messages.some((x) => x.id === m.id)) return t;
        const next = { ...t, messages: [...t.messages, m] };
        writeCache(threadKey, next);
        return next;
      });
      setText("");
      setError("");
      onSent?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  const unsend = async (messageId: number) => {
    if (unsendingId !== null) return;
    if (isDemo) {
      const all = readDemoMessages();
      writeDemoMessages(all.filter((x) => x.id !== messageId));
      setConfirmUnsendId(null);
      return;
    }
    setUnsendingId(messageId);
    try {
      await api(`/chats/${encodeURIComponent(username)}?id=${messageId}`, { method: "DELETE" });
      setApiThread((t) => {
        if (!t) return t;
        const next = { ...t, messages: t.messages.filter((x) => x.id !== messageId) };
        writeCache(threadKey, next);
        return next;
      });
      setConfirmUnsendId(null);
      setError("");
      onSent?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUnsendingId(null);
    }
  };

  if (!thread) {
    return (
      <div className="grid flex-1 place-items-center p-6">
        {error ? (
          <Text type="supporting" color="secondary">{error}</Text>
        ) : (
          <InlineLoader label="Loading conversation…" />
        )}
      </div>
    );
  }
  const p = thread.person;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3.5 border-b border-border px-5 py-3.5">
        <button type="button" onClick={onBack} aria-label="Back to all chats" className="md:hidden">
          <ArrowLeft className="size-6" aria-hidden />
        </button>
        <Avatar name={p.name} src={personPhoto(p)} size="md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-semibold text-primary">{p.name}</div>
          <div className="truncate text-[13px] text-secondary">
            {thread.typing ? "typing…" : `${p.university} · ${deptName(p.department)} · ${p.year}`}
          </div>
        </div>
      </div>
      <div
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        aria-live="polite"
      >
        {thread.messages.length === 0 && (
          <p className="text-[14px] text-secondary">No messages yet. Say hello to {p.name.split(" ")[0]}.</p>
        )}
        {thread.messages.map((m) => (
          <div
            key={m.id}
            className={`group flex items-end gap-2.5 ${m.mine ? "flex-row-reverse self-end" : "self-start"}`}
          >
            <Avatar
              name={m.mine ? (me?.name ?? profile.name) : p.name}
              src={m.mine ? avatarUrl(me) : personPhoto(p)}
              size="md"
            />
            <div className="flex flex-col">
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
                {clock(m.createdAt)}
              </div>
            </div>
          </div>
        ))}
        {thread.typing && (
          <div className="flex items-end gap-2.5 self-start">
            <Avatar name={p.name} src={personPhoto(p)} size="md" />
            <span
              className="glass-pill flex items-center gap-1 rounded-2xl rounded-bl-md border border-border px-4 py-3.5"
              aria-label={`${p.name.split(" ")[0]} is typing`}
            >
              {[0, 1, 2].map((d) => (
                <span
                  key={d}
                  className="size-1.5 rounded-full bg-secondary motion-safe:animate-bounce"
                  style={{ animationDelay: `${d * 150}ms` }}
                />
              ))}
            </span>
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex items-end gap-2.5 border-t border-border p-3.5">
        <div className="flex-1">
          <TextInput label="Message" isLabelHidden placeholder="Write a message" value={text} onChange={onType} width="100%" />
        </div>
        <Button label="Send" type="submit" variant="primary" icon={<Send className="size-[18px]" />} isDisabled={!text.trim() || sending} />
      </form>
      {error && <div role="alert" className="px-5 pb-3 text-[13px] text-danger">{error}</div>}
    </div>
  );
}

export function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { chats, signedOut } = useChats();
  const { groups, invites, refresh: refreshGroups, respondInvite } = useChatGroups();
  const [groupOpen, setGroupOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const open = searchParams.get("with");
  const openGroupId = searchParams.get("group");
  const about = searchParams.get("about") ?? "";
  const activeGroup = openGroupId ? groups.find((g) => g.id === openGroupId) : undefined;
  const choose = useCallback(
    (u: string) => {
      router.replace(`/chat?with=${encodeURIComponent(u)}`);
    },
    [router],
  );
  const chooseGroup = useCallback(
    (gid: string) => {
      router.replace(`/chat?group=${encodeURIComponent(gid)}`);
    },
    [router],
  );
  const refreshChatsList = useCallback(() => {
    if (isDemo) return;
    import("@/lib/api-cache").then(({ fetchCached }) =>
      fetchCached("chats", () => api<Chat[]>("/chats"), 0).catch(() => {}),
    );
  }, []);

  const hasSelection = Boolean(open || activeGroup);

  return (
    <AppFrame selected="chat">
      <div className="flex w-full max-w-[1440px] flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-3 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-2xl bg-blue-500/12 text-blue-600 dark:text-blue-400"
            >
              <MessageCircle className="size-5" />
            </span>
            <span>Messages</span>
          </h1>
          {!(!isDemo && signedOut) && (
            <div className="flex items-center gap-2">
              <Button
                label="New chat"
                variant="secondary"
                size="sm"
                icon={<MessageCircle className="size-4" aria-hidden />}
                onClick={() => setNewChatOpen(true)}
              />
              <Button
                label="New group"
                variant="primary"
                size="sm"
                icon={<Plus className="size-4" aria-hidden />}
                onClick={() => setGroupOpen(true)}
              />
            </div>
          )}
        </div>
        {!isDemo && signedOut ? (
          <Empty title="Sign in to see your messages" body="Your chats are saved to your account." />
        ) : (
          <div className="glass-card flex h-[calc(82vh/var(--ui-zoom,1))] min-h-[38rem] overflow-hidden rounded-[1.5rem] border border-border">
            <aside className={`${hasSelection ? "hidden md:flex" : "flex"} w-full shrink-0 flex-col border-border md:w-[22rem] md:border-r`}>
              <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                {invites.length > 0 && (
                  <div className="border-b border-border p-3.5">
                    <div className="mb-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-accent">
                      Group invites ({invites.length})
                    </div>
                    <div className="flex flex-col gap-2">
                      {invites.map((inv) => (
                        <div key={inv.groupId} className="glass-pill flex flex-col gap-2 rounded-xl border border-border p-3">
                          <div className="min-w-0">
                            <div className="truncate text-[14.5px] font-semibold text-primary">{inv.groupName}</div>
                            <div className="truncate text-[12.5px] text-secondary">
                              Invited by {inv.invitedByName || inv.invitedByUsername || "a student"}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button
                              label="Accept"
                              size="sm"
                              variant="primary"
                              onClick={() => void respondInvite(inv.groupId, "accept").then(() => chooseGroup(inv.groupId))}
                            />
                            <Button
                              label="Decline"
                              size="sm"
                              variant="ghost"
                              onClick={() => void respondInvite(inv.groupId, "decline")}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {groups.length > 0 && (
                  <div className="border-b border-border">
                    <div className="px-4 pt-3.5 pb-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-secondary">
                      Groups
                    </div>
                    {groups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => chooseGroup(g.id)}
                        aria-current={openGroupId === g.id}
                        className={`flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-wash ${openGroupId === g.id ? "bg-wash" : ""}`}
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-bg/15 text-accent">
                          <Users className="size-5" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-[15px] font-semibold text-primary">{g.name}</span>
                            <span className="shrink-0 text-[12px] text-secondary">{g.lastAt ? clock(g.lastAt) : `${g.memberCount}`}</span>
                          </span>
                          <span className="truncate text-[13.5px] text-secondary">
                            {g.lastBody ? `${g.lastSender ? `${g.lastSender.split(" ")[0]}: ` : ""}${g.lastBody}` : `${g.memberCount} ${g.memberCount === 1 ? "member" : "members"}`}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {chats === null && (
                  <div className="p-4">
                    <PageLoader variant="rows" label="Loading chats…" count={4} />
                  </div>
                )}
                {chats?.length === 0 && groups.length === 0 && invites.length === 0 && (
                  <div className="p-5 text-[14px] text-secondary">No chats yet. Click New chat to message a connection, or create a group.</div>
                )}
                {chats?.map((c) => (
                  <button
                    key={c.username}
                    type="button"
                    onClick={() => choose(c.username)}
                    aria-current={open === c.username}
                    className={`flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-wash ${open === c.username ? "bg-wash" : ""}`}
                  >
                    <Avatar name={c.name} src={personPhoto(c)} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-semibold text-primary">{c.name}</span>
                        <span className="shrink-0 text-[12px] text-secondary">{clock(c.lastAt)}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13.5px] text-secondary">{c.lastMine ? "You: " : ""}{c.lastBody}</span>
                        {c.unread > 0 && (
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent-bg px-1.5 text-[12px] font-semibold text-on-accent">{c.unread}</span>
                        )}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </aside>
            <section className={`${hasSelection ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
              {activeGroup ? (
                <GroupConversation
                  key={activeGroup.id}
                  group={activeGroup}
                  onSent={() => void refreshGroups()}
                  onBack={() => router.replace("/chat")}
                />
              ) : open ? (
                <Conversation
                  key={open}
                  username={open}
                  initialAbout={about}
                  onSent={refreshChatsList}
                  onBack={() => router.replace("/chat")}
                />
              ) : (
                <div className="grid flex-1 place-items-center p-6"><Text type="supporting" color="secondary">Choose a chat or group to read it.</Text></div>
              )}
            </section>
          </div>
        )}
      </div>
      <NewChatDialog
        isOpen={newChatOpen}
        onClose={() => setNewChatOpen(false)}
        onSelect={(username) => {
          setNewChatOpen(false);
          choose(username);
        }}
      />
      <CreateGroupDialog
        isOpen={groupOpen}
        onClose={() => setGroupOpen(false)}
        onCreated={(id) => {
          void refreshGroups();
          chooseGroup(id);
        }}
      />
    </AppFrame>
  );
}

function NewChatDialog({
  isOpen,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (username: string) => void;
}) {
  const router = useRouter();
  const people = usePeople();
  const [query, setQuery] = useState("");
  const connections = people?.connections ?? [];
  const q = query.trim().toLowerCase();
  const filtered = q
    ? connections.filter((p) =>
        `${p.name} ${p.username} ${p.university} ${p.department}`.toLowerCase().includes(q),
      )
    : connections;

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(o) => {
        if (!o) {
          setQuery("");
          onClose();
        }
      }}
      width={440}
    >
      <DialogHeader
        title="New chat"
        subtitle="Start a conversation with one of your connections."
        onOpenChange={() => {
          setQuery("");
          onClose();
        }}
      />
      <div className="pt-4">
        <VStack gap={3}>
          <SearchBox
            label="Search connections"
            placeholder="Search by name, university, or department…"
            value={query}
            onChange={setQuery}
          />
          {people === null ? (
            <InlineLoader label="Loading connections…" />
          ) : connections.length === 0 ? (
            <Empty
              title="No connections yet"
              body="Connect with students in Find Peers first, then message them here."
            />
          ) : filtered.length === 0 ? (
            <Empty
              title="No matching connections"
              body="Try another name or clear the search."
            />
          ) : (
            <div className="slim-scroll flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
              {filtered.map((p) => (
                <button
                  key={p.username}
                  type="button"
                  onClick={() => {
                    setQuery("");
                    onSelect(p.username);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl border border-border px-3 py-2 text-left transition-colors hover:border-accent-bg/40 hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Avatar name={p.name} src={p.photo} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-primary">{p.name}</div>
                    <div className="truncate text-[12px] text-secondary">
                      {p.university} · {p.department}
                    </div>
                  </div>
                  <MessageCircle className="size-4 shrink-0 text-secondary" aria-hidden />
                </button>
              ))}
            </div>
          )}
          {people !== null && connections.length === 0 && (
            <div className="flex justify-end">
              <Button
                label="Find peers"
                size="sm"
                variant="primary"
                onClick={() => {
                  onClose();
                  router.push("/peers");
                }}
              />
            </div>
          )}
        </VStack>
      </div>
    </Dialog>
  );
}
