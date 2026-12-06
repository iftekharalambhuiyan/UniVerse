import type { Metadata } from "next";
import { RoutinePage } from "@/components/dashboard/routine-page";

export const metadata: Metadata = { title: "My Routine · UniVerse BD" };

export default function Page() {
  return <RoutinePage />;
}
