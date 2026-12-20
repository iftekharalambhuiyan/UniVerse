"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { fetchCached, readCache, subscribeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { students } from "@/components/dashboard/samples";
import { useProfile } from "@/components/dashboard/profile-store";
import { visibleInterval } from "@/lib/visible-interval";

export type Chat = {
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  avatarV?: string | null;
  lastBody: string;
  lastAt: string;
  lastMine: boolean;
  unread: number;
};

type StoredDemoMessage = {
  id: number;
  from: string;
  to: string;
  body: string;
  createdAt: string;
};

const DEMO_CHATS_KEY = "universe:demo-chats-v2";
export const DEMO_CHATS_EVENT = "universe:demo-chats-updated";

const tAgo = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

const INITIAL_MESSAGES: StoredDemoMessage[] = [
  { id: 1, from: "nafisa.r", to: "tanvir_01", body: "Hey! Did you get a chance to check the AVL rotation notes?", createdAt: tAgo(42) },
  { id: 2, from: "tanvir_01", to: "nafisa.r", body: "Yes! Just opened them in Shared Notes. Super clear.", createdAt: tAgo(38) },
  { id: 3, from: "nafisa.r", to: "tanvir_01", body: "Awesome, let's team up for the hackathon next week if you're free.", createdAt: tAgo(18) },
  { id: 4, from: "rafi_h", to: "tanvir_01", body: "Leaving Mirpur 10 at 8:10 tomorrow for campus. Still joining?", createdAt: tAgo(140) },
  { id: 5, from: "tanvir_01", to: "rafi_h", body: "Count me in! See you at the metro gate.", createdAt: tAgo(125) },
  { id: 6, from: "sadia.islam", to: "tanvir_01", body: "Thanks for sharing the Stata export script!", createdAt: tAgo(420) },
];

export function readDemoMessages(): StoredDemoMessage[] {
  if (typeof window === "undefined") return INITIAL_MESSAGES;
  try {
    const raw = localStorage.getItem(DEMO_CHATS_KEY);
    return raw ? (JSON.parse(raw) as StoredDemoMessage[]) : INITIAL_MESSAGES;
  } catch {
    return INITIAL_MESSAGES;
  }
}

export function writeDemoMessages(next: StoredDemoMessage[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_CHATS_KEY, JSON.stringify(next));
    dispatchEvent(new Event(DEMO_CHATS_EVENT));
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("universe:chat-ws");
      ch.postMessage({ type: "messages-updated" });
      ch.close();
    }
  } catch {}
}

export function getThreadMessages(me: string, other: string) {
  const meL = me.toLowerCase();
  const otherL = other.toLowerCase();
  return readDemoMessages()
    .filter(
      (m) =>
        (m.from.toLowerCase() === meL && m.to.toLowerCase() === otherL) ||
        (m.from.toLowerCase() === otherL && m.to.toLowerCase() === meL),
    )
    .map((m) => ({
      id: m.id,
      mine: m.from.toLowerCase() === meL,
      body: m.body,
      createdAt: m.createdAt,
    }));
}

function resolvePersonInfo(username: string) {
  const u = username.toLowerCase();
  if (u === "tanvir_01") {
    return {
      username: "tanvir_01",
      name: "Tanvir Ahmed",
      university: "BUET",
      department: "Computer Science and Engineering (CSE)",
      year: "2nd year",
    };
  }
  const s = students.find((x) => x.username.toLowerCase() === u);
  if (s) {
    return {
      username: s.username,
      name: s.name,
      university: s.university,
      department: s.department,
      year: s.year,
    };
  }
  return {
    username,
    name: username,
    university: "UniVerse",
    department: "Student",
    year: "",
  };
}

function buildDemoChats(meUsername: string): Chat[] {
  const meL = meUsername.toLowerCase();
  const byOther = new Map<string, StoredDemoMessage>();
  for (const m of readDemoMessages()) {
    const f = m.from.toLowerCase();
    const t = m.to.toLowerCase();
    if (f !== meL && t !== meL) continue;
    const other = f === meL ? m.to : m.from;
    const prev = byOther.get(other.toLowerCase());
    if (!prev || m.createdAt >= prev.createdAt) {
      byOther.set(other.toLowerCase(), m);
    }
  }
  return [...byOther.values()]
    .map((last) => {
      const otherUsername = last.from.toLowerCase() === meL ? last.to : last.from;
      const info = resolvePersonInfo(otherUsername);
      return {
        ...info,
        lastBody: last.body,
        lastAt: last.createdAt,
        lastMine: last.from.toLowerCase() === meL,
        unread: 0,
      };
    })
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

// shortcut: polling every few seconds instead of a live connection; use WebSockets or Supabase Realtime for push.
/** Your conversations, refreshed every `every` ms while the tab is open. null until the first answer; `signedOut` on a 401 */
export function useChats(every = 5000) {
  const profile = useProfile();
  const [state, set] = useState<{ chats: Chat[] | null; signedOut: boolean }>(() => ({
    chats: isDemo ? null : readCache<Chat[]>("chats"),
    signedOut: false,
  }));
  useEffect(() => {
    if (isDemo) {
      const sync = () => set({ chats: buildDemoChats(profile.username), signedOut: false });
      sync();
      addEventListener(DEMO_CHATS_EVENT, sync);
      addEventListener("storage", sync);
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel("universe:chat-ws");
        ch.onmessage = sync;
        return () => {
          ch.close();
          removeEventListener(DEMO_CHATS_EVENT, sync);
          removeEventListener("storage", sync);
        };
      }
      return () => {
        removeEventListener(DEMO_CHATS_EVENT, sync);
        removeEventListener("storage", sync);
      };
    }
    let live = true;
    const unsub = subscribeCache("chats", () => {
      const cached = readCache<Chat[]>("chats");
      if (live && cached) set({ chats: cached, signedOut: false });
    });
    const load = (force = false) => {
      if (document.hidden) return;
      fetchCached<Chat[]>(
        "chats",
        () => api<Chat[]>("/chats"),
        force ? 0 : 10_000,
      ).then(
        (chats) => live && set({ chats, signedOut: false }),
        (e) => live && e.status === 401 && set({ chats: [], signedOut: true }),
      );
    };
    load(false);
    const stop = every > 0 ? visibleInterval(() => load(true), every) : () => {};
    return () => {
      live = false;
      unsub();
      stop();
    };
  }, [every, profile.username]);
  return state;
}
