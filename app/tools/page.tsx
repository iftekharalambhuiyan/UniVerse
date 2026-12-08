import type { Metadata } from "next";
import { ToolsPage } from "@/components/dashboard/tools-page";

export const metadata: Metadata = { title: "Tools · UniVerse BD" };

export default function Page() {
  return <ToolsPage />;
}

