import type { Metadata } from "next";
import { DishariPage } from "@/components/dashboard/dishari-page";

export const metadata: Metadata = { title: "Dishari AI · UniVerse BD" };

export default function Page() {
  return <DishariPage />;
}
