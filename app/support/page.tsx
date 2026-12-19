import type { Metadata } from "next";
import { SupportPage } from "@/components/dashboard/support-page";

export const metadata: Metadata = { title: "Support · UniVerse BD" };

export default function Page() {
  return <SupportPage />;
}
