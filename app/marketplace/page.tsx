import type { Metadata } from "next";
import { MarketplacePage } from "@/components/dashboard/marketplace-page";

export const metadata: Metadata = { title: "Marketplace · UniVerse BD" };

export default function Page() {
  return <MarketplacePage />;
}
