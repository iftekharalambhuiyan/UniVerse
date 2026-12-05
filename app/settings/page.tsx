import type { Metadata } from "next";
import { SettingsPage } from "@/components/dashboard/settings";

export const metadata: Metadata = { title: "Settings · UniVerse BD" };

export default function Page() {
  return <SettingsPage />;
}
