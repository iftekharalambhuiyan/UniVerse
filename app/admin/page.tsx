import type { Metadata } from "next";
import { AdminPage } from "@/components/dashboard/admin-page";

export const metadata: Metadata = { title: "Admin Panel · UniVerse BD" };

export default function Page() {
  return <AdminPage />;
}

