"use client";

// Settings, following the Astryx settings template: one scrolling page, each section a title and
// explanation beside its controls. Profile saves on demand; preferences apply as soon as they change.
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { BadgeCheck, Laptop, MessageCircle, Settings as SettingsIcon, Smartphone, Star, UserMinus } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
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
  useProfile,
} from "@/components/dashboard/profile-store";
import {
  PET_OPTIONS,
  pullSettings,
  useSettings,
  type NotifyKey,
  type PetKind,
  type Settings as Prefs,
} from "@/components/dashboard/settings-store";
import { api, ApiFail, signOut } from "@/lib/api";
import { isDemo, MIN_PASSWORD } from "@/lib/auth";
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
  const [confirmRemove, setConfirmRemove] = useState<{ username: string; name: string; university?: string; department?: string; photo?: string | null } | null>(null);
  const [removing, setRemoving] = useState(false);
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
                      onClick={() =>
                        setConfirmRemove({
                          username: p.username,
                          name: p.name,
                          university: p.university,
                          department: p.department,
                          photo: p.photo,
                        })
                      }
                    />
                  </HStack>
                </div>
              );
            })}
          </div>
        )}
      </VStack>
      {confirmRemove && (
        <Dialog
          isOpen
          onOpenChange={(open) => {
            if (!open && !removing) setConfirmRemove(null);
          }}
          width={420}
        >
          <DialogHeader
            title="Remove connection?"
            onOpenChange={() => {
              if (!removing) setConfirmRemove(null);
            }}
          />
          <VStack gap={4}>
            <HStack gap={3} vAlign="center">
              <Avatar name={confirmRemove.name} src={confirmRemove.photo ?? undefined} size="md" />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold text-primary">
                  {confirmRemove.name}
                </div>
                {(confirmRemove.university || confirmRemove.department) && (
                  <div className="truncate text-[13px] text-secondary">
                    {[confirmRemove.university, confirmRemove.department].filter(Boolean).join(" · ")}
                  </div>
                )}
              </div>
            </HStack>
            <Text type="body" color="secondary">
              Are you sure you want to remove{" "}
              <strong className="text-primary">{confirmRemove.name}</strong> from your connections?
            </Text>
            <HStack gap={2} hAlign="end">
              <Button
                label="Cancel"
                variant="ghost"
                isDisabled={removing}
                onClick={() => setConfirmRemove(null)}
              />
              <Button
                label={removing ? "Removing…" : "Remove connection"}
                variant="destructive"
                isDisabled={removing}
                onClick={async () => {
                  setRemoving(true);
                  try {
                    await removeConnection(confirmRemove.username);
                    setCloseList((l) => l.filter((u) => u !== confirmRemove.username));
                    showToast({
                      body: `Removed ${confirmRemove.name.split(" ")[0]} from your connections.`,
                    });
                    setConfirmRemove(null);
                  } finally {
                    setRemoving(false);
                  }
                }}
              />
            </HStack>
          </VStack>
        </Dialog>
      )}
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

  const [sessionInfo, setSessionInfo] = useState<{
    device: string;
    ip: string;
    mobile?: boolean;
  } | null>(null);

  useEffect(() => {
    if (active !== "security" && active !== "account") return;
    const ua = navigator.userAgent || "";
    const browser = /Edg\//i.test(ua)
      ? "Edge"
      : /OPR\/|Opera/i.test(ua)
        ? "Opera"
        : /Chrome\//i.test(ua)
          ? "Chrome"
          : /Firefox\//i.test(ua)
            ? "Firefox"
            : /Safari\//i.test(ua)
              ? "Safari"
              : "Browser";
    const os = /Windows NT/i.test(ua)
      ? "Windows"
      : /Mac OS X/i.test(ua) && !/iPhone|iPad|iPod/i.test(ua)
        ? "macOS"
        : /iPhone|iPad|iPod/i.test(ua)
          ? "iOS"
          : /Android/i.test(ua)
            ? "Android"
            : /Linux/i.test(ua)
              ? "Linux"
              : "Desktop";
    const localDevice = `${browser} on ${os}`;
    const localMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);

    if (isDemo) {
      const t = window.setTimeout(() => {
        setSessionInfo({
          device: localDevice,
          ip: "127.0.0.1 (demo)",
          mobile: localMobile,
        });
      }, 0);
      return () => window.clearTimeout(t);
    }

    // Show detected device immediately so it never hangs on "Detecting device…"
    const initTimer = window.setTimeout(() => {
      setSessionInfo((prev) => prev ?? { device: localDevice, ip: "Checking…", mobile: localMobile });
    }, 0);

    let live = true;
    api<{ device: string; ip: string; mobile?: boolean }>("/me/session")
      .then((s) => {
        if (live) setSessionInfo({ device: s.device || localDevice, ip: s.ip || "Unknown", mobile: s.mobile ?? localMobile });
      })
      .catch(() => {
        if (live) setSessionInfo({ device: localDevice, ip: "Unavailable", mobile: localMobile });
      });
    return () => {
      live = false;
      window.clearTimeout(initTimer);
    };
  }, [active]);

  const toggle = (label: string, description: string, value: boolean, onChange: (v: boolean) => void) => (
    <Switch label={label} description={description} value={value} onChange={onChange} labelPosition="start" labelSpacing="spread" />
  );

  return (
    <AppFrame selected="settings">
      <div className={`flex w-full flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 max-w-[1440px]`}>
        <header className="flex flex-col gap-4">
          <VStack gap={1}>
            <h1 className="flex items-center gap-3 text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[32px]">
              <span
                aria-hidden
                className="grid size-10 shrink-0 place-items-center rounded-2xl bg-blue-500/12 text-blue-600 dark:text-blue-400"
              >
                <SettingsIcon className="size-5" />
              </span>
              <span>Settings</span>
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
                <SettingRow
                  label="Current session"
                  description="The device and IP address you are currently signed in from."
                >
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary">
                      {sessionInfo?.mobile ? (
                        <Smartphone className="size-4 text-accent" aria-hidden />
                      ) : (
                        <Laptop className="size-4 text-accent" aria-hidden />
                      )}
                      {sessionInfo?.device ?? "Detecting device…"}
                    </span>
                    <Badge
                      label={`IP: ${sessionInfo?.ip ?? "—"}`}
                      variant="blue"
                    />
                  </div>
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
            <SettingsCard
              title="Dashboard pets"
              description="Choose companions that stroll in the empty space below your dashboard and take naps occasionally. Click a pet on Home to wake it or put it to sleep."
            >
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {PET_OPTIONS.map((pet) => {
                    const activePet = prefs.pets.includes(pet.id);
                    const togglePet = () => {
                      const next: PetKind[] = activePet
                        ? prefs.pets.filter((id) => id !== pet.id)
                        : [...prefs.pets, pet.id];
                      update({ pets: next });
                    };
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        aria-pressed={activePet}
                        onClick={togglePet}
                        className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-accent ${
                          activePet
                            ? "border-accent-bg bg-accent-bg text-on-accent shadow-xs"
                            : "border-border bg-wash/50 text-primary hover:border-accent-bg/50 hover:bg-wash"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- animated 8fps pixel GIF preview */}
                        <img
                          src={pet.sprite}
                          alt=""
                          width={34}
                          height={34}
                          className="size-9 shrink-0 object-contain"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium leading-tight">
                            {pet.label}
                          </span>
                          <span
                            className={`block truncate text-[12px] leading-tight ${
                              activePet ? "text-on-accent/85" : "text-secondary"
                            }`}
                          >
                            {pet.hint}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {prefs.pets.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Text type="supporting" color="secondary">
                      {prefs.pets.length} {prefs.pets.length === 1 ? "pet" : "pets"} active — visit Home to see {prefs.pets.length === 1 ? "it" : "them"} stroll.
                    </Text>
                    <Button
                      label="Clear all"
                      variant="ghost"
                      size="sm"
                      onClick={() => update({ pets: [] })}
                    />
                  </div>
                )}
              </div>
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
            <SettingsCard title="Session" description="Your current device, IP address, and sign-out controls. Signing out keeps everything.">
              <Rows>
                <SettingRow
                  label="Current device & IP"
                  description="The device and IP address you are currently signed in from."
                >
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary">
                      {sessionInfo?.mobile ? (
                        <Smartphone className="size-4 text-accent" aria-hidden />
                      ) : (
                        <Laptop className="size-4 text-accent" aria-hidden />
                      )}
                      {sessionInfo?.device ?? "Detecting device…"}
                    </span>
                    <Badge
                      label={`IP: ${sessionInfo?.ip ?? "—"}`}
                      variant="blue"
                    />
                  </div>
                </SettingRow>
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
              </Rows>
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
