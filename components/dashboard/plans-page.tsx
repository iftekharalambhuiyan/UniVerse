"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Heart,
  Megaphone,
  Plus,
  Receipt,
  RotateCcw,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import {
  FeaturePage,
  Meta,
  PostDialog,
  errorOf,
  formatRelativeTime,
  taka,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import {
  DemoConfirmDialog,
  PromotedBadge,
  SponsoredAdCard,
  SupporterBadge,
} from "@/components/dashboard/monetization-ui";
import {
  SEED_ACCOM_ID,
  SEED_JOB_ID,
  SEED_MARKET_ID,
  makeSeedAccommodation,
  makeSeedJob,
  makeSeedProduct,
  useMonetizationDemo,
  type BoostSection,
  type DemoApplicant,
  type DemoVacancy,
  type PanelId,
  type PromoTab,
  type SupportFrequency,
} from "@/components/dashboard/monetization-store";
import { useProfile } from "@/components/dashboard/profile-store";
import type { Listing, Product } from "@/components/dashboard/samples";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import type { JobListing, JobType } from "@/lib/data/platform-data";

type OwnedBoostCandidate = {
  key: string; // `${section}:${id}`
  section: BoostSection;
  sectionLabel: string;
  itemId: string;
  title: string;
  subtitle: string;
  href: string;
};

const CAMPUS_OPTIONS = [
  "All campuses",
  "BUET",
  "DU",
  "NSU",
  "BRACU",
  "IUT",
  "KUET",
  "RUET",
  "CUET",
  "SUST",
  "JU",
  "EWU",
  "AIUB",
  "DIU",
];

const JOB_TYPE_OPTIONS: { value: JobType; label: string }[] = [
  { value: "Part-time", label: "Part-time" },
  { value: "Full-time", label: "Full-time" },
  { value: "Remote", label: "Remote" },
];

const SUPPORT_PRESETS = [100, 250, 500] as const;

export function PlansPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();
  const profile = useProfile();
  const demo = useMonetizationDemo();
  const { state } = demo;

  const panelRef = useRef<HTMLDivElement>(null);
  const paramPanel = searchParams.get("panel");
  const paramTab = searchParams.get("tab");
  const paramListing = searchParams.get("listing");

  const urlPanel: PanelId | null =
    paramPanel === "hiring" || paramPanel === "promotions" || paramPanel === "support"
      ? paramPanel
      : null;
  const [localPanel, setLocalPanel] = useState<PanelId | null>(urlPanel);
  const activePanel = urlPanel ?? localPanel;

  const urlTab: PromoTab | null =
    paramTab === "ad" ? "ad" : paramTab === "boost" ? "boost" : null;
  const [localPromoTab, setLocalPromoTab] = useState<PromoTab>("boost");
  const promoTab = urlTab ?? localPromoTab;

  const [localBoostKey, setLocalBoostKey] = useState<string>("");
  const selectedBoostKey = paramListing ?? localBoostKey;

  useEffect(() => {
    if (!activePanel) return;
    const timer = window.setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [activePanel]);

  const openPanel = (panel: PanelId, opts?: { tab?: PromoTab; listing?: string }) => {
    setLocalPanel(panel);
    if (panel === "promotions") {
      if (opts?.tab) setLocalPromoTab(opts.tab);
      if (opts?.listing) setLocalBoostKey(opts.listing);
    }
    const nextParams = new URLSearchParams();
    nextParams.set("panel", panel);
    if (panel === "promotions") {
      nextParams.set("tab", opts?.tab ?? promoTab);
      if (opts?.listing) nextParams.set("listing", opts.listing);
    }
    router.replace(`/plans?${nextParams.toString()}`, { scroll: false });
  };

  const cards: {
    id: PanelId;
    title: string;
    copy: string;
    action: string;
    icon: typeof Briefcase;
    accent: string;
    statusLabel?: string;
    onOpen: () => void;
  }[] = [
    {
      id: "hiring",
      title: "Hire students",
      copy: `Post free. Pay ${taka(state.hiringFee)} per confirmed hire.`,
      action: "Open recruiter demo",
      icon: Briefcase,
      accent: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
      statusLabel:
        state.invoices.length > 0
          ? `${state.invoices.length} confirmed`
          : `${state.vacancies.length} open role`,
      onOpen: () => openPanel("hiring"),
    },
    {
      id: "promotions",
      title: "Promote a listing or business",
      copy: `Boost a listing for ${taka(state.boostPrice)} or run a campus ad from ${taka(state.adPrice)}.`,
      action: "Create promotion",
      icon: Megaphone,
      accent: "bg-purple-500/12 text-purple-600 dark:text-purple-400",
      statusLabel:
        Object.keys(state.boosts).length + state.campaigns.length > 0
          ? `${Object.keys(state.boosts).length} boosted · ${state.campaigns.length} ad`
          : undefined,
      onOpen: () => openPanel("promotions"),
    },
    {
      id: "support",
      title: "Support UniVerse",
      copy: "Help cover hosting and study tools. Give once or monthly.",
      action: "Contribute",
      icon: Heart,
      accent: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
      statusLabel: state.support.contributed
        ? state.support.activeMonthly
          ? "Monthly active"
          : "Supporter"
        : undefined,
      onOpen: () => openPanel("support"),
    },
  ];

  return (
    <FeaturePage
      id="plans"
      title="Plans & Support"
      titleBadge={<Badge label="Free for students, always" variant="blue" />}
      description="Free for students, always — study tools, campus services and job applications stay free for every verified student."
      action={
        <Button
          label="Reset demo"
          variant="ghost"
          size="sm"
          icon={<RotateCcw className="size-4" />}
          onClick={() => {
            demo.resetDemo();
            setLocalBoostKey("");
            showToast({ body: "Monetization demo restored to sample records." });
          }}
        />
      }
    >
      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const active = activePanel === c.id;
          return (
            <div
              key={c.id}
              className={`flex flex-col justify-between gap-5 rounded-[1.5rem] border p-6 transition-colors ${
                active
                  ? "feed-glass-card border-accent-bg shadow-[0_0_0_1px_var(--color-accent)]"
                  : "glass-card border-border"
              }`}
            >
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center" gap={2}>
                  <span
                    aria-hidden
                    className={`grid size-10 shrink-0 place-items-center rounded-2xl ${c.accent}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  {c.statusLabel && <Badge label={c.statusLabel} variant="neutral" />}
                </HStack>
                <VStack gap={1.5}>
                  <h2 className="text-[18px] font-semibold text-primary">
                    {c.title}
                  </h2>
                  <Text type="body" color="secondary">
                    {c.copy}
                  </Text>
                </VStack>
              </VStack>
              <Button
                label={c.action}
                variant={active ? "primary" : "secondary"}
                onClick={c.onOpen}
              />
            </div>
          );
        })}
      </div>

      {activePanel && (
        <div ref={panelRef} className="scroll-mt-6">
          {activePanel === "hiring" && <HiringPanel demo={demo} />}
          {activePanel === "promotions" && (
            <PromotionsPanel
              demo={demo}
              profile={profile}
              promoTab={promoTab}
              onTabChange={(nextTab) => {
                setLocalPromoTab(nextTab);
                const nextParams = new URLSearchParams(searchParams.toString());
                nextParams.set("panel", "promotions");
                nextParams.set("tab", nextTab);
                router.replace(`/plans?${nextParams.toString()}`, { scroll: false });
              }}
              selectedBoostKey={selectedBoostKey}
              onSelectBoostKey={(key) => {
                setLocalBoostKey(key);
                const nextParams = new URLSearchParams(searchParams.toString());
                nextParams.set("panel", "promotions");
                nextParams.set("tab", "boost");
                nextParams.set("listing", key);
                router.replace(`/plans?${nextParams.toString()}`, { scroll: false });
              }}
            />
          )}
          {activePanel === "support" && <SupportPanel demo={demo} />}
        </div>
      )}
    </FeaturePage>
  );
}

/* ---------------- 1. Hiring Panel ---------------- */

function HiringPanel({ demo }: { demo: ReturnType<typeof useMonetizationDemo> }) {
  const showToast = useToast();
  const { state } = demo;
  const [expandedVacancyId, setExpandedVacancyId] = useState<string | null>(null);
  const [postOpen, setPostOpen] = useState(false);
  const [feeDraft, setFeeDraft] = useState<string | null>(null);
  const [pendingHire, setPendingHire] = useState<{
    vacancy: DemoVacancy;
    applicant: DemoApplicant;
  } | null>(null);

  const feeText = feeDraft ?? String(state.hiringFee);
  const parsedFee = Number(feeText);
  const activeFee =
    Number.isFinite(parsedFee) && parsedFee > 0 ? Math.round(parsedFee) : state.hiringFee;

  return (
    <Card padding={6} width="100%">
      <VStack gap={5}>
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/60 pb-4">
          <VStack gap={1}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <h2 className="text-[20px] font-semibold text-primary">
                Recruiter demo
              </h2>
              <Badge label="Pay per confirmed hire" variant="blue" />
            </HStack>
            <Text type="supporting" color="secondary">
              Posting roles is free. Browse jobs, My applications and Apply stay free for students.
            </Text>
          </VStack>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-40">
              <TextInput
                label="Demo hire fee (৳)"
                value={feeText}
                onChange={(v) => {
                  const digits = v.replace(/[^\d]/g, "");
                  const n = Number(digits);
                  if (Number.isFinite(n) && n > 0) {
                    demo.setHiringFee(n);
                    setFeeDraft(null);
                  } else {
                    setFeeDraft(digits);
                  }
                }}
                onBlur={() => setFeeDraft(null)}
                width="100%"
              />
            </div>
            <Button
              label="Post a job"
              variant="primary"
              icon={<Plus className="size-4" />}
              onClick={() => setPostOpen(true)}
            />
          </div>
        </div>

        <VStack gap={3}>
          {state.vacancies.map((v) => {
            const isExpanded = expandedVacancyId === v.id;
            const hiredCount = v.applicants.filter((a) => a.status === "hired").length;
            return (
              <div
                key={v.id}
                className="rounded-2xl border border-border bg-black/[0.015] p-4 dark:bg-white/[0.02]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <VStack gap={1}>
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <span className="text-[16px] font-semibold text-primary">
                        {v.title}
                      </span>
                      <Badge label={v.type} variant="blue" />
                      {hiredCount > 0 && (
                        <Badge
                          label={`${hiredCount} hired`}
                          variant="green"
                          icon={<CheckCircle2 className="size-3" aria-hidden />}
                        />
                      )}
                    </HStack>
                    <Meta>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="size-3.5" aria-hidden />
                        {v.company}
                      </span>
                      {" · "}
                      {v.location}
                      {" · "}
                      {v.salary}
                      {" · "}
                      {v.posted}
                    </Meta>
                  </VStack>

                  <HStack gap={2} vAlign="center">
                    <Badge
                      label={`${v.applicants.length} ${v.applicants.length === 1 ? "applicant" : "applicants"}`}
                      variant="neutral"
                      icon={<Users className="size-3" aria-hidden />}
                    />
                    <Button
                      label={isExpanded ? "Hide applicants" : "View applicants"}
                      size="sm"
                      variant={isExpanded ? "primary" : "secondary"}
                      onClick={() =>
                        setExpandedVacancyId((cur) => (cur === v.id ? null : v.id))
                      }
                    />
                  </HStack>
                </div>

                {isExpanded && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-4">
                    {v.applicants.length === 0 ? (
                      <Text type="supporting" color="secondary">
                        No applicants yet for this local role. Sample applicants are seeded on the initial vacancy.
                      </Text>
                    ) : (
                      v.applicants.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5"
                        >
                          <VStack gap={1.5}>
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <span className="text-[14.5px] font-semibold text-primary">
                                {a.name}
                              </span>
                              <Meta>
                                {a.university} · {a.department}
                              </Meta>
                              {a.status === "hired" ? (
                                <Badge
                                  label="Hired"
                                  variant="green"
                                  icon={<CheckCircle2 className="size-3" aria-hidden />}
                                />
                              ) : a.status === "shortlisted" ? (
                                <Badge label="Shortlisted" variant="blue" />
                              ) : (
                                <Badge label="Applied" variant="neutral" />
                              )}
                            </HStack>
                            <Text type="supporting" color="secondary">
                              {a.note}
                            </Text>
                            <HStack gap={1.5} wrap="wrap">
                              {a.skills.map((sk) => (
                                <Badge key={sk} label={sk} />
                              ))}
                            </HStack>
                          </VStack>

                          <HStack gap={2} vAlign="center">
                            {a.status === "applied" && (
                              <Button
                                label="Shortlist"
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  demo.setApplicantStatus(v.id, a.id, "shortlisted");
                                  showToast({ body: `${a.name} shortlisted.` });
                                }}
                              />
                            )}
                            {a.status === "shortlisted" && (
                              <>
                                <Button
                                  label="Remove shortlist"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => demo.setApplicantStatus(v.id, a.id, "applied")}
                                />
                                <Button
                                  label="Mark as hired"
                                  size="sm"
                                  variant="primary"
                                  onClick={() => setPendingHire({ vacancy: v, applicant: a })}
                                />
                              </>
                            )}
                            {a.status === "hired" && (
                              <span className="text-[12.5px] font-medium text-emerald-600 dark:text-emerald-400">
                                Invoiced once · {taka(
                                  state.invoices.find(
                                    (inv) => inv.vacancyId === v.id && inv.applicantId === a.id,
                                  )?.amount ?? activeFee,
                                )}
                              </span>
                            )}
                          </HStack>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </VStack>

        <div className="rounded-2xl border border-border/80 bg-black/[0.015] p-4 dark:bg-white/[0.02]">
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
              <HStack gap={2} vAlign="center">
                <Receipt className="size-4 text-accent" aria-hidden />
                <span className="text-[15px] font-semibold text-primary">
                  Demo invoices
                </span>
              </HStack>
              <Meta>One invoice per confirmed hire · duplicates blocked</Meta>
            </HStack>
            {state.invoices.length === 0 ? (
              <Text type="supporting" color="secondary">
                No demo invoices yet. Shortlist an applicant and confirm a hire to generate a {taka(activeFee)} demo invoice.
              </Text>
            ) : (
              <div className="flex flex-col gap-2">
                {state.invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
                  >
                    <VStack gap={0}>
                      <span className="text-[13.5px] font-semibold text-primary">
                        {inv.id} · {inv.applicantName}
                      </span>
                      <Meta>
                        {inv.vacancyTitle} · {inv.company} · {formatRelativeTime(inv.createdAt)}
                      </Meta>
                    </VStack>
                    <HStack gap={2} vAlign="center">
                      <span className="text-[14px] font-semibold tabular-nums text-primary">
                        {taka(inv.amount)}
                      </span>
                      <Badge label="Demo invoice" variant="green" />
                    </HStack>
                  </div>
                ))}
              </div>
            )}
          </VStack>
        </div>
      </VStack>

      <DemoConfirmDialog
        isOpen={pendingHire !== null}
        onOpenChange={(o) => !o && setPendingHire(null)}
        title="Confirm hire"
        subtitle={
          pendingHire
            ? `${pendingHire.applicant.name} · ${pendingHire.vacancy.title}`
            : undefined
        }
        confirmLabel="Confirm hire"
        onConfirm={() => {
          if (!pendingHire) return;
          const res = demo.confirmHire(
            pendingHire.vacancy.id,
            pendingHire.applicant.id,
            activeFee,
          );
          if (res.ok) {
            showToast({
              body: `Confirmed hire for ${pendingHire.applicant.name}. Demo invoice ${res.invoice.id} created for ${taka(res.invoice.amount)}.`,
            });
          } else if (res.duplicate) {
            showToast({ body: "This hire is already confirmed and invoiced." });
          }
          setPendingHire(null);
        }}
      >
        {pendingHire && (
          <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
            <VStack gap={1.5}>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-secondary">Candidate</span>
                <span className="font-medium text-primary">{pendingHire.applicant.name}</span>
              </div>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-secondary">Role</span>
                <span className="font-medium text-primary">{pendingHire.vacancy.title}</span>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
                <span className="font-medium text-primary">Confirmed hire fee</span>
                <span className="font-semibold tabular-nums text-primary">{taka(activeFee)}</span>
              </div>
            </VStack>
          </div>
        )}
      </DemoConfirmDialog>

      <PostLocalJobDialog
        isOpen={postOpen}
        onOpenChange={setPostOpen}
        onCreate={(payload) => {
          const created = demo.postLocalVacancy(payload);
          setExpandedVacancyId(created.id);
          showToast({ body: `"${created.title}" added locally.` });
        }}
      />
    </Card>
  );
}

function PostLocalJobDialog({
  isOpen,
  onOpenChange,
  onCreate,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onCreate: (input: {
    title: string;
    company: string;
    type: JobType;
    location: string;
    salary: string;
    description: string;
    skills: string[];
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [type, setType] = useState<JobType>("Part-time");
  const [location, setLocation] = useState("Dhaka (Hybrid)");
  const [salary, setSalary] = useState("৳15,000 / mo");
  const [skills, setSkills] = useState("React, TypeScript");
  const [description, setDescription] = useState("");
  const [err, setErr] = useState("");

  return (
    <PostDialog
      isOpen={isOpen}
      onOpenChange={(o) => {
        if (!o) setErr("");
        onOpenChange(o);
      }}
      title="Post a job (local demo)"
      subtitle="Free to post · Added locally to your recruiter demo and Job Board."
      submitLabel="Post role"
      onSubmit={() => {
        if (!title.trim() || !company.trim()) {
          setErr("Enter both a role title and company name.");
          return false;
        }
        onCreate({
          title,
          company,
          type,
          location: location.trim() || "Dhaka",
          salary: salary.trim() || "Negotiable",
          description:
            description.trim() ||
            "Open to verified university students. Flexible around exam schedules.",
          skills: skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
        setTitle("");
        setCompany("");
        setDescription("");
        setErr("");
        return true;
      }}
    >
      <TextInput
        label="Role title"
        placeholder="e.g. Junior Backend Developer"
        value={title}
        onChange={(v) => {
          setTitle(v);
          setErr("");
        }}
        status={errorOf(err && !title.trim() ? err : undefined)}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label="Company or lab"
          placeholder="e.g. BanglaStack"
          value={company}
          onChange={(v) => {
            setCompany(v);
            setErr("");
          }}
          status={errorOf(err && title.trim() && !company.trim() ? err : undefined)}
        />
        <Selector
          label="Type"
          options={JOB_TYPE_OPTIONS}
          value={type}
          onChange={(v) => setType((v as JobType) ?? "Part-time")}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput label="Location" value={location} onChange={setLocation} />
        <TextInput label="Compensation" value={salary} onChange={setSalary} />
      </div>
      <TextInput label="Skills (comma-separated)" value={skills} onChange={setSkills} />
      <TextArea
        label="Summary"
        rows={3}
        placeholder="Hours, key tasks and what students will learn…"
        value={description}
        onChange={setDescription}
      />
    </PostDialog>
  );
}

/* ---------------- 2. Promotions Panel ---------------- */

function PromotionsPanel({
  demo,
  profile,
  promoTab,
  onTabChange,
  selectedBoostKey,
  onSelectBoostKey,
}: {
  demo: ReturnType<typeof useMonetizationDemo>;
  profile: ReturnType<typeof useProfile>;
  promoTab: PromoTab;
  onTabChange: (tab: PromoTab) => void;
  selectedBoostKey: string;
  onSelectBoostKey: (key: string) => void;
}) {
  const router = useRouter();
  const showToast = useToast();
  const { state } = demo;

  // Read owned listings in demo or live mode, plus 1 seeded example per section
  const [marketMine] = useStored<Product[]>("market-mine", []);
  const [accomMine] = useStored<{ offers: Listing[] }>("accommodation-mine", { offers: [] });
  const [jobsPosted] = useStored<JobListing[]>("jobs-posted", []);

  const apiMarket = useItemKind<Product>("marketplace");
  const apiListings = useItemKind<Listing>("listings");
  const apiJobs = useItemKind<JobListing>("jobs");

  const candidates = useMemo<OwnedBoostCandidate[]>(() => {
    const out: OwnedBoostCandidate[] = [];
    const seen = new Set<string>();
    const push = (item: OwnedBoostCandidate) => {
      if (seen.has(item.key)) return;
      seen.add(item.key);
      out.push(item);
    };

    const userMarket = isDemo
      ? marketMine
      : (apiMarket.rows ?? []).filter((r) => r._mine);
    for (const p of userMarket) {
      push({
        key: `marketplace:${p.id}`,
        section: "marketplace",
        sectionLabel: "Marketplace",
        itemId: p.id,
        title: p.title,
        subtitle: `${p.category} · ${taka(p.price)}`,
        href: "/marketplace",
      });
    }
    if (!state.removedSeeds.includes(SEED_MARKET_ID)) {
      const seedM = makeSeedProduct(profile.name, profile.username, profile.university);
      push({
        key: `marketplace:${seedM.id}`,
        section: "marketplace",
        sectionLabel: "Marketplace",
        itemId: seedM.id,
        title: seedM.title,
        subtitle: `${seedM.category} · ${taka(seedM.price)} · Sample listing`,
        href: "/marketplace",
      });
    }

    const userAccom = isDemo
      ? accomMine.offers
      : (apiListings.rows ?? []).filter((r) => r._mine);
    for (const l of userAccom) {
      push({
        key: `accommodation:${l.id}`,
        section: "accommodation",
        sectionLabel: "Accommodation",
        itemId: l.id,
        title: l.title,
        subtitle: `${l.type} · ${l.area} · ${taka(l.rent)}/mo`,
        href: "/accommodation",
      });
    }
    if (!state.removedSeeds.includes(SEED_ACCOM_ID)) {
      const seedA = makeSeedAccommodation(profile.name, profile.username, profile.university);
      push({
        key: `accommodation:${seedA.id}`,
        section: "accommodation",
        sectionLabel: "Accommodation",
        itemId: seedA.id,
        title: seedA.title,
        subtitle: `${seedA.type} · ${seedA.area} · ${taka(seedA.rent)}/mo · Sample listing`,
        href: "/accommodation",
      });
    }

    const userJobs = isDemo
      ? jobsPosted
      : (apiJobs.rows ?? []).filter((r) => r._mine);
    for (const j of userJobs) {
      push({
        key: `jobs:${j.id}`,
        section: "jobs",
        sectionLabel: "Job Board",
        itemId: j.id,
        title: j.title,
        subtitle: `${j.company} · ${j.type}`,
        href: "/jobs",
      });
    }
    for (const v of state.vacancies.filter((x) => !x.isSeed)) {
      push({
        key: `jobs:${v.id}`,
        section: "jobs",
        sectionLabel: "Job Board",
        itemId: v.id,
        title: v.title,
        subtitle: `${v.company} · ${v.type}`,
        href: "/jobs",
      });
    }
    if (!state.removedSeeds.includes(SEED_JOB_ID)) {
      const seedJ = makeSeedJob(profile.university);
      push({
        key: `jobs:${seedJ.id}`,
        section: "jobs",
        sectionLabel: "Job Board",
        itemId: seedJ.id,
        title: seedJ.title,
        subtitle: `${seedJ.company} · ${seedJ.type} · Sample listing`,
        href: "/jobs",
      });
    }

    return out;
  }, [
    marketMine,
    accomMine.offers,
    jobsPosted,
    apiMarket.rows,
    apiListings.rows,
    apiJobs.rows,
    state.removedSeeds,
    state.vacancies,
    profile.name,
    profile.username,
    profile.university,
  ]);

  const activeCandidate =
    candidates.find((c) => c.key === selectedBoostKey) ?? candidates[0] ?? null;

  const [boostPriceDraft, setBoostPriceDraft] = useState<string | null>(null);
  const boostPriceText = boostPriceDraft ?? String(state.boostPrice);
  const parsedBoostPrice = Number(boostPriceText);
  const activeBoostPrice =
    Number.isFinite(parsedBoostPrice) && parsedBoostPrice > 0
      ? Math.round(parsedBoostPrice)
      : state.boostPrice;

  const [confirmBoostOpen, setConfirmBoostOpen] = useState(false);

  // Campus ad form state
  const [adCategory, setAdCategory] = useState<"Nearby café" | "Campus workshop">("Nearby café");
  const [adSponsor, setAdSponsor] = useState("Chayer Adda Café & Study Lounge");
  const [adHeadline, setAdHeadline] = useState(
    "Quiet study tables, fast Wi-Fi & 15% student discount with your campus ID",
  );
  const [adDetails, setAdDetails] = useState(
    "2 min from campus gate. Filter coffee, snacks and power outlets at every booth.",
  );
  const [adCampus, setAdCampus] = useState(profile.university || "BUET");
  const [adCta, setAdCta] = useState("View campus offer");
  const [adPriceDraft, setAdPriceDraft] = useState<string | null>(null);
  const [confirmAdOpen, setConfirmAdOpen] = useState(false);

  const adPriceText = adPriceDraft ?? String(state.adPrice);
  const parsedAdPrice = Number(adPriceText);
  const activeAdPrice =
    Number.isFinite(parsedAdPrice) && parsedAdPrice > 0
      ? Math.round(parsedAdPrice)
      : state.adPrice;

  const activeBoostRecord = activeCandidate ? state.boosts[activeCandidate.key] : undefined;

  const selectorSections = useMemo(() => {
    const groups: { section: BoostSection; label: string }[] = [
      { section: "marketplace", label: "Marketplace" },
      { section: "accommodation", label: "Accommodation" },
      { section: "jobs", label: "Job Board" },
    ];
    return groups
      .map((g) => ({
        type: "section" as const,
        title: g.label,
        options: candidates
          .filter((c) => c.section === g.section)
          .map((c) => ({
            value: c.key,
            label: state.boosts[c.key] ? `${c.title} (Promoted)` : c.title,
          })),
      }))
      .filter((g) => g.options.length > 0);
  }, [candidates, state.boosts]);

  const campusSelectorOptions = useMemo(() => {
    const set = new Set(CAMPUS_OPTIONS);
    if (profile.university) set.add(profile.university);
    return Array.from(set).map((c) => ({ value: c, label: c }));
  }, [profile.university]);

  return (
    <Card padding={6} width="100%">
      <VStack gap={5}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <h2 className="text-[20px] font-semibold text-primary">
              Promotions
            </h2>
            <Badge label="Optional visibility" variant="purple" />
          </HStack>
          <Text type="supporting" color="secondary">
            Boost an owned listing near the top of matching results, or preview a campus-context Sponsored card for Feed.
          </Text>
        </VStack>

        <TabList
          value={promoTab}
          onChange={(v) => onTabChange(v as PromoTab)}
          hasDivider
        >
          <Tab
            value="boost"
            label="Boost a listing"
            icon={<Sparkles className="size-4" />}
            endContent={
              Object.keys(state.boosts).length > 0 ? (
                <Badge label={String(Object.keys(state.boosts).length)} variant="purple" />
              ) : undefined
            }
          />
          <Tab
            value="ad"
            label="Campus ad"
            icon={<Megaphone className="size-4" />}
            endContent={
              state.campaigns.length > 0 ? (
                <Badge label={String(state.campaigns.length)} variant="warning" />
              ) : undefined
            }
          />
        </TabList>

        {promoTab === "boost" ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <VStack gap={4}>
              <Selector
                label="Choose an owned listing"
                options={selectorSections}
                value={activeCandidate?.key}
                onChange={(v) => v && onSelectBoostKey(v)}
                width="100%"
              />
              <div className="w-48">
                <TextInput
                  label="3-day boost demo price (৳)"
                  value={boostPriceText}
                  onChange={(v) => {
                    const digits = v.replace(/[^\d]/g, "");
                    const n = Number(digits);
                    if (Number.isFinite(n) && n > 0) {
                      demo.setBoostPrice(n);
                      setBoostPriceDraft(null);
                    } else {
                      setBoostPriceDraft(digits);
                    }
                  }}
                  onBlur={() => setBoostPriceDraft(null)}
                  width="100%"
                />
              </div>

              {activeCandidate && (
                <HStack gap={2} wrap="wrap" vAlign="center">
                  {activeBoostRecord ? (
                    <>
                      <Button
                        label={`Open ${activeCandidate.sectionLabel}`}
                        variant="primary"
                        onClick={() => router.push(activeCandidate.href)}
                      />
                      <Button
                        label="Remove boost"
                        variant="ghost"
                        onClick={() => {
                          demo.removeBoost(activeCandidate.section, activeCandidate.itemId);
                          showToast({ body: `Removed boost from "${activeCandidate.title}".` });
                        }}
                      />
                    </>
                  ) : (
                    <Button
                      label={`Boost for ${taka(activeBoostPrice)}`}
                      variant="primary"
                      icon={<Sparkles className="size-4" />}
                      onClick={() => setConfirmBoostOpen(true)}
                    />
                  )}
                </HStack>
              )}
            </VStack>

            <div className="rounded-2xl border border-border bg-black/[0.015] p-4 dark:bg-white/[0.02]">
              <VStack gap={3}>
                <HStack hAlign="between" vAlign="center">
                  <span className="text-[13px] font-semibold uppercase tracking-wide text-secondary">
                    3-day boost preview
                  </span>
                  <PromotedBadge />
                </HStack>
                {activeCandidate ? (
                  <div className="glass-card rounded-2xl border border-border p-4">
                    <VStack gap={2}>
                      <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
                        <Badge label={activeCandidate.sectionLabel} variant="blue" />
                        <PromotedBadge />
                      </HStack>
                      <span className="text-[16px] font-semibold text-primary">
                        {activeCandidate.title}
                      </span>
                      <Text type="supporting" color="secondary">
                        {activeCandidate.subtitle}
                      </Text>
                      <Meta>
                        Shown once near the top of matching {activeCandidate.sectionLabel} results · 3 days · {taka(activeBoostPrice)}
                      </Meta>
                    </VStack>
                  </div>
                ) : (
                  <Text type="supporting" color="secondary">
                    All sample listings were removed. Click Reset demo to restore sample listings, or post a new listing.
                  </Text>
                )}
              </VStack>
            </div>
          </div>
        ) : (
          <VStack gap={5}>
            <div className="grid gap-5 lg:grid-cols-2">
              <VStack gap={3}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Selector
                    label="Business type"
                    options={[
                      { value: "Nearby café", label: "Nearby café" },
                      { value: "Campus workshop", label: "Campus workshop" },
                    ]}
                    value={adCategory}
                    onChange={(v) => setAdCategory((v as typeof adCategory) ?? "Nearby café")}
                  />
                  <Selector
                    label="Campus context"
                    options={campusSelectorOptions}
                    value={adCampus}
                    onChange={(v) => setAdCampus(v ?? "All campuses")}
                  />
                </div>
                <TextInput
                  label="Business or workshop name"
                  value={adSponsor}
                  onChange={setAdSponsor}
                  width="100%"
                />
                <TextInput
                  label="Headline"
                  value={adHeadline}
                  onChange={setAdHeadline}
                  width="100%"
                />
                <TextArea
                  label="Offer details"
                  rows={2}
                  value={adDetails}
                  onChange={setAdDetails}
                  width="100%"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextInput
                    label="Button label"
                    value={adCta}
                    onChange={setAdCta}
                    width="100%"
                  />
                  <TextInput
                    label="1,000-impression package (৳)"
                    value={adPriceText}
                    onChange={(v) => {
                      const digits = v.replace(/[^\d]/g, "");
                      const n = Number(digits);
                      if (Number.isFinite(n) && n > 0) {
                        demo.setAdPrice(n);
                        setAdPriceDraft(null);
                      } else {
                        setAdPriceDraft(digits);
                      }
                    }}
                    onBlur={() => setAdPriceDraft(null)}
                    width="100%"
                  />
                </div>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Button
                    label={`Confirm campus ad · ${taka(activeAdPrice)}`}
                    variant="primary"
                    icon={<Megaphone className="size-4" />}
                    isDisabled={!adSponsor.trim() || !adHeadline.trim()}
                    onClick={() => setConfirmAdOpen(true)}
                  />
                  <Meta>Campus context only · Placed after the 2nd Feed post</Meta>
                </HStack>
              </VStack>

              <VStack gap={2}>
                <span className="text-[13px] font-semibold uppercase tracking-wide text-secondary">
                  Live Sponsored card preview
                </span>
                <SponsoredAdCard
                  preview
                  ad={{
                    sponsor: adSponsor,
                    category: adCategory,
                    headline: adHeadline,
                    details: adDetails,
                    campus: adCampus,
                    ctaLabel: adCta,
                    packageLabel: "1,000 impressions",
                  }}
                  onAction={() =>
                    showToast({ body: `Preview CTA: "${adCta || "View campus offer"}"` })
                  }
                />
              </VStack>
            </div>

            {state.campaigns.length > 0 && (
              <div className="rounded-2xl border border-border/80 bg-black/[0.015] p-4 dark:bg-white/[0.02]">
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                    <span className="text-[15px] font-semibold text-primary">
                      Campus ad campaigns
                    </span>
                    <Button
                      label="Open Feed"
                      size="sm"
                      variant="ghost"
                      onClick={() => router.push("/feed")}
                    />
                  </HStack>
                  <div className="flex flex-col gap-2">
                    {state.campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
                      >
                        <VStack gap={0.5}>
                          <HStack gap={2} vAlign="center" wrap="wrap">
                            <span className="text-[14px] font-semibold text-primary">
                              {c.sponsor}
                            </span>
                            <Badge
                              label={c.status === "active" ? "Active" : "Paused"}
                              variant={c.status === "active" ? "green" : "neutral"}
                            />
                            <Badge label={c.campus} variant="blue" />
                          </HStack>
                          <Meta>
                            {c.views.toLocaleString("en-IN")} views · {c.clicks} clicks · {c.packageLabel} · {taka(c.price)}
                          </Meta>
                        </VStack>
                        <Button
                          label={c.status === "active" ? "Pause" : "Resume"}
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            demo.toggleCampaignStatus(c.id);
                            showToast({
                              body:
                                c.status === "active"
                                  ? `"${c.sponsor}" paused.`
                                  : `"${c.sponsor}" resumed in Feed.`,
                            });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </VStack>
              </div>
            )}
          </VStack>
        )}
      </VStack>

      <DemoConfirmDialog
        isOpen={confirmBoostOpen}
        onOpenChange={setConfirmBoostOpen}
        title="Confirm 3-day boost"
        subtitle={activeCandidate?.title}
        confirmLabel={`Confirm boost · ${taka(activeBoostPrice)}`}
        onConfirm={() => {
          if (!activeCandidate) return;
          demo.confirmBoost({
            section: activeCandidate.section,
            itemId: activeCandidate.itemId,
            title: activeCandidate.title,
            subtitle: activeCandidate.subtitle,
            price: activeBoostPrice,
            days: 3,
          });
          showToast({
            body: `"${activeCandidate.title}" is now promoted near the top of ${activeCandidate.sectionLabel}.`,
          });
        }}
      >
        {activeCandidate && (
          <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
            <VStack gap={1.5}>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-secondary">Listing</span>
                <span className="font-medium text-primary">{activeCandidate.title}</span>
              </div>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-secondary">Section</span>
                <span className="font-medium text-primary">{activeCandidate.sectionLabel}</span>
              </div>
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="text-secondary">Duration</span>
                <span className="font-medium text-primary">3 days · Respects filters</span>
              </div>
              <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
                <span className="font-medium text-primary">Demo boost price</span>
                <span className="font-semibold tabular-nums text-primary">{taka(activeBoostPrice)}</span>
              </div>
            </VStack>
          </div>
        )}
      </DemoConfirmDialog>

      <DemoConfirmDialog
        isOpen={confirmAdOpen}
        onOpenChange={setConfirmAdOpen}
        title="Confirm campus ad"
        subtitle={adSponsor}
        confirmLabel={`Confirm ad · ${taka(activeAdPrice)}`}
        onConfirm={() => {
          demo.confirmCampaign({
            sponsor: adSponsor,
            category: adCategory,
            headline: adHeadline,
            details: adDetails,
            campus: adCampus,
            ctaLabel: adCta,
            packageLabel: "1,000 impressions",
            price: activeAdPrice,
          });
          showToast({
            body: `Campus ad for "${adSponsor}" is live for ${adCampus} in Feed.`,
          });
        }}
      >
        <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
          <VStack gap={1.5}>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Sponsor</span>
              <span className="font-medium text-primary">{adSponsor}</span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Targeting</span>
              <span className="font-medium text-primary">Campus context only ({adCampus})</span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Package</span>
              <span className="font-medium text-primary">1,000 impressions</span>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
              <span className="font-medium text-primary">Demo ad total</span>
              <span className="font-semibold tabular-nums text-primary">{taka(activeAdPrice)}</span>
            </div>
          </VStack>
        </div>
      </DemoConfirmDialog>
    </Card>
  );
}

/* ---------------- 3. Community Support Panel ---------------- */

function SupportPanel({ demo }: { demo: ReturnType<typeof useMonetizationDemo> }) {
  const router = useRouter();
  const showToast = useToast();
  const { support } = demo.state;

  const [frequency, setFrequency] = useState<SupportFrequency>(support.frequency || "once");
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(
    SUPPORT_PRESETS.includes(support.amount as 100 | 250 | 500) ? support.amount : "custom",
  );
  const [customAmount, setCustomAmount] = useState(
    SUPPORT_PRESETS.includes(support.amount as 100 | 250 | 500) ? "" : String(support.amount),
  );
  const [badgeOverride, setBadgeOverride] = useState<boolean | null>(null);
  const showBadge = badgeOverride ?? support.showBadge;
  const [err, setErr] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const resolvedAmount =
    selectedPreset === "custom" ? Number(customAmount) : selectedPreset;
  const isValidAmount = Number.isFinite(resolvedAmount) && Math.round(resolvedAmount) >= 1;

  return (
    <Card padding={6} width="100%">
      <VStack gap={5}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center" wrap="wrap">
            <h2 className="text-[20px] font-semibold text-primary">
              Support UniVerse
            </h2>
            <Badge label="100% optional" variant="neutral" />
          </HStack>
          <Text type="supporting" color="secondary">
            Help cover campus server hosting and free study tools. Every feature remains free whether you contribute or not.
          </Text>
        </VStack>

        {support.contributed && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4">
            <VStack gap={3}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <VStack gap={1}>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                    <span className="text-[15px] font-semibold text-primary">
                      Thank you for supporting UniVerse BD
                    </span>
                    {support.showBadge && <SupporterBadge compact />}
                  </HStack>
                  <Text type="supporting" color="secondary">
                    {support.activeMonthly
                      ? "Monthly community support is active. Your contribution amount always stays private."
                      : "Your contribution is recorded. Contribution amounts always stay private."}
                  </Text>
                </VStack>
                <HStack gap={2} wrap="wrap">
                  {support.activeMonthly && (
                    <Button
                      label="Stop monthly support"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        demo.stopMonthlySupport();
                        showToast({ body: "Monthly support stopped." });
                      }}
                    />
                  )}
                  <Button
                    label="Open Profile Preview"
                    size="sm"
                    variant="ghost"
                    onClick={() => router.push("/settings")}
                  />
                </HStack>
              </div>
              <CheckboxInput
                label="Show Supporter badge in Settings → Profile → Preview"
                description="Opt-in and distinct from student verification. Amounts are never displayed."
                value={support.showBadge}
                onChange={(checked) => {
                  setBadgeOverride(null);
                  demo.setSupporterBadgeVisible(checked);
                }}
              />
            </VStack>
          </div>
        )}

        <VStack gap={4}>
          <div>
            <SegmentedControl
              label="Contribution frequency"
              value={frequency}
              onChange={(v) => setFrequency(v as SupportFrequency)}
            >
              <SegmentedControlItem value="once" label="Once" />
              <SegmentedControlItem value="monthly" label="Monthly" />
            </SegmentedControl>
          </div>

          <VStack gap={2}>
            <span className="text-[13px] font-medium text-primary">
              Choose an amount
            </span>
            <div className="flex flex-wrap gap-2">
              {SUPPORT_PRESETS.map((amt) => {
                const active = selectedPreset === amt;
                return (
                  <Button
                    key={amt}
                    label={taka(amt)}
                    size="sm"
                    variant={active ? "primary" : "secondary"}
                    onClick={() => {
                      setSelectedPreset(amt);
                      setErr("");
                    }}
                  />
                );
              })}
              <Button
                label="Custom amount"
                size="sm"
                variant={selectedPreset === "custom" ? "primary" : "secondary"}
                onClick={() => {
                  setSelectedPreset("custom");
                  setErr("");
                }}
              />
            </div>

            {selectedPreset === "custom" && (
              <div className="max-w-xs pt-1">
                <TextInput
                  label="Custom amount (৳)"
                  placeholder="Enter a positive amount, e.g. 150"
                  value={customAmount}
                  onChange={(v) => {
                    setCustomAmount(v.replace(/[^\d.]/g, ""));
                    setErr("");
                  }}
                  status={errorOf(err)}
                  width="100%"
                />
              </div>
            )}
          </VStack>

          <CheckboxInput
            label="Show Supporter badge"
            description="Opt-in badge in Settings → Profile → Preview. Kept visually separate from Verified and never shows your amount."
            value={showBadge}
            onChange={setBadgeOverride}
          />

          <HStack gap={3} vAlign="center" wrap="wrap">
            <Button
              label={
                isValidAmount
                  ? `Contribute ${taka(Math.round(resolvedAmount))} ${frequency === "monthly" ? "/ month" : "once"}`
                  : "Contribute"
              }
              variant="primary"
              icon={<Heart className="size-4" />}
              onClick={() => {
                if (!isValidAmount) {
                  setErr("Enter a positive amount greater than ৳0.");
                  return;
                }
                setErr("");
                setConfirmOpen(true);
              }}
            />
            <Meta>Amounts remain private</Meta>
          </HStack>
        </VStack>
      </VStack>

      <DemoConfirmDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm community support"
        subtitle={frequency === "monthly" ? "Monthly support" : "One-time support"}
        confirmLabel="Confirm support"
        onConfirm={() => {
          if (!isValidAmount) return;
          demo.confirmSupport({
            frequency,
            amount: resolvedAmount,
            showBadge,
          });
          setBadgeOverride(null);
          showToast({
            body: `Thank you! ${frequency === "monthly" ? "Monthly" : "One-time"} demo support recorded.`,
          });
        }}
      >
        <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
          <VStack gap={1.5}>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Frequency</span>
              <span className="font-medium text-primary">
                {frequency === "monthly" ? "Monthly" : "Once"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Supporter badge</span>
              <span className="font-medium text-primary">
                {showBadge ? "Shown on profile preview (amount private)" : "Hidden (private)"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
              <span className="font-medium text-primary">Demo amount</span>
              <span className="font-semibold tabular-nums text-primary">
                {isValidAmount ? taka(Math.round(resolvedAmount)) : "—"}
                {frequency === "monthly" ? " / month" : ""}
              </span>
            </div>
          </VStack>
        </div>
      </DemoConfirmDialog>
    </Card>
  );
}
