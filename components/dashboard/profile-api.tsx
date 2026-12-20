"use client";

// The profile section of Settings when the API is connected: photo, basics, about, skills, links and CV.
// Photo and CV upload as soon as they are chosen; everything else saves with "Save profile".
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BadgeCheck, Briefcase, CheckCircle2, Circle, ExternalLink, Eye, EyeOff, FileText, Globe, MapPin, Plus, Upload, Users, X } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { useToast } from "@astryxdesign/core/Toast";
import NextLink from "next/link";
import { departments, YEARS } from "@/components/auth/departments";
import { saveProfile, useProfile } from "@/components/dashboard/profile-store";
import { SupporterBadge } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import { PhotoCropper } from "@/components/dashboard/photo-cropper";
import { SettingsCard } from "@/components/dashboard/settings-ui";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { type Extra, type Me } from "@/components/dashboard/use-me";
import { INTEREST_OPTIONS, LANGUAGE_OPTIONS, LOOKING_FOR, SKILL_OPTIONS } from "@/lib/profile-options";
import { interestIcon, skillIcon, type TagIcon } from "@/components/dashboard/profile-icons";

const DEMO_EXTRA_KEY = "universe:demo-profile-extra";
type FileKind = "avatar" | "idcard" | "idcardback" | "cv";
const UPLOADED: Record<FileKind, string> = { avatar: "Photo updated.", idcard: "ID card front uploaded.", idcardback: "ID card back uploaded.", cv: "CV uploaded." };
const REMOVED: Record<FileKind, string> = { avatar: "Photo removed.", idcard: "ID card front removed.", idcardback: "ID card back removed.", cv: "CV removed." };
type DemoExtra = Extra & { demoAvatar?: string; demoIdCard?: string; demoIdCardBack?: string };
const readDemoExtra = (): DemoExtra => {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(DEMO_EXTRA_KEY) ?? "{}") as DemoExtra;
  } catch {
    return {};
  }
};
const writeDemoExtra = (next: DemoExtra) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DEMO_EXTRA_KEY, JSON.stringify(next));
  } catch {}
};


const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const API = process.env.NEXT_PUBLIC_API_URL;

function Group({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <SettingsCard title={title} description={description} action={action}>
      {children}
    </SettingsCard>
  );
}

/** Type a word, press Enter or Add; click a word to take it off */
function Words({
  label,
  hint,
  value,
  onChange,
  max,
  suggestions,
  iconFor,
}: {
  label: string;
  hint: string;
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  suggestions: string[];
  iconFor?: (word: string) => TagIcon;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const w = suggestions.find((o) => o.toLowerCase() === draft.trim().toLowerCase()) ?? draft.trim();
    if (w && value.length < max && !value.some((x) => x.toLowerCase() === w.toLowerCase())) onChange([...value, w]);
    setDraft("");
  };
  const typed = draft.trim().toLowerCase();
  const picks = suggestions
    .filter((o) => !value.some((x) => x.toLowerCase() === o.toLowerCase()) && o.toLowerCase().includes(typed))
    .slice(0, 12);
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="end">
        <div className="flex-1">
          <TextInput label={label} description={hint} value={draft} onChange={(v) => setDraft(v.slice(0, 30))} onEnter={add} isDisabled={value.length >= max} width="100%" />
        </div>
        <Button label="Add" variant="secondary" onClick={add} isDisabled={!draft.trim() || value.length >= max} />
      </HStack>
      {value.length < max && picks.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Text type="supporting" color="secondary">
            {typed ? "Matching suggestions" : "Suggestions"}
          </Text>
          <ul className="flex flex-wrap gap-2">
            {picks.map((o) => {
              const Icon = iconFor?.(o);
              return (
                <li key={o}>
                  <button
                    type="button"
                    onClick={() => onChange([...value, o])}
                    className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1 text-[13px] text-secondary transition-colors hover:border-accent-bg hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {Icon && <Icon className="size-3.5 text-accent" aria-hidden />}
                    <span>{o}</span>
                    <Plus className="size-3 opacity-60" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((w) => {
            const Icon = iconFor?.(w);
            return (
              <li key={w}>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((x) => x !== w))}
                  aria-label={`Remove ${w}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] px-3 py-1 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_4px_12px_-4px_rgba(29,78,216,0.45)] transition-all hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {Icon && <Icon className="size-3.5 text-white/95" aria-hidden />}
                  <span>{w}</span>
                  <X className="size-3.5 text-white/80" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </VStack>
  );
}

const kb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);

function splitName(full: string): [string, string] {
  const trimmed = full.trim();
  const idx = trimmed.lastIndexOf(" ");
  if (idx === -1) return [trimmed, ""];
  return [trimmed.slice(0, idx).trim(), trimmed.slice(idx + 1).trim()];
}

export function ApiProfileForm() {
  const showToast = useToast();
  const monetization = useMonetizationDemo();
  const showSupporterBadge = monetization.isSelfSupporter;
  const demoBase = useProfile();
  const [apiMe, setApiMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Me | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"peer" | "recruiter">("peer");
  const [crop, setCrop] = useState<File | null>(null);
  const [pickedDemoAvatar, setPickedDemoAvatar] = useState<string | undefined>(undefined);
  const [pickedDemoIdCard, setPickedDemoIdCard] = useState<string | undefined>(undefined);
  const [pickedDemoIdCardBack, setPickedDemoIdCardBack] = useState<string | undefined>(undefined);
  const [demoCvUrl, setDemoCvUrl] = useState<string | null>(null);
  const [showCvPreview, setShowCvPreview] = useState(true);
  const [nameParts, setNameParts] = useState<[string, string] | null>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const idCardInput = useRef<HTMLInputElement>(null);
  const idCardBackInput = useRef<HTMLInputElement>(null);
  const cvInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (demoCvUrl) URL.revokeObjectURL(demoCvUrl);
    };
  }, [demoCvUrl]);

  const demoExtraRaw = useSyncExternalStore(
    (cb) => {
      addEventListener("storage", cb);
      return () => removeEventListener("storage", cb);
    },
    () => (isDemo ? JSON.stringify(readDemoExtra()) : null),
    () => null,
  );

  const demoMe = useMemo<Me | null>(() => {
    if (!isDemo || demoExtraRaw === null) return null;
    const extra = JSON.parse(demoExtraRaw) as DemoExtra;
    return {
      name: demoBase.name,
      username: demoBase.username,
      university: demoBase.university,
      department: demoBase.department,
      year: demoBase.year,
      email: `${demoBase.username}@${demoBase.university.toLowerCase()}.ac.bd`,
      settings: {},
      profile: {
        headline: extra.headline ?? "",
        bio: extra.bio ?? "",
        hometown: extra.hometown ?? "",
        skills: extra.skills ?? [],
        interests: extra.interests ?? [],
        languages: extra.languages ?? [],
        lookingFor: extra.lookingFor ?? [],
        github: extra.github ?? "",
        linkedin: extra.linkedin ?? "",
        portfolio: extra.portfolio ?? "",
        cvName: extra.cvName,
        cvSize: extra.cvSize,
        cvPublic: extra.cvPublic,
      },
    };
  }, [demoExtraRaw, demoBase]);

  useEffect(() => {
    if (isDemo) return;
    api<Me>("/me").then(
      (m) => (setApiMe(m), setDraft(m)),
      (e) => setError(e.status === 401 ? "Sign in to edit your profile." : e.message),
    );
  }, []);

  const me = isDemo ? demoMe : apiMe;
  const f = draft ?? me;
  const setMe = setApiMe;
  const setF = setDraft;
  const setDemoAvatar = setPickedDemoAvatar;
  const demoAvatar =
    pickedDemoAvatar ??
    (demoExtraRaw ? (JSON.parse(demoExtraRaw) as DemoExtra).demoAvatar : undefined);
  const demoIdCard =
    pickedDemoIdCard ??
    (demoExtraRaw ? (JSON.parse(demoExtraRaw) as DemoExtra).demoIdCard : undefined);
  const demoIdCardBack =
    pickedDemoIdCardBack ??
    (demoExtraRaw ? (JSON.parse(demoExtraRaw) as DemoExtra).demoIdCardBack : undefined);
  if (!me || !f) return <Text type="supporting" color="secondary">{error || "Loading your profile…"}</Text>;

  const [firstName, lastName] = nameParts ?? splitName(f.name);
  const setNamePart = (index: 0 | 1, value: string) => {
    const next: [string, string] = index === 0 ? [value, lastName] : [firstName, value];
    setNameParts(next);
    setF({ ...f, name: [next[0].trim(), next[1].trim()].filter(Boolean).join(" ") });
  };
  const p = f.profile;
  const setP = (patch: Extra) => setF({ ...f, profile: { ...p, ...patch } });
  const keys = ["headline", "bio", "hometown", "skills", "interests", "languages", "lookingFor", "github", "linkedin", "portfolio"] as const;
  const changed =
    f.name !== me.name || f.department !== me.department || f.year !== me.year ||
    keys.some((k) => JSON.stringify(p[k] ?? (typeof p[k] === "string" ? "" : [])) !== JSON.stringify(me.profile[k] ?? (typeof p[k] === "string" ? "" : [])));

  // Server-side profile fields changed by an upload or the CV switch: keep the form's edits, take the server's file info
  const takeServer = (profile: Extra) => {
    setMe((m) => m && { ...m, profile: { ...m.profile, avatarV: profile.avatarV, idCardV: profile.idCardV, idCardBackV: profile.idCardBackV, cvName: profile.cvName, cvSize: profile.cvSize, cvV: profile.cvV, cvPublic: profile.cvPublic } });
    setF((x) => x && { ...x, profile: { ...x.profile, avatarV: profile.avatarV, idCardV: profile.idCardV, idCardBackV: profile.idCardBackV, cvName: profile.cvName, cvSize: profile.cvSize, cvV: profile.cvV, cvPublic: profile.cvPublic } });
  };

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return showToast({ body: "Use a PNG, JPEG or WebP photo." });
    if (file.size > 25 * 1048576) return showToast({ body: "That photo is too big to open (max 25 MB)." });
    setCrop(file); // the cropper shrinks it to a small square before upload
  };
  const upload = async (kind: FileKind, file: File | undefined) => {
    if (!file) return;
    if ((kind === "avatar" || kind === "idcard" || kind === "idcardback") && !PHOTO_TYPES.includes(file.type)) return showToast({ body: "Use a PNG, JPEG or WebP photo." });
    if (kind === "cv" && file.type !== "application/pdf") return showToast({ body: "Upload your CV as a PDF." });
    const maxMb = kind === "avatar" ? 2 : 5;
    if (file.size > maxMb * 1048576) return showToast({ body: `That file is too big (max ${maxMb} MB).` });
    if (isDemo) {
      if (kind === "avatar" || kind === "idcard" || kind === "idcardback") {
        const reader = new FileReader();
        reader.onload = () => {
          const url = typeof reader.result === "string" ? reader.result : undefined;
          if (kind === "avatar") {
            setDemoAvatar(url);
            writeDemoExtra({ ...readDemoExtra(), demoAvatar: url });
            showToast({ body: "Photo updated." });
          } else if (kind === "idcard") {
            setPickedDemoIdCard(url);
            writeDemoExtra({ ...readDemoExtra(), demoIdCard: url });
            showToast({ body: "ID card front uploaded." });
          } else {
            setPickedDemoIdCardBack(url);
            writeDemoExtra({ ...readDemoExtra(), demoIdCardBack: url });
            showToast({ body: "ID card back uploaded." });
          }
        };
        reader.readAsDataURL(file);
      } else {
        if (demoCvUrl) URL.revokeObjectURL(demoCvUrl);
        setDemoCvUrl(URL.createObjectURL(file));
        setShowCvPreview(true);
        const patch: Extra = { cvName: file.name, cvSize: file.size };
        writeDemoExtra({ ...readDemoExtra(), ...patch });
        setMe((m) => m && { ...m, profile: { ...m.profile, ...patch } });
        setF((x) => x && { ...x, profile: { ...x.profile, ...patch } });
        showToast({ body: "CV uploaded." });
      }
      return;
    }
    const form = new FormData();
    form.append("file", file);
    try {
      // not api(): the browser sets the multipart boundary itself, so no JSON Content-Type
      const send = () => fetch(`${API}/me/${kind}`, { method: "POST", credentials: "include", body: form });
      let res = await send();
      if (res.status === 401 && (await fetch(`${API}/auth/refresh`, { method: "POST", credentials: "include" })).ok) res = await send();
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.detail ?? "Upload failed. Try again.");
      takeServer(data);
      if (kind === "cv") setShowCvPreview(true);
      showToast({ body: UPLOADED[kind] });
    } catch (e) {
      showToast({ body: (e as Error).message });
    }
  };
  const remove = async (kind: FileKind) => {
    if (isDemo) {
      const cur = readDemoExtra();
      if (kind === "avatar") {
        setDemoAvatar(undefined);
        delete cur.demoAvatar;
        writeDemoExtra(cur);
      } else if (kind === "idcard") {
        setPickedDemoIdCard(undefined);
        delete cur.demoIdCard;
        writeDemoExtra(cur);
      } else if (kind === "idcardback") {
        setPickedDemoIdCardBack(undefined);
        delete cur.demoIdCardBack;
        writeDemoExtra(cur);
      } else {
        if (demoCvUrl) {
          URL.revokeObjectURL(demoCvUrl);
          setDemoCvUrl(null);
        }
        delete cur.cvName;
        delete cur.cvSize;
        delete cur.cvPublic;
        writeDemoExtra(cur);
        setMe((m) => m && { ...m, profile: { ...m.profile, cvName: undefined, cvSize: undefined, cvPublic: false } });
        setF((x) => x && { ...x, profile: { ...x.profile, cvName: undefined, cvSize: undefined, cvPublic: false } });
      }
      showToast({ body: REMOVED[kind] });
      return;
    }
    try {
      takeServer(await api<Extra>(`/me/${kind}`, { method: "DELETE" }));
      showToast({ body: REMOVED[kind] });
    } catch (e) {
      showToast({ body: (e as Error).message });
    }
  };
  const share = async (cvPublic: boolean) => {
    if (isDemo) {
      writeDemoExtra({ ...readDemoExtra(), cvPublic });
      setP({ cvPublic });
      setMe((m) => m && { ...m, profile: { ...m.profile, cvPublic } });
      return;
    }
    try {
      await api("/me", { method: "PATCH", body: { profile: { cvPublic } } });
      setP({ cvPublic });
      setMe({ ...me, profile: { ...me.profile, cvPublic } });
    } catch (e) {
      showToast({ body: (e as Error).message });
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const body: Record<string, unknown> = {};
      for (const k of keys) body[k] = p[k] ?? (["skills", "interests", "languages", "lookingFor"].includes(k) ? [] : "");
      if (isDemo) {
        const nextExtra = { ...readDemoExtra(), ...(body as Extra) };
        writeDemoExtra(nextExtra);
        const nextMe: Me = { ...f, profile: { ...f.profile, ...(body as Extra) } };
        setMe(nextMe);
        setF(nextMe);
        saveProfile({ name: f.name, username: f.username, university: f.university, department: f.department, year: f.year });
        setNameParts(null);
        showToast({ body: "Profile saved." });
        return;
      }
      const saved = await api<Me>("/me", { method: "PATCH", body: { name: f.name, username: f.username, department: f.department, year: f.year, profile: body } });
      setMe(saved);
      setF(saved);
      setNameParts(null);
      saveProfile({ name: saved.name, username: saved.username, university: saved.university, department: saved.department, year: saved.year });
      showToast({ body: "Profile saved." });
    } catch (e) {
      showToast({ body: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const idCardPhoto = isDemo
    ? demoIdCard
    : p.idCardV
      ? `${API}/files/${encodeURIComponent(me.username)}/idcard?v=${p.idCardV}`
      : undefined;
  const idCardBackPhoto = isDemo
    ? demoIdCardBack
    : p.idCardBackV
      ? `${API}/files/${encodeURIComponent(me.username)}/idcardback?v=${p.idCardBackV}`
      : undefined;

  const photo = isDemo
    ? demoAvatar
    : p.avatarV
      ? `${API}/files/${encodeURIComponent(me.username)}/avatar?v=${p.avatarV}`
      : undefined;
  const weightedSteps: { label: string; done: boolean; weight: number }[] = [
    { label: "Add a photo", done: Boolean(photo || p.avatarV), weight: 15 },
    { label: "Write a headline", done: Boolean(p.headline), weight: 10 },
    { label: "Write a short About", done: Boolean(p.bio), weight: 15 },
    { label: "Add at least 3 skills", done: (p.skills?.length ?? 0) >= 3, weight: 15 },
    { label: "Say what you are looking for", done: Boolean(p.lookingFor?.length), weight: 10 },
    { label: "Add a link", done: Boolean(p.github || p.linkedin || p.portfolio), weight: 10 },
    { label: "Upload your CV", done: Boolean(p.cvName), weight: 15 },
    {
      label: "Upload both sides of ID card",
      done: Boolean((idCardPhoto || p.idCardV) && (idCardBackPhoto || p.idCardBackV)),
      weight: 10,
    },
  ];
  const percent = weightedSteps.reduce((sum, s) => sum + (s.done ? s.weight : 0), 0);
  const remainingPct = 100 - percent;
  return (
    <VStack gap={6}>
      {crop && <PhotoCropper file={crop} onCancel={() => setCrop(null)} onDone={(cropped) => { setCrop(null); upload("avatar", cropped); }} />}
      <Dialog isOpen={previewOpen} onOpenChange={setPreviewOpen} width={740}>
        <DialogHeader
          title="Profile Preview"
          subtitle="Structured view of what peers and recruiters see."
          onOpenChange={setPreviewOpen}
        />
        <div className="max-h-[calc(78vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-2xl border border-blue-500/20 bg-blue-500/[0.04] p-1.5">
            <button
              type="button"
              onClick={() => setPreviewMode("peer")}
              className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all ${
                previewMode === "peer"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-secondary hover:bg-blue-500/10 hover:text-primary"
              }`}
            >
              <Users className="size-4" aria-hidden />
              Peer View
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("recruiter")}
              className={`flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-semibold transition-all ${
                previewMode === "recruiter"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-secondary hover:bg-blue-500/10 hover:text-primary"
              }`}
            >
              <Briefcase className="size-4" aria-hidden />
              Recruiter View
            </button>
          </div>

          <div className="glass-card overflow-hidden rounded-2xl border border-blue-500/20">
            {/* Clean blue hero banner */}
            <div className="relative border-b border-blue-500/15 bg-gradient-to-r from-blue-600/18 via-blue-500/10 to-sky-400/10 px-6 py-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <span className="glass-avatar-ring inline-flex shrink-0 rounded-full">
                    <Avatar name={f.name || me.name} src={photo} size={72} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[21px] font-semibold tracking-tight text-primary">
                        {f.name || me.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/12 px-2 py-0.5 text-[11.5px] font-semibold text-blue-600 dark:text-blue-300">
                        <BadgeCheck className="size-3.5" aria-hidden />
                        Verified
                      </span>
                      {showSupporterBadge && <SupporterBadge compact />}
                    </div>
                    <p className="mt-0.5 text-[13px] text-secondary">@{f.username}</p>
                    {p.headline && (
                      <p className="mt-1.5 text-[14px] font-medium text-primary/95">{p.headline}</p>
                    )}
                  </div>
                </div>
                <span className="rounded-full border border-blue-500/25 bg-blue-500/10 px-3 py-1 text-[11.5px] font-semibold text-blue-700 dark:text-blue-200">
                  {previewMode === "peer" ? "Find Peers" : "Applicant Card"}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-5 p-6">
              {/* Structured quick facts grid */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">University</p>
                  <p className="mt-1 truncate text-[13.5px] font-medium text-primary">{f.university || "—"}</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Department</p>
                  <p className="mt-1 truncate text-[13.5px] font-medium text-primary">{f.department || "—"}</p>
                </div>
                <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Year of Study</p>
                  <p className="mt-1 truncate text-[13.5px] font-medium text-primary">{f.year || "—"}</p>
                </div>
                {p.hometown && (
                  <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Hometown</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 truncate text-[13.5px] font-medium text-primary">
                      <MapPin className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                      {p.hometown}
                    </p>
                  </div>
                )}
                {previewMode === "recruiter" && (
                  <>
                    <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03] sm:col-span-2 lg:col-span-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Contact Email</p>
                      <p className="mt-1 truncate text-[13.5px] font-medium text-primary">
                        {me.email || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-black/[0.02] px-3.5 py-3 dark:bg-white/[0.03]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Profile Strength</p>
                      <p className="mt-1 text-[13.5px] font-semibold text-blue-600 dark:text-blue-300">
                        {percent}% complete
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* About section */}
              {p.bio?.trim() && (
                <div className="rounded-xl border border-border/70 bg-black/[0.02] p-4 dark:bg-white/[0.03]">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-secondary">About</p>
                  <p className="text-[14px] leading-relaxed text-primary/95">
                    {p.bio.trim()}
                  </p>
                </div>
              )}

              {/* Looking for */}
              {(p.lookingFor?.length ?? 0) > 0 && (
                <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.04] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-secondary">
                    {previewMode === "peer" ? "Looking for" : "Open to"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(p.lookingFor ?? []).map((item) => (
                      <Badge key={item} label={item} variant="blue" />
                    ))}
                  </div>
                </div>
              )}

              {/* Skills & Interests */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.04] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-secondary">
                    Skills ({p.skills?.length ?? 0})
                  </p>
                  {(p.skills?.length ?? 0) > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(p.skills ?? []).map((sk) => {
                        const Icon = skillIcon(sk);
                        return (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/25 bg-blue-500/12 px-2.5 py-1 text-[12px] font-medium text-blue-700 dark:text-blue-300"
                          >
                            <Icon className="size-3.5" aria-hidden />
                            {sk}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[12.5px] text-secondary">No skills added yet.</p>
                  )}
                </div>

                {previewMode === "peer" ? (
                  <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.04] p-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-secondary">
                      Interests ({p.interests?.length ?? 0})
                    </p>
                    {(p.interests?.length ?? 0) > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {(p.interests ?? []).map((it) => {
                          const Icon = interestIcon(it);
                          return (
                            <span
                              key={it}
                              className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/20 bg-blue-500/[0.08] px-2.5 py-1 text-[12px] font-medium text-primary"
                            >
                              <Icon className="size-3.5 text-blue-600 dark:text-blue-400" aria-hidden />
                              {it}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[12.5px] text-secondary">No interests added yet.</p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.04] p-3.5">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-secondary">
                      Languages ({p.languages?.length ?? 0})
                    </p>
                    {(p.languages?.length ?? 0) > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {(p.languages ?? []).map((lang) => (
                          <span
                            key={lang}
                            className="inline-flex items-center rounded-full border border-blue-500/20 bg-blue-500/[0.08] px-2.5 py-1 text-[12px] font-medium text-primary"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[12.5px] text-secondary">No languages listed yet.</p>
                    )}
                  </div>
                )}
              </div>

              {/* Recruiter CV Attachment */}
              {previewMode === "recruiter" && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-500/20 bg-blue-500/[0.06] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-blue-600/15 text-blue-600 dark:text-blue-400">
                      <FileText className="size-4.5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">Resume / CV</p>
                      <p className="truncate text-[13.5px] font-medium text-primary">
                        {p.cvName || "No CV uploaded yet"}
                      </p>
                    </div>
                  </div>
                  {p.cvName && !isDemo ? (
                    <a
                      href={`${API}/files/${encodeURIComponent(me.username)}/cv`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-blue-700"
                    >
                      Open CV
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  ) : (
                    <Badge
                      label={p.cvName ? "Attached" : "Missing"}
                      variant={p.cvName ? "green" : "blue"}
                    />
                  )}
                </div>
              )}

              {/* Links */}
              {(p.github || p.linkedin || p.portfolio) && (
                <div className="rounded-xl border border-blue-500/15 bg-blue-500/[0.04] p-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-secondary">Links &amp; Portfolio</p>
                  <div className="flex flex-wrap gap-2">
                    {p.github && (
                      <a
                        href={p.github}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-500/10 px-3 py-1.5 text-[12.5px] font-medium text-blue-700 transition-colors hover:bg-blue-500/20 dark:text-blue-300"
                      >
                        <Globe className="size-3.5" aria-hidden /> GitHub <ExternalLink className="size-3" aria-hidden />
                      </a>
                    )}
                    {p.linkedin && (
                      <a
                        href={p.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-500/10 px-3 py-1.5 text-[12.5px] font-medium text-blue-700 transition-colors hover:bg-blue-500/20 dark:text-blue-300"
                      >
                        <Globe className="size-3.5" aria-hidden /> LinkedIn <ExternalLink className="size-3" aria-hidden />
                      </a>
                    )}
                    {p.portfolio && (
                      <a
                        href={p.portfolio}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/25 bg-blue-500/10 px-3 py-1.5 text-[12.5px] font-medium text-blue-700 transition-colors hover:bg-blue-500/20 dark:text-blue-300"
                      >
                        <Globe className="size-3.5" aria-hidden /> Portfolio <ExternalLink className="size-3" aria-hidden />
                      </a>
                    )}
                  </div>
                </div>
              )}

              <p className="pt-1 text-center text-[11.5px] text-secondary">
                {previewMode === "peer"
                  ? "Your email and phone number stay private and are never shown to peers."
                  : "Recruiters see this structured applicant snapshot and your attached CV when you apply."}
              </p>
            </div>
          </div>
        </div>
      </Dialog>
      <Card padding={6} width="100%">
        <VStack gap={4}>
          <div>
            <ProgressBar label="Profile complete" value={percent} hasValueLabel />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-secondary">
              <span>
                {remainingPct === 0
                  ? "All set — your profile is 100% complete!"
                  : `${remainingPct}% remaining. Complete any item below to boost your profile.`}
              </span>
            </div>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {weightedSteps.map((s) => (
              <li
                key={s.label}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12.5px] transition-colors ${
                  s.done
                    ? "border-emerald-500/30 bg-emerald-500/[0.07] text-primary"
                    : "border-border/80 bg-black/[0.02] text-secondary dark:bg-white/[0.03]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {s.done ? (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-500" aria-hidden />
                  ) : (
                    <Circle className="size-4 shrink-0 opacity-45" aria-hidden />
                  )}
                  <span className={`truncate ${s.done ? "font-medium text-primary" : ""}`}>
                    {s.label}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                    s.done
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-accent-bg/12 text-accent"
                  }`}
                >
                  {s.done ? "Done" : `+${s.weight}%`}
                </span>
              </li>
            ))}
          </ul>
        </VStack>
      </Card>

      <Group
        title="Profile"
        description="Shown next to your name on your dashboard, in chats and in Find Peers."
        action={
          <Button
            label="Preview"
            size="sm"
            variant="ghost"
            icon={<Eye className="size-4" />}
            tooltip="See your profile the way peers and recruiters do"
            onClick={() => {
              setPreviewMode("peer");
              setPreviewOpen(true);
            }}
          />
        }
      >
        <div className="flex flex-wrap items-center gap-8">
          <HStack gap={4} vAlign="center">
            <Avatar name={f.name} src={photo} size={96} />
            <VStack gap={2}>
              <HStack gap={2}>
                <Button label={photo ? "Change photo" : "Upload photo"} variant="secondary" icon={<Upload className="size-4" />} onClick={() => photoInput.current?.click()} />
                {photo && <Button label="Remove" variant="ghost" onClick={() => remove("avatar")} />}
              </HStack>
              <Text type="supporting" color="secondary">PNG, JPEG or WebP. You can move and zoom it before it is saved.</Text>
            </VStack>
            <input ref={photoInput} type="file" accept={PHOTO_TYPES.join(",")} hidden onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          </HStack>

          {/* Student ID: liquid glass blue Front & Back slots right after the profile photo upload */}
          <div className="flex flex-col items-center gap-2.5">
            <span className="inline-flex items-center justify-center gap-1.5 text-center text-[13.5px] font-semibold text-primary">
              <Upload className="size-4 text-blue-500" aria-hidden />
              <span>Upload Student ID Card</span>
            </span>
            <div className="flex flex-wrap items-start gap-3.5">
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => idCardInput.current?.click()}
                  aria-label={idCardPhoto ? "Replace front of university ID card" : "Upload front of university ID card"}
                  className="group relative grid aspect-[85.6/54] w-40 sm:w-44 place-items-center overflow-hidden rounded-2xl border border-blue-400/45 bg-gradient-to-br from-blue-500/16 via-blue-400/10 to-sky-400/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_-12px_rgba(37,99,235,0.35)] backdrop-blur-md transition-all hover:border-blue-500/70 hover:from-blue-500/24 hover:via-blue-400/16 hover:to-sky-400/20 focus-visible:outline-2 focus-visible:outline-accent dark:border-blue-400/35 dark:from-blue-500/22 dark:via-blue-500/10 dark:to-blue-600/16 dark:shadow-[inset_0_1px_0_rgba(147,197,253,0.25),0_10px_28px_-12px_rgba(37,99,235,0.45)]"
                >
                  {idCardPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={idCardPhoto} alt="University ID card, front" className="size-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-1.5 text-[12.5px] font-semibold text-blue-700 transition-colors group-hover:text-blue-800 dark:text-blue-200 dark:group-hover:text-white">
                      <Upload className="size-5 text-blue-600 dark:text-blue-300" aria-hidden />
                      <span>Front</span>
                    </span>
                  )}
                </button>
                {idCardPhoto && (
                  <div className="flex items-center justify-between px-1 text-[11.5px]">
                    <span className="font-medium text-secondary">Front</span>
                    <button
                      type="button"
                      onClick={() => remove("idcard")}
                      className="font-medium text-secondary transition-colors hover:text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <input
                  ref={idCardInput}
                  type="file"
                  accept={PHOTO_TYPES.join(",")}
                  hidden
                  onChange={(e) => {
                    upload("idcard", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => idCardBackInput.current?.click()}
                  aria-label={idCardBackPhoto ? "Replace back of university ID card" : "Upload back of university ID card"}
                  className="group relative grid aspect-[85.6/54] w-40 sm:w-44 place-items-center overflow-hidden rounded-2xl border border-blue-400/45 bg-gradient-to-br from-blue-500/16 via-blue-400/10 to-sky-400/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_8px_24px_-12px_rgba(37,99,235,0.35)] backdrop-blur-md transition-all hover:border-blue-500/70 hover:from-blue-500/24 hover:via-blue-400/16 hover:to-sky-400/20 focus-visible:outline-2 focus-visible:outline-accent dark:border-blue-400/35 dark:from-blue-500/22 dark:via-blue-500/10 dark:to-blue-600/16 dark:shadow-[inset_0_1px_0_rgba(147,197,253,0.25),0_10px_28px_-12px_rgba(37,99,235,0.45)]"
                >
                  {idCardBackPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={idCardBackPhoto} alt="University ID card, back" className="size-full object-cover" />
                  ) : (
                    <span className="flex flex-col items-center gap-1.5 text-[12.5px] font-semibold text-blue-700 transition-colors group-hover:text-blue-800 dark:text-blue-200 dark:group-hover:text-white">
                      <Upload className="size-5 text-blue-600 dark:text-blue-300" aria-hidden />
                      <span>Back</span>
                    </span>
                  )}
                </button>
                {idCardBackPhoto && (
                  <div className="flex items-center justify-between px-1 text-[11.5px]">
                    <span className="font-medium text-secondary">Back</span>
                    <button
                      type="button"
                      onClick={() => remove("idcardback")}
                      className="font-medium text-secondary transition-colors hover:text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <input
                  ref={idCardBackInput}
                  type="file"
                  accept={PHOTO_TYPES.join(",")}
                  hidden
                  onChange={(e) => {
                    upload("idcardback", e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </Group>

      <Group title="Basics" description="Your name and where you study. Your university comes from your verified student email.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="First name" value={firstName} onChange={(v) => setNamePart(0, v)} autoComplete="given-name" />
          <TextInput label="Last name" value={lastName} onChange={(v) => setNamePart(1, v)} autoComplete="family-name" />
          <TextInput
            label="Username"
            value={f.username}
            onChange={(v) => setF({ ...f, username: v.toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 20) })}
            autoComplete="username"
            description="3 to 20 lowercase letters, numbers, dots or underscores. It must not be taken."
          />
          <Selector label="Department" options={departments} hasSearch searchPlaceholder="Search departments" value={f.department || undefined} onChange={(v) => setF({ ...f, department: v ?? "" })} />
          <Selector label="Year of study" options={YEARS} value={f.year || undefined} onChange={(v) => setF({ ...f, year: v ?? "" })} />
          <Selector
            label="Hometown"
            placeholder="Choose your district"
            options={[
              "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
              "Brahmanbaria", "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga",
              "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni",
              "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
              "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna",
              "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat",
              "Madaripur", "Magura", "Manikganj", "Meherpur", "Moulvibazar",
              "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj",
              "Narsingdi", "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna",
              "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi",
              "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur",
              "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
            ]}
            hasSearch
            searchPlaceholder="Search districts"
            value={p.hometown || undefined}
            onChange={(v) => setP({ hometown: v ?? "" })}
            isOptional
          />
        </div>
      </Group>

      <Group title="About You" description="A short introduction other students see first.">
        <TextInput label="Headline" description="One line under your name, like “CSE student · Robotics club”." value={p.headline ?? ""} onChange={(v) => setP({ headline: v.slice(0, 120) })} isOptional width="100%" />
        <TextArea label="About" rows={4} maxLength={500} value={p.bio ?? ""} onChange={(v) => setP({ bio: v })} isOptional width="100%" />
      </Group>

      <Group title="Skills And Interests" description="Teams in Find Peers search by these. Press Enter to add a word.">
        <Words label="Skills" hint="Up to 20, for example Python, Figma, PCB design." value={p.skills ?? []} onChange={(skills) => setP({ skills })} max={20} suggestions={SKILL_OPTIONS} iconFor={skillIcon} />
        <Words label="Interests" hint="Up to 10." value={p.interests ?? []} onChange={(interests) => setP({ interests })} max={10} suggestions={INTEREST_OPTIONS} iconFor={interestIcon} />
        <Words label="Languages" hint="Up to 8, for example Bangla, English." value={p.languages ?? []} onChange={(languages) => setP({ languages })} max={8} suggestions={LANGUAGE_OPTIONS} />
      </Group>

      <Group title="Looking For" description="Pick everything you would say yes to.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Looking for">
          {LOOKING_FOR.map((o) => {
            const on = (p.lookingFor ?? []).includes(o);
            return (
              <ToggleButton key={o} size="sm" label={o} isPressed={on} onPressedChange={() => setP({ lookingFor: on ? (p.lookingFor ?? []).filter((x) => x !== o) : [...(p.lookingFor ?? []), o] })}>
                {o}
              </ToggleButton>
            );
          })}
        </div>
      </Group>

      <Group title="Links" description="Where people can see your work. Only https links are accepted.">
        <div className="grid gap-4">
          <TextInput label="GitHub" placeholder="https://github.com/you" value={p.github ?? ""} onChange={(v) => setP({ github: v })} isOptional width="100%" />
          <TextInput label="LinkedIn" placeholder="https://www.linkedin.com/in/you" value={p.linkedin ?? ""} onChange={(v) => setP({ linkedin: v })} isOptional width="100%" />
          <TextInput label="Portfolio or website" placeholder="https://" value={p.portfolio ?? ""} onChange={(v) => setP({ portfolio: v })} isOptional width="100%" />
        </div>
      </Group>

      <Group title="CV" description="Upload a PDF to keep it with your profile. Nobody can open it unless you share it below.">
        {p.cvName ? (() => {
          const cvDownloadUrl = isDemo
            ? demoCvUrl
            : p.cvV
              ? `${API}/files/${encodeURIComponent(me.username)}/cv?v=${p.cvV}`
              : null;
          const cvPreviewUrl = isDemo
            ? demoCvUrl
            : p.cvV
              ? `${API}/files/${encodeURIComponent(me.username)}/cv?v=${p.cvV}&inline=1#view=FitH`
              : null;
          return (
            <VStack gap={3}>
              <HStack gap={3} vAlign="center" wrap="wrap">
                <FileText className="size-5 text-secondary" aria-hidden />
                <VStack gap={0.5}>
                  {cvDownloadUrl ? (
                    <NextLink href={cvDownloadUrl} target="_blank" rel="noopener noreferrer" className="text-[14px] font-medium text-accent hover:underline">
                      {p.cvName}
                    </NextLink>
                  ) : (
                    <span className="text-[14px] font-medium text-primary">{p.cvName}</span>
                  )}
                  <Text type="supporting" color="secondary">{kb(p.cvSize ?? 0)}</Text>
                </VStack>
                {cvPreviewUrl && (
                  <Button
                    label={showCvPreview ? "Hide preview" : "Preview"}
                    variant="ghost"
                    size="sm"
                    icon={showCvPreview ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    onClick={() => setShowCvPreview((v) => !v)}
                  />
                )}
                {cvPreviewUrl && (
                  <NextLink
                    href={cvPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-secondary transition-colors hover:bg-wash hover:text-primary"
                  >
                    <ExternalLink className="size-3.5" aria-hidden />
                    Open
                  </NextLink>
                )}
                <Button label="Replace" variant="secondary" size="sm" onClick={() => cvInput.current?.click()} />
                <Button label="Remove" variant="ghost" size="sm" onClick={() => remove("cv")} />
              </HStack>
              {cvPreviewUrl && showCvPreview && (
                <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-xs">
                  <iframe
                    src={cvPreviewUrl}
                    title={`Preview of ${p.cvName}`}
                    className="h-[460px] w-full bg-white"
                  />
                </div>
              )}
            </VStack>
          );
        })() : (
          <HStack gap={3} vAlign="center">
            <Button label="Upload CV" variant="secondary" icon={<Upload className="size-4" />} onClick={() => cvInput.current?.click()} />
            <Text type="supporting" color="secondary">PDF, up to 5 MB.</Text>
          </HStack>
        )}
        <input ref={cvInput} type="file" accept="application/pdf" hidden onChange={(e) => { upload("cv", e.target.files?.[0]); e.target.value = ""; }} />
        <Switch
          label="Let other students download my CV"
          description="Off by default: only you can open it."
          value={!!p.cvPublic && !!p.cvName}
          onChange={share}
          isDisabled={!p.cvName}
          labelPosition="start"
          labelSpacing="spread"
        />
      </Group>

      {changed && (
        <div className="glass-popover sticky bottom-4 z-10 flex items-center justify-between gap-3 rounded-2xl border border-border px-4 py-3">
          <Text type="supporting" color="secondary">You have unsaved changes.</Text>
          <HStack gap={2}>
            <Button label="Discard" variant="ghost" onClick={() => { setF(me); setNameParts(null); }} />
            <Button label="Save profile" variant="primary" onClick={save} isDisabled={busy} />
          </HStack>
        </div>
      )}
    </VStack>
  );
}
