import type { Metadata } from "next";
import { AccommodationPage } from "@/components/dashboard/accommodation-page";

export const metadata: Metadata = { title: "Accommodation · UniVerse BD" };

export default function Page() {
  return <AccommodationPage />;
}
