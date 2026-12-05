import type { Metadata } from "next";
import { SpacesPage } from "@/components/dashboard/spaces-page";

export const metadata: Metadata = { title: "Campus Space · UniVerse BD" };

export default function Page() {
  return <SpacesPage />;
}
