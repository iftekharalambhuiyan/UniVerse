import type { Metadata } from "next";
import { PlansPage } from "@/components/dashboard/plans-page";

export const metadata: Metadata = { title: "Plans · UniVerse BD" };

export default function Page() {
  return <PlansPage />;
}
