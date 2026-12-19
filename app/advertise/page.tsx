import type { Metadata } from "next";
import { AdvertisePortal } from "@/components/portals/advertise-portal";

export const metadata: Metadata = { title: "Advertiser Portal · UniVerse BD" };

export default function Page() {
  return <AdvertisePortal />;
}
