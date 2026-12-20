"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "@/lib/api";
import { fetchCached, readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import type { AppNotification } from "@/components/dashboard/use-notifications";

type SyncPayload = {
  peersCount: number;
  noteCount: number;
  unreadChats: number;
  connections: { connections: unknown[]; incoming: unknown[]; sent: unknown[] };
  notifications: AppNotification[];
  itemsSig: Record<string, string>;
};

export function useRealtimeSync(enabled: boolean) {
  const showToast = useToast();
  const seenNotifications = useRef<Set<string> | null>(null);
  const prevPeersCount = useRef<number | null>(null);
  const prevUnreadChats = useRef<number | null>(null);
  const prevItemsSig = useRef<Record<string, string> | null>(null);

  useEffect(() => {
    if (!enabled) return;

    if (isDemo) {
      if (typeof BroadcastChannel === "undefined") return;
      const ch = new BroadcastChannel("universe:realtime");
      ch.onmessage = () => {
        dispatchEvent(new Event("universe:demo-peer-graph-updated"));
        dispatchEvent(new Event("universe:demo-notifications-updated"));
      };
      return () => ch.close();
    }

    let timer: ReturnType<typeof setInterval> | null = null;
    let lastPollAt = 0;
    let lastJson = "";
    let cancelled = false;

    const applySync = (data: SyncPayload) => {
      const serialized = JSON.stringify(data);
      if (serialized === lastJson) return;
      lastJson = serialized;

      writeCache("connections", data.connections);
      writeCache("notifications", data.notifications);
      writeCache("dashboard:noteCount", data.noteCount);
      writeCache("realtime:unreadChats", data.unreadChats);
      dispatchEvent(new Event("universe:groups-sync"));

      if (seenNotifications.current === null) {
        seenNotifications.current = new Set(data.notifications.map((n) => n.id));
      } else {
        for (const n of data.notifications) {
          if (!seenNotifications.current.has(n.id)) {
            seenNotifications.current.add(n.id);
            if (!n.readAt && n.kind === "connection_accepted") {
              showToast({ body: n.title });
            }
          }
        }
      }

      if (prevPeersCount.current !== null && prevPeersCount.current !== data.peersCount) {
        void fetchCached("peers", () => api<unknown[]>("/peers"), 0).catch(() => {});
      }
      prevPeersCount.current = data.peersCount;

      if (prevUnreadChats.current !== null && prevUnreadChats.current !== data.unreadChats) {
        void fetchCached("chats", () => api<unknown[]>("/chats"), 0).catch(() => {});
      }
      prevUnreadChats.current = data.unreadChats;

      if (prevItemsSig.current !== null) {
        const allKinds = new Set([
          ...Object.keys(prevItemsSig.current),
          ...Object.keys(data.itemsSig),
        ]);
        for (const kind of allKinds) {
          if (prevItemsSig.current[kind] !== data.itemsSig[kind]) {
            if (readCache(`items:${kind}`) !== null) {
              void fetchCached(`items:${kind}`, () => api<unknown[]>(`/items/${kind}`), 0).catch(
                () => {},
              );
            }
          }
        }
      }
      prevItemsSig.current = data.itemsSig;
    };

    const poll = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      lastPollAt = Date.now();
      try {
        const res = await fetch("/api/realtime?poll=1", {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as SyncPayload;
        if (!cancelled) applySync(data);
      } catch {
        // Ignore transient network errors; next interval retries
      }
    };

    // Poll every 4s only while the tab is visible so request, notification, and message badges update nearly instantly
    const onRefresh = () => {
      if (document.visibilityState === "visible") void poll();
    };
    const sync = () => {
      if (document.visibilityState === "visible") {
        if (Date.now() - lastPollAt > 2_000) void poll();
        if (!timer) {
          timer = setInterval(() => {
            void poll();
          }, 4_000);
        }
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("universe:realtime-refresh", onRefresh);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("universe:realtime-refresh", onRefresh);
      if (timer) clearInterval(timer);
    };
  }, [enabled, showToast]);
}

