"use client";

import { useSyncExternalStore } from "react";
import { api } from "@/lib/api";

type Entry<T> = { value: T; updatedAt: number };

const PREFIX = "universe:swr:v1:";
const mem = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const subs = new Map<string, Set<() => void>>();

function notify(key: string) {
  subs.get(key)?.forEach((cb) => cb());
}

export function readCache<T>(key: string): T | null {
  const hit = mem.get(key);
  if (hit) return hit.value as T;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Entry<T>;
    mem.set(key, parsed);
    return parsed.value;
  } catch {
    return null;
  }
}

export function isFresh(key: string, staleMs: number): boolean {
  if (staleMs <= 0) return false;
  readCache(key);
  const hit = mem.get(key);
  return Boolean(hit && Date.now() - hit.updatedAt < staleMs);
}

export function writeCache<T>(key: string, value: T) {
  const entry: Entry<T> = { value, updatedAt: Date.now() };
  mem.set(key, entry);
  if (typeof window !== "undefined") {
    try {
      sessionStorage.setItem(PREFIX + key, JSON.stringify(entry));
    } catch {}
  }
  notify(key);
}

export function clearApiCache() {
  mem.clear();
  inflight.clear();
  if (typeof window !== "undefined") {
    try {
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k?.startsWith(PREFIX)) sessionStorage.removeItem(k);
      }
    } catch {}
  }
  subs.forEach((set) => set.forEach((cb) => cb()));
}

if (typeof window !== "undefined") {
  window.addEventListener("universe:signed-out", clearApiCache);
}

export function subscribeCache(key: string, cb: () => void) {
  let set = subs.get(key);
  if (!set) {
    set = new Set();
    subs.set(key, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
  };
}

export function useCachedValue<T>(key: string): T | null {
  return useSyncExternalStore(
    (cb) => subscribeCache(key, cb),
    () => readCache<T>(key),
    () => null,
  );
}

export async function fetchCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  staleMs = 120_000,
): Promise<T> {
  if (isFresh(key, staleMs)) {
    return mem.get(key)!.value as T;
  }

  // Coalesce onto an active /api/bootstrap request instead of spawning parallel Lambdas
  if (key !== "bootstrap" && staleMs > 0) {
    const boot = inflight.get("bootstrap");
    if (boot) {
      await boot.catch(() => null);
      if (isFresh(key, staleMs)) {
        return mem.get(key)!.value as T;
      }
    }
  }

  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;

  const p = fetcher()
    .then((val) => {
      writeCache(key, val);
      return val;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, p);
  return p;
}

type BootstrapPayload = {
  noteCount: number;
  itemsByKind: Record<string, unknown[]>;
  spaces: unknown[];
  peers: unknown[];
  connections: { connections: unknown[]; incoming: unknown[]; sent: unknown[] };
  notifications?: unknown[];
  chats: unknown[];
  routine: unknown[];
  feed: { posts: unknown[]; next: string | null };
  workspaces: unknown[];
  sharedWith: unknown[];
  sharedBy: unknown[];
};

const ALL_ITEM_KINDS = [
  "commute-groups",
  "rides",
  "listings",
  "wanted",
  "marketplace",
  "lost-found",
  "jobs",
  "deadlines",
  "spaces",
];

/** Preloads all primary campus views in one SQL round-trip so tab switches render in 0ms */
export function primeBootstrapCache() {
  return fetchCached<BootstrapPayload>(
    "bootstrap",
    async () => {
      const data = await api<BootstrapPayload>("/bootstrap");
      writeCache("dashboard:noteCount", data.noteCount);
      for (const k of ALL_ITEM_KINDS) {
        writeCache(`items:${k}`, data.itemsByKind?.[k] ?? []);
      }
      writeCache("spaces", data.spaces);
      writeCache("peers", data.peers);
      writeCache("connections", data.connections);
      if (data.notifications) writeCache("notifications", data.notifications);
      writeCache("chats", data.chats);
      writeCache("routine", data.routine);
      writeCache("feed", data.feed);
      writeCache("notes:workspaces", data.workspaces);
      writeCache("notes:shared-with", data.sharedWith);
      writeCache("notes:shared-by", data.sharedBy);
      return data;
    },
    120_000,
  ).catch(() => null);
}
