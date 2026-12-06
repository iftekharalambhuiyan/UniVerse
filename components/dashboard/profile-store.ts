import { useSyncExternalStore } from "react";
import { useMe } from "@/components/dashboard/use-me";
import {
  sampleProfile,
  type DemoProfile,
} from "@/components/dashboard/demo-data";

// shortcut: the signed-up profile lives in sessionStorage (never the password) so the dashboard can greet you
// without a backend; once the API exists, read it from the session instead.
const KEY = "universe:profile";

export function saveProfile(profile: DemoProfile) {
  sessionStorage.setItem(KEY, JSON.stringify(profile));
  dispatchEvent(new Event(KEY));
}

export function clearProfile() {
  sessionStorage.removeItem(KEY);
}

const subscribe = (onChange: () => void) => {
  addEventListener(KEY, onChange);
  return () => removeEventListener(KEY, onChange);
};
const read = () => sessionStorage.getItem(KEY);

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
