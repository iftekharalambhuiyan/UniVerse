import type { Metadata } from "next";
import { RecruitPortal } from "@/components/portals/recruit-portal";

export const metadata: Metadata = { title: "Recruiter Portal · UniVerse BD" };

export default function Page() {
  return <RecruitPortal />;
}
