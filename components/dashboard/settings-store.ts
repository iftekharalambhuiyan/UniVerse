import { useMemo, useSyncExternalStore } from "react";

// shortcut: preferences live in this browser's localStorage; move them to the account once the API exists,
// so they follow the student to other devices.
export type Settings = {
  visibility: "department" | "university" | "everyone";
  inFindPeers: boolean;
  showDepartment: boolean;
  notify: Record<NotifyKey, boolean>;
  digest: "off" | "daily" | "weekly";
  theme: "system" | "light" | "dark";
};
export type NotifyKey = "notices" | "rides" | "teams" | "market" | "deadlines";

export const defaultSettings: Settings = {
  visibility: "university",
  inFindPeers: true,
  showDepartment: true,
  notify: {
    notices: true,
    rides: true,
    teams: true,
    market: false,
    deadlines: true,
  },
  digest: "weekly",
  theme: "system",
};

const KEY = "universe:settings";
const CHANGED = "universe:settings-changed";

const subscribe = (onChange: () => void) => {
  addEventListener(CHANGED, onChange);
  addEventListener("storage", onChange); // other tabs
  return () => {
    removeEventListener(CHANGED, onChange);
    removeEventListener("storage", onChange);
  };
};
const read = () => localStorage.getItem(KEY);

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const settings = useMemo(() => {
    try {
      const saved = raw ? (JSON.parse(raw) as Partial<Settings>) : {};
      return {
        ...defaultSettings,
        ...saved,
        notify: { ...defaultSettings.notify, ...saved.notify },
      };
    } catch {
      return defaultSettings;
    }
  }, [raw]);
  const update = (patch: Partial<Settings>) => {
    localStorage.setItem(KEY, JSON.stringify({ ...settings, ...patch }));
    dispatchEvent(new Event(CHANGED));
  };
  return [settings, update];
}
