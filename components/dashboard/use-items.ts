"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "@/lib/api";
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
};

export type NormalizedItem<T extends Record<string, unknown>> = T & {
  id: string;
  _mine: boolean;
  _owner: string;
  _ownerName?: string;
  _university: string;
  _responded: string[];
};

function normalizeRow<T extends Record<string, unknown>>(row: ApiItemRow<T>): NormalizedItem<T> {
  return {
    ...row.data,
    id: row.id,
    _mine: row.mine,
    _owner: row.owner,
    _ownerName: row.ownerName,
    _university: row.university,
    _responded: row.responded ?? [],
  };
}

/** Shared hook for PostgreSQL-backed feature lists (`/api/items/[kind]`) when the API is connected. */
export function useItemKind<T extends Record<string, unknown>>(kind: string) {
  const showToast = useToast();
  const [rows, setRows] = useState<NormalizedItem<T>[] | null>(null);

  const reload = useCallback(() => {
    if (isDemo) return;
    api<ApiItemRow<T>[]>(`/items/${kind}`).then(
      (list) => setRows(list.map(normalizeRow)),
      () => {},
    );
  }, [kind]);

  useEffect(() => {
    if (!isDemo) reload();
  }, [reload]);

  const create = async (data: T) => {
    try {
      const created = await api<ApiItemRow<T>>(`/items/${kind}`, {
        method: "POST",
        body: { data },
      });
      const item = normalizeRow(created);
      setRows((prev) => [item, ...(prev ?? [])]);
      return item;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return null;
    }
  };

  const patch = async (id: string, data: Partial<T>) => {
    try {
      await api(`/items/${kind}/${id}`, { method: "PATCH", body: { data } });
      setRows((prev) =>
        prev ? prev.map((x) => (x.id === id ? { ...x, ...data } : x)) : prev,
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
      setRows((prev) => (prev ? prev.filter((x) => x.id !== id) : prev));
      return true;
    } catch (e) {
      showToast({ body: (e as Error).message });
      return false;
    }
  };

  const setResponded = (id: string, type: string, add: boolean) => {
    setRows((prev) =>
      prev
        ? prev.map((x) =>
            x.id === id
              ? {
                  ...x,
                  _responded: add
                    ? Array.from(new Set([...x._responded, type]))
                    : x._responded.filter((t) => t !== type),
                }
              : x,
          )
        : prev,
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
