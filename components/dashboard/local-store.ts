import { useMemo, useSyncExternalStore } from "react";

// shortcut: demo state (your posts, join requests, connections) lives in this browser's localStorage under
// "universe:<key>"; replace each useStored with an API call once the backend exists.
const CHANGED = "universe:stored-changed";

const subscribe = (onChange: () => void) => {
  addEventListener(CHANGED, onChange);
  addEventListener("storage", onChange); // other tabs
  return () => {
    removeEventListener(CHANGED, onChange);
    removeEventListener("storage", onChange);
  };
};

/** Like useState, but kept in localStorage and shared by every page and tab that reads the same key */
export function useStored<T>(
  key: string,
  initial: T,
): [T, (next: T | ((prev: T) => T)) => void] {
  const full = `universe:${key}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(full),
    () => null,
  );
  const value = useMemo(() => {
    if (raw === null) return initial;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return initial;
    }
    // initial is a constant from the caller; only the stored text decides the value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);
  const set = (next: T | ((prev: T) => T)) => {
    const v = typeof next === "function" ? (next as (p: T) => T)(value) : next;
    localStorage.setItem(full, JSON.stringify(v));
    dispatchEvent(new Event(CHANGED));
  };
  return [value, set];
}
