import type { Metadata } from "next";
import { SharedNotesPage } from "@/components/dashboard/shared-notes-page";

export const metadata: Metadata = { title: "Shared Notes · UniVerse BD" };

export default function Page() {
  return <SharedNotesPage />;
}
