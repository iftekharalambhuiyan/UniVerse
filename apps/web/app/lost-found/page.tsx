import type { Metadata } from "next";
import { LostFoundPage } from "@/components/dashboard/lost-found-page";

export const metadata: Metadata = { title: "Lost & Found · UniVerse BD" };

export default function Page() {
  return <LostFoundPage />;
}
