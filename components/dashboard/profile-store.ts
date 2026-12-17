import { useSyncExternalStore } from "react";
import { useMe } from "@/components/dashboard/use-me";
import { resetRecorder } from "@/components/dashboard/tools/presentation-store";
import {
  sampleProfile,
  type DemoProfile,
} from "@/components/dashboard/demo-data";

// shortcut: the signed-up/signed-in profile lives in localStorage (never the password) so the dashboard can greet you
// without a backend across reloads and tabs; once the API exists, read it from the session instead.
const KEY = "universe:profile";

export function saveProfile(profile: DemoProfile) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
    sessionStorage.setItem(KEY, JSON.stringify(profile));
  } catch {}
  dispatchEvent(new Event(KEY));
}

export function clearProfile() {
  resetRecorder(); // every sign-out and session-expiry path clears the profile, so this ends any capture too
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {}
  dispatchEvent(new Event(KEY));
}

const subscribe = (onChange: () => void) => {
  addEventListener(KEY, onChange);
  addEventListener("storage", onChange);
  return () => {
    removeEventListener(KEY, onChange);
    removeEventListener("storage", onChange);
  };
};
const read = () => {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function hasDemoSession(): boolean {
  return Boolean(read());
}

/** Who you are: the signed-in account (what Settings edits) when there is one, else the profile saved at sign-up, else the sample */
export function useProfile(): DemoProfile {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const me = useMe();
  let saved: Partial<DemoProfile> = {};
  try {
    if (raw) saved = JSON.parse(raw);
  } catch {}
  const account = me ? { name: me.name, username: me.username, university: me.university, department: me.department, year: me.year } : {};
  return { ...sampleProfile, ...saved, ...account };
}
