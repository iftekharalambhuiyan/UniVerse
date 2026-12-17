"use client";

import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { fetchCached, readCache, useCachedValue, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";

export type AppNotification = {
  id: string;
  kind: string;
  actorUsername?: string | null;
  title: string;
  href: string;
  readAt?: string | null;
  createdAt: string;
};

const DEMO_NOTIF_KEY = "universe:demo-notifications-v1";
const DEMO_NOTIF_EVENT = "universe:demo-notifications-updated";

const INITIAL_DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: "n1",
    kind: "notice",
    title: "CSE 205 class test moved to Thursday, 10:00 in Room 302",
    href: "/spaces",
    readAt: null,
    createdAt: new Date(Date.now() - 35 * 60_000).toISOString(),
  },
  {
    id: "n2",
    kind: "notice",
    title: "Course registration closes in 4 days",
    href: "/deadlines",
    readAt: null,
    createdAt: new Date(Date.now() - 24 * 60 * 60_000).toISOString(),
  },
];

function readDemoNotifications(username: string): AppNotification[] {
  if (typeof window === "undefined") return INITIAL_DEMO_NOTIFICATIONS;
  try {
    const raw = localStorage.getItem(`${DEMO_NOTIF_KEY}:${username.toLowerCase()}`);
    return raw ? (JSON.parse(raw) as AppNotification[]) : INITIAL_DEMO_NOTIFICATIONS;
  } catch {
    return INITIAL_DEMO_NOTIFICATIONS;
  }
}

function writeDemoNotifications(username: string, next: AppNotification[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${DEMO_NOTIF_KEY}:${username.toLowerCase()}`, JSON.stringify(next));
    dispatchEvent(new Event(DEMO_NOTIF_EVENT));
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("universe:realtime");
      ch.postMessage({ type: "demo-notifications" });
      ch.close();
    }
  } catch {}
}

export function pushDemoNotification(
  targetUsername: string,
  item: Omit<AppNotification, "id" | "createdAt" | "readAt">,
) {
  if (!targetUsername) return;
  const list = readDemoNotifications(targetUsername);
  const next: AppNotification = {
    ...item,
    id: `dn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    readAt: null,
    createdAt: new Date().toISOString(),
  };
  writeDemoNotifications(targetUsername, [next, ...list].slice(0, 25));
}

const subscribeDemo = (cb: () => void) => {
  addEventListener(DEMO_NOTIF_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_NOTIF_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function useNotifications(demoUsername = "") {
  const apiList = useCachedValue<AppNotification[]>("notifications");
  const demoRaw = useSyncExternalStore(
    subscribeDemo,
    () => (isDemo ? JSON.stringify(readDemoNotifications(demoUsername)) : ""),
    () => "",
  );

  useEffect(() => {
    if (isDemo) return;
    fetchCached<AppNotification[]>(
      "notifications",
      () => api<AppNotification[]>("/notifications"),
      15_000,
    ).catch(() => {});
  }, []);

  const items: AppNotification[] = isDemo
    ? (() => {
        try {
          return demoRaw ? (JSON.parse(demoRaw) as AppNotification[]) : INITIAL_DEMO_NOTIFICATIONS;
        } catch {
          return INITIAL_DEMO_NOTIFICATIONS;
        }
      })()
    : (apiList ?? []);

  const unreadCount = items.filter((n) => !n.readAt).length;

  const markRead = async (id?: string) => {
    const now = new Date().toISOString();
    if (isDemo) {
      const cur = readDemoNotifications(demoUsername);
      writeDemoNotifications(
        demoUsername,
        cur.map((n) => (!id || n.id === id ? { ...n, readAt: n.readAt ?? now } : n)),
      );
      return;
    }
    const cur = readCache<AppNotification[]>("notifications") ?? [];
    writeCache(
      "notifications",
      cur.map((n) => (!id || n.id === id ? { ...n, readAt: n.readAt ?? now } : n)),
    );
    await api("/notifications", { method: "POST", body: id ? { id } : {} }).catch(() => {});
  };

  return { items, unreadCount, markRead };
}

