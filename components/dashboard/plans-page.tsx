"use client";

// Plans: Free, Student Plus, Recruiter and University. Safety and verification are never paid features;
// plans add room for students, hiring tools for recruiters, and campus-wide tools for universities.
import { useState } from "react";
import { Check, Minus } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Table } from "@astryxdesign/core/Table";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage, Meta, taka } from "@/components/dashboard/feature-ui";

type Billing = "monthly" | "yearly";
type PlanId = "free" | "plus" | "recruiter" | "university";

const plans: {
  id: PlanId;
  name: string;
  for: string;
  monthly: number;
  yearly: number; // per year: two months free
  points: string[];
}[] = [
  {
    id: "free",
    name: "Free",
    for: "Everything a student needs, verified and safe.",
    monthly: 0,
    yearly: 0,
    points: [
      "Campus Space, Commute and Lost & Found",
      "2 accommodation and 5 marketplace listings at a time",
      "10 connection requests a week in Find Peers",
      "10 Dishari AI questions a day",
    ],
  },
  {
    id: "plus",
    name: "Student Plus",
    for: "For students who buy, sell, room-hunt and team up a lot.",
    monthly: 99,
    yearly: 990,
    points: [
      "Unlimited listings in Accommodation and Marketplace",
      "Boost one listing to the top each week",
      "Unlimited connection requests, and see who viewed your profile",
      "Unlimited Dishari AI questions",
      "Ride alerts when a group opens on your route",
    ],
  },
  {
    id: "recruiter",
    name: "Recruiter",
    for: "For startups, companies and labs hiring verified students.",
    monthly: 2999,
    yearly: 29990,
    points: [
      "Verified employer badge on all Job Board listings",
      "Post unlimited full-time, part-time and remote roles",
      "Search candidates by university, department and skills",
      "Featured job placement and applicant tracking",
      "Up to 5 recruiter seats for your hiring team",
    ],
  },
  {
    id: "university",
    name: "University",
    for: "For registrars, student affairs and campus administrations.",
    monthly: 9999,
    yearly: 99990,
    points: [
      "Official Campus Space with verified university badge",
      "Custom Dishari AI trained on your handbooks and notices",
      "Campus-wide academic calendar and deadline sync",
      "Moderation queue, ID review console and audit logs",
      "Unlimited department and faculty admin seats",
    ],
  },
];

type Row = {
  feature: string;
  free: string | boolean;
  plus: string | boolean;
  recruiter: string | boolean;
  university: string | boolean;
};
const comparison: Row[] = [
  {
    feature: "Verified account",
    free: true,
    plus: true,
    recruiter: true,
    university: true,
  },
  {
    feature: "Campus Space, Commute, Lost & Found",
    free: true,
    plus: true,
    recruiter: false,
    university: true,
  },
  {
    feature: "Accommodation & Marketplace listings",
    free: "2 / 5",
    plus: "Unlimited",
    recruiter: "—",
    university: "—",
  },
  {
    feature: "Dishari AI questions",
    free: "10 a day",
    plus: "Unlimited",
    recruiter: "Unlimited",
    university: "Custom KB",
  },
  {
    feature: "Find Peers & candidate search",
    free: "10 / week",
    plus: "Unlimited",
    recruiter: "Full search",
    university: "Campus-wide",
  },
  {
    feature: "Job Board postings",
    free: "Apply only",
    plus: "Apply + priority",
    recruiter: "Unlimited",
    university: "Campus board",
  },
  {
    feature: "Verified employer / official badge",
    free: false,
    plus: false,
    recruiter: true,
    university: true,
  },
  {
    feature: "Applicant tracking & shortlisting",
    free: false,
    plus: false,
    recruiter: true,
    university: false,
  },
  {
    feature: "Custom Dishari document ingestion",
    free: false,
    plus: false,
    recruiter: false,
    university: true,
  },
  {
    feature: "Academic calendar & deadline sync",
    free: false,
    plus: false,
    recruiter: false,
    university: true,
  },
  {
    feature: "Team / admin seats",
    free: "1",
    plus: "1",
    recruiter: "5",
    university: "Unlimited",
  },
];

function Cell({ value }: { value: string | boolean }) {
  if (value === true)
    return <Check className="size-4 text-accent" aria-label="Included" />;
  if (value === false)
    return (
      <Minus className="size-4 text-secondary" aria-label="Not included" />
    );
  return <Text type="body">{value}</Text>;
}

export function PlansPage() {
  const showToast = useToast();
  const [billing, setBilling] = useState<Billing>("monthly");
  const current: PlanId = "free";

  return (
    <FeaturePage
      id="plans"
      title="Plans"
      description="Verification, safety and the core of every feature are free for every student, always."
      action={
        <SegmentedControl
          label="Billing"
          value={billing}
          onChange={(v) => setBilling(v as Billing)}
        >
          <SegmentedControlItem value="monthly" label="Monthly" />
          <SegmentedControlItem value="yearly" label="Yearly · 2 months free" />
        </SegmentedControl>
      }
    >
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const price = billing === "monthly" ? p.monthly : p.yearly;
          const featured = p.id === "plus";
          return (
            <div
              key={p.id}
              className={`flex flex-col gap-5 rounded-[1.25rem] border p-6 ${featured ? "border-accent-bg bg-accent-bg/[0.06] shadow-[0_0_0_1px_var(--color-accent)]" : "border-border bg-surface"}`}
            >
              <VStack gap={2}>
                <HStack hAlign="between" vAlign="center" gap={2}>
                  <span className="text-[18px] font-semibold text-primary">
                    {p.name}
                  </span>
                  {p.id === current ? (
                    <Badge label="Your plan" variant="success" />
                  ) : featured ? (
                    <Badge label="Most popular" variant="blue" />
                  ) : null}
                </HStack>
                <Text type="supporting" color="secondary">
                  {p.for}
                </Text>
              </VStack>
              <VStack gap={0.5}>
                <span className="text-[36px] font-semibold leading-none tracking-[-0.02em] text-primary">
                  {price === 0 ? "৳0" : taka(price)}
                  <span className="text-[14px] font-normal tracking-normal text-secondary">
                    {price === 0
                      ? " forever"
                      : billing === "monthly"
                        ? " / month"
                        : " / year"}
                  </span>
                </span>
                <Meta>
                  {price === 0
                    ? "No card or bKash needed"
                    : billing === "yearly"
                      ? `${taka(Math.round(p.yearly / 12))} a month, billed yearly`
                      : `Or ${taka(p.yearly)} a year`}
                </Meta>
              </VStack>
              <ul className="flex flex-1 flex-col gap-2.5">
                {p.points.map((pt) => (
                  <li
                    key={pt}
                    className="flex gap-2.5 text-[14px] leading-snug text-primary"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-accent"
                      aria-hidden
                    />
                    {pt}
                  </li>
                ))}
              </ul>
              {p.id === current ? (
                <Button label="Current plan" variant="secondary" isDisabled />
              ) : (
                <Button
                  label={`Choose ${p.name}`}
                  variant={featured ? "primary" : "secondary"}
                  onClick={() =>
                    showToast({
                      body: `Payments with bKash, Nagad or card open when the API is connected. You're still on Free.`,
                    })
                  }
                />
              )}
            </div>
          );
        })}
      </div>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <VStack gap={1}>
            <span className="text-[18px] font-semibold text-primary">
              Compare plans
            </span>
            <Meta>
              Prices in taka, VAT included. Cancel any time; you keep Free.
            </Meta>
          </VStack>
          <Table<Row>
            data={comparison}
            idKey="feature"
            density="balanced"
            columns={[
              {
                key: "feature",
                header: "Feature",
                renderCell: (r) => <Text type="body">{r.feature}</Text>,
              },
              {
                key: "free",
                header: "Free",
                renderCell: (r) => <Cell value={r.free} />,
              },
              {
                key: "plus",
                header: "Student Plus",
                renderCell: (r) => <Cell value={r.plus} />,
              },
              {
                key: "recruiter",
                header: "Recruiter",
                renderCell: (r) => <Cell value={r.recruiter} />,
              },
              {
                key: "university",
                header: "University",
                renderCell: (r) => <Cell value={r.university} />,
              },
            ]}
          />
        </VStack>
      </Card>
    </FeaturePage>
  );
}
