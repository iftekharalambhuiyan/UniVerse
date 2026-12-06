"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { students } from "@/components/dashboard/samples";

export type Chat = {
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  lastBody: string;
  lastAt: string;
  lastMine: boolean;
  unread: number;
};

export type DemoMessage = {
  id: number;
  mine: boolean;
  body: string;
  createdAt: string;
};

const DEMO_CHATS_KEY = "universe:demo-chats-v1";
export const DEMO_CHATS_EVENT = "universe:demo-chats-updated";

const tAgo = (mins: number) => new Date(Date.now() - mins * 60000).toISOString();

const INITIAL_THREADS: Record<string, DemoMessage[]> = {
  "nafisa.r": [
    { id: 1, mine: false, body: "Hey! Did you get a chance to check the AVL rotation notes?", createdAt: tAgo(42) },
    { id: 2, mine: true, body: "Yes! Just opened them in Shared Notes. Super clear.", createdAt: tAgo(38) },
    { id: 3, mine: false, body: "Awesome, let's team up for the hackathon next week if you're free.", createdAt: tAgo(18) },
  ],
  rafi_h: [
    { id: 4, mine: false, body: "Leaving Mirpur 10 at 8:10 tomorrow for campus. Still joining?", createdAt: tAgo(140) },
    { id: 5, mine: true, body: "Count me in! See you at the metro gate.", createdAt: tAgo(125) },
  ],
  "sadia.islam": [
    { id: 6, mine: false, body: "Thanks for sharing the Stata export script!", createdAt: tAgo(420) },
  ],
};

export function readDemoThreads(): Record<string, DemoMessage[]> {
  try {
    const raw = localStorage.getItem(DEMO_CHATS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DemoMessage[]>) : INITIAL_THREADS;
  } catch {
    return INITIAL_THREADS;
  }
}

export function writeDemoThreads(next: Record<string, DemoMessage[]>) {
  try {
    localStorage.setItem(DEMO_CHATS_KEY, JSON.stringify(next));
    dispatchEvent(new Event(DEMO_CHATS_EVENT));
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("universe:chat-ws");
      ch.postMessage({ type: "threads-updated" });
      ch.close();
    }
  } catch {}
}

function buildDemoChats(): Chat[] {
  const threads = readDemoThreads();
  return Object.entries(threads)
    .map(([username, msgs]) => {
      const s = students.find((x) => x.username === username);
      const last = msgs.at(-1);
      if (!s || !last) return null;
      return {
        username: s.username,
        name: s.name,
        university: s.university,
        department: s.department,
        year: s.year,
        lastBody: last.body,
        lastAt: last.createdAt,
        lastMine: last.mine,
        unread: 0,
      };
    })
    .filter((x): x is Chat => Boolean(x))
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

// shortcut: polling every few seconds instead of a live connection; use WebSockets or Supabase Realtime for push.
/** Your conversations, refreshed every `every` ms while the tab is open. null until the first answer; `signedOut` on a 401 */
export function useChats(every = 5000) {
  const [state, set] = useState<{ chats: Chat[] | null; signedOut: boolean }>({ chats: null, signedOut: false });
  useEffect(() => {
    if (isDemo) {
      const sync = () => set({ chats: buildDemoChats(), signedOut: false });
      sync();
      addEventListener(DEMO_CHATS_EVENT, sync);
      return () => removeEventListener(DEMO_CHATS_EVENT, sync);
    }
    let live = true;
    const load = () => {
      if (document.hidden) return;
      api<Chat[]>("/chats").then(
        (chats) => live && set({ chats, signedOut: false }),
        (e) => live && e.status === 401 && set({ chats: [], signedOut: true }),
      );
    };
    load();
    const t = setInterval(load, every);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [every]);
  return state;
}
