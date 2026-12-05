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
import { Avatar } from "@astryxdesign/core/Avatar";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
  Meta,
  PostDialog,
  SearchBox,
  errorOf,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useProfile } from "@/components/dashboard/profile-store";

const JOB_TYPES = ["All", "Full-time", "Part-time", "Remote"] as const;
type JobType = Exclude<(typeof JOB_TYPES)[number], "All">;

type JobListing = {
  id: string;
  title: string;
  company: string;
  type: JobType;
  location: string;
  salary: string;
  skills: string[];
  posted: string;
  description: string;
};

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

const INITIAL_JOBS: JobListing[] = [
  {
    id: "j1",
    title: "Junior Frontend Developer",
    company: "Brain Station 23",
    type: "Full-time",
    location: "Mohakhali, Dhaka",
    salary: "৳35,000 – ৳45,000 / mo",
    skills: ["React", "TypeScript", "Tailwind CSS"],
    posted: "2 h ago",
    description:
      "Build responsive web interfaces for fintech and e-commerce clients. Final-year students and fresh graduates welcome.",
  },
  {
    id: "j2",
    title: "Academic Content & Q&A Associate",
    company: "10 Minute School",
    type: "Part-time",
    location: "Banani, Dhaka (Hybrid)",
    salary: "৳14,000 / mo",
    skills: ["Physics", "Mathematics", "Bangla typing"],
    posted: "5 h ago",
    description:
      "15–20 hours/week flexible around class schedules. Review HSC & admission problem sets and record short walkthroughs.",
  },
  {
    id: "j3",
    title: "Remote UI/UX Design Intern",
    company: "Shikho",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳18,000 / mo",
    skills: ["Figma", "Prototyping", "Design systems"],
    posted: "Yesterday",
    description:
      "Work directly with the product design team on mobile learning flows. Portfolio or Figma link required.",
  },
  {
    id: "j4",
    title: "Undergraduate Research Assistant (NLP)",
    company: "BUET CSE AI Lab",
    type: "Part-time",
    location: "Polashi, Dhaka",
    salary: "৳12,000 / mo",
    skills: ["Python", "PyTorch", "Bangla NLP"],
    posted: "Yesterday",
    description:
      "Assist with dataset curation and fine-tuning Bangla language models. 12 hours/week; ideal for 3rd/4th year students.",
  },
  {
    id: "j5",
    title: "Data Analyst Trainee",
    company: "ShopUp",
    type: "Full-time",
    location: "Tejgaon, Dhaka",
    salary: "৳32,000 / mo",
    skills: ["SQL", "Excel", "Python"],
    posted: "2 days ago",
    description:
      "Support supply-chain and merchant analytics dashboards. Strong spreadsheet and SQL fundamentals required.",
  },
  {
    id: "j6",
    title: "Remote Technical Writer (Docs & Guides)",
    company: "AuthLab",
    type: "Remote",
    location: "Remote · Sylhet / Nationwide",
    salary: "৳20,000 / mo",
    skills: ["Technical writing", "JavaScript", "WordPress"],
    posted: "3 days ago",
    description:
      "Write developer tutorials and product documentation for global SaaS users. Async schedule.",
  },
  {
    id: "j7",
    title: "Campus Growth & Community Lead",
    company: "Pathao",
    type: "Part-time",
    location: "Campus-based (DU / NSU / BRACU)",
    salary: "৳10,000 + bonus",
    skills: ["Communication", "Event ops", "Marketing"],
    posted: "4 days ago",
    description:
      "Coordinate student ambassador activations and campus events across Dhaka universities.",
  },
  {
    id: "j8",
    title: "Backend Engineering Intern (Go / Node)",
    company: "Chaldal",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳22,000 / mo",
    skills: ["Node.js", "PostgreSQL", "REST APIs"],
    posted: "5 days ago",
    description:
      "3-month paid remote internship with potential full-time conversion upon graduation.",
  },
];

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
  const [postOpen, setPostOpen] = useState(false);
  const [applyingTo, setApplyingTo] = useState<JobListing | null>(null);

  const myIds = new Set(postedJobs.map((j) => j.id));
  const allJobs = [...postedJobs, ...INITIAL_JOBS];
  const appliedCount = allJobs.filter((j) => Boolean(applied[j.id])).length;

  const filtered = allJobs.filter((j) => {
    if (tab === "applied" && !applied[j.id]) return false;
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
    showToast({ body: `Withdrew application for ${job.title}.` });
  };

  return (
    <FeaturePage
      id="jobs"
      title="Job Board"
      description="Full-time roles, part-time campus jobs, and remote internships from verified employers."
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

        {filtered.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {pages.page.map((job) => {
                const app = applied[job.id];
                return (
                  <Card key={job.id} padding={5} width="100%">
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="start" gap={3}>
                        <HStack gap={3} vAlign="center">
                          <Avatar name={job.company} size="md" />
                          <VStack gap={0}>
                            <span className="text-[17px] font-semibold leading-snug text-primary">
                              {job.title}
                            </span>
                            <span className="flex items-center gap-1 text-[13px] text-secondary">
                              <Building2 className="size-3.5" aria-hidden />
                              {job.company} · {job.posted}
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

                      <HStack hAlign="between" vAlign="center" gap={2}>
                        {myIds.has(job.id) ? (
                          <Button
                            label="Remove listing"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setPostedJobs((list) =>
                                list.filter((x) => x.id !== job.id),
                              )
                            }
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
          setPostedJobs((list) => [job, ...list]);
          showToast({ body: `Published "${job.title}" to the Job Board.` });
        }}
      />

      <ApplyJobDialog
        job={applyingTo}
        applicant={`${profile.name} (${profile.university} · ${profile.department.replace(/\s*\(.*\)$/, "")})`}
        onClose={() => setApplyingTo(null)}
        onApply={(jobId, app) => {
          setApplied((prev) => ({ ...prev, [jobId]: app }));
          showToast({
            body: `Application sent to ${applyingTo?.company ?? "employer"}.`,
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
        job ? `${job.company} · ${job.type} · Applying as ${applicant}` : ""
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
