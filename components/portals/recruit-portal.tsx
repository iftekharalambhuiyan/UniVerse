"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Plus,
  Users,
} from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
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
import { BarList, Donut, ListCard, ListRow, Panel } from "@/components/dashboard/admin-charts";
import { Stat, Stats } from "@/components/dashboard/admin-insights";
import { Chips, Empty, Meta, errorOf, formatRelativeTime, taka } from "@/components/dashboard/feature-ui";
import { DemoConfirmDialog } from "@/components/dashboard/monetization-ui";
import { useProfile } from "@/components/dashboard/profile-store";
import { allUniversities } from "@/components/landing/universities";
import { Wordmark } from "@/components/landing/wordmark";
import { PortalShell, type PortalNavItem } from "@/components/portals/portal-shell";
import {
  RECRUIT_DURATIONS,
  usePortalStore,
  type RecruitApplicationStatus,
  type RecruitJob,
} from "@/components/portals/portal-store";
import type { JobType } from "@/lib/data/platform-data";

type RecruitTab = "overview" | "post" | "applications";
const APP_STATUS_FILTERS = ["All", "Applied", "Shortlisted", "Hired", "Declined"] as const;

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

  if (!recruiterAccount) {
    return (
      <div className="landing-glass-shell grid min-h-svh place-items-center p-4 sm:p-6">
        <Card padding={6} width="100%" className="max-w-[520px]">
          <VStack gap={5}>
            <VStack gap={1}>
              <Wordmark className="text-[22px]" />
              <h1 className="pt-1 text-[22px] font-semibold text-primary">
                Recruiter Portal
              </h1>
              <Text type="supporting" color="secondary">
                Sign in as a student or with a recruiter account.
              </Text>
            </VStack>

            <SegmentedControl
              label="Account type"
              value={authRole}
              onChange={(v) => {
                setAuthRole(v as "student" | "recruiter");
                setAuthErr("");
              }}
            >
              <SegmentedControlItem value="student" label="Student" />
              <SegmentedControlItem value="recruiter" label="Recruiter" />
            </SegmentedControl>

            {authRole === "student" ? (
              <VStack gap={4}>
                <div className="rounded-xl border border-border bg-black/[0.02] p-4 dark:bg-white/[0.03]">
                  <VStack gap={1}>
                    <span className="text-[15px] font-semibold text-primary">
                      {profile.name}
                    </span>
                    <Meta>
                      @{profile.username} · {profile.university}
                    </Meta>
                  </VStack>
                </div>
                <HStack gap={2} wrap="wrap">
                  <Button
                    label={`Continue as ${profile.name.split(" ")[0]}`}
                    variant="primary"
                    onClick={() => {
                      portal.setRecruiterAccount({
                        mode: "student",
                        name: profile.name,
                        email: `${profile.username}@${profile.university.toLowerCase()}.ac.bd`,
                        organization: `${profile.university} Student Team`,
                        industryOrCategory: "Campus & Tech",
                        website: "",
                        location: "Dhaka",
                      });
                    }}
                  />
                  <Button
                    label="Use another student account"
                    variant="ghost"
                    onClick={() => router.push("/auth/sign-in")}
                  />
                </HStack>
              </VStack>
            ) : (
              <VStack gap={4}>
                <HStack gap={2}>
                  <Button
                    label="Sign in"
                    size="sm"
                    variant={recruiterMode === "signin" ? "primary" : "secondary"}
                    onClick={() => {
                      setRecruiterMode("signin");
                      setAuthErr("");
                    }}
                  />
                  <Button
                    label="Sign up"
                    size="sm"
                    variant={recruiterMode === "signup" ? "primary" : "secondary"}
                    onClick={() => {
                      setRecruiterMode("signup");
                      setAuthErr("");
                    }}
                  />
                </HStack>

                {recruiterMode === "signin" ? (
                  <VStack gap={3}>
                    <TextInput
                      label="Work email"
                      type="email"
                      placeholder="hiring@company.com"
                      value={email}
                      onChange={(v) => {
                        setEmail(v);
                        setAuthErr("");
                      }}
                      width="100%"
                    />
                    <TextInput
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(v) => {
                        setPassword(v);
                        setAuthErr("");
                      }}
                      status={errorOf(authErr)}
                      width="100%"
                    />
                    <Button
                      label="Sign in to Recruiter Portal"
                      variant="primary"
                      onClick={() => {
                        if (!email.trim() || !password.trim()) {
                          setAuthErr("Enter your work email and password.");
                          return;
                        }
                        portal.setRecruiterAccount({
                          mode: "recruiter",
                          name: email.split("@")[0],
                          email: email.trim(),
                          organization: company.trim() || "Partner Company",
                          industryOrCategory: "Technology",
                          website: "",
                          location: "Dhaka",
                        });
                      }}
                    />
                  </VStack>
                ) : (
                  <VStack gap={3}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Company name"
                        placeholder="e.g. DhakaLab Systems"
                        value={company}
                        onChange={(v) => {
                          setCompany(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                      <TextInput
                        label="Industry"
                        placeholder="e.g. Software, EdTech"
                        value={industry}
                        onChange={setIndustry}
                        width="100%"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Contact person"
                        placeholder="Full name"
                        value={contactName}
                        onChange={(v) => {
                          setContactName(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                      <TextInput
                        label="Work email"
                        type="email"
                        placeholder="hr@company.com"
                        value={email}
                        onChange={(v) => {
                          setEmail(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Website"
                        placeholder="https://company.com"
                        value={website}
                        onChange={setWebsite}
                        width="100%"
                      />
                      <TextInput
                        label="Location"
                        placeholder="e.g. Banani, Dhaka"
                        value={location}
                        onChange={setLocation}
                        width="100%"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Selector
                        label="Company size"
                        options={COMPANY_SIZES}
                        value={companySize}
                        onChange={(v) => setCompanySize(v ?? "11–50")}
                        width="100%"
                      />
                      <TextInput
                        label="Password"
                        type="password"
                        value={password}
                        onChange={(v) => {
                          setPassword(v);
                          setAuthErr("");
                        }}
                        status={errorOf(authErr)}
                        width="100%"
                      />
                    </div>
                    <Button
                      label="Create recruiter account"
                      variant="primary"
                      onClick={() => {
                        if (!company.trim() || !contactName.trim() || !email.trim() || !password.trim()) {
                          setAuthErr("Complete company name, contact person, email, and password.");
                          return;
                        }
                        portal.setRecruiterAccount({
                          mode: "recruiter",
                          name: contactName.trim(),
                          email: email.trim(),
                          organization: company.trim(),
                          industryOrCategory: industry.trim() || "Technology",
                          website: website.trim(),
                          location: location.trim() || "Dhaka",
                          size: companySize,
                        });
                      }}
                    />
                  </VStack>
                )}
              </VStack>
            )}
          </VStack>
        </Card>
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
            {recruiterAccount.organization} · {recruiterAccount.name}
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
                          <Badge label={j.status} variant={j.status === "Active" ? "blue" : "neutral"} />
                        </HStack>
                        <Meta>
                          {j.company} · {j.durationDays} days ({taka(j.fee)}) · {j.views} views · {appCount} applications
                        </Meta>
                      </VStack>
                      <HStack gap={2} wrap="wrap">
                        <Button
                          label="Analytics"
                          size="sm"
                          variant="secondary"
                          icon={<BarChart3 className="size-3.5" />}
                          onClick={() => setSelectedJobId(j.id)}
                        />
                        <Button
                          label={j.status === "Active" ? "Close" : "Reopen"}
                          size="sm"
                          variant="ghost"
                          onClick={() => portal.toggleJobStatus(j.id)}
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
                      <Avatar name={a.name} size="md" />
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

                    <HStack gap={2} wrap="wrap">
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
        confirmLabel={`Pay ${taka(selectedDuration.fee)} & post`}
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
          showToast({ body: `"${created.title}" published for ${created.durationDays} days.` });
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
          <Donut
            centre={String(applications.length)}
            caption="Applicants"
            slices={[
              { label: "Applied", value: counts.applied, color: "#64748b" },
              { label: "Shortlisted", value: counts.shortlisted, color: "#2563eb" },
              { label: "Hired", value: counts.hired, color: "#10b981" },
              { label: "Declined", value: counts.declined, color: "#f43f5e" },
            ]}
          />
        </Panel>
        <Panel title="Views by university">
          <BarList rows={job.viewsByUni} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Views by department">
          <BarList rows={job.viewsByDept} />
        </Panel>
        <Panel title="Views by year of study">
          <BarList rows={job.viewsByYear} />
        </Panel>
      </div>
    </VStack>
  );
}
