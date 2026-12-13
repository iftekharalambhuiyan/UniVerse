import { useMemo, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

// Preferences are read from this browser's localStorage. With the API connected each change is also saved to the
// account (and pulled back by pullSettings), so they follow the student to other devices.
export type PetKind = "cat" | "dog" | "fox" | "panda" | "duck" | "turtle" | "chicken" | "raccoon" | "totoro";

export const PET_OPTIONS: { id: PetKind; label: string; sprite: string; hint: string }[] = [
  { id: "cat", label: "Cat", sprite: "/pets/cat-idle.gif", hint: "Orange tabby" },
  { id: "dog", label: "Dog", sprite: "/pets/dog-idle.gif", hint: "Akita pup" },
  { id: "fox", label: "Fox", sprite: "/pets/fox-idle.gif", hint: "Red fox" },
  { id: "panda", label: "Panda", sprite: "/pets/panda-idle.gif", hint: "Loves naps" },
  { id: "duck", label: "Duck", sprite: "/pets/duck-idle.gif", hint: "Happy duck" },
  { id: "turtle", label: "Turtle", sprite: "/pets/turtle-idle.gif", hint: "Slow & cozy" },
  { id: "chicken", label: "Chicken", sprite: "/pets/chicken-idle.gif", hint: "Curious friend" },
  { id: "raccoon", label: "Raccoon", sprite: "/pets/raccoon-idle.gif", hint: "Little bandit" },
  { id: "totoro", label: "Totoro", sprite: "/pets/totoro-idle.gif", hint: "Forest spirit" },
];

export type Settings = {
  visibility: "department" | "university" | "everyone";
  inFindPeers: boolean;
  showDepartment: boolean;
  /** false: nobody can start a chat with you (enforced by the API) */
  allowMessages: boolean;
  notify: Record<NotifyKey, boolean>;
  digest: "off" | "daily" | "weekly";
  theme: "system" | "light" | "dark";
  pets: PetKind[];
};
export type NotifyKey = "notices" | "rides" | "teams" | "market" | "deadlines" | "messages" | "requests";

const defaultSettings: Settings = {
  visibility: "everyone",
  inFindPeers: true,
  showDepartment: true,
  allowMessages: true,
  notify: {
    notices: true,
    rides: true,
    teams: true,
    market: false,
    deadlines: true,
    messages: true,
    requests: true,
  },
  digest: "weekly",
  theme: "system",
  pets: [],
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
        pets: Array.isArray(saved.pets)
          ? saved.pets.filter((id): id is PetKind => PET_OPTIONS.some((p) => p.id === id))
          : [],
      };
    } catch {
      return defaultSettings;
    }
  }, [raw]);
  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    localStorage.setItem(KEY, JSON.stringify(next));
    dispatchEvent(new Event(CHANGED));
    if (!isDemo) api("/me", { method: "PATCH", body: { settings: next } }).catch(() => {});
  };
  return [settings, update];
}

/** Takes the preferences saved on the account (if any) into this browser; the account wins */
export async function pullSettings() {
  if (isDemo) return;
  const me = await api<{ settings: Record<string, unknown> }>("/me").catch(() => null);
  if (!me || !Object.keys(me.settings).length) return;
  const merged = JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY) ?? "{}"), ...me.settings });
  if (merged !== localStorage.getItem(KEY)) {
    localStorage.setItem(KEY, merged);
    dispatchEvent(new Event(CHANGED));
  }
}
