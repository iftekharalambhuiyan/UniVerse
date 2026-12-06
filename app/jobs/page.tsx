import type { Metadata } from "next";
import { JobsPage } from "@/components/dashboard/jobs-page";

export const metadata: Metadata = { title: "Job Board · UniVerse BD" };

export default function Page() {
  return <JobsPage />;
}

