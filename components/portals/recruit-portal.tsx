"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  GraduationCap,
  Plus,
  Users,
} from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { departments, YEARS } from "@/components/auth/departments";
import { ListCard, ListRow, Panel } from "@/components/dashboard/admin-charts";
import { Donut, HBars } from "@/components/dashboard/admin-viz";
import { Stat, Stats } from "@/components/dashboard/admin-insights";
import { Chips, Empty, Meta, errorOf, formatRelativeTime, taka } from "@/components/dashboard/feature-ui";
import { DemoConfirmDialog } from "@/components/dashboard/monetization-ui";
import { useProfile } from "@/components/dashboard/profile-store";
import { allUniversities } from "@/components/landing/universities";
import { UniMark } from "@/components/landing/uni-mark";
import { photoOf } from "@/lib/people";
import { Wordmark } from "@/components/landing/wordmark";
import { PortalShell, type PortalNavItem } from "@/components/portals/portal-shell";
import {
  RECRUIT_DURATIONS,
  usePortalStore,
  type RecruitApplication,
  type RecruitApplicationStatus,
  type RecruitJob,
} from "@/components/portals/portal-store";
import type { JobType } from "@/lib/data/platform-data";

type RecruitTab = "overview" | "post" | "applications";
const APP_STATUS_FILTERS = ["All", "Applied", "Shortlisted"] as const;

const JOB_TYPES: { value: JobType; label: string }[] = [
  { value: "Part-time", label: "Part-time" },
  { value: "Full-time", label: "Full-time" },
  { value: "Remote", label: "Remote" },
];

const COMPANY_SIZES = [
  { value: "1–10", label: "1–10 people" },
  { value: "11–50", label: "11–50 people" },
  { value: "51–200", label: "51–200 people" },
  { value: "200+", label: "200+ people" },
];

export function RecruitPortal() {
  const router = useRouter();
  const showToast = useToast();
  const profile = useProfile();
  const portal = usePortalStore();
  const { recruiterAccount, jobs, applications } = portal.state;

  const [tab, setTab] = useState<RecruitTab>("overview");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [viewingApp, setViewingApp] = useState<RecruitApplication | null>(null);

  // Auth form states
  const [authRole, setAuthRole] = useState<"student" | "recruiter">("student");
  const [recruiterMode, setRecruiterMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState("");
  const [website, setWebsite] = useState("");
  const [contactName, setContactName] = useState("");
  const [location, setLocation] = useState("Dhaka");
  const [companySize, setCompanySize] = useState("11–50");
  const [authErr, setAuthErr] = useState("");

  // Post a job form states
  const [jobTitle, setJobTitle] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobType, setJobType] = useState<JobType>("Part-time");
  const [jobLocation, setJobLocation] = useState("Dhaka (Hybrid)");
  const [jobSalary, setJobSalary] = useState("৳18,000 / mo");
  const [jobSkills, setJobSkills] = useState("React, TypeScript");
  const [jobDesc, setJobDesc] = useState("");
  const [durationDays, setDurationDays] = useState<number>(30);
  const [targetUni, setTargetUni] = useState("All");
  const [targetDept, setTargetDept] = useState("All");
  const [targetYear, setTargetYear] = useState("All");
  const [targetSkills, setTargetSkills] = useState("");
  const [postErr, setPostErr] = useState("");
  const [confirmPostOpen, setConfirmPostOpen] = useState(false);

  // Applications filter states
  const [appJobFilter, setAppJobFilter] = useState("all");
  const [appStatusFilter, setAppStatusFilter] =
    useState<(typeof APP_STATUS_FILTERS)[number]>("All");

  const selectedDuration =
    RECRUIT_DURATIONS.find((d) => d.days === durationDays) ?? RECRUIT_DURATIONS[2];

  const uniOptions = useMemo(
    () => [
      { value: "All", label: "All universities" },
      ...allUniversities.map((u) => ({ value: u.short, label: `${u.short} — ${u.name}` })),
    ],
    [],
  );

  const deptOptions = useMemo(
    () => [
      { value: "All", label: "All departments" },
      ...departments,
    ],
    [],
  );

  const yearOptions = useMemo(
    () => [
      { value: "All", label: "All years" },
      ...YEARS.map((y) => ({ value: y, label: y })),
    ],
    [],
  );

  useEffect(() => {
    if (!recruiterAccount) router.replace("/auth/sign-in");
  }, [recruiterAccount, router]);

  if (!recruiterAccount) {
    return (
      <div className="landing-glass-shell grid min-h-svh place-items-center p-4">
        <Text type="supporting" color="secondary">Redirecting to employer sign in…</Text>
      </div>
    );
  }

  const pendingCount = applications.filter((a) => a.status === "applied").length;
  const navItems: PortalNavItem[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "post", label: "Post a job", icon: Plus },
    { id: "applications", label: "Applications", icon: Users, badge: pendingCount },
  ];

  const activeJobs = jobs.filter((j) => j.status === "Active");
  const totalViews = jobs.reduce((sum, j) => sum + j.views, 0);
  const hiredOrShortlisted = applications.filter(
    (a) => a.status === "shortlisted" || a.status === "hired",
  ).length;

  const selectedJob: RecruitJob | null = selectedJobId
    ? (jobs.find((j) => j.id === selectedJobId) ?? null)
    : null;

  const filteredApps = applications.filter((a) => {
    if (appJobFilter !== "all" && a.jobId !== appJobFilter) return false;
    if (appStatusFilter !== "All" && a.status !== appStatusFilter.toLowerCase()) return false;
    return true;
  });

  const jobCompanyDefault = jobCompany || recruiterAccount.organization;

  return (
    <PortalShell
      portalLabel="Recruiter"
      items={navItems}
      selected={tab}
      onSelect={(id) => {
        setTab(id as RecruitTab);
        setSelectedJobId(null);
      }}
      isStudentMode={recruiterAccount.mode === "student"}
      onSignOut={() => portal.setRecruiterAccount(null)}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <VStack gap={1}>
          <h1 className="flex items-center gap-3 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[30px]">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-2xl bg-blue-500/12 text-blue-600 dark:text-blue-400"
            >
              <Briefcase className="size-5" />
            </span>
            <span>
              {tab === "overview"
                ? selectedJob
                  ? selectedJob.title
                  : "Recruiter Overview"
                : tab === "post"
                  ? "Post a job"
                  : "Applications"}
            </span>
          </h1>
          <Meta>
            {""}
          </Meta>
        </VStack>
        {tab === "overview" && !selectedJob && (
          <Button
            label="Post a job"
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setTab("post")}
          />
        )}
      </header>

      {tab === "overview" && !selectedJob && (
        <VStack gap={4}>
          <Stats>
            <Stat label="Active posts" value={activeJobs.length} sub={`${jobs.length} total`} />
            <Stat label="Total views" value={totalViews.toLocaleString("en-IN")} />
            <Stat label="Applications" value={applications.length} />
            <Stat label="Shortlisted / Hired" value={hiredOrShortlisted} />
          </Stats>

          <Panel title="Posted roles">
            {jobs.length === 0 ? (
              <Empty title="No jobs posted yet" body="Post a role to start receiving student applications." />
            ) : (
              <ListCard>
                {jobs.map((j) => {
                  const appCount = applications.filter((a) => a.jobId === j.id).length;
                  return (
                    <ListRow key={j.id}>
                      <VStack gap={0.5}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <button
                            type="button"
                            onClick={() => setSelectedJobId(j.id)}
                            className="text-left text-[15px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            {j.title}
                          </button>
                          <Badge label={(j.approvalStatus ?? "approved") === "pending_approval" ? "Pending approval" : (j.approvalStatus ?? "approved") === "rejected" ? "Rejected" : (j.paymentStatus ?? "paid") !== "paid" ? "Approved · Unpaid" : j.status} variant={(j.approvalStatus ?? "approved") === "pending_approval" ? "warning" : (j.approvalStatus ?? "approved") === "rejected" ? "red" : (j.paymentStatus ?? "paid") !== "paid" || j.status === "Active" ? "blue" : "neutral"} />
                        </HStack>
                        <Meta>
                          {j.company} · {j.durationDays} days ({taka(j.fee)}) · {j.views} views · {appCount} applications
                        </Meta>
                      </VStack>
                      <HStack gap={2} wrap="wrap">{(j.approvalStatus ?? "approved") === "approved" && (j.paymentStatus ?? "paid") !== "paid" && (<Button label={`Pay ${taka(j.fee)} & publish`} size="sm" variant="primary" onClick={() => { portal.payRecruitJob(j.id); showToast({ body: `"${j.title}" is now paid and live on the student Job Board.` }); }} />)}
                        <Button
                          label="Analytics"
                          size="sm"
                          variant="secondary"
                          icon={<BarChart3 className="size-3.5" />}
                          onClick={() => setSelectedJobId(j.id)}
                        />
                        <Button
                          label={(j.approvalStatus ?? "approved") !== "approved" ? "Awaiting approval" : (j.paymentStatus ?? "paid") !== "paid" ? "Unpaid" : j.status === "Active" ? "Close" : "Reopen"}
                          size="sm"
                          variant="ghost"
                          isDisabled={(j.approvalStatus ?? "approved") !== "approved" || (j.paymentStatus ?? "paid") !== "paid"} onClick={() => portal.toggleJobStatus(j.id)}
                        />
                      </HStack>
                    </ListRow>
                  );
                })}
              </ListCard>
            )}
          </Panel>
        </VStack>
      )}

      {tab === "overview" && selectedJob && (
        <SinglePostAnalytics
          job={selectedJob}
          applications={applications.filter((a) => a.jobId === selectedJob.id)}
          onBack={() => setSelectedJobId(null)}
          onManageApps={() => {
            setAppJobFilter(selectedJob.id);
            setTab("applications");
          }}
        />
      )}

      {tab === "post" && (
        <Card padding={6} width="100%">
          <VStack gap={5}>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Role title"
                placeholder="e.g. Junior Backend Developer"
                value={jobTitle}
                onChange={(v) => {
                  setJobTitle(v);
                  setPostErr("");
                }}
                status={errorOf(postErr && !jobTitle.trim() ? postErr : undefined)}
                width="100%"
              />
              <TextInput
                label="Company"
                value={jobCompanyDefault}
                onChange={setJobCompany}
                width="100%"
              />
              <Selector
                label="Type"
                options={JOB_TYPES}
                value={jobType}
                onChange={(v) => setJobType((v as JobType) ?? "Part-time")}
                width="100%"
              />
              <TextInput
                label="Location"
                value={jobLocation}
                onChange={setJobLocation}
                width="100%"
              />
              <TextInput
                label="Compensation"
                value={jobSalary}
                onChange={setJobSalary}
                width="100%"
              />
              <TextInput
                label="Required skills (comma-separated)"
                value={jobSkills}
                onChange={setJobSkills}
                width="100%"
              />
            </div>

            <TextArea
              label="Role description"
              rows={3}
              placeholder="Responsibilities, hours and expectations…"
              value={jobDesc}
              onChange={setJobDesc}
              width="100%"
            />

            <VStack gap={2}>
              <span className="text-[13px] font-medium text-primary">
                Circular duration (fee scales with duration)
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {RECRUIT_DURATIONS.map((d) => {
                  const active = d.days === selectedDuration.days;
                  return (
                    <button
                      key={d.days}
                      type="button"
                      onClick={() => setDurationDays(d.days)}
                      className={`flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                        active
                          ? "border-accent-bg bg-accent-bg/10 text-primary"
                          : "border-border text-secondary hover:border-accent-bg/45 hover:text-primary"
                      }`}
                    >
                      <span className="text-[14px] font-semibold text-primary">{d.label}</span>
                      <span className="text-[13px] font-medium tabular-nums text-accent">
                        {taka(d.fee)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </VStack>

            <VStack gap={2}>
              <span className="text-[13px] font-medium text-primary">
                Target audience
              </span>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Selector
                  label="University"
                  hasSearch
                  options={uniOptions}
                  value={targetUni}
                  onChange={(v) => setTargetUni(v ?? "All")}
                  width="100%"
                />
                <Selector
                  label="Department"
                  hasSearch
                  options={deptOptions}
                  value={targetDept}
                  onChange={(v) => setTargetDept(v ?? "All")}
                  width="100%"
                />
                <Selector
                  label="Year of study"
                  options={yearOptions}
                  value={targetYear}
                  onChange={(v) => setTargetYear(v ?? "All")}
                  width="100%"
                />
                <TextInput
                  label="Target skills / interests"
                  placeholder="e.g. React, ML"
                  value={targetSkills}
                  onChange={setTargetSkills}
                  width="100%"
                />
              </div>
            </VStack>

            <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
              <span className="text-[14px] font-medium text-primary">
                Total: <strong className="tabular-nums">{taka(selectedDuration.fee)}</strong> for {selectedDuration.label}
              </span>
              <Button
                label={`Continue · ${taka(selectedDuration.fee)}`}
                variant="primary"
                onClick={() => {
                  if (!jobTitle.trim()) {
                    setPostErr("Enter a role title.");
                    return;
                  }
                  setPostErr("");
                  setConfirmPostOpen(true);
                }}
              />
            </HStack>
          </VStack>
        </Card>
      )}

      {tab === "applications" && (
        <VStack gap={4}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Chips
              options={APP_STATUS_FILTERS}
              value={appStatusFilter}
              onChange={setAppStatusFilter}
            />
            <div className="w-full sm:w-72">
              <Selector
                label="Filter by role"
                isLabelHidden
                options={[
                  { value: "all", label: "All roles" },
                  ...jobs.map((j) => ({ value: j.id, label: j.title })),
                ]}
                value={appJobFilter}
                onChange={(v) => setAppJobFilter(v ?? "all")}
                width="100%"
              />
            </div>
          </div>

          {filteredApps.length === 0 ? (
            <Empty title="No matching applications" body="Adjust the role or status filter." />
          ) : (
            <ListCard>
              {filteredApps.map((a) => {
                const job = jobs.find((j) => j.id === a.jobId);
                return (
                  <ListRow key={a.id}>
                    <HStack gap={3} vAlign="start">
                      <Avatar name={a.name} src={photoOf(a.name)} size="md" />
                      <VStack gap={1}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <span className="text-[15px] font-semibold text-primary">
                            {a.name}
                          </span>
                          <Badge
                            label={a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                            variant={
                              a.status === "hired"
                                ? "green"
                                : a.status === "shortlisted"
                                  ? "blue"
                                  : "neutral"
                            }
                          />
                        </HStack>
                        <Meta>
                          {a.university} · {a.department} · {a.year} · Applied for {job?.title ?? "Role"} · {formatRelativeTime(a.appliedAt)}
                        </Meta>
                        <Text type="supporting" color="secondary">
                          {a.note}
                        </Text>
                      </VStack>
                    </HStack>

                    <HStack gap={2} wrap="wrap"><Button label="View profile" size="sm" variant="secondary" icon={<Eye className="size-3.5" />} onClick={() => setViewingApp(a)} />
                      {a.status === "applied" && (
                        <>
                          <Button
                            label="Shortlist"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              portal.setApplicationStatus(a.id, "shortlisted");
                              showToast({ body: `${a.name} shortlisted.` });
                            }}
                          />
                          <Button
                            label="Decline"
                            size="sm"
                            variant="ghost"
                            onClick={() => portal.setApplicationStatus(a.id, "declined")}
                          />
                        </>
                      )}
                      {a.status === "shortlisted" && (
                        <>
                          <Button
                            label="Mark as hired"
                            size="sm"
                            variant="primary"
                            icon={<CheckCircle2 className="size-3.5" />}
                            onClick={() => {
                              portal.setApplicationStatus(a.id, "hired");
                              showToast({ body: `${a.name} marked as hired.` });
                            }}
                          />
                          <Button
                            label="Decline"
                            size="sm"
                            variant="ghost"
                            onClick={() => portal.setApplicationStatus(a.id, "declined")}
                          />
                        </>
                      )}
                    </HStack>
                  </ListRow>
                );
              })}
            </ListCard>
          )}
        </VStack>
      )}

      <DemoConfirmDialog
        isOpen={confirmPostOpen}
        onOpenChange={setConfirmPostOpen}
        title="Confirm job post"
        subtitle={jobTitle}
        confirmLabel="Submit for approval"
        onConfirm={() => {
          const created = portal.postRecruitJob({
            title: jobTitle,
            company: jobCompanyDefault,
            type: jobType,
            location: jobLocation.trim() || "Dhaka",
            salary: jobSalary.trim() || "Negotiable",
            description:
              jobDesc.trim() || "Open to verified university students.",
            skills: jobSkills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            durationDays: selectedDuration.days,
            fee: selectedDuration.fee,
            audience: {
              university: targetUni,
              department: targetDept,
              year: targetYear,
              skills: targetSkills
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            },
          });
          setJobTitle("");
          setJobDesc("");
          setSelectedJobId(created.id);
          setTab("overview");
          showToast({ body: `"${created.title}" submitted for admin approval. Pay after approval to publish.` });
        }}
      >
        <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
          <VStack gap={1.5}>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Company</span>
              <span className="font-medium text-primary">{jobCompanyDefault}</span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Duration</span>
              <span className="font-medium text-primary">{selectedDuration.label}</span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Audience</span>
              <span className="font-medium text-primary">
                {targetUni} · {targetYear}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
              <span className="font-medium text-primary">Fee</span>
              <span className="font-semibold tabular-nums text-primary">
                {taka(selectedDuration.fee)}
              </span>
            </div>
          </VStack>
        </div>
      </DemoConfirmDialog>
      <Dialog isOpen={Boolean(viewingApp)} onOpenChange={(o) => !o && setViewingApp(null)} width={520}>
        {viewingApp && (() => {
          const appliedJob = jobs.find((j) => j.id === viewingApp.jobId);
          return (
            <>
              <DialogHeader
                title="Applicant Profile"
                subtitle={appliedJob ? `Applied for ${appliedJob.title}` : "Candidate details"}
                onOpenChange={() => setViewingApp(null)}
              />
              <div className="mt-3 flex flex-col gap-4 rounded-2xl border border-blue-500/20 bg-gradient-to-br from-white/75 via-blue-50/45 to-white/60 p-5 shadow-sm backdrop-blur-xl dark:border-white/15 dark:from-white/[0.07] dark:via-blue-950/25 dark:to-white/[0.03]">
                <div className="flex items-center gap-4">
                  <Avatar name={viewingApp.name} src={photoOf(viewingApp.name)} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-[18px] font-semibold text-primary">
                        {viewingApp.name}
                      </h3>
                      <Badge
                        label={viewingApp.status.charAt(0).toUpperCase() + viewingApp.status.slice(1)}
                        variant={
                          viewingApp.status === "hired"
                            ? "green"
                            : viewingApp.status === "shortlisted"
                              ? "blue"
                              : "neutral"
                        }
                      />
                    </div>
                    <p className="text-[13px] text-secondary">@{viewingApp.username}</p>
                    <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-blue-500/12 px-2.5 py-0.5 text-[12px] font-medium text-blue-700 dark:text-blue-300">
                      <UniMark short={viewingApp.university} className="size-3.5 shrink-0 rounded-full" />
                      <span>{viewingApp.university}</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-2.5 rounded-xl border border-border/60 bg-white/50 p-3.5 sm:grid-cols-2 dark:bg-white/[0.04]">
                  <div className="flex items-center gap-2 text-[13px]">
                    <GraduationCap className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                    <div>
                      <p className="text-[11px] text-secondary">Department</p>
                      <p className="font-medium text-primary">{viewingApp.department}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[13px]">
                    <Users className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                    <div>
                      <p className="text-[11px] text-secondary">Year of study</p>
                      <p className="font-medium text-primary">{viewingApp.year}</p>
                    </div>
                  </div>
                </div>

                {viewingApp.skills.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                      Skills
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {viewingApp.skills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-blue-500/20 bg-blue-500/10 px-2.5 py-1 text-[12px] font-medium text-blue-700 dark:text-blue-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                    Cover note
                  </span>
                  <p className="text-[13.5px] leading-relaxed text-primary">
                    {viewingApp.note}
                  </p>
                  <Meta>Applied {formatRelativeTime(viewingApp.appliedAt)}</Meta>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-3">
                  {viewingApp.status === "applied" && (
                    <Button
                      label="Shortlist"
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        portal.setApplicationStatus(viewingApp.id, "shortlisted");
                        setViewingApp({ ...viewingApp, status: "shortlisted" });
                        showToast({ body: `${viewingApp.name} shortlisted.` });
                      }}
                    />
                  )}
                  <Button label="Close" size="sm" variant="secondary" onClick={() => setViewingApp(null)} />
                </div>
              </div>
            </>
          );
        })()}
      </Dialog>
    </PortalShell>
  );
}

function SinglePostAnalytics({
  job,
  applications,
  onBack,
  onManageApps,
}: {
  job: RecruitJob;
  applications: { status: RecruitApplicationStatus }[];
  onBack: () => void;
  onManageApps: () => void;
}) {
  const counts = {
    applied: applications.filter((a) => a.status === "applied").length,
    shortlisted: applications.filter((a) => a.status === "shortlisted").length,
    hired: applications.filter((a) => a.status === "hired").length,
    declined: applications.filter((a) => a.status === "declined").length,
  };
  const rate = job.views > 0 ? `${Math.round((applications.length / job.views) * 100)}%` : "0%";

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Button
          label="All posts"
          size="sm"
          variant="ghost"
          icon={<ArrowLeft className="size-4" />}
          onClick={onBack}
        />
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Meta>
            Target: {job.audience.university} · {job.audience.department} · {job.audience.year}
          </Meta>
          <Button
            label="Manage applications"
            size="sm"
            variant="secondary"
            icon={<Building2 className="size-3.5" />}
            onClick={onManageApps}
          />
        </HStack>
      </HStack>

      <Stats>
        <Stat label="Views" value={job.views} />
        <Stat label="Applications" value={applications.length} sub={`${rate} apply rate`} />
        <Stat label="Shortlisted" value={counts.shortlisted} />
        <Stat label="Hired" value={counts.hired} sub={`${job.durationDays}d · ${taka(job.fee)}`} />
      </Stats>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Application pipeline">
          <div className="h-44">
            <Donut
              centre={String(applications.length)}
              unit="applicants"
              data={[
                { name: "Applied", value: counts.applied },
                { name: "Shortlisted", value: counts.shortlisted },
                { name: "Hired", value: counts.hired },
                { name: "Declined", value: counts.declined },
              ]}
            />
          </div>
        </Panel>
        <Panel title="Views by university">
          <div className="h-44"><HBars data={(job.viewsByUni).map(([name, value]: [string, number]) => ({ name, value }))} unit="views" /></div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Views by department">
          <div className="h-44"><HBars data={(job.viewsByDept).map(([name, value]: [string, number]) => ({ name, value }))} unit="views" /></div>
        </Panel>
        <Panel title="Views by year of study">
          <div className="h-44"><HBars data={(job.viewsByYear).map(([name, value]: [string, number]) => ({ name, value }))} unit="views" /></div>
        </Panel>
      </div>
    </VStack>
  );
}
