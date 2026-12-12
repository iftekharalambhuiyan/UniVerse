"use client";

// All your connections, as a grid of people you can message or remove. Opened from your profile's connection count.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { Empty, FeaturePage, PageLoader, SearchBox, usePaged } from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { refreshPeers, removeConnection, usePeople, type Person } from "@/components/dashboard/use-peers";
import { isDemo } from "@/lib/auth";
import { initialPeers } from "@/components/dashboard/samples";
import { universities } from "@/components/landing/universities";
import { deptName } from "@/components/auth/departments";

export function ConnectionsPage() {
  const router = useRouter();
  const showToast = useToast();
  const people = usePeople();
  const [, setLocal] = useStored("peers", initialPeers);
  const [q, setQ] = useState("");
  const [confirmRemove, setConfirmRemove] = useState<Person | null>(null);
  const [removing, setRemoving] = useState(false);
  useEffect(() => {
    if (!isDemo) void refreshPeers(true);
  }, []);
  const all = people?.connections ?? [];
  const shown = all.filter((p) => `${p.name} ${p.username} ${p.university} ${deptName(p.department)}`.toLowerCase().includes(q.trim().toLowerCase()));
  const pages = usePaged(shown, 5, q, shown.length > 0);
  const requests = people?.incoming.length ?? 0;

  const message = (p: Person) =>
    router.push(`/chat?with=${encodeURIComponent(p.username)}`);
  const remove = async (p: Person) => {
    setRemoving(true);
    try {
      await removeConnection(p.username, setLocal);
      showToast({ body: `Removed ${p.name.split(" ")[0]} from your connections.` });
      setConfirmRemove(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <FeaturePage
      id="peers"
      title="Connections"
      description={people ? `${all.length} ${all.length === 1 ? "connection" : "connections"}` : "Loading…"}
      action={
        <Button label={requests ? `Requests (${requests})` : "Find peers"} variant="secondary" href="/peers" />
      }
    >
      {all.length > 0 && <SearchBox label="Search your connections" placeholder="Search by name, university or department" value={q} onChange={setQ} />}
      {!people ? (
        <PageLoader variant="grid" label="Loading connections…" count={6} />
      ) : all.length === 0 ? (
        <Empty title="No connections yet" body="Find students in Find Peers and send a request. Once they accept, they appear here." />
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pages.page.map((p) => (
              <li key={p.username} className="glass-card flex items-center gap-4 rounded-[1.35rem] border border-border p-4">
                <Avatar name={p.name} src={p.photo} size={64} />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-semibold text-primary">{p.name}</div>
                    <div className="truncate text-[12px] text-secondary">
                      {universities.find((u) => u.short === p.university)?.short ?? p.university} · {deptName(p.department)} · {p.year}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button label="Message" size="sm" variant="secondary" icon={<MessageCircle className="size-4" />} onClick={() => message(p)} />
                    <Button label="Remove" size="sm" variant="ghost" onClick={() => setConfirmRemove(p)} />
                  </div>
                </div>
              </li>
            ))}
            {people && all.length > 0 && shown.length === 0 && (
              <li className="col-span-full">
                <Text type="supporting" color="secondary">No connection matches that search.</Text>
              </li>
            )}
          </ul>
          {pages.pager}
        </>
      )}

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
              <Avatar name={confirmRemove.name} src={confirmRemove.photo} size="md" />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold text-primary">
                  {confirmRemove.name}
                </div>
                <div className="truncate text-[13px] text-secondary">
                  {confirmRemove.university} · {confirmRemove.department} · {confirmRemove.year}
                </div>
              </div>
            </HStack>
            <Text type="body" color="secondary">
              Are you sure you want to remove{" "}
              <strong className="text-primary">{confirmRemove.name}</strong> from your connections?
              You can send a new request later from Find Peers.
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
                onClick={() => void remove(confirmRemove)}
              />
            </HStack>
          </VStack>
        </Dialog>
      )}
    </FeaturePage>
  );
}
