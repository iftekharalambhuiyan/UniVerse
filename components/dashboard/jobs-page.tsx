"use client";

// Job Board: employers post full-time, part-time, and remote roles; verified students browse and apply.
import { useState } from "react";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Plus,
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
import { Selector } from "@astryxdesign/core/Selector";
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
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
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
  const profile = useProfile();
  const showToast = useToast();
  const [tab, setTab] = useState<"browse" | "applied">("browse");
  const [type, setType] = useState<(typeof JOB_TYPES)[number]>("All");
  const [q, setQ] = useState("");
  const [postedJobs, setPostedJobs] = useStored<JobListing[]>("jobs-posted", []);
  const [applied, setApplied] = useStored<Record<string, Application>>(
    "jobs-applied",
    {},
  );
  const apiJobs = useItemKind<JobListing>("jobs");
  const [postOpen, setPostOpen] = useState(false);
  const [applyingTo, setApplyingTo] = useState<JobListing | null>(null);
  const [viewing, setViewing] = useState<JobListing | null>(null);

  const allJobs: JobListing[] = isDemo ? [...postedJobs, ...INITIAL_JOBS] : (apiJobs.rows ?? []);
  const loading = !isDemo && apiJobs.rows === null;
  const myIds = new Set(
    isDemo
      ? postedJobs.map((j) => j.id)
      : (apiJobs.rows ?? []).filter((j) => j._mine).map((j) => j.id),
  );
  const isApplied = (id: string) =>
    isDemo
      ? Boolean(applied[id])
      : Boolean(
          applied[id] ||
            apiJobs.rows?.find((j) => j.id === id)?._responded.includes("apply"),
        );
  const appliedCount = allJobs.filter((j) => isApplied(j.id)).length;

  const filtered = allJobs.filter((j) => {
    if (tab === "applied" && !isApplied(j.id)) return false;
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
  });

  const pages = usePaged(filtered, 6, `${tab}|${type}|${q}`);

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
          label="Post a job"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setPostOpen(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as "browse" | "applied")}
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
                  <Card key={job.id} padding={5} width="100%">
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
                              {cleanCompany(job.company)} · {job.posted}
                            </span>
                          </VStack>
                        </HStack>
                        <HStack gap={1.5} wrap="wrap">
                          <Badge
                            label={job.type}
                            variant={TYPE_BADGE[job.type]}
                          />
                          {myIds.has(job.id) && (
                            <Badge label="Posted by you" variant="green" />
                          )}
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

                      <HStack vAlign="center" gap={2}>
                        <Button label="View details" size="sm" variant="secondary" onClick={() => setViewing(job)} />
                        {myIds.has(job.id) ? (
                          <Button
                            label="Remove listing"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (isDemo) {
                                setPostedJobs((list) =>
                                  list.filter((x) => x.id !== job.id),
                                );
                              } else {
                                void apiJobs.remove(job.id);
                              }
                            }}
                          />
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
                            onClick={() => setApplyingTo(job)}
                          />
                        )}
                      </HStack>
                    </VStack>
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

      <NewJobDialog
        open={postOpen}
        onOpenChange={setPostOpen}
        onAdd={(job) => {
          if (isDemo) setPostedJobs((list) => [job, ...list]);
          else void apiJobs.create(job);
          showToast({ body: `Published "${job.title}" to the Job Board.` });
        }}
      />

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
    </FeaturePage>
  );
}

function NewJobDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (job: JobListing) => void;
}) {
  const [f, setF] = useState({
    title: "",
    company: "",
    type: "Full-time" as JobType,
    location: "",
    salary: "",
    skills: "",
    description: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = (): boolean => {
    const next: Record<string, string> = {};
    if (!f.title.trim()) next.title = "Enter a job title.";
    if (!f.company.trim()) next.company = "Enter your company or lab name.";
    if (!f.location.trim()) next.location = "Enter location or Remote.";
    if (!f.description.trim()) next.description = "Add role details.";
    setErrors(next);
    if (Object.keys(next).length) return false;

    onAdd({
      id: `job-${Date.now()}`,
      title: f.title.trim(),
      company: f.company.trim(),
      type: f.type,
      location: f.location.trim(),
      salary: f.salary.trim() || "Negotiable",
      skills: f.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      posted: "Just now",
      description: f.description.trim(),
    });
    setF({
      title: "",
      company: "",
      type: "Full-time",
      location: "",
      salary: "",
      skills: "",
      description: "",
    });
    return true;
  };

  return (
    <PostDialog
      isOpen={open}
      onOpenChange={onOpenChange}
      title="Post a job"
      subtitle="Reach verified university students across Bangladesh."
      submitLabel="Publish job"
      onSubmit={submit}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label="Job title"
          placeholder="e.g. Junior Backend Developer"
          value={f.title}
          onChange={set("title")}
          status={errorOf(errors.title)}
        />
        <TextInput
          label="Employer / Company"
          placeholder="e.g. Acme Tech BD"
          value={f.company}
          onChange={set("company")}
          status={errorOf(errors.company)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Selector
          label="Job type"
          options={["Full-time", "Part-time", "Remote"]}
          value={f.type}
          onChange={(v) => set("type")(v ?? "Full-time")}
        />
        <TextInput
          label="Location"
          placeholder="e.g. Banani, Dhaka or Remote"
          value={f.location}
          onChange={set("location")}
          status={errorOf(errors.location)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput
          label="Compensation"
          placeholder="e.g. ৳25,000 / mo"
          value={f.salary}
          onChange={set("salary")}
        />
        <TextInput
          label="Skills (comma-separated)"
          placeholder="e.g. React, Python, Figma"
          value={f.skills}
          onChange={set("skills")}
        />
      </div>
      <TextArea
        label="Description"
        placeholder="Responsibilities, hours per week, and who should apply…"
        rows={3}
        value={f.description}
        onChange={set("description")}
        status={errorOf(errors.description)}
      />
    </PostDialog>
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
  job: JobListing | null;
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
          <DialogHeader title={job.title} subtitle={`${cleanCompany(job.company)} · posted ${job.posted}`} onOpenChange={onClose} />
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
