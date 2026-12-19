"use client";

// A student's profile in a popup, as the API shows it to you (their privacy settings apply: a hidden profile says so).
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { photoOf, usernameOf } from "@/lib/people";
import { students } from "@/components/dashboard/samples";
import { deptName } from "@/components/auth/departments";
import { SupporterBadge } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";

type Profile = {
  username: string; name: string; university: string; department: string; year: string;
  headline?: string; bio?: string; hometown?: string; skills?: string[]; interests?: string[]; languages?: string[];
  lookingFor?: string[]; github?: string; linkedin?: string; portfolio?: string; avatarUrl: string | null; supporterBadge?: boolean;
};

export function ProfileDialog({
  name,
  username: explicitUsername,
  onClose,
}: {
  name: string;
  username?: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const demo = useMonetizationDemo();
  const username = explicitUsername || usernameOf(name);
  const [apiProfile, setApiProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  const demoProfile = useMemo<Profile | null>(() => {
    if (!isDemo) return null;
    const found = students.find(
      (s) => s.username === username || s.name.toLowerCase() === name.toLowerCase(),
    );
    if (!found) return null;
    return {
      username: found.username,
      name: found.name,
      university: found.university,
      department: found.department,
      year: found.year,
      headline: `${deptName(found.department)} · ${found.year}`,
      bio: found.bio,
      skills: found.skills,
      lookingFor: [found.lookingFor],
      avatarUrl: null,
    };
  }, [username, name]);

  useEffect(() => {
    if (isDemo) return;
    let live = true;
    api<Profile>(`/profiles/${encodeURIComponent(username)}`).then(
      (r) => live && setApiProfile(r),
      (e) => live && setError(e.message === "No such student." ? "This profile isn't visible to you." : e.message),
    );
    return () => { live = false; };
  }, [username]);

  const p = isDemo ? demoProfile : apiProfile;

  const photo = p?.avatarUrl ? `${process.env.NEXT_PUBLIC_API_URL}${p.avatarUrl}` : photoOf(name);
  const group = (title: string, items?: string[]) =>
    items?.length ? (
      <VStack gap={1.5}>
        <Text type="supporting" color="secondary">{title}</Text>
        <HStack gap={1.5} wrap="wrap">{items.map((i) => <Badge key={i} label={i} />)}</HStack>
      </VStack>
    ) : null;

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={480}>
      <DialogHeader title={p?.name ?? name} subtitle={p ? `${p.university} · ${deptName(p.department)} · ${p.year}` : undefined} onOpenChange={onClose} />
      <VStack gap={4}>
        <HStack gap={3} vAlign="center">
          <Avatar name={name} src={photo} size={72} />
          <VStack gap={0.5}>
            <div className="flex flex-wrap items-center gap-2">
              <Text type="body">{p?.headline || `@${username}`}</Text>
              {demo.isUserSupporter(username, p?.supporterBadge) && <SupporterBadge compact />}
            </div>
            {p?.hometown && <Text type="supporting" color="secondary">From {p.hometown}</Text>}
          </VStack>
        </HStack>
        {error && <div role="alert" className="text-[13px] text-secondary">{error}</div>}
        {!p && !error && !isDemo && <Text type="supporting" color="secondary">Loading…</Text>}
        {p?.bio && <Text type="body" color="secondary">{p.bio}</Text>}
        {group("Skills", p?.skills)}
        {group("Looking for", p?.lookingFor)}
        {group("Interests", p?.interests)}
        {group("Languages", p?.languages)}
        <HStack gap={2} hAlign="end">
          <Button label="Close" variant="secondary" onClick={onClose} />
          {!error && <Button label="Message" variant="primary" onClick={() => router.push(`/chat?with=${encodeURIComponent(username)}`)} />}
        </HStack>
      </VStack>
    </Dialog>
  );
}
