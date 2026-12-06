"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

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

// shortcut: polling every few seconds instead of a live connection; use WebSockets or Supabase Realtime for push.
/** Your conversations, refreshed every `every` ms while the tab is open. null until the first answer; `signedOut` on a 401 */
export function useChats(every = 5000) {
  const [state, set] = useState<{ chats: Chat[] | null; signedOut: boolean }>({ chats: null, signedOut: false });
  useEffect(() => {
    if (isDemo) return;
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
