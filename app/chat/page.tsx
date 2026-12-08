import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatPage } from "@/components/dashboard/chat-page";

export const metadata: Metadata = { title: "Messages · UniVerse BD" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ChatPage />
    </Suspense>
  );
}
