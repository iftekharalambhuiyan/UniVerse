import type { Metadata } from "next";
import { Suspense } from "react";
import { PlansPage } from "@/components/dashboard/plans-page";

export const metadata: Metadata = { title: "Plans & Support · UniVerse BD" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlansPage />
    </Suspense>
  );
}
