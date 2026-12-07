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
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { logoOf } from "@/lib/people";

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
  /** The longer write-up shown under "Details"; a job someone posted without it shows just the description and skills */
  details?: {
    responsibilities: string[];
    requirements: string[];
    benefits: string[];
    hours: string;
    apply: string;
  };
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
    company: "KiteWorks Tech (Sample)",
    type: "Full-time",
    location: "Mohakhali, Dhaka",
    salary: "৳35,000 – ৳45,000 / mo",
    skills: ["React", "TypeScript", "Tailwind CSS"],
    posted: "2 h ago",
    description:
      "Build responsive web interfaces for fintech and e-commerce clients. Final-year students and fresh graduates welcome.",
    details: {
      responsibilities: ["Turn Figma designs into responsive, accessible React interfaces","Work with backend engineers to wire screens to REST APIs","Review pull requests and fix bugs reported by the QA team","Join client demos and write down what the client asks for"],
      requirements: ["Comfortable with React, TypeScript and modern CSS","Final-year student or fresh graduate in CSE, EEE or a related field","A project, repository or portfolio you can show us","Clear written English for team updates"],
      benefits: ["Mentorship from a senior engineer for the first 6 months","Festival bonuses and a yearly performance review","Laptop provided, flexible start for those still finishing exams"],
      hours: "Full-time, Sunday to Thursday, 9:30 to 18:00",
      apply: "Apply with your profile and a link to your best project. The team replies within a week.",
    },
  },
  {
    id: "j2",
    title: "Academic Content & Q&A Associate",
    company: "Pathshala Digital (Sample)",
    type: "Part-time",
    location: "Banani, Dhaka (Hybrid)",
    salary: "৳14,000 / mo",
    skills: ["Physics", "Mathematics", "Bangla typing"],
    posted: "5 h ago",
    description:
      "15–20 hours/week flexible around class schedules. Review HSC & admission problem sets and record short walkthroughs.",
    details: {
      responsibilities: ["Check HSC and admission problem sets for correct answers and clear steps","Record short walkthrough videos in Bangla for the app","Answer student questions in the Q&A section within a day","Flag mistakes in existing lessons so they can be fixed"],
      requirements: ["Strong in Physics or Mathematics at HSC level or above","Can type Bangla quickly and explain things simply","Available 15 to 20 hours a week, around your classes","A quiet place to record audio"],
      benefits: ["Flexible hours that move with your exam schedule","Recording equipment support when needed","Reference letter after 6 months of good work"],
      hours: "Part-time, 15 to 20 hours a week, hybrid from Banani",
      apply: "Apply with your profile and tell us which subjects you are strongest in.",
    },
  },
  {
    id: "j3",
    title: "Remote UI/UX Design Intern",
    company: "Sohopathi Labs (Sample)",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳18,000 / mo",
    skills: ["Figma", "Prototyping", "Design systems"],
    posted: "Yesterday",
    description:
      "Work directly with the product design team on mobile learning flows. Portfolio or Figma link required.",
    details: {
      responsibilities: ["Design mobile screens and flows for learning features in Figma","Test prototypes with students and write down what they struggled with","Help maintain the shared design system and its components","Present your work in the weekly design review"],
      requirements: ["A portfolio or Figma link with at least two projects","Understands layouts, spacing, type and basic accessibility","Can take feedback and iterate quickly","Reliable internet for calls and screen sharing"],
      benefits: ["Remote, with a 3 to 6 month internship contract","Direct feedback from the product design team","Certificate and a reference letter at the end"],
      hours: "Remote, around 25 hours a week, async with two calls a week",
      apply: "Apply with your profile and add your portfolio or Figma link in the note.",
    },
  },
  {
    id: "j4",
    title: "Undergraduate Research Assistant (NLP)",
    company: "Campus Vision Research Lab (Sample)",
    type: "Part-time",
    location: "Polashi, Dhaka",
    salary: "৳12,000 / mo",
    skills: ["Python", "PyTorch", "Bangla NLP"],
    posted: "Yesterday",
    description:
      "Assist with dataset curation and fine-tuning Bangla language models. 12 hours/week; ideal for 3rd/4th year students.",
    details: {
      responsibilities: ["Collect, clean and label Bangla text datasets","Fine-tune and evaluate language models with the lab's PhD students","Run experiments and keep a clear record of the results","Help write up findings for lab meetings and papers"],
      requirements: ["3rd or 4th year student with solid Python","Some experience with PyTorch and Hugging Face tools","Good Bangla reading and writing","Curiosity and the patience to run careful experiments"],
      benefits: ["Work with lab researchers and the chance to be named in papers","Access to the lab's GPU machines","Strong reference for graduate school applications"],
      hours: "Part-time, 12 hours a week on campus",
      apply: "Apply with your profile and a short note on a project you have done in machine learning.",
    },
  },
  {
    id: "j5",
    title: "Data Analyst Trainee",
    company: "BazaarFlow BD (Sample)",
    type: "Full-time",
    location: "Tejgaon, Dhaka",
    salary: "৳32,000 / mo",
    skills: ["SQL", "Excel", "Python"],
    posted: "2 days ago",
    description:
      "Support supply-chain and merchant analytics dashboards. Strong spreadsheet and SQL fundamentals required.",
    details: {
      responsibilities: ["Build and update dashboards for supply chain and merchant performance","Write SQL queries to answer questions from the operations team","Clean data in spreadsheets and Python before it is reported","Explain the numbers to people who are not analysts"],
      requirements: ["Strong SQL and spreadsheet fundamentals","Basic Python for cleaning data is a plus","A degree in a quantitative field or about to finish one","Pays attention to detail and double-checks numbers"],
      benefits: ["3 month training, then a full-time role for good performers","Learning budget for courses","Lunch and transport support at the Tejgaon office"],
      hours: "Full-time, Sunday to Thursday, Tejgaon office",
      apply: "Apply with your profile and a sample of analysis you have done, even from coursework.",
    },
  },
  {
    id: "j6",
    title: "Remote Technical Writer (Docs & Guides)",
    company: "DocuCraft Labs (Sample)",
    type: "Remote",
    location: "Remote · Sylhet / Nationwide",
    salary: "৳20,000 / mo",
    skills: ["Technical writing", "JavaScript", "WordPress"],
    posted: "3 days ago",
    description:
      "Write developer tutorials and product documentation for global SaaS users. Async schedule.",
    details: {
      responsibilities: ["Write developer tutorials, how-to guides and API documentation","Try the product yourself and note anything confusing","Keep documentation up to date as releases ship","Work with engineers to check code samples run"],
      requirements: ["Clear, plain technical writing in English","Reads JavaScript well enough to follow code samples","Can publish through WordPress or a similar tool","Works well without supervision on an async schedule"],
      benefits: ["Fully remote, work from anywhere in Bangladesh","Paid per month with a review after 3 months","Your articles are published under your name"],
      hours: "Remote, flexible, about 20 hours a week",
      apply: "Apply with your profile and a link to something you have written.",
    },
  },
  {
    id: "j7",
    title: "Campus Growth & Community Lead",
    company: "Dhaka Campus Collective (Sample)",
    type: "Part-time",
    location: "Campus-based (DU / NSU / BRACU)",
    salary: "৳10,000 + bonus",
    skills: ["Communication", "Event ops", "Marketing"],
    posted: "4 days ago",
    description:
      "Coordinate student ambassador activations and campus events across Dhaka universities.",
    details: {
      responsibilities: ["Run student ambassador activations at DU, NSU and BRACU","Plan campus events and handle the small logistics","Recruit and guide a group of student ambassadors","Report weekly on sign-ups and what worked"],
      requirements: ["Currently enrolled at a Dhaka university","Confident speaking with groups of students","Experience organising a club, event or fest","Available a few evenings and weekends each month"],
      benefits: ["Monthly pay plus a bonus when targets are met","Reference letter and certificate","Tickets and swag for the events you run"],
      hours: "Part-time, about 15 hours a week, campus-based",
      apply: "Apply with your profile and tell us about an event you have organised.",
    },
  },
  {
    id: "j8",
    title: "Backend Engineering Intern (Go / Node)",
    company: "SwiftCart Tech (Sample)",
    type: "Remote",
    location: "Remote · Bangladesh",
    salary: "৳22,000 / mo",
    skills: ["Node.js", "PostgreSQL", "REST APIs"],
    posted: "5 days ago",
    description:
      "3-month paid remote internship with potential full-time conversion upon graduation.",
    details: {
      responsibilities: ["Build and fix backend services in Node.js or Go","Write and tune PostgreSQL queries for orders and inventory","Add REST API endpoints with tests","Take part in code review and weekly planning"],
      requirements: ["Comfortable with Node.js or Go and basic SQL","Understands how REST APIs work","Can use Git and write small tests","Able to commit to 3 full months"],
      benefits: ["Paid remote internship","Possible full-time job at the end, based on how it goes","A mentor on the engineering team"],
      hours: "Remote, full-time hours for 3 months",
      apply: "Apply with your profile and a link to your GitHub.",
    },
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
  const [viewing, setViewing] = useState<JobListing | null>(null);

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
      description="Sample full-time, part-time, and remote student roles from fictional employers."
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
                          <Avatar name={job.company} src={logoOf(job.company)} size="md" />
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

                      <HStack vAlign="center" gap={2}>
                        <Button label="View details" size="sm" variant="secondary" onClick={() => setViewing(job)} />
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

      <JobDetailsDialog
        job={viewing}
        onClose={() => setViewing(null)}
        // Apply is offered only for someone else's job you haven't applied to yet
        onApply={
          viewing && !myIds.has(viewing.id) && !applied[viewing.id]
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
          <DialogHeader title={job.title} subtitle={`${job.company} · posted ${job.posted}`} onOpenChange={onClose} />
          <div className="slim-scroll max-h-[70vh] overflow-y-auto overscroll-contain pr-3">
          <VStack gap={5}>
            <HStack gap={3} vAlign="center" wrap="wrap">
              <Avatar name={job.company} src={logoOf(job.company)} size="lg" />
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
