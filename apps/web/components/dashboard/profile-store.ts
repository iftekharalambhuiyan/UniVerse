import { useSyncExternalStore } from "react";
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

/** The profile saved at sign-up in this tab, or the sample one */
export function useProfile(): DemoProfile {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  if (!raw) return sampleProfile;
  try {
    return { ...sampleProfile, ...(JSON.parse(raw) as Partial<DemoProfile>) };
  } catch {
    return sampleProfile;
  }
}
