import type { Metadata } from "next";
import { SpaceDetailPage } from "@/components/dashboard/space-detail-page";

export const metadata: Metadata = { title: "Space · UniVerse BD" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SpaceDetailPage spaceId={decodeURIComponent(id)} />;
}
