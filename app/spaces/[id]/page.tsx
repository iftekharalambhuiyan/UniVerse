import type { Metadata } from "next";
import { Suspense } from "react";
import { SpaceDetailPage } from "@/components/dashboard/space-detail-page";

export const metadata: Metadata = { title: "Space · UniVerse BD" };

async function SpaceContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SpaceDetailPage spaceId={decodeURIComponent(id)} />;
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <SpaceContent params={params} />
    </Suspense>
  );
}
