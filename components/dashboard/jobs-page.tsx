"use client";

// Job Board: employers post full-time, part-time, and remote roles; verified students browse and apply.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { CompanyLogo } from "@/components/dashboard/company-logo";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
  Meta,
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  formatRelativeTime,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import {
  BoostAnalyticsDialog,
  BoostListingDialog,
  PROMOTED_CARD_CLASS,
  PromotedBadge,
  type BoostTarget,
} from "@/components/dashboard/monetization-ui";
import {
  SEED_JOB_ID,
  makeSeedJob,
  sortWithBoost,
  useMonetizationDemo,
  type DemoBoost,
} from "@/components/dashboard/monetization-store";
import { usePortalStore } from "@/components/portals/portal-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import { INITIAL_JOBS, JOB_TYPES, type JobListing, type JobType } from "@/lib/data/platform-data";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";

type Application = {
  note: string;
  link: string;
  appliedAt: string;
};

const TYPE_BADGE: Record<JobType, "blue" | "purple" | "green"> = {
  "Full-time": "blue",
  "Part-time": "purple",
  Remote: "green",
};

const cleanCompany = (name: string) => name.replace(/\s*\(sample\)\s*/gi, " ").trim();

export function JobsPage() {
  const router = useRouter();
  const profile = useProfile();
  const showToast = useToast();
  const demo = useMonetizationDemo();
  const portal = usePortalStore();
  const [tab, setTab] = useState<"browse" | "applied" | "mine">("browse");
  const [type, setType] = useState<(typeof JOB_TYPES)[number]>("All");
  const [q, setQ] = useState("");
  const [postedJobs, setPostedJobs] = useStored<JobListing[]>("jobs-posted", []);
  const [applied, setApplied] = useStored<Record<string, Application>>(
    "jobs-applied",
    {},
  );
  const apiJobs = useItemKind<JobListing>("jobs");
  const [applyingTo, setApplyingTo] = useState<JobListing | null>(null);
  const [viewing, setViewing] = useState<JobListing | null>(null);
  const [boostTarget, setBoostTarget] = useState<BoostTarget | null>(null);
  const [analyticsBoost, setAnalyticsBoost] = useState<DemoBoost | null>(null);

  const seedOwnedJob = !demo.state.removedSeeds.includes(SEED_JOB_ID)
    ? [makeSeedJob(profile.university)]
    : [];
  const localEmployerJobs: (JobListing & { _createdAt?: string })[] = demo.state.vacancies
    .filter((v) => !v.isSeed)
    .map((v) => ({
      id: v.id,
      title: v.title,
      company: v.company,
      type: v.type,
      location: v.location,
      salary: v.salary,
      skills: v.skills,
      posted: v.posted,
      description: v.description,
      _createdAt: v.createdAt,
    }));

  const portalJobs: (JobListing & { _createdAt?: string })[] = portal.state.jobs
    .filter((j) => j.status === "Active")
    .map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      type: j.type,
      location: j.location,
      salary: j.salary,
      skills: j.skills,
      posted: formatRelativeTime(j.createdAt),
      description: j.description,
      _createdAt: j.createdAt,
    }));

  const baseJobs: (JobListing & { _createdAt?: string })[] = isDemo
    ? [...postedJobs, ...localEmployerJobs, ...portalJobs, ...seedOwnedJob, ...INITIAL_JOBS]
    : [...localEmployerJobs, ...portalJobs, ...seedOwnedJob, ...(apiJobs.rows ?? [])];
  const allJobs = baseJobs;
  const loading = !isDemo && apiJobs.rows === null;
  const localVacancyIds = new Set(localEmployerJobs.map((j) => j.id));
  const myIds = new Set([
    ...(isDemo
      ? postedJobs.map((j) => j.id)
      : (apiJobs.rows ?? []).filter((j) => j._mine).map((j) => j.id)),
    ...seedOwnedJob.map((j) => j.id),
    ...localEmployerJobs.map((j) => j.id),
  ]);
  const isApplied = (id: string) =>
    isDemo
      ? Boolean(applied[id])
      : Boolean(
          applied[id] ||
            apiJobs.rows?.find((j) => j.id === id)?._responded.includes("apply"),
        );
  const appliedCount = allJobs.filter((j) => isApplied(j.id)).length;

  const filtered = sortWithBoost(
    allJobs.filter((j) => {
      if (tab === "applied" && !isApplied(j.id)) return false;
      if (tab === "mine" && !myIds.has(j.id)) return false;
      if (type !== "All" && j.type !== type) return false;
      if (
        q.trim() &&
        !`${j.title} ${j.company} ${j.location} ${j.description} ${j.skills.join(" ")}`
          .toLowerCase()
          .includes(q.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    }),
    (id) => demo.isBoosted("jobs", id),
  );

  const pages = usePaged(filtered, 6, `${tab}|${type}|${q}`);

  const seenViewsRef = useRef<Set<string>>(new Set());
  const visibleBoostKey =
    tab === "browse"
      ? pages.page
          .map((j) => j.id)
          .filter((id) => demo.isBoosted("jobs", id))
          .join(",")
      : "";
  useEffect(() => {
    if (!visibleBoostKey) return;
    const ids = visibleBoostKey.split(",").filter((id) => !seenViewsRef.current.has(id));
    if (!ids.length) return;
    ids.forEach((id) => seenViewsRef.current.add(id));
    demo.recordBoostViews("jobs", ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleBoostKey]);

  const withdraw = (job: JobListing) => {
    setApplied((prev) => {
      const next = { ...prev };
      delete next[job.id];
      return next;
    });
    if (!isDemo) void apiJobs.unrespond(job.id, "apply");
    showToast({ body: `Withdrew application for ${job.title}.` });
  };

  return (
    <FeaturePage
      id="jobs"
      title="Job Board"
      description="Full-time, part-time, and remote roles for verified university students."
      action={
        <Button
          label="For employers"
          variant="secondary"
          icon={<Building2 className="size-4" />}
          onClick={() => router.push("/recruit")}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as "browse" | "applied" | "mine")}
          hasDivider
        >
          <Tab
            value="browse"
            label="Browse jobs"
            icon={<Briefcase className="size-4" />}
            endContent={<Badge label={String(allJobs.length)} />}
          />
          <Tab
            value="applied"
            label="My applications"
            icon={<CheckCircle2 className="size-4" />}
            endContent={<Badge label={String(appliedCount)} />}
          />
          <Tab
            value="mine"
            label="My listings"
            icon={<User className="size-4" />}
            endContent={<Badge label={String(allJobs.filter((j) => myIds.has(j.id)).length)} />}
          />
        </TabList>

        <SearchBox
          label="Search jobs"
          placeholder="Search by role, company, skill, or location…"
          value={q}
          onChange={setQ}
        />

        <Chips options={JOB_TYPES} value={type} onChange={setType} />

        {loading ? (
          <PageLoader variant="grid" label="Loading job board…" />
        ) : filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((job) => {
                const app =
                  applied[job.id] ??
                  (!isDemo && isApplied(job.id)
                    ? { note: "", link: "", appliedAt: "Submitted" }
                    : undefined);
                return (
                  <Card
                    key={job.id}
                    padding={5}
                    width="100%"
                    height="100%"
                    className={demo.isBoosted("jobs", job.id) ? PROMOTED_CARD_CLASS : undefined}
                  >
                    <div className="flex h-full flex-col justify-between gap-3">
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={3} vAlign="center">
                          <CompanyLogo name={cleanCompany(job.company)} size="md" />
                          <VStack gap={0}>
                            <span className="text-[17px] font-semibold leading-snug text-primary">
                              {job.title}
                            </span>
                            <span className="flex items-center gap-1 text-[13px] text-secondary">
                              <Building2 className="size-3.5" aria-hidden />
                              {cleanCompany(job.company)} · {formatRelativeTime(job._createdAt, job.posted)}
                            </span>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
                          {demo.isBoosted("jobs", job.id) && <PromotedBadge />}
                          <Badge
                            label={job.type}
                            variant={TYPE_BADGE[job.type]}
                          />
                        </HStack>
                      </HStack>

                      <HStack gap={3} wrap="wrap" vAlign="center">
                        <span className="flex items-center gap-1 text-[13px] text-secondary">
                          <MapPin className="size-3.5" aria-hidden />
                          {job.location}
                        </span>
                        <span className="text-[14px] font-semibold text-primary">
                          {job.salary}
                        </span>
                      </HStack>

                      <Text type="supporting" color="secondary">
                        {job.description}
                      </Text>

                      {job.skills.length > 0 && (
                        <HStack gap={1.5} wrap="wrap">
                          {job.skills.map((s) => (
                            <Badge key={s} label={s} />
                          ))}
                        </HStack>
                      )}

                      {app && (
                        <Meta>
                          Applied {app.appliedAt}
                          {app.link ? ` · ${app.link}` : ""}
                        </Meta>
                      )}
                    </VStack>

                      <HStack vAlign="center" gap={2} wrap="wrap">
                        <Button
                          label="View details"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (demo.isBoosted("jobs", job.id)) {
                              demo.recordBoostClick("jobs", job.id);
                            }
                            setViewing(job);
                          }}
                        />
                        {myIds.has(job.id) ? (
                          <>
                            {demo.getBoost("jobs", job.id) ? (
                              <Button
                                label="Analytics"
                                size="sm"
                                variant="secondary"
                                icon={<BarChart3 className="size-3.5" />}
                                onClick={() => setAnalyticsBoost(demo.getBoost("jobs", job.id))}
                              />
                            ) : (
                              <Button
                                label="Boost"
                                size="sm"
                                variant="secondary"
                                icon={<Sparkles className="size-3.5" />}
                                onClick={() =>
                                  setBoostTarget({
                                    section: "jobs",
                                    itemId: job.id,
                                    title: job.title,
                                    subtitle: `${job.company} · ${job.type}`,
                                  })
                                }
                              />
                            )}
                            <Button
                              label="Remove listing"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (job.id === SEED_JOB_ID) {
                                  demo.removeSeedListing(SEED_JOB_ID, "jobs");
                                } else if (localVacancyIds.has(job.id)) {
                                  demo.removeLocalVacancy(job.id);
                                } else if (isDemo) {
                                  setPostedJobs((list) =>
                                    list.filter((x) => x.id !== job.id),
                                  );
                                } else {
                                  void apiJobs.remove(job.id);
                                }
                              }}
                            />
                          </>
                        ) : app ? (
                          <Button
                            label="Applied · Withdraw"
                            size="sm"
                            variant="secondary"
                            onClick={() => withdraw(job)}
                          />
                        ) : (
                          <Button
                            label="Apply"
                            size="sm"
                            variant="primary"
                            onClick={() => {
                              if (demo.isBoosted("jobs", job.id)) {
                                demo.recordBoostClick("jobs", job.id);
                              }
                              setApplyingTo(job);
                            }}
                          />
                        )}
                      </HStack>
                    </div>
                  </Card>
                );
              })}
            </div>
            {pages.pager}
          </>
        ) : (
          <Empty
            title={
              tab === "applied"
                ? "No applications yet"
                : "No matching jobs found"
            }
            body={
              tab === "applied"
                ? "Jobs you apply to will appear here so you can track them."
                : "Try another job type (Full-time, Part-time, Remote) or search term."
            }
          />
        )}
      </VStack>

      <JobDetailsDialog
        job={viewing}
        onClose={() => setViewing(null)}
        // Apply is offered only for someone else's job you haven't applied to yet
        onApply={
          viewing && !myIds.has(viewing.id) && !isApplied(viewing.id)
            ? () => {
                setApplyingTo(viewing);
                setViewing(null);
              }
            : undefined
        }
      />

      <ApplyJobDialog
        job={applyingTo}
        applicant={`${profile.name} (${profile.university} · ${profile.department.replace(/\s*\(.*\)$/, "")})`}
        onClose={() => setApplyingTo(null)}
        onApply={(jobId, app) => {
          setApplied((prev) => ({ ...prev, [jobId]: app }));
          if (!isDemo) void apiJobs.respond(jobId, "apply", app);
          showToast({
            body: `Application sent to ${cleanCompany(applyingTo?.company ?? "employer")}.`,
          });
          setApplyingTo(null);
        }}
      />

      <BoostListingDialog
        target={boostTarget}
        onClose={() => setBoostTarget(null)}
        onConfirm={(days, price) => {
          if (!boostTarget) return;
          demo.confirmBoost({
            section: boostTarget.section,
            itemId: boostTarget.itemId,
            title: boostTarget.title,
            subtitle: boostTarget.subtitle,
            price,
            days,
          });
          showToast({ body: `"${boostTarget.title}" boosted for ${days} days.` });
          setBoostTarget(null);
        }}
      />

      <BoostAnalyticsDialog
        boost={analyticsBoost}
        onClose={() => setAnalyticsBoost(null)}
        onStop={(b) => {
          demo.removeBoost(b.section, b.itemId);
          showToast({ body: `Stopped boost on "${b.title}".` });
        }}
      />
    </FeaturePage>
  );
}

function ApplyJobDialog({
  job,
  applicant,
  onClose,
  onApply,
}: {
  job: JobListing | null;
  applicant: string;
  onClose: () => void;
  onApply: (jobId: string, app: Application) => void;
}) {
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [err, setErr] = useState("");

  const submit = (): boolean => {
    if (!job) return false;
    if (!note.trim()) {
      setErr("Write a short note on why you're a good fit.");
      return false;
    }
    onApply(job.id, {
      note: note.trim(),
      link: link.trim(),
      appliedAt: "Just now",
    });
    setNote("");
    setLink("");
    setErr("");
    return true;
  };

  return (
    <PostDialog
      isOpen={Boolean(job)}
      onOpenChange={(o) => {
        if (!o) {
          setErr("");
          onClose();
        }
      }}
      title={job ? `Apply to ${job.title}` : "Apply"}
      subtitle={
        job ? `${cleanCompany(job.company)} · ${job.type} · Applying as ${applicant}` : ""
      }
      submitLabel="Submit application"
      onSubmit={submit}
    >
      <TextInput
        label="Portfolio, GitHub, or CV link (optional)"
        placeholder="https://github.com/username"
        value={link}
        onChange={setLink}
      />
      <TextArea
        label="Short pitch"
        placeholder="Relevant projects, availability, or coursework…"
        rows={3}
        value={note}
        onChange={(v) => {
          setNote(v);
          setErr("");
        }}
        status={errorOf(err)}
      />
    </PostDialog>
  );
}


/** The full write-up of a job in a popup: what you would do, what they ask for, what you get, hours and how to apply */
function JobDetailsDialog({
  job,
  onClose,
  onApply,
}: {
  job: (JobListing & { _createdAt?: string }) | null;
  onClose: () => void;
  onApply?: () => void;
}) {
  const list = (title: string, items?: string[]) =>
    items?.length ? (
      <VStack gap={1.5}>
        <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-secondary">{title}</span>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[14px] leading-relaxed text-primary">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </VStack>
    ) : null;
  return (
    <Dialog isOpen={!!job} onOpenChange={(o) => !o && onClose()} width={600}>
      {job && (
        <>
          <DialogHeader title={job.title} subtitle={`${cleanCompany(job.company)} · posted ${formatRelativeTime(job._createdAt, job.posted).toLowerCase()}`} onOpenChange={onClose} />
          <div className="slim-scroll max-h-[calc(70vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pr-3">
          <VStack gap={5}>
            <HStack gap={3} vAlign="center" wrap="wrap">
              <CompanyLogo name={cleanCompany(job.company)} size="lg" />
              <Badge label={job.type} variant={TYPE_BADGE[job.type]} />
              <span className="flex items-center gap-1 text-[13px] text-secondary">
                <MapPin className="size-3.5" aria-hidden />
                {job.location}
              </span>
              <span className="text-[14px] font-semibold text-primary">{job.salary}</span>
            </HStack>
            <VStack gap={1.5}>
              <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-secondary">About the role</span>
              <Text type="body">{job.description}</Text>
            </VStack>
            {list("What you will do", job.details?.responsibilities)}
            {list("What we are looking for", job.details?.requirements)}
            {job.skills.length > 0 && (
              <VStack gap={1.5}>
                <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-secondary">Skills</span>
                <HStack gap={1.5} wrap="wrap">
                  {job.skills.map((k) => (
                    <Badge key={k} label={k} />
                  ))}
                </HStack>
              </VStack>
            )}
            {list("What you get", job.details?.benefits)}
            {job.details && (
              <VStack gap={1.5}>
                <span className="text-[13px] font-semibold uppercase tracking-[0.06em] text-secondary">Hours</span>
                <Text type="body">{job.details.hours}</Text>
                <span className="mt-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-secondary">How to apply</span>
                <Text type="body">{job.details.apply}</Text>
              </VStack>
            )}
            <HStack gap={2} hAlign="end">
              <Button label="Close" variant="secondary" onClick={onClose} />
              {onApply && <Button label="Apply" variant="primary" onClick={onApply} />}
            </HStack>
          </VStack>
          </div>
        </>
      )}
    </Dialog>
  );
}
