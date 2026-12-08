import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ToolDetailPage } from "@/components/dashboard/tool-detail-page";
import { TOOL_BY_SLUG } from "@/lib/data/tools";

export const metadata: Metadata = { title: "Tool · UniVerse BD" };

async function ToolContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  if (!TOOL_BY_SLUG[decoded]) notFound();
  return <ToolDetailPage slug={decoded} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={null}>
      <ToolContent params={params} />
    </Suspense>
  );
}

