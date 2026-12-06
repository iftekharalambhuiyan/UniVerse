"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

export type Slot = { id: string; day: string; start: string; end: string; course: string; room: string };
export type Extra = {
  routine?: Slot[];
  headline?: string; bio?: string; hometown?: string;
  skills?: string[]; interests?: string[]; languages?: string[]; lookingFor?: string[];
  github?: string; linkedin?: string; portfolio?: string; cvPublic?: boolean;
  avatarV?: number; cvName?: string; cvSize?: number; cvV?: number;
};
export type Me = {
  username: string; email: string; name: string; university: string; department: string; year: string;
  settings: Record<string, unknown>; profile: Extra;
};

// The last profile is kept in this browser, so the photo and name are already there when the next page opens
// instead of popping in after the request. The request still runs on every page and replaces it.
const KEY = "universe:me";
const subs = new Set<() => void>();
const subscribe = (cb: () => void) => (subs.add(cb), () => void subs.delete(cb));
const read = () => localStorage.getItem(KEY);

/** Put a fresh profile (what the API returned after a save) into the cache, so every page shows it at once */
export function saveMe(m: Me) {
  localStorage.setItem(KEY, JSON.stringify(m));
  subs.forEach((cb) => cb());
}

/** Forget the cached profile (on sign-out) so the next person never sees it */
export function clearMe() {
  localStorage.removeItem(KEY);
  subs.forEach((cb) => cb());
}

/** The signed-in student from the API (null while loading, when signed out, or in demo mode) */
export function useMe() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const me = useMemo(() => {
    try { return raw ? (JSON.parse(raw) as Me) : null; } catch { return null; }
  }, [raw]);
  useEffect(() => {
    if (isDemo) return;
    api<Me>("/me").then((m) => {
      localStorage.setItem(KEY, JSON.stringify(m));
      subs.forEach((cb) => cb());
    }, () => {});
  }, []);
  return isDemo ? null : me;
}
export const avatarUrl = (m: Pick<Me, "username" | "profile"> | null) =>
  m?.profile.avatarV ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(m.username)}/avatar?v=${m.profile.avatarV}` : undefined;

/** What a complete profile has: each step and whether it is done */
export const profileSteps = (p: Extra): [string, boolean][] => [
  ["Add a photo", !!p.avatarV],
  ["Write a headline", !!p.headline],
  ["Write a short About", !!p.bio],
  ["Add at least 3 skills", (p.skills?.length ?? 0) >= 3],
  ["Say what you are looking for", !!p.lookingFor?.length],
  ["Add a link", !!(p.github || p.linkedin || p.portfolio)],
  ["Upload your CV", !!p.cvName],
  ["Add your hometown", !!p.hometown],
];
