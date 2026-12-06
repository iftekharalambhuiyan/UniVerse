import type { Metadata } from "next";
import { NotesPage } from "@/components/dashboard/notes-page";

export const metadata: Metadata = { title: "My Notes · UniVerse BD" };

export default function Page() {
  return <NotesPage />;
}
