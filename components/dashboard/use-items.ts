"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "@/lib/api";
import { fetchCached, readCache, useCachedValue, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";

export type ApiItemRow<T extends Record<string, unknown>> = {
  id: string;
  data: T;
  university: string;
  createdAt: string;
  owner: string;
  ownerName?: string;
  mine: boolean;
  responded: string[];
  requestCount?: number;
  myJoinStatus?: string | null;
};

export type NormalizedItem<T extends Record<string, unknown>> = T & {
  id: string;
  _mine: boolean;
  _owner: string;
  _ownerName?: string;
  _university: string;
  _createdAt: string;
  _responded: string[];
  _requestCount?: number;
  _myJoinStatus?: string | null;
};

function normalizeRow<T extends Record<string, unknown>>(row: ApiItemRow<T>): NormalizedItem<T> {
  return {
    ...row.data,
    id: row.id,
    _mine: row.mine,
    _owner: row.owner,
    _ownerName: row.ownerName,
    _university: row.university,
    _createdAt: row.createdAt,
    _responded: row.responded ?? [],
    _requestCount: row.requestCount ?? 0,
    _myJoinStatus: row.myJoinStatus ?? null,
  };
}

/** Shared hook for PostgreSQL-backed feature lists (`/api/items/[kind]`) backed by instant SWR cache. */
export function useItemKind<T extends Record<string, unknown>>(kind: string) {
  const showToast = useToast();
  const cacheKey = `items:${kind}`;
  const rawRows = useCachedValue<ApiItemRow<T>[]>(cacheKey);

  const reload = useCallback(
    (force = false) => {
      if (isDemo) return;
      fetchCached<ApiItemRow<T>[]>(
        cacheKey,
        () => api<ApiItemRow<T>[]>(`/items/${kind}`),
        force ? 0 : 120_000,
      ).catch(() => {});
    },
    [kind, cacheKey],
  );

  useEffect(() => {
    if (!isDemo) reload();
  }, [reload]);

  const rows = useMemo(
    () => (rawRows ? rawRows.map(normalizeRow) : null),
    [rawRows],
  );

  const updateList = (updater: (cur: ApiItemRow<T>[]) => ApiItemRow<T>[]) => {
    const cur = readCache<ApiItemRow<T>[]>(cacheKey) ?? [];
    writeCache(cacheKey, updater(cur));
  };

  const create = async (data: T) => {
    try {
      const created = await api<ApiItemRow<T>>(`/items/${kind}`, {
        method: "POST",
        body: { data },
      });
      updateList((prev) => [created, ...prev]);
      return normalizeRow(created);
    } catch (e) {
      showToast({ body: (e as Error).message });
      return null;
    }
  };

  const patch = async (id: string, data: Partial<T>) => {
    try {
      await api(`/items/${kind}/${id}`, { method: "PATCH", body: { data } });
      updateList((prev) =>
        prev.map((x) => (x.id === id ? { ...x, data: { ...x.data, ...data } } : x)),
      );
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return false;
    }
  };

  const remove = async (id: string) => {
    try {
      await api(`/items/${kind}/${id}`, { method: "DELETE" });
      updateList((prev) => prev.filter((x) => x.id !== id));
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return false;
    }
  };

  const setResponded = (id: string, type: string, add: boolean) => {
    updateList((prev) =>
      prev.map((x) =>
        x.id === id
          ? {
              ...x,
              responded: add
                ? Array.from(new Set([...(x.responded ?? []), type]))
                : (x.responded ?? []).filter((t) => t !== type),
            }
          : x,
      ),
    );
  };

  const respond = async (id: string, type: string, data?: Record<string, unknown>) => {
    try {
      await api(`/items/${kind}/${id}/respond`, {
        method: "POST",
        body: { type, data },
      });
      setResponded(id, type, true);
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return false;
    }
  };

  const unrespond = async (id: string, type: string) => {
    try {
      await api(`/items/${kind}/${id}/respond?type=${encodeURIComponent(type)}`, {
        method: "DELETE",
      });
      setResponded(id, type, false);
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return false;
    }
  };

  return { rows, reload, create, patch, remove, respond, unrespond };
}
