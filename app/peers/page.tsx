import type { Metadata } from "next";
import { Suspense } from "react";
import { PeersPage } from "@/components/dashboard/peers-page";

export const metadata: Metadata = { title: "Find Peers · UniVerse BD" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PeersPage />
    </Suspense>
  );
}
