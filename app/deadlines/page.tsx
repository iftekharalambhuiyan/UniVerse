import type { Metadata } from "next";
import { DeadlinesPage } from "@/components/dashboard/deadlines-page";

export const metadata: Metadata = { title: "Deadlines · UniVerse BD" };

export default function Page() {
  return <DeadlinesPage />;
}

