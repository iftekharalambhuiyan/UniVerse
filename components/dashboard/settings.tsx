"use client";

// Settings, following the Astryx settings template: one scrolling page, each section a title and
// explanation beside its controls. Profile saves on demand; preferences apply as soon as they change.
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { BadgeCheck, MessageCircle, Star, UserMinus } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import { SettingRow, SettingsCard, Rows } from "@/components/dashboard/settings-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useMe } from "@/components/dashboard/use-me";
import { AppFrame } from "@/components/dashboard/app-frame";
import {
  clearProfile,
  saveProfile,
  useProfile,
} from "@/components/dashboard/profile-store";
import {
  pullSettings,
  useSettings,
  type NotifyKey,
  type Settings as Prefs,
} from "@/components/dashboard/settings-store";
import { departments, YEARS } from "@/components/auth/departments";
import { universities } from "@/components/landing/universities";
import { api, ApiFail, signOut } from "@/lib/api";
import { isDemo, MIN_PASSWORD, USERNAME } from "@/lib/auth";
import { ApiProfileForm } from "@/components/dashboard/profile-api";
import { removeConnection, usePeople } from "@/components/dashboard/use-peers";
import { SearchBox } from "@/components/dashboard/feature-ui";

const sections = [
  { id: "profile", label: "Profile" },
  { id: "connections", label: "Connections" },
  { id: "security", label: "Security" },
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
    {
      key: "messages",
      label: "New chat messages",
      description: "When someone writes to you in Messages",
    },
    {
      key: "requests",
      label: "Connection requests",
      description: "When a student asks to connect with you",
    },
  ];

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
        {changed && (
        <HStack gap={2}>
          <Button type="submit" label="Save profile" variant="primary" />
          <Button
            label="Discard changes"
            variant="ghost"
            onClick={() => {
              setF(profile);
              setErrors({});
            }}
          />
        </HStack>
        )}
      </VStack>
    </form>
  );
}


function PasswordForm() {
  const showToast = useToast();
  const empty = { current: "", next: "", confirm: "" };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState<Partial<typeof empty>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof empty) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const status = (k: keyof typeof empty) =>
    errors[k] ? { type: "error" as const, message: errors[k] } : undefined;

  const submit = async (e: FormEvent) => {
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
    if (isDemo) {
      setF(empty);
      showToast({ body: "Password changes open when the API is connected. Nothing was sent." });
      return;
    }
    setBusy(true);
    try {
      await api("/auth/password", { method: "POST", body: { current: f.current, next: f.next } });
      setF(empty);
      showToast({ body: "Password changed. Your other devices were signed out." });
    } catch (err) {
      const msg = (err as Error).message;
      if (err instanceof ApiFail && err.status === 403) setErrors({ current: msg });
      else showToast({ body: msg });
    } finally {
      setBusy(false);
    }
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
          <Button type="submit" label="Change password" variant="primary" isDisabled={busy} />
        </HStack>
      </VStack>
    </form>
  );
}

function DeleteAccount() {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await api("/me", { method: "DELETE", body: { password } });
      clearProfile();
      // full page load: drops everything the old account left in memory
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.href = "/";
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        label="Delete account"
        variant="destructive"
        onClick={() =>
          isDemo
            ? showToast({ body: "Deleting accounts opens when the API is connected. Nothing was deleted." })
            : setOpen(true)
        }
      />
      <Dialog isOpen={open} onOpenChange={setOpen} width={460}>
        <DialogHeader title="Delete your account?" subtitle="This can't be undone." onOpenChange={() => setOpen(false)} />
        <VStack gap={4}>
          <Text type="body">
            Your profile, photo, CV, posts, messages and connections are removed for good. Enter your password to confirm.
          </Text>
          <TextInput
            label="Password"
            type="password"
            value={password}
            onChange={(v) => {
              setPassword(v);
              setError("");
            }}
            autoComplete="current-password"
            status={error ? { type: "error", message: error } : undefined}
          />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="ghost" onClick={() => setOpen(false)} />
            <Button label="Delete my account" variant="destructive" onClick={remove} isDisabled={!password || busy} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}

function ConnectionsTab() {
  const showToast = useToast();
  const people = usePeople();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "close">("all");
  const [closeList, setCloseList] = useStored<string[]>("close-connections", []);
  const all = people?.connections ?? [];
  const shown = all.filter((p) => {
    if (filter === "close" && !closeList.includes(p.username)) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return `${p.name} ${p.username} ${p.university} ${p.department}`
      .toLowerCase()
      .includes(needle);
  });

  const toggleClose = (username: string, name: string) => {
    const isClose = closeList.includes(username);
    setCloseList((list) =>
      isClose ? list.filter((u) => u !== username) : [...list, username],
    );
    showToast({
      body: isClose
        ? `Removed ${name.split(" ")[0]} from Close connections.`
        : `Added ${name.split(" ")[0]} to Close connections.`,
    });
  };

  return (
    <SettingsCard
      title="Connections"
      description="Manage the students you are connected with, mark close connections, or remove someone."
    >
      <VStack gap={4}>
        <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
          <SegmentedControl
            label="Filter connections"
            value={filter}
            onChange={(v) => setFilter(v as "all" | "close")}
          >
            <SegmentedControlItem value="all" label={`All (${all.length})`} />
            <SegmentedControlItem
              value="close"
              label={`Close (${all.filter((p) => closeList.includes(p.username)).length})`}
            />
          </SegmentedControl>
          <Button label="Find more peers" variant="secondary" size="sm" href="/peers" />
        </HStack>

        <SearchBox
          label="Search connections"
          placeholder="Search by name, university, or department…"
          value={q}
          onChange={setQ}
        />

        {people === null ? (
          <Text type="supporting" color="secondary">Loading connections…</Text>
        ) : shown.length === 0 ? (
          <Text type="supporting" color="secondary">
            {filter === "close"
              ? "No close connections yet. Star someone below to add them."
              : all.length === 0
                ? "No connections yet. Connect with students in Find Peers."
                : "No connections match that search."}
          </Text>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border">
            {shown.map((p) => {
              const isClose = closeList.includes(p.username);
              return (
                <div
                  key={p.username}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5"
                >
                  <HStack gap={3} vAlign="center">
                    <Avatar name={p.name} src={p.photo} size="md" />
                    <VStack gap={0}>
                      <HStack gap={1.5} vAlign="center">
                        <span className="text-[14px] font-semibold text-primary">
                          {p.name}
                        </span>
                        {isClose && <Badge label="Close" variant="blue" />}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {p.university} · {p.department}
                      </Text>
                    </VStack>
                  </HStack>
                  <HStack gap={1.5} wrap="wrap">
                    <Button
                      label={isClose ? "Close ✓" : "Close"}
                      size="sm"
                      variant={isClose ? "secondary" : "ghost"}
                      icon={<Star className="size-3.5" />}
                      onClick={() => toggleClose(p.username, p.name)}
                    />
                    <Button
                      label="Message"
                      size="sm"
                      variant="secondary"
                      icon={<MessageCircle className="size-3.5" />}
                      href={`/chat?with=${encodeURIComponent(p.username)}`}
                    />
                    <Button
                      label="Remove"
                      size="sm"
                      variant="ghost"
                      icon={<UserMinus className="size-3.5" />}
                      onClick={async () => {
                        await removeConnection(p.username);
                        setCloseList((l) => l.filter((u) => u !== p.username));
                        showToast({
                          body: `Removed ${p.name.split(" ")[0]} from your connections.`,
                        });
                      }}
                    />
                  </HStack>
                </div>
              );
            })}
          </div>
        )}
      </VStack>
    </SettingsCard>
  );
}

type SectionId = (typeof sections)[number]["id"];

export function SettingsPage() {
  const profile = useProfile();
  const me = useMe();
  const [prefs, update] = useSettings();
  const [collapsed, setCollapsed] = useStored("sidenav-collapsed", false);
  const showToast = useToast();
  const [picked, setPicked] = useState<SectionId | null>(null);
  const urlTab = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(location.search).get("tab"),
    () => null,
  );
  const active: SectionId = picked ?? (sections.find((s) => s.id === urlTab)?.id ?? "profile");
  const setActive = setPicked;
  useEffect(() => {
    pullSettings();
  }, []);

  const toggle = (label: string, description: string, value: boolean, onChange: (v: boolean) => void) => (
    <Switch label={label} description={description} value={value} onChange={onChange} labelPosition="start" labelSpacing="spread" />
  );

  return (
    <AppFrame selected="settings">
      <div className={`flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 max-w-[1440px]`}>
        <header className="flex flex-col gap-4">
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

        {active === "profile" && <ApiProfileForm />}

        {active === "connections" && <ConnectionsTab />}

        {active === "security" && (
          <>
            <SettingsCard title="Change password" description="Use one you don't use anywhere else. We never ask for it by email.">
              <PasswordForm />
            </SettingsCard>
            <SettingsCard title="Sign-in details" description="What you use to sign in, and how your account is verified.">
              <Rows>
                <SettingRow label="Email" description="Your verified student email. It can't be changed here.">
                  <Text type="body">{me?.email ?? "your university email"}</Text>
                </SettingRow>
                <SettingRow label="Verification" description="Verified when you entered the code we emailed you.">
                  <Badge variant="success" label="Verified student" icon={<BadgeCheck className="size-3.5" />} />
                </SettingRow>
                <SettingRow label="Sign out everywhere" description="Ends every session, including this one. Changing your password does this to other devices too.">
                  <Button
                    label="Sign out of all devices"
                    variant="secondary"
                    onClick={async () => {
                      if (isDemo) return showToast({ body: "Sessions open when the API is connected." });
                      await api("/auth/sign-out-all", { method: "POST" }).catch(() => {});
                      clearProfile();
                      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                      location.href = "/auth/sign-in";
                    }}
                  />
                </SettingRow>
              </Rows>
            </SettingsCard>
          </>
        )}

        {active === "privacy" && (
          <>
            <SettingsCard title="Who can see your profile" description="Your phone number and address are never shown to anyone, whatever you choose here.">
              <RadioList
                label="Profile visibility"
                isLabelHidden
                value={prefs.visibility}
                onChange={(v) => update({ visibility: v as Prefs["visibility"] })}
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
            </SettingsCard>
            <SettingsCard title="Finding you" description="Choose how easily other students can find and contact you.">
              <Rows>
                {toggle("Show me in Find Peers", "Teams looking for your skills can find you and send requests", prefs.inFindPeers, (v) => update({ inFindPeers: v }))}
                {toggle("Allow students to message me", "Turn off and nobody can start a chat with you; chats you already have stay", prefs.allowMessages, (v) => update({ allowMessages: v }))}
                {toggle("Show my department and year on posts", "Otherwise posts show only your name and university", prefs.showDepartment, (v) => update({ showDepartment: v }))}
              </Rows>
            </SettingsCard>
            <SettingsCard title="Your CV" description="Private by default. Only you can open it until you share it.">
              <SettingRow label="CV sharing" description="Upload a CV and choose who can download it from your profile.">
                <Button label="Open profile settings" variant="secondary" onClick={() => setActive("profile")} />
              </SettingRow>
            </SettingsCard>
          </>
        )}

        {active === "notifications" && (
          <>
            <SettingsCard title="Activity" description="Choose what reaches you. Account and security emails always do.">
              <Rows>
                {notifications.map((n) => (
                  <div key={n.key}>
                    {toggle(n.label, n.description, prefs.notify[n.key], (v) => update({ notify: { ...prefs.notify, [n.key]: v } }))}
                  </div>
                ))}
              </Rows>
            </SettingsCard>
            <SettingsCard title="Email summary" description="What you missed, in one email, instead of one email each time.">
              <SettingRow label="How often">
                <SegmentedControl
                  label="Email summary"
                  value={prefs.digest}
                  onChange={(v) => update({ digest: v as Prefs["digest"] })}
                >
                  <SegmentedControlItem value="off" label="Off" />
                  <SegmentedControlItem value="daily" label="Daily" />
                  <SegmentedControlItem value="weekly" label="Weekly" />
                </SegmentedControl>
              </SettingRow>
            </SettingsCard>
          </>
        )}

        {active === "appearance" && (
          <>
            <SettingsCard title="Theme" description="System follows your device's light or dark setting.">
              <SegmentedControl
                label="Theme"
                value={prefs.theme}
                onChange={(v) => update({ theme: v as Prefs["theme"] })}
              >
                <SegmentedControlItem value="system" label="System" />
                <SegmentedControlItem value="light" label="Light" />
                <SegmentedControlItem value="dark" label="Dark" />
              </SegmentedControl>
            </SettingsCard>
            <SettingsCard title="Layout" description="How much room the navigation takes.">
              {toggle("Collapse the sidebar", "Shows icons only; hover or open it to see the names", collapsed, setCollapsed)}
            </SettingsCard>
          </>
        )}

        {active === "account" && (
          <>
            <SettingsCard title="Your data" description="Everything UniVerse stores about you, in one file.">
              <SettingRow label="Download my data" description="Your profile, posts, messages and connections as JSON. Photo and CV are listed, not included.">
                {isDemo ? (
                  <Button label="Download" variant="secondary" onClick={() => showToast({ body: "Downloads open when the API is connected." })} />
                ) : (
                  <Button label="Download" variant="secondary" href={`${process.env.NEXT_PUBLIC_API_URL}/me/export`} />
                )}
              </SettingRow>
            </SettingsCard>
            <SettingsCard title="Session" description="Signing out keeps everything.">
              <SettingRow label="Sign out" description="On this device">
                <Button
                  label="Sign out"
                  href="/auth/sign-in"
                  onClick={() => {
                    clearProfile();
                    signOut();
                  }}
                />
              </SettingRow>
            </SettingsCard>
            <SettingsCard title="Delete account" description="Removes your profile, posts, messages and listings for good." tone="danger">
              <SettingRow label="Delete my account" description="You will be asked for your password.">
                <DeleteAccount />
              </SettingRow>
            </SettingsCard>
          </>
        )}
      </div>
    </AppFrame>
  );
}
