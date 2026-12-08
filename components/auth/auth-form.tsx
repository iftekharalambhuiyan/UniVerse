"use client";

// Split screen: a Campus Blue brand panel with the steps on the left, the form on the right (form only on small screens).
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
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
import { ArrowLeft, Check, MailCheck } from "lucide-react";
import { Wordmark } from "@/components/landing/wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { universities } from "@/components/landing/universities";
import { departments, YEARS } from "@/components/auth/departments";
import { clearProfile, saveProfile } from "@/components/dashboard/profile-store";
import { saveMe, type Me } from "@/components/dashboard/use-me";
import { primeBootstrapCache } from "@/lib/api-cache";
import { students } from "@/components/dashboard/samples";
import {
  MIN_PASSWORD,
  checkProfile,
  isDemo,
  hasDemoLogin,
  DEMO_LOGIN,
  requestCode,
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

  if (id === DEMO_LOGIN.identifier.toLowerCase() || localPart === "tanvir" || localPart === "tanvir_01") {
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
  universities.map((u) => ({ id: u.short, label: u.name })),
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
    note: "We never ask for your password by email.",
  },
} as const;

/** A titled group of fields, laid out in two columns on wide screens */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">
        {title}
      </legend>
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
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
  const [step, setStep] = useState<"form" | "code" | "done">("form");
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
    ? universities.find(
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
    university: university?.id ?? "",
    email: f.email.trim(),
    department: f.department.trim(),
    year: f.year,
    password: f.password,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "sign-in") {
      const next: typeof errors = {};
      if (!f.identifier.trim())
        next.identifier = "Enter your email or username.";
      if (!f.password) next.password = "Enter your password.";
      setErrors(next);
      if (Object.keys(next).length) return focusFirstError();
      return run(async () => {
        const id = f.identifier.trim();
        const res = (await signIn(id, f.password)) as { me?: Me } | undefined;
        if (isDemo) {
          saveProfile(resolveDemoSignIn(id));
        } else {
          clearProfile();
          if (res?.me) saveMe(res.me);
          void primeBootstrapCache();
        }
        router.replace("/dashboard");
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
    <main className="auth-form min-h-svh bg-[light-dark(#eef1f6,var(--color-background-body))] lg:grid lg:place-items-center lg:px-8 lg:py-6">
      <div className="grid min-h-svh w-full lg:min-h-0 lg:max-w-[1180px] lg:grid-cols-[minmax(360px,430px)_minmax(0,1fr)] lg:items-stretch lg:gap-8 xl:gap-10">
        {/* Brand side: Campus Blue with the network motif. Hidden on small screens, where the form is the page */}
        <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden rounded-[1.75rem] bg-accent-bg p-10 text-on-accent lg:flex xl:p-11">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.18)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:linear-gradient(200deg,black,transparent_65%)]"
        />
        <NetworkMotif />
        <Link href="/" aria-label="UniVerse BD home">
          <Wordmark inverse className="relative text-[24px]" />
        </Link>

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
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-[13px] font-semibold text-accent-bg"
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

        <div className="relative flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="flex shrink-0 -space-x-2">
            {logos.map((u) => (
              // eslint-disable-next-line @next/next/no-img-element -- 160px webp logos, next/image adds nothing here
              <img
                key={u.short}
                src={`/logos/${u.short.toLowerCase()}.webp`}
                alt=""
                width={160}
                height={160}
                className="size-9 shrink-0 rounded-full bg-logo-plate object-contain p-1 ring-2 ring-accent-bg"
              />
            ))}
          </span>
          <p className="min-w-0 flex-1 text-[14px] leading-snug text-white/80">
            Open to students at every university in Bangladesh.
          </p>
        </div>
      </aside>

      {/* Form side */}
      <section className="flex min-h-svh flex-col px-4 py-4 sm:px-8 lg:min-h-0 lg:px-0 lg:py-0">
        <header className="flex items-center justify-between gap-4 lg:mb-3">
          <Link href="/" aria-label="UniVerse BD home" className="lg:invisible">
            <Wordmark className="text-[20px]" />
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/" className="inline-flex">
              <Button
                label="Back to home"
                icon={<ArrowLeft className="size-4" aria-hidden />}
                variant="ghost"
              />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <div className="grid flex-1 place-items-center py-4 sm:py-6 lg:py-2">
          <div
            key={step}
            className={`flex w-full flex-col gap-6 rounded-[1.5rem] border border-border/80 bg-surface p-6 shadow-xs motion-safe:animate-[reveal_480ms_var(--ease-out)_both] sm:p-8 ${mode === "sign-up" && step === "form" ? "max-w-[640px]" : "max-w-[440px]"}`}
          >
            <VStack gap={2} hAlign="center">
              {Icon && (
                <span
                  aria-hidden
                  className="mb-2 grid size-14 place-items-center rounded-full bg-accent-bg/10 text-accent"
                >
                  <Icon className="size-6" strokeWidth={2} />
                </span>
              )}
              <h1 className="text-center text-[32px] font-semibold leading-tight tracking-[-0.03em] text-primary sm:text-[36px]">
                {title}
              </h1>
              <Text type="body" color="secondary" justify="center">
                {step === "done" ? (
                  mode === "sign-up" ? (
                    `Welcome, ${f.firstName.trim()}. Your ${university?.id} account is ready.`
                  ) : (
                    "Good to see you again."
                  )
                ) : step === "code" ? (
                  `We sent a 6-digit code to ${profile().email}.`
                ) : (
                  <>
                    {mode === "sign-up"
                      ? "Already have an account?"
                      : "New to UniVerse?"}{" "}
                    <Link
                      href={
                        mode === "sign-up" ? "/auth/sign-in" : "/auth/sign-up"
                      }
                    >
                      {mode === "sign-up" ? "Sign in" : "Join now"}
                    </Link>
                  </>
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
                <VStack gap={5} hAlign="stretch">
                  {mode === "sign-in" ? (
                    <VStack gap={5}>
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
                          size="lg"
                          isRequired
                          status={status("firstName")}
                        />
                        <TextInput
                          label="Last name"
                          autoComplete="family-name"
                          autoCapitalize="words"
                          value={f.lastName}
                          onChange={set("lastName")}
                          size="lg"
                          isRequired
                          status={status("lastName")}
                        />
                        <div className="sm:col-span-2">
                          <TextInput
                            label="Username"
                            placeholder="e.g. tanvir_01"
                            autoComplete="username"
                            autoCapitalize="none"
                            hasSpellCheck={false}
                            value={f.username}
                            onChange={(v) => set("username")(v.toLowerCase())}
                            size="lg"
                            width="100%"
                            isRequired
                            status={status("username")}
                          />
                        </div>
                      </Section>
                      <Section title="Your university">
                        <Typeahead
                          label="University"
                          placeholder="Find your university"
                          startIcon="search"
                          size="lg"
                          width="100%"
                          hasEntriesOnFocus
                          maxMenuItems={38}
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
                                // eslint-disable-next-line @next/next/no-img-element -- 160px webp logos, next/image adds nothing here
                                <img
                                  src={`/logos/${item.id.toLowerCase()}.webp`}
                                  alt=""
                                  width={160}
                                  height={160}
                                  className="size-8 rounded-full bg-logo-plate object-contain p-1"
                                />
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
                          size="lg"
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
                          size="lg"
                          isRequired
                          status={status("department")}
                        />
                        <Selector
                          label="Year of study"
                          placeholder="Choose your year"
                          options={YEARS}
                          value={f.year || undefined}
                          onChange={(v) => set("year")(v ?? "")}
                          size="lg"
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
                          size="lg"
                          isRequired
                          status={status("password")}
                        />
                        <TextInput
                          label="Confirm password"
                          type="password"
                          autoComplete="new-password"
                          value={f.confirm}
                          onChange={set("confirm")}
                          size="lg"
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

                  <VStack gap={4} hAlign="stretch">
                    {errors.form && (
                      <Banner status="error" title={errors.form} />
                    )}
                    <Button
                      type="submit"
                      label={
                        mode === "sign-in"
                          ? "Sign in"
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
                    {hasDemoLogin && mode === "sign-in" && (
                      <>
                        <span className="flex items-center gap-3 text-[12px] text-secondary">
                          <span aria-hidden className="h-px flex-1 bg-border" />
                          or try it out
                          <span aria-hidden className="h-px flex-1 bg-border" />
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setF((p) => ({ ...p, ...DEMO_LOGIN }));
                            setErrors({});
                          }}
                          className="group flex w-full items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-surface px-4 py-3 text-left transition-colors hover:border-accent-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <span className="flex flex-col gap-0.5">
                            <span className="text-[13px] font-semibold text-primary">
                              Demo account
                            </span>
                            <span className="font-mono text-[13px] text-secondary">
                              {DEMO_LOGIN.identifier} · {DEMO_LOGIN.password}
                            </span>
                          </span>
                          <span className="rounded-full bg-accent-bg px-3 py-1 text-[12px] font-semibold text-on-accent transition-transform group-active:scale-95">
                            Fill in
                          </span>
                        </button>
                      </>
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
                  </VStack>
                </VStack>
              </form>
            )}
          </div>
        </div>
        <p className="text-center text-[13px] text-secondary">{g.note}</p>
      </section>
      </div>
    </main>
  );
}
