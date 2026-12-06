import type { Metadata } from "next";
import { FeedPage } from "@/components/dashboard/feed-page";

export const metadata: Metadata = { title: "Feed · UniVerse BD" };

export default function Page() {
  return <FeedPage />;
}
