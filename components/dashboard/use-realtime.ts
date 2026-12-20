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

    // Wait briefly on mount so initial login/navigation requests finish first, then poll every 10s while visible
    let firstTimer: ReturnType<typeof setTimeout> | null = null;
    const onRefresh = () => {
      if (document.visibilityState === "visible") void poll();
    };
    const sync = (immediate = false) => {
      if (document.visibilityState === "visible") {
        if (immediate && Date.now() - lastPollAt > 5_000) void poll();
        if (!timer) {
          timer = setInterval(() => {
            void poll();
          }, 10_000);
        }
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    firstTimer = setTimeout(() => {
      if (!cancelled) sync(true);
    }, 2_500);
    const onVis = () => sync(true);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onRefresh);
    window.addEventListener("universe:realtime-refresh", onRefresh);
    return () => {
      cancelled = true;
      if (firstTimer) clearTimeout(firstTimer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener("universe:realtime-refresh", onRefresh);
      if (timer) clearInterval(timer);
    };
  }, [enabled, showToast]);
}

