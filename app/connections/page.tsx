import type { Metadata } from "next";
import { ConnectionsPage } from "@/components/dashboard/connections-page";

export const metadata: Metadata = { title: "Connections · UniVerse BD" };

export default function Page() {
  return <ConnectionsPage />;
}
