"use client";

// Split screen: a Campus Blue brand panel with the steps on the left, the form on the right (form only on small screens).
import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import NextLink from "next/link";
import { VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { Link } from "@astryxdesign/core/Link";
import {
  Typeahead,
  TypeaheadItem,
  createStaticSource,
} from "@astryxdesign/core/Typeahead";
import { ArrowLeft, Briefcase, Check, GraduationCap, MailCheck, Megaphone } from "lucide-react";
import { usePortalStore } from "@/components/portals/portal-store";
import { Wordmark } from "@/components/landing/wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { allUniversities, universities } from "@/components/landing/universities";
import { UniMark } from "@/components/landing/uni-mark";
import { departments, YEARS } from "@/components/auth/departments";
import { clearProfile, saveProfile } from "@/components/dashboard/profile-store";
import { saveMe, type Me } from "@/components/dashboard/use-me";
import { primeBootstrapCache } from "@/lib/api-cache";
import { students } from "@/components/dashboard/samples";
import {
  GENDERS,
  MIN_PASSWORD,
  checkProfile,
  isDemo,
  hasDemoLogin,
  DEMO_LOGIN,
  requestCode,
  requestReset,
  confirmReset,
  signIn,
  signUp,
  verifyCode,
  type Profile,
} from "@/lib/auth";

type Mode = "sign-up" | "sign-in";
type Uni = { id: string; label: string };
type Field = keyof Profile | "firstName" | "lastName" | "confirm" | "identifier" | "code" | "form";

const DEMO_ACCOUNTS_KEY = "universe:demo-accounts-v1";
type StoredDemoProfile = {
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  email?: string;
};

function readDemoAccounts(): StoredDemoProfile[] {
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredDemoProfile[]) : [];
  } catch {
    return [];
  }
}

function saveDemoAccount(acc: StoredDemoProfile) {
  try {
    const list = readDemoAccounts().filter(
      (a) =>
        a.username.toLowerCase() !== acc.username.toLowerCase() &&
        (!acc.email || a.email?.toLowerCase() !== acc.email.toLowerCase()),
    );
    localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify([acc, ...list]));
  } catch {}
}

function resolveDemoSignIn(identifier: string): StoredDemoProfile {
  const id = identifier.trim().toLowerCase();
  const fromSaved = readDemoAccounts().find(
    (a) => a.username.toLowerCase() === id || a.email?.toLowerCase() === id,
  );
  if (fromSaved) return fromSaved;

  const localPart = id.includes("@") ? id.split("@")[0] : id;
  const fromStudent = students.find(
    (s) =>
      s.username.toLowerCase() === id ||
      s.username.toLowerCase() === localPart ||
      s.id.toLowerCase() === localPart,
  );
  if (fromStudent) {
    return {
      name: fromStudent.name,
      username: fromStudent.username,
      university: fromStudent.university,
      department: fromStudent.department,
      year: fromStudent.year,
    };
  }

  if (id === DEMO_LOGIN.identifier.toLowerCase() || localPart === "faisal_uv") {
    return {
      name: "Faisal Rahman",
      username: "faisal_uv",
      university: "BUET",
      department: "Computer Science and Engineering (CSE)",
      year: "2nd year",
    };
  }

  if (localPart === "tanvir" || localPart === "tanvir_01") {
    return {
      name: "Tanvir Ahmed",
      username: "tanvir_01",
      university: "BUET",
      department: "Computer Science and Engineering (CSE)",
      year: "2nd year",
    };
  }

  const domain = id.includes("@") ? id.split("@")[1] : "";
  const matchedUni = universities.find((u) =>
    domain.includes(u.short.toLowerCase()),
  );
  const prettyName = localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

  return {
    name: prettyName || "Student",
    username: localPart.replace(/[^a-z0-9._]/g, "") || "student",
    university: matchedUni?.short ?? "BUET",
    department: "Computer Science and Engineering (CSE)",
    year: "2nd year",
    email: id.includes("@") ? id : undefined,
  };
}

const search = createStaticSource<Uni>(
  allUniversities.filter((u) => u.web).map((u) => ({ id: u.short, label: u.name })),
  { keywords: (item) => [item.id] },
);

const CODE = /^\d{6}$/;

const omit = <T extends object>(o: T, ...keys: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k))) as T;

/** Moves focus to the first field with an error once it has rendered */
const focusFirstError = () =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus(),
  );

// What the left side tells you, per page
const guides = {
  "sign-up": {
    title: "Join in three steps",
    lead: "Students only. Every account is checked.",
    steps: [
      ["Your details", "Your name and a username."],
      ["Verify your email", "A 6-digit code to your university address."],
      ["You're in", "Rides, accommodation, teammates and the marketplace."],
    ],
    note: "Your phone and address stay private.",
  },
  "sign-in": {
    title: "Welcome back",
    lead: "Verified students only.",
    steps: [
      ["Email or username", "Either works with your password."],
      ["Checked accounts", "Everyone verified a university email."],
      ["New here?", "Join with your university email."],
    ],
    note: "",
  },
} as const;

/** A compact titled group of fields laid out cleanly in two columns */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2 border-t border-black/[0.06] pt-2.5 first:border-t-0 first:pt-0 dark:border-white/[0.08]">
      <legend className="pr-2 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-accent">
        {title}
      </legend>
      <div className="grid grid-cols-1 gap-x-3.5 gap-y-2 sm:grid-cols-2">
        {children}
      </div>
    </fieldset>
  );
}

// A few campuses joined up, as on the landing map: white lines and nodes on the blue panel
const NODES = [
  [300, 70],
  [390, 150],
  [240, 175],
  [350, 260],
  [440, 50],
  [190, 95],
  [460, 230],
  [270, 300],
] as const;
const LINKS = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 4],
  [0, 5],
  [1, 6],
  [3, 6],
  [4, 1],
  [2, 5],
  [3, 7],
  [2, 7],
] as const;

function NetworkMotif() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 480 340"
      className="pointer-events-none absolute -right-8 top-6 w-[72%] text-white"
    >
      {LINKS.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={NODES[a][0]}
          y1={NODES[a][1]}
          x2={NODES[b][0]}
          y2={NODES[b][1]}
          stroke="currentColor"
          strokeOpacity={0.28}
          strokeWidth={1.25}
        />
      ))}
      {NODES.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={i === 0 ? 7 : 4.5}
          fill="currentColor"
          fillOpacity={i === 0 ? 0.9 : 0.55}
        />
      ))}
    </svg>
  );
}

/** Sign-up: profile and password, then a 6-digit code to the university email. Sign-in: email or username and password. */
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  useEffect(() => {
    document.body.style.pointerEvents = "";
    document.body.style.overflow = "";
    document.body.removeAttribute("data-scroll-locked");
    document.documentElement.classList.add("ready");
  }, []);
  const portal = usePortalStore();
  const [role, setRole] = useState<"student" | "employer" | "advertiser">("student");
  const [orgName, setOrgName] = useState("");
  const [orgEmail, setOrgEmail] = useState("");
  const [orgPassword, setOrgPassword] = useState("");
  const [orgContact, setOrgContact] = useState("");
  const [orgCategory, setOrgCategory] = useState("");
  const [orgWebsite, setOrgWebsite] = useState("");
  const [orgError, setOrgError] = useState("");
  const [step, setStep] = useState<"form" | "code" | "done">("form");
  const [adminMode, setAdminMode] = useState(false);
  // Forgot password, inside sign-in: ask for the account, then the emailed code and a new password
  const [reset, setReset] = useState<null | "request" | "code">(null);
  const [pickedUniversity, setPickedUniversity] = useState<Uni | null>(null);
  const prefilledShort = useSyncExternalStore(
    () => () => {},
    () =>
      mode === "sign-up"
        ? (new URLSearchParams(window.location.search).get("university") ?? "")
        : "",
    () => "",
  );
  const prefilledMatch = prefilledShort
    ? allUniversities.find(
        (x) => x.short.toLowerCase() === prefilledShort.trim().toLowerCase(),
      )
    : undefined;
  const university =
    pickedUniversity ??
    (prefilledMatch ? { id: prefilledMatch.short, label: prefilledMatch.name } : null);
  const setUniversity = (u: Uni | null) => setPickedUniversity(u);
  const [f, setF] = useState({
    firstName: "",
    lastName: "",
    username: "",
    gender: "",
    email: "",
    department: "",
    year: "",
    password: "",
    confirm: "",
    identifier: "",
    code: "",
  });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof f) => (v: string) => {
    setF((prev) => ({ ...prev, [key]: v }));
    setErrors((prev) => omit(prev, key, "form"));
  };
  const status = (key: Field) =>
    errors[key] ? { type: "error" as const, message: errors[key] } : undefined;

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch (e) {
      setErrors({ form: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const profile = (): Profile => ({
    name: [f.firstName.trim(), f.lastName.trim()].filter(Boolean).join(" "),
    username: f.username,
    gender: f.gender,
    university: university?.id ?? "",
    email: f.email.trim(),
    department: f.department.trim(),
    year: f.year,
    password: f.password,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "sign-in" && reset === "request") {
      if (!f.identifier.trim()) {
        setErrors({ identifier: "Enter your email or username." });
        return focusFirstError();
      }
      return run(async () => {
        await requestReset(f.identifier.trim());
        setReset("code");
        setNotice("If that account exists, a 6-digit code is on its way to its registered email.");
      });
    }
    if (mode === "sign-in" && reset === "code") {
      const next: typeof errors = {};
      if (!CODE.test(f.code)) next.code = "Enter the 6 digits from the email.";
      if (f.password.length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
      if (f.confirm !== f.password) next.confirm = "The passwords don't match.";
      setErrors(next);
      if (Object.keys(next).length) return focusFirstError();
      return run(async () => {
        await confirmReset(f.identifier.trim(), f.code, f.password);
        setReset(null);
        setF((prev) => ({ ...prev, code: "", password: "", confirm: "" }));
        setNotice("Password changed. Sign in with your new password.");
      });
    }
    if (role !== "student" && !adminMode && !reset) {
      if (!orgEmail.trim()) return setOrgError("Enter your work email address.");
      if (!orgPassword) return setOrgError("Enter your password.");
      if (mode === "sign-up" && !orgName.trim()) {
        return setOrgError(role === "employer" ? "Enter your company name." : "Enter your brand name.");
      }
      setOrgError("");
      const account = {
        mode: role === "employer" ? ("recruiter" as const) : ("advertiser" as const),
        name: orgContact.trim() || orgEmail.split("@")[0] || (role === "employer" ? "Employer" : "Advertiser"),
        email: orgEmail.trim(),
        organization: orgName.trim() || (role === "employer" ? "Partner Company" : "Campus Partner"),
        industryOrCategory: orgCategory.trim() || (role === "employer" ? "Technology" : "Café / Food"),
        website: orgWebsite.trim(),
        location: "Dhaka",
      };
      if (role === "employer") {
        portal.setRecruiterAccount(account);
        router.push("/recruit");
      } else {
        portal.setAdvertiserAccount(account);
        router.push("/advertise");
      }
      return;
    }
    if (mode === "sign-in") {
      const next: typeof errors = {};
      if (!f.identifier.trim())
        next.identifier = "Enter your email or username.";
      if (!f.password) next.password = "Enter your password.";
      setErrors(next);
      if (Object.keys(next).length) return focusFirstError();
      return run(async () => {
        const id = f.identifier.trim();
        if (isDemo && !adminMode && id.toLowerCase() === "universe_admin") {
          throw new Error("Admin accounts cannot sign in as a student. Use “Sign in as admin”.");
        }
        const res = (await signIn(
          id,
          f.password,
          adminMode ? "admin" : "student",
        )) as { me?: Me } | undefined;
        if (isDemo) {
          saveProfile(resolveDemoSignIn(id));
        } else {
          clearProfile();
          if (res?.me) saveMe(res.me);
          void primeBootstrapCache();
        }
        router.replace(adminMode ? "/admin" : "/dashboard");
      });
    }
    if (step === "form") {
      const next: Partial<Record<Field, string>> = omit(
        checkProfile({ ...profile(), confirm: f.confirm }),
        "name",
      );
      if (!f.firstName.trim()) next.firstName = "Enter your first name.";
      if (!f.lastName.trim()) next.lastName = "Enter your last name.";
      setErrors(next);
      if (Object.keys(next).length) return focusFirstError();
      return run(async () => {
        await signUp(profile());
        setStep("code");
      });
    }
    if (!CODE.test(f.code)) {
      setErrors({ code: "Enter the 6 digits from the email." });
      return focusFirstError();
    }
    run(async () => {
      await verifyCode(profile().email, f.code);
      const { name, username, university, department, year, email } = profile();
      saveDemoAccount({ name, username, university, department, year, email });
      saveProfile({ name, username, university, department, year });
      try {
        localStorage.setItem("universe:onboarding-tour", "pending");
        localStorage.removeItem("universe:onboarding-done");
      } catch {}
      setStep("done");
    });
  };

  const resend = () =>
    run(async () => {
      await requestCode(profile().email);
      setNotice("A new code is on its way.");
    });

  const g = guides[mode];
  const title =
    step === "done"
      ? mode === "sign-up"
        ? "You're verified"
        : "You're signed in"
      : step === "code"
        ? "Check your email"
        : mode === "sign-up"
          ? "Sign Up"
          : "Sign In";

  const logos = universities.slice(0, 5);
  const Icon = step === "done" ? Check : step === "code" ? MailCheck : null;

  return (
    <main
      className={`auth-form auth-glass-shell min-h-svh lg:grid lg:place-items-center lg:px-6 lg:py-4 ${
        adminMode ? "admin-red-shell" : ""
      }`}
    >
      <div className="grid min-h-svh w-full lg:min-h-[760px] lg:max-w-[1120px] lg:grid-cols-[minmax(340px,400px)_minmax(0,1fr)] lg:items-stretch lg:gap-3 lg:rounded-[2.25rem] lg:border lg:border-white/50 lg:bg-white/20 lg:p-2.5 lg:shadow-[0_28px_80px_-24px_rgba(15,23,42,0.18)] lg:backdrop-blur-xl dark:lg:border-white/10 dark:lg:bg-white/[0.03]">
        {/* Brand side: glossy Campus Blue glass panel with the network motif. Hidden on small screens */}
        <aside className="auth-glass-brand relative hidden flex-col justify-between gap-6 overflow-hidden rounded-[1.75rem] p-8 text-on-accent lg:flex">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.18)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:linear-gradient(200deg,black,transparent_65%)]"
        />
        <NetworkMotif />
        <div className="relative flex items-center justify-between gap-3">
          <Link href="/" aria-label="UniVerse BD home">
            <Wordmark inverse className="relative text-[24px]" />
          </Link>
          {step === "form" && (
            <nav
              aria-label="Account mode"
              className="inline-flex rounded-full border border-white/25 bg-white/12 p-1 backdrop-blur-md"
            >
              <Link
                href="/auth/sign-in"
                aria-current={mode === "sign-in" ? "page" : undefined}
                className={`rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ${
                  mode === "sign-in"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Sign in
              </Link>
              <Link
                href="/auth/sign-up"
                aria-current={mode === "sign-up" ? "page" : undefined}
                className={`rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ${
                  mode === "sign-up"
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-white/85 hover:text-white"
                }`}
              >
                Sign up
              </Link>
            </nav>
          )}
        </div>

        <div className="relative flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <h2 className="text-[40px] font-semibold leading-[1.05] tracking-[-0.03em] text-on-accent xl:text-[46px]">
              {g.title}
            </h2>
            <p className="max-w-[26rem] text-[17px] leading-relaxed text-white/80">
              {g.lead}
            </p>
          </div>
          <ol className="flex flex-col gap-6">
            {g.steps.map(([head, body], i) => (
              <li key={head} className="relative flex gap-4">
                {i < g.steps.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute left-4 top-10 h-[calc(100%-1rem)] w-px bg-white/30"
                  />
                )}
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-white/95 text-[13px] font-semibold text-accent-bg shadow-[inset_0_1px_0_#fff,0_4px_12px_rgba(15,23,42,0.18)]"
                >
                  {i + 1}
                </span>
                <span className="flex flex-col gap-0.5 pt-1">
                  <span className="text-[16px] font-semibold">{head}</span>
                  <span className="text-[14px] leading-relaxed text-white/75">
                    {body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="relative flex flex-col gap-3 rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <span className="flex shrink-0 -space-x-2">
              {logos.map((u) => (
                // eslint-disable-next-line @next/next/no-img-element -- 160px webp logos, next/image adds nothing here
                <img
                  key={u.short}
                  src={`/logos/${u.short.toLowerCase()}.webp`}
                  alt=""
                  width={160}
                  height={160}
                  className="size-8 shrink-0 rounded-full bg-logo-plate object-contain p-1 ring-2 ring-[#1d4ed8]"
                />
              ))}
            </span>
            <p className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-white/90">
              {allUniversities.length} universities across Bangladesh
            </p>
          </div>
        </div>
      </aside>

      {/* Form side */}
      <section className="flex min-h-svh flex-col px-4 py-3 sm:px-6 lg:min-h-0 lg:px-3 lg:py-2">
        <header className="flex items-center justify-between gap-4 px-1">
          <Link href="/" aria-label="UniVerse BD home" className="lg:invisible">
            <Wordmark className="text-[19px]" />
          </Link>
          <div className="flex items-center gap-3">
            <NextLink
              href="/"
              className="inline-flex flex-row items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-secondary transition-colors hover:text-primary"
            >
              <ArrowLeft className="size-3.5 shrink-0" aria-hidden />
              <span>Home</span>
            </NextLink>
            <ThemeToggle />
          </div>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-2 lg:py-1">
          <div
            key={step}
            className={`flex w-full flex-col gap-3.5 px-2 py-2 motion-safe:animate-[reveal_480ms_var(--ease-out)_both] sm:px-4 ${mode === "sign-up" && step === "form" ? "max-w-[600px]" : "max-w-[400px]"}`}
          >
            {/* Mobile-only Sign In / Sign Up pill switcher (desktop lives in the left brand panel) */}
            {step === "form" && (
              <nav
                aria-label="Account mode"
                className="mx-auto inline-flex rounded-full border border-black/10 bg-black/[0.05] p-1 lg:hidden dark:border-white/15 dark:bg-white/[0.08]"
              >
                <Link
                  href="/auth/sign-in"
                  aria-current={mode === "sign-in" ? "page" : undefined}
                  className={`rounded-full px-5 py-1.5 text-[13px] font-semibold transition-all ${
                    mode === "sign-in"
                      ? "bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_-4px_rgba(29,78,216,0.5)]"
                      : "text-primary/75 hover:text-primary"
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/sign-up"
                  aria-current={mode === "sign-up" ? "page" : undefined}
                  className={`rounded-full px-5 py-1.5 text-[13px] font-semibold transition-all ${
                    mode === "sign-up"
                      ? "bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_-4px_rgba(29,78,216,0.5)]"
                      : "text-primary/75 hover:text-primary"
                  }`}
                >
                  Sign up
                </Link>
              </nav>
            )}

            <VStack gap={1.5} hAlign="center">
              {Icon && (
                <span
                  aria-hidden
                  className="mb-2 grid size-14 place-items-center rounded-full bg-accent-bg/10 text-accent"
                >
                  <Icon className="size-6" strokeWidth={2} />
                </span>
              )}
              <h1 className="text-center text-[26px] font-semibold leading-tight tracking-[-0.03em] text-primary sm:text-[28px]">
                {title}
              </h1>
              <Text type="supporting" color="secondary" justify="center">
                {step === "done" ? (
                  mode === "sign-up" ? (
                    `Welcome, ${f.firstName.trim()}. Your ${university?.id} account is ready.`
                  ) : (
                    "Good to see you again."
                  )
                ) : step === "code" ? (
                  `We sent a 6-digit code to ${profile().email}.`
                ) : mode === "sign-up" ? (
                  role === "employer"
                    ? "Create your company account to hire verified students and graduates."
                    : role === "advertiser"
                      ? "Create your brand account to promote cafés, events, and workshops."
                      : "Use your official university email to verify your student identity."
                ) : role === "employer" ? (
                  "Sign in to post campus roles and manage student applications."
                ) : role === "advertiser" ? (
                  "Sign in to launch and track your campus promotions."
                ) : (
                  "Sign in with your verified university account."
                )}
              </Text>
            </VStack>

            {step === "done" ? (
              <Button
                label="Continue"
                variant="primary"
                size="lg"
                href="/dashboard"
              />
            ) : (
              <form onSubmit={submit} noValidate>
                <VStack gap={4} hAlign="stretch">
                  {step === "form" && !adminMode && !reset && (
                    <div
                      role="group"
                      aria-label="Account type"
                      className="mx-auto mb-3 grid w-full max-w-[320px] grid-cols-3 gap-0.5 rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-0.5 backdrop-blur-sm dark:border-white/12 dark:bg-white/[0.04]"
                    >
                      {(
                        [
                          ["student", "Student", GraduationCap],
                          ["employer", "Employer", Briefcase],
                          ["advertiser", "Advertiser", Megaphone],
                        ] as const
                      ).map(([id, label, RoleIcon]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={role === id}
                          onClick={() => {
                            setRole(id);
                            setOrgError("");
                            setErrors({});
                          }}
                          className={`inline-flex h-7 items-center justify-center gap-1 rounded-[10px] px-2 text-[11.5px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-accent ${
                            role === id
                              ? "bg-blue-600/14 font-semibold text-blue-700 ring-1 ring-blue-500/35 dark:bg-blue-500/22 dark:text-blue-200 dark:ring-blue-400/40"
                              : "text-secondary hover:bg-black/[0.04] hover:text-primary dark:hover:bg-white/[0.05]"
                          }`}
                        >
                          <RoleIcon className="size-3 shrink-0" aria-hidden />
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {role !== "student" && !adminMode && !reset ? (
                    <VStack gap={4}>
                      {mode === "sign-up" && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <TextInput
                            label={role === "employer" ? "Company name" : "Brand name"}
                            placeholder={role === "employer" ? "e.g. Pathao, Brain Station 23" : "e.g. Campus Brew Café"}
                            value={orgName}
                            onChange={setOrgName}
                            size="md"
                            isRequired
                          />
                          <TextInput
                            label="Your name"
                            placeholder="Contact person"
                            value={orgContact}
                            onChange={setOrgContact}
                            size="md"
                          />
                          <TextInput
                            label={role === "employer" ? "Industry" : "Category"}
                            placeholder={role === "employer" ? "Software, Finance, Engineering…" : "Café / Food, Workshop, Tech…"}
                            value={orgCategory}
                            onChange={setOrgCategory}
                            size="md"
                          />
                          <TextInput
                            label="Website (optional)"
                            placeholder="https://"
                            value={orgWebsite}
                            onChange={setOrgWebsite}
                            size="md"
                          />
                        </div>
                      )}
                      <div className={mode === "sign-up" ? "grid grid-cols-1 gap-3 sm:grid-cols-2" : "flex flex-col gap-3"}>
                        <TextInput
                          label="Work email"
                          type="email"
                          autoComplete="email"
                          placeholder={role === "employer" ? "hr@company.com" : "marketing@brand.com"}
                          value={orgEmail}
                          onChange={setOrgEmail}
                          size={mode === "sign-up" ? "md" : "lg"}
                          isRequired
                        />
                        <TextInput
                          label="Password"
                          type="password"
                          autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                          value={orgPassword}
                          onChange={setOrgPassword}
                          size={mode === "sign-up" ? "md" : "lg"}
                          isRequired
                        />
                      </div>
                      {orgError && <Banner status="error" title={orgError} />}
                      <div className="mt-2 flex flex-col gap-3">
                        <Button
                          type="submit"
                          label={
                            mode === "sign-in"
                              ? role === "employer"
                                ? "Sign in to Employer Portal"
                                : "Sign in to Advertiser Portal"
                              : role === "employer"
                                ? "Create Employer Account"
                                : "Create Advertiser Account"
                          }
                          variant="primary"
                          size="lg"
                        />
                        {mode === "sign-in" && (
                          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-4 text-[12.5px]">
                            <span className="text-secondary">
                              {role === "employer" ? "Demo employer: " : "Demo advertiser: "}
                              <span className="font-mono font-medium text-primary">
                                {role === "employer" ? "hr@brainstation.example" : "hello@campusbrew.example"}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (role === "employer") {
                                  setOrgEmail("hr@brainstation.example");
                                  setOrgPassword("employer123");
                                  setOrgName("Brain Station 23");
                                  setOrgContact("Farhan Ahmed");
                                  setOrgCategory("Software Engineering");
                                } else {
                                  setOrgEmail("hello@campusbrew.example");
                                  setOrgPassword("promoter123");
                                  setOrgName("Campus Brew Café");
                                  setOrgContact("Nadia Rahman");
                                  setOrgCategory("Café / Food");
                                }
                                setOrgError("");
                              }}
                              className="shrink-0 font-semibold text-accent underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            >
                              Use demo
                            </button>
                          </div>
                        )}
                      </div>
                    </VStack>
                  ) : mode === "sign-in" && reset ? (
                    <VStack gap={4}>
                      <Text type="supporting" color="secondary">
                        {reset === "request"
                          ? "Enter your email or username. We'll email a reset code to the address registered on your account."
                          : notice}
                      </Text>
                      {reset === "request" ? (
                        <TextInput
                          label="Email or username"
                          autoComplete="username"
                          autoCapitalize="none"
                          hasSpellCheck={false}
                          value={f.identifier}
                          onChange={set("identifier")}
                          size="lg"
                          isRequired
                          status={status("identifier")}
                        />
                      ) : (
                        <>
                          <TextInput
                            label="6-digit code"
                            autoComplete="one-time-code"
                            inputMode="numeric"
                            value={f.code}
                            onChange={(v) => set("code")(v.replace(/\D/g, "").slice(0, 6))}
                            size="lg"
                            isRequired
                            status={status("code")}
                          />
                          <TextInput
                            label="New password"
                            type="password"
                            autoComplete="new-password"
                            value={f.password}
                            onChange={set("password")}
                            size="lg"
                            isRequired
                            status={status("password")}
                          />
                          <TextInput
                            label="Confirm new password"
                            type="password"
                            autoComplete="new-password"
                            value={f.confirm}
                            onChange={set("confirm")}
                            size="lg"
                            isRequired
                            status={status("confirm")}
                          />
                        </>
                      )}
                    </VStack>
                  ) : mode === "sign-in" ? (
                    <VStack gap={4}>
                      <div className="flex flex-col gap-3">
                        {notice && <Banner status="success" title={notice} />}
                        <TextInput
                          label={adminMode ? "Admin username" : "Email or username"}
                          autoComplete="username"
                          autoCapitalize="none"
                          hasSpellCheck={false}
                          value={f.identifier}
                          onChange={set("identifier")}
                          size="lg"
                          isRequired
                          status={status("identifier")}
                        />
                        <TextInput
                          label="Password"
                          type="password"
                          autoComplete="current-password"
                          value={f.password}
                          onChange={set("password")}
                          size="lg"
                          isRequired
                          status={status("password")}
                        />
                      </div>
                      {!adminMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setReset("request");
                            setErrors({});
                            setNotice("");
                          }}
                          className="-mt-2 self-end text-[13px] font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          Forgot password?
                        </button>
                      )}
                    </VStack>
                  ) : step === "form" ? (
                    <>
                      <Section title="About you">
                        <TextInput
                          label="First name"
                          autoComplete="given-name"
                          autoCapitalize="words"
                          value={f.firstName}
                          onChange={set("firstName")}
                          size="md"
                          isRequired
                          status={status("firstName")}
                        />
                        <TextInput
                          label="Last name"
                          autoComplete="family-name"
                          autoCapitalize="words"
                          value={f.lastName}
                          onChange={set("lastName")}
                          size="md"
                          isRequired
                          status={status("lastName")}
                        />
                        <TextInput
                          label="Username"
                          placeholder="e.g. tanvir_01"
                          autoComplete="username"
                          autoCapitalize="none"
                          hasSpellCheck={false}
                          value={f.username}
                          onChange={(v) => set("username")(v.toLowerCase())}
                          size="md"
                          isRequired
                          status={status("username")}
                        />
                        <Selector
                          label="Gender"
                          placeholder="Choose gender"
                          options={[...GENDERS]}
                          value={f.gender || undefined}
                          onChange={(v) => set("gender")(v ?? "")}
                          size="md"
                          isRequired
                          status={status("gender")}
                        />
                      </Section>
                      <Section title="Your university">
                        <Typeahead
                          label="University"
                          placeholder="Find your university"
                          startIcon="search"
                          size="md"
                          width="100%"
                          hasEntriesOnFocus
                          maxMenuItems={allUniversities.length}
                          searchSource={search}
                          // The theme makes typeaheads tall for the landing search; here it matches the other fields
                          controlStyle={{ minHeight: "2.25rem" }}
                          value={university}
                          onChange={(u) => {
                            setUniversity(u);
                            setErrors((prev) => omit(prev, "university"));
                          }}
                          isRequired
                          status={status("university")}
                          renderItem={(item) => (
                            <TypeaheadItem
                              item={item}
                              description={item.id}
                              icon={
                                <UniMark short={item.id} className="size-8 rounded-full p-1" />
                              }
                            />
                          )}
                        />
                        <TextInput
                          label="University email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder={
                            university
                              ? `Your ${university.id} email address`
                              : "you@university.edu.bd"
                          }
                          value={f.email}
                          onChange={set("email")}
                          size="md"
                          isRequired
                          status={status("email")}
                        />
                        <Selector
                          label="Department"
                          placeholder="Choose your department"
                          options={departments}
                          hasSearch
                          searchPlaceholder="Search departments"
                          value={f.department || undefined}
                          onChange={(v) => set("department")(v ?? "")}
                          size="md"
                          isRequired
                          status={status("department")}
                        />
                        <Selector
                          label="Year of study"
                          placeholder="Choose your year"
                          options={YEARS}
                          value={f.year || undefined}
                          onChange={(v) => set("year")(v ?? "")}
                          size="md"
                          isRequired
                          status={status("year")}
                        />
                      </Section>
                      <Section title="Password">
                        <TextInput
                          label="Password"
                          type="password"
                          placeholder={`At least ${MIN_PASSWORD} characters`}
                          autoComplete="new-password"
                          value={f.password}
                          onChange={set("password")}
                          size="md"
                          isRequired
                          status={status("password")}
                        />
                        <TextInput
                          label="Confirm password"
                          type="password"
                          autoComplete="new-password"
                          value={f.confirm}
                          onChange={set("confirm")}
                          size="md"
                          isRequired
                          status={status("confirm")}
                        />
                      </Section>
                    </>
                  ) : (
                    <TextInput
                      label="6-digit code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="123456"
                      value={f.code}
                      onChange={(v) =>
                        set("code")(v.replace(/\D/g, "").slice(0, 6))
                      }
                      size="lg"
                      hasAutoFocus
                      status={status("code")}
                    />
                  )}

                  {(role === "student" || adminMode || reset) && (
                  <div className="mt-4 flex flex-col items-stretch gap-4">
                    {errors.form && (
                      <Banner status="error" title={errors.form} />
                    )}
                    <Button
                      type="submit"
                      label={
                        mode === "sign-in"
                          ? reset === "request"
                            ? "Send reset code"
                            : reset === "code"
                              ? "Reset password"
                              : adminMode ? "Admin sign in" : "Sign in"
                          : step === "form"
                            ? "Create account"
                            : "Verify"
                      }
                      variant="primary"
                      size="lg"
                      isLoading={busy}
                    />
                    {step === "code" && (
                      <VStack gap={2} hAlign="center">
                        {notice && (
                          <Text
                            type="supporting"
                            color="secondary"
                            role="status"
                          >
                            {notice}
                          </Text>
                        )}
                        <Text
                          type="supporting"
                          color="secondary"
                          justify="center"
                        >
                          No email?{" "}
                          <Link
                            href="#"
                            type="supporting"
                            onClick={(e) => (e.preventDefault(), resend())}
                          >
                            Send a new code
                          </Link>{" "}
                          or{" "}
                          <Link
                            href="#"
                            type="supporting"
                            onClick={(e) => {
                              e.preventDefault();
                              setStep("form");
                              set("code")("");
                              setNotice("");
                            }}
                          >
                            fix your details
                          </Link>
                        </Text>
                      </VStack>
                    )}
                    {mode === "sign-in" && reset && (
                      <VStack gap={2} hAlign="center">
                        {reset === "code" && (
                          <Link
                            href="#"
                            type="supporting"
                            onClick={(e) => {
                              e.preventDefault();
                              run(async () => {
                                await requestReset(f.identifier.trim());
                                setNotice("A new code is on its way, if that account exists.");
                              });
                            }}
                          >
                            Send a new code
                          </Link>
                        )}
                        <Link
                          href="#"
                          type="supporting"
                          onClick={(e) => {
                            e.preventDefault();
                            setReset(null);
                            setErrors({});
                            setNotice("");
                          }}
                        >
                          Back to sign in
                        </Link>
                      </VStack>
                    )}
                    {mode === "sign-in" && !reset && (
                      <button
                        type="button"
                        onClick={() => {
                          setAdminMode((a) => !a);
                          setF((p) => ({ ...p, identifier: adminMode ? "" : "universe_admin", password: "" }));
                          setErrors({});
                        }}
                        className="mx-auto text-[13px] font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        {adminMode ? "Back to student sign in" : "Sign in as admin"}
                      </button>
                    )}
                    {hasDemoLogin && mode === "sign-in" && !adminMode && !reset && (
                      <div className="flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-[12.5px]">
                        <span className="text-secondary">
                          Demo student:{" "}
                          <span className="font-mono font-medium text-primary">
                            {DEMO_LOGIN.identifier}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setF((p) => ({ ...p, ...DEMO_LOGIN }));
                            setErrors({});
                          }}
                          className="font-semibold text-accent underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          Use demo
                        </button>
                      </div>
                    )}
                    {isDemo && mode === "sign-up" && (
                      <Text
                        type="supporting"
                        color="secondary"
                        justify="center"
                      >
                        Demo mode: no email is sent. Any 6 digits will work.
                      </Text>
                    )}
                  </div>
                  )}
                </VStack>
              </form>
            )}
          </div>
          {role === "student" && g.note && (
            <p className="text-center text-[12px] text-secondary">{g.note}</p>
          )}
        </div>
      </section>
      </div>
    </main>
  );
}
