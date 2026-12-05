import type { Metadata } from "next";
import { CommutePage } from "@/components/dashboard/commute-page";

export const metadata: Metadata = { title: "Commute · UniVerse BD" };

export default function Page() {
  return <CommutePage />;
}
