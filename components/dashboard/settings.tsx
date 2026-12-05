"use client";

// Settings, following the Astryx settings template: one scrolling page, each section a title and
// explanation beside its controls. Profile saves on demand; preferences apply as soon as they change.
import { useState, type FormEvent, type ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Heading, Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import { AppFrame } from "@/components/dashboard/app-frame";
import {
  clearProfile,
  saveProfile,
  useProfile,
} from "@/components/dashboard/profile-store";
import {
  useSettings,
  type NotifyKey,
  type Settings as Prefs,
} from "@/components/dashboard/settings-store";
import { departments, YEARS } from "@/components/auth/departments";
import { universities } from "@/components/landing/universities";
import { MIN_PASSWORD, USERNAME } from "@/lib/auth";

const sections = [
  { id: "profile", label: "Profile" },
  { id: "security", label: "Password" },
  { id: "privacy", label: "Privacy" },
  { id: "notifications", label: "Notifications" },
  { id: "appearance", label: "Appearance" },
  { id: "account", label: "Account" },
];

const notifications: { key: NotifyKey; label: string; description: string }[] =
  [
    {
      key: "notices",
      label: "Official notices",
      description: "From your department and university offices",
    },
    {
      key: "rides",
      label: "Ride groups",
      description: "Someone joins, leaves or changes the time",
    },
    {
      key: "teams",
      label: "Teammate requests",
      description: "A team in Find Peers asks you to join",
    },
    {
      key: "market",
      label: "Marketplace messages",
      description: "Replies about things you buy or sell",
    },
    {
      key: "deadlines",
      label: "Deadline reminders",
      description: "Two days before a date in your academic calendar",
    },
  ];

/** One settings section: what it is on the left, its controls on the right */
function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-6 gap-x-10 gap-y-4 py-8 first:pt-2 lg:grid-cols-[15rem_minmax(0,1fr)]"
    >
      <VStack gap={1}>
        <span id={`${id}-title`}>
          <Heading level={3} accessibilityLevel={2}>
            {title}
          </Heading>
        </span>
        <Text type="supporting" color="secondary">
          {description}
        </Text>
      </VStack>
      <div className="min-w-0 max-w-[560px]">{children}</div>
    </section>
  );
}

function ProfileForm() {
  const profile = useProfile();
  const showToast = useToast();
  const uni = universities.find((u) => u.short === profile.university);
  // Edits start from the saved profile; "key" on the parent resets them when it changes
  const [f, setF] = useState(profile);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof f, string>>>(
    {},
  );
  const changed = (Object.keys(f) as (keyof typeof f)[]).some(
    (k) => f[k] !== profile[k],
  );
  const set = (k: keyof typeof f) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const status = (k: keyof typeof f) =>
    errors[k] ? { type: "error" as const, message: errors[k] } : undefined;

  const save = (e: FormEvent) => {
    e.preventDefault();
    const next = { ...f, name: f.name.trim(), username: f.username.trim() };
    const found: typeof errors = {};
    if (!next.name) found.name = "Enter your full name.";
    if (!USERNAME.test(next.username))
      found.username = "3 to 20 characters: letters, numbers, _ or .";
    setErrors(found);
    if (Object.keys(found).length) return;
    saveProfile(next);
    showToast({ body: "Profile saved." });
  };

  return (
    <form onSubmit={save} noValidate>
      <VStack gap={5}>
        <HStack gap={3} vAlign="center">
          {/* eslint-disable-next-line @next/next/no-img-element -- 160px webp logos */}
          <img
            src={`/logos/${profile.university.toLowerCase()}.webp`}
            alt=""
            width={160}
            height={160}
            className="size-11 rounded-full bg-logo-plate object-contain p-1.5"
          />
          <VStack gap={0.5}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Text type="body">{uni?.name ?? profile.university}</Text>
              <Badge
                variant="success"
                label="Verified"
                icon={<BadgeCheck className="size-3.5" />}
              />
            </HStack>
            <Text type="supporting" color="secondary">
              Set by your verified student email. Moving universities means
              verifying the new one&apos;s email.
            </Text>
          </VStack>
        </HStack>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Full name"
            value={f.name}
            onChange={set("name")}
            autoComplete="name"
            status={status("name")}
          />
          <TextInput
            label="Username"
            value={f.username}
            onChange={(v) => set("username")(v.toLowerCase())}
            autoComplete="username"
            status={status("username")}
          />
          <Selector
            label="Department"
            options={departments}
            hasSearch
            searchPlaceholder="Search departments"
            value={f.department || undefined}
            onChange={set("department")}
          />
          <Selector
            label="Year of study"
            options={YEARS}
            value={f.year || undefined}
            onChange={set("year")}
          />
        </div>
        <HStack gap={2}>
          <Button
            type="submit"
            label="Save profile"
            variant="primary"
            isDisabled={!changed}
          />
          {changed && (
            <Button
              label="Discard changes"
              variant="ghost"
              onClick={() => {
                setF(profile);
                setErrors({});
              }}
            />
          )}
        </HStack>
      </VStack>
    </form>
  );
}

function PasswordForm() {
  const showToast = useToast();
  const empty = { current: "", next: "", confirm: "" };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Partial<typeof empty>>({});
  const set = (k: keyof typeof empty) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const status = (k: keyof typeof empty) =>
    errors[k] ? { type: "error" as const, message: errors[k] } : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found: Partial<typeof empty> = {};
    if (!f.current) found.current = "Enter your current password.";
    if (f.next.length < MIN_PASSWORD)
      found.next = `Use at least ${MIN_PASSWORD} characters.`;
    else if (f.next === f.current)
      found.next = "Choose a password you haven't used here.";
    if (f.confirm !== f.next) found.confirm = "The passwords don't match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    // shortcut: there is no change-password endpoint yet, so a valid form is only checked, never sent
    setF(empty);
    showToast({
      body: "Password changes open when the API is connected. Nothing was sent.",
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <VStack gap={4}>
        <TextInput
          label="Current password"
          type="password"
          value={f.current}
          onChange={set("current")}
          autoComplete="current-password"
          status={status("current")}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="New password"
            type="password"
            placeholder={`At least ${MIN_PASSWORD} characters`}
            value={f.next}
            onChange={set("next")}
            autoComplete="new-password"
            status={status("next")}
          />
          <TextInput
            label="Confirm new password"
            type="password"
            value={f.confirm}
            onChange={set("confirm")}
            autoComplete="new-password"
            status={status("confirm")}
          />
        </div>
        <HStack>
          <Button type="submit" label="Change password" variant="secondary" />
        </HStack>
      </VStack>
    </form>
  );
}

type SectionId = (typeof sections)[number]["id"];

export function SettingsPage() {
  const profile = useProfile();
  const [prefs, update] = useSettings();
  const showToast = useToast();
  const [active, setActive] = useState<SectionId>("profile");

  return (
    <AppFrame selected="settings">
      <div className="flex w-full max-w-[1040px] flex-col px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-4 pb-4">
          <VStack gap={1}>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
              Settings
            </h1>
            <Text type="body" color="secondary">
              Your profile, privacy and what UniVerse tells you about.
            </Text>
          </VStack>
          <nav aria-label="Settings sections" className="flex flex-wrap gap-2">
            {sections.map((s) => (
              <Button
                key={s.id}
                label={s.label}
                size="sm"
                variant={active === s.id ? "primary" : "ghost"}
                onClick={() => setActive(s.id)}
              />
            ))}
          </nav>
        </header>

        <Card padding={6} width="100%">
          {active === "profile" && (
            <Section
              id="profile"
              title="Profile"
              description="How other students see you in Campus Space, Find Peers and ride groups."
            >
              {/* key: a save elsewhere (another tab) restarts the form from the new profile */}
              <ProfileForm key={JSON.stringify(profile)} />
            </Section>
          )}
          {active === "security" && (
            <Section
              id="security"
              title="Password"
              description="Use one you don't use anywhere else. We never ask for it by email."
            >
              <PasswordForm />
            </Section>
          )}
          {active === "privacy" && (
            <Section
              id="privacy"
              title="Privacy"
              description="Your phone number and address are never shown to anyone, whatever you choose here."
            >
              <VStack gap={5}>
                <RadioList
                  label="Who can see your profile"
                  value={prefs.visibility}
                  onChange={(v) =>
                    update({ visibility: v as Prefs["visibility"] })
                  }
                >
                  <RadioListItem
                    value="department"
                    label="Your department"
                    description={`${profile.department.replace(/\s*\(.*\)$/, "")} students at ${profile.university}`}
                  />
                  <RadioListItem
                    value="university"
                    label="Your university"
                    description={`Every verified ${profile.university} student`}
                  />
                  <RadioListItem
                    value="everyone"
                    label="All verified students"
                    description="Students at every university on UniVerse"
                  />
                </RadioList>
                <Switch
                  label="Show me in Find Peers"
                  description="Teams looking for your skills can send you requests"
                  value={prefs.inFindPeers}
                  onChange={(v) => update({ inFindPeers: v })}
                  labelPosition="start"
                  labelSpacing="spread"
                />
                <Switch
                  label="Show my department and year on posts"
                  description="Otherwise posts show only your name and university"
                  value={prefs.showDepartment}
                  onChange={(v) => update({ showDepartment: v })}
                  labelPosition="start"
                  labelSpacing="spread"
                />
              </VStack>
            </Section>
          )}
          {active === "notifications" && (
            <Section
              id="notifications"
              title="Notifications"
              description="Choose what reaches you. Account and security emails always do."
            >
              <VStack gap={5}>
                {notifications.map((n) => (
                  <Switch
                    key={n.key}
                    label={n.label}
                    description={n.description}
                    value={prefs.notify[n.key]}
                    onChange={(v) =>
                      update({ notify: { ...prefs.notify, [n.key]: v } })
                    }
                    labelPosition="start"
                    labelSpacing="spread"
                  />
                ))}
                <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                  <VStack gap={0.5}>
                    <Text type="body">Email summary</Text>
                    <Text type="supporting" color="secondary">
                      What you missed, in one email
                    </Text>
                  </VStack>
                  <SegmentedControl
                    label="Email summary"
                    value={prefs.digest}
                    onChange={(v) => update({ digest: v as Prefs["digest"] })}
                  >
                    <SegmentedControlItem value="off" label="Off" />
                    <SegmentedControlItem value="daily" label="Daily" />
                    <SegmentedControlItem value="weekly" label="Weekly" />
                  </SegmentedControl>
                </HStack>
              </VStack>
            </Section>
          )}
          {active === "appearance" && (
            <Section
              id="appearance"
              title="Appearance"
              description="System follows your device's light or dark setting."
            >
              <SegmentedControl
                label="Theme"
                value={prefs.theme}
                onChange={(v) => update({ theme: v as Prefs["theme"] })}
              >
                <SegmentedControlItem value="system" label="System" />
                <SegmentedControlItem value="light" label="Light" />
                <SegmentedControlItem value="dark" label="Dark" />
              </SegmentedControl>
            </Section>
          )}
          {active === "account" && (
            <Section
              id="account"
              title="Account"
              description="Signing out keeps everything. Deleting removes your profile, posts and listings for good."
            >
              <VStack gap={4}>
                <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                  <VStack gap={0.5}>
                    <Text type="body">Sign out</Text>
                    <Text type="supporting" color="secondary">
                      On this device
                    </Text>
                  </VStack>
                  <Button
                    label="Sign out"
                    href="/auth/sign-in"
                    onClick={clearProfile}
                  />
                </HStack>
                <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
                  <VStack gap={0.5}>
                    <Text type="body">Delete account</Text>
                    <Text type="supporting" color="secondary">
                      This can&apos;t be undone
                    </Text>
                  </VStack>
                  <Button
                    label="Delete account"
                    variant="destructive"
                    onClick={() =>
                      showToast({
                        body: "Deleting accounts opens when the API is connected. Nothing was deleted.",
                      })
                    }
                  />
                </HStack>
              </VStack>
            </Section>
          )}
        </Card>
      </div>
    </AppFrame>
  );
}
