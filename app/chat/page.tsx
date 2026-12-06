import type { Metadata } from "next";
import { ChatPage } from "@/components/dashboard/chat-page";

export const metadata: Metadata = { title: "Messages · UniVerse BD" };

export default function Page() {
  return <ChatPage />;
}
