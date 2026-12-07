"use client";

// Shared Notes, in two tabs: what your connections shared with you (read-only), and what you shared (with who, and change it).
import { useEffect, useState } from "react";
import { ChevronRight, Download, Share2 } from "lucide-react";
import { HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { Empty, FeaturePage } from "@/components/dashboard/feature-ui";
import { ShareDialog } from "@/components/dashboard/notes-page";
import { ItemRow, NoteReader, openPdf, type Item } from "@/components/dashboard/notes-ui";
import {
  dataUrlToBytes,
  downloadFolderAsZip,
  downloadNoteAsMd,
  downloadPdfBytes,
} from "@/components/dashboard/notes-download";
import {
  DEMO_SHARED_WITH_ME,
  demoConnections,
  readDemoNotes,
} from "@/components/dashboard/notes-demo";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

type Who = { username: string; name: string; avatarV: string | null };
type WithMe = Item & { username: string; owner: string; avatarV: string | null };
type ByMe = Item & { people: Who[] | null };
type Crumb = { id: string; name: string };

const photo = (p: { username: string; avatarV: string | null }) =>
  !p.avatarV
    ? undefined
    : p.avatarV.startsWith("/")
      ? p.avatarV
      : `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(p.username)}/avatar?v=${p.avatarV}`;

export function SharedNotesPage() {
  const showToast = useToast();
  const [tab, setTab] = useState<"with" | "by">("with");
  const [withMe, setWithMe] = useState<WithMe[] | null>(null);
  const [byMe, setByMe] = useState<ByMe[] | null>(null);
  const [tick, setTick] = useState(0);
  const [path, setPath] = useState<Crumb[]>([]); // the folders you opened, outermost first
  const [inside, setInside] = useState<Item[] | null>(null);
  const [reading, setReading] = useState<{ name: string; body: string } | null>(null);
  const [sharing, setSharing] = useState<Item | null>(null);
  const folder = path.at(-1)?.id ?? null;
  const fail = (e: unknown) => showToast({ body: (e as Error).message });

  useEffect(() => {
    if (isDemo) {
      setWithMe(DEMO_SHARED_WITH_ME);
      const store = readDemoNotes();
      const sharedNodes = store.nodes
        .filter((n) => (n.sharedWith?.length ?? 0) > 0)
        .map((n) => ({
          ...n,
          people: (n.sharedWith ?? [])
            .map((u) => demoConnections.find((c) => c.username === u))
            .filter((x): x is Who => Boolean(x)),
        }));
      setByMe(sharedNodes);
      return;
    }
    api<WithMe[]>("/notes/shared").then(setWithMe, fail);
    api<ByMe[]>("/notes/shared?by=you").then(setByMe, fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);
  useEffect(() => {
    if (!folder) return;
    if (isDemo) {
      setInside(readDemoNotes().nodes.filter((n) => n.parent === folder));
      return;
    }
    let live = true;
    api<{ items: Item[] }>(`/notes/nodes/${folder}`).then((r) => live && setInside(r.items), fail);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const loadNoteBody = async (it: Item): Promise<string> => {
    if (isDemo) {
      const fromWithMe = DEMO_SHARED_WITH_ME.find((x) => x.id === it.id);
      const fromMine = readDemoNotes().nodes.find((x) => x.id === it.id);
      return fromWithMe?.body ?? fromMine?.body ?? "";
    }
    const n = await api<{ body: string }>(`/notes/nodes/${it.id}`);
    return n.body;
  };

  const fetchPdfBytes = async (it: Item): Promise<Uint8Array | null> => {
    if (isDemo) {
      const found = readDemoNotes().nodes.find((n) => n.id === it.id);
      return found?.fileData ? dataUrlToBytes(found.fileData) : null;
    }
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/notes/nodes/${it.id}/file`, {
      credentials: "include",
    });
    if (!res.ok) throw new Error("Failed to download PDF.");
    return new Uint8Array(await res.arrayBuffer());
  };

  const downloadItem = async (it: Item) => {
    try {
      if (it.kind === "folder") {
        await downloadFolderAsZip(
          it,
          async (folderId) => {
            if (isDemo) return readDemoNotes().nodes.filter((n) => n.parent === folderId);
            const r = await api<{ items: Item[] }>(`/notes/nodes/${folderId}`);
            return r.items;
          },
          loadNoteBody,
          fetchPdfBytes,
        );
        showToast({ body: `Downloaded ${it.name}.zip` });
      } else if (it.kind === "note") {
        const body = await loadNoteBody(it);
        downloadNoteAsMd(it.name, body);
      } else {
        const bytes = await fetchPdfBytes(it);
        if (!bytes) {
          showToast({ body: "Upload this PDF in My Notes to download it in demo mode." });
          return;
        }
        await downloadPdfBytes(it.name, bytes);
      }
    } catch (e) {
      fail(e);
    }
  };

  const open = (it: Item) => {
    if (it.kind === "folder") {
      setInside(null);
      setPath((p) => [...p, { id: it.id, name: it.name }]);
    } else if (it.kind === "pdf") {
      if (isDemo) showToast({ body: `${it.name} opened in demo mode.` });
      else openPdf(it.id);
    } else if (isDemo) {
      const fromWithMe = DEMO_SHARED_WITH_ME.find((x) => x.id === it.id);
      const fromMine = readDemoNotes().nodes.find((x) => x.id === it.id);
      setReading({
        name: it.name,
        body: fromWithMe?.body ?? fromMine?.body ?? "",
      });
    } else api<{ body: string }>(`/notes/nodes/${it.id}`).then((n) => setReading({ name: it.name, body: n.body }), fail);
  };
  const rows: Item[] | null = folder ? inside : tab === "with" ? withMe : byMe;
  const empty =
    tab === "with"
      ? ["Nothing shared with you yet", "When a connection shares notes with you, they show up here."]
      : ["You haven't shared anything yet", "Share a note, folder or PDF from My Notes and it will be listed here."];

  return (
    <FeaturePage id="shared-notes" title="Shared Notes" description="Notes, folders and PDFs shared with you, and the ones you shared.">
      <>
          <TabList
            value={tab}
            onChange={(v) => {
              setTab(v as typeof tab);
              setPath([]);
            }}
            hasDivider
          >
            <Tab value="with" label="Shared With You" />
            <Tab value="by" label="Shared By You" />
          </TabList>
          {path.length > 0 && (
            <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1 text-[14px]">
              <button type="button" className="font-medium text-accent hover:underline" onClick={() => setPath([])}>
                {tab === "with" ? "Shared with you" : "Shared by you"}
              </button>
              {path.map((c, i) => (
                <span key={c.id} className="flex items-center gap-1">
                  <ChevronRight className="size-4 text-secondary" aria-hidden />
                  <button type="button" className="font-medium text-accent hover:underline" onClick={() => (setInside(null), setPath(path.slice(0, i + 1)))}>
                    {c.name}
                  </button>
                </span>
              ))}
            </nav>
          )}
          {rows === null ? (
            <Text type="supporting" color="secondary">Loading…</Text>
          ) : rows.length === 0 ? (
            <Empty title={folder ? "This folder is empty" : empty[0]} body={folder ? "Nothing inside it." : empty[1]} />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-card,1rem)] border border-border">
              {rows.map((it) => {
                const w = !folder && tab === "with" ? (it as WithMe) : null;
                const b = !folder && tab === "by" ? (it as ByMe) : null;
                return (
                  <ItemRow
                    key={it.id}
                    item={it}
                    onOpen={() => open(it)}
                    note={
                      w ? (
                        <HStack gap={2} vAlign="center">
                          <Avatar name={w.owner} src={photo(w)} size="sm" />
                          <span className="hidden text-[13px] text-secondary sm:inline">{w.owner}</span>
                        </HStack>
                      ) : b ? (
                        <HStack gap={1} vAlign="center">
                          {(b.people ?? []).slice(0, 4).map((p) => (
                            <Avatar key={p.username} name={p.name} src={photo(p)} size="sm" />
                          ))}
                          <span className="hidden text-[13px] text-secondary sm:inline">{(b.people ?? []).map((p) => p.name.split(" ")[0]).join(", ")}</span>
                        </HStack>
                      ) : null
                    }
                    actions={
                      <HStack gap={1}>
                        <Button
                          label={`Download ${it.name} as ${it.kind === "folder" ? "ZIP" : it.kind === "pdf" ? "PDF" : "Markdown"}`}
                          isIconOnly
                          size="sm"
                          variant="ghost"
                          icon={<Download className="size-4" />}
                          onClick={() => downloadItem(it)}
                          className="!text-emerald-600 dark:!text-emerald-400 hover:!bg-emerald-500/10 [&_*]:!text-emerald-600 dark:[&_*]:!text-emerald-400"
                        />
                        {b && (
                          <Button
                            label={`Change who ${it.name} is shared with`}
                            isIconOnly
                            size="sm"
                            variant="ghost"
                            icon={<Share2 className="size-4" />}
                            onClick={() => setSharing(it)}
                            className="!text-violet-600 dark:!text-violet-400 hover:!bg-violet-500/10 [&_*]:!text-violet-600 dark:[&_*]:!text-violet-400"
                          />
                        )}
                      </HStack>
                    }
                  />
                );
              })}
            </div>
          )}
        </>
      {reading && (
        <NoteReader
          title={reading.name}
          body={reading.body}
          onClose={() => setReading(null)}
          onDownload={() => downloadNoteAsMd(reading.name, reading.body)}
        />
      )}
      {sharing && <ShareDialog item={sharing} onClose={() => setSharing(null)} onSaved={() => setTick((t) => t + 1)} />}
    </FeaturePage>
  );
}
