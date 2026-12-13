"use client";

// Shared Notes, in two tabs: what your connections shared with you (read-only), and what you shared (with who, and change it).
import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronRight, Download, ExternalLink, Share2 } from "lucide-react";
import { HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { useToast } from "@astryxdesign/core/Toast";
import { Empty, FeaturePage, PageLoader } from "@/components/dashboard/feature-ui";
import { ShareDialog } from "@/components/dashboard/notes-page";
import { FilePreviewDialog, ItemRow, NoteReader, noteFileUrl, openFileInNewTab, type Item } from "@/components/dashboard/notes-ui";
import {
  downloadNoteAsMd,
  downloadNoteNode,
} from "@/components/dashboard/notes-download";
import {
  DEMO_NOTES_EVENT,
  DEMO_SHARED_WITH_ME,
  demoConnections,
  readDemoNotes,
} from "@/components/dashboard/notes-demo";
import { api } from "@/lib/api";
import { fetchCached, readCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { fileAvatarUrl } from "@/lib/people";

type Who = { username: string; name: string; avatarV: string | null };
type WithMe = Item & { username: string; owner: string; avatarV: string | null };
type ByMe = Item & { people: Who[] | null };
type Crumb = { id: string; name: string };

const subscribeDemoNotes = (cb: () => void) => {
  addEventListener(DEMO_NOTES_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_NOTES_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function SharedNotesPage() {
  const showToast = useToast();
  const [tab, setTab] = useState<"with" | "by">("with");
  const [apiWithMe, setApiWithMe] = useState<WithMe[] | null>(() =>
    isDemo ? null : readCache<WithMe[]>("notes:shared-with"),
  );
  const [apiByMe, setApiByMe] = useState<ByMe[] | null>(() =>
    isDemo ? null : readCache<ByMe[]>("notes:shared-by"),
  );
  const [tick, setTick] = useState(0);
  const [path, setPath] = useState<Crumb[]>([]); // the folders you opened, outermost first
  const [apiInside, setApiInside] = useState<Item[] | null>(null);
  const [reading, setReading] = useState<{ name: string; body: string } | null>(null);
  const [viewingFile, setViewingFile] = useState<{ name: string; kind: "pdf" | "image"; url: string } | null>(null);
  const [sharing, setSharing] = useState<Item | null>(null);
  const folder = path.at(-1)?.id ?? null;
  const fail = (e: unknown) => showToast({ body: (e as Error).message });

  const demoRaw = useSyncExternalStore(
    subscribeDemoNotes,
    () => (isDemo ? JSON.stringify(readDemoNotes()) : null),
    () => null,
  );
  const demoStore = demoRaw ? (JSON.parse(demoRaw) as ReturnType<typeof readDemoNotes>) : null;

  useEffect(() => {
    if (isDemo) return;
    const stale = tick > 0 ? 0 : 20_000;
    fetchCached<WithMe[]>("notes:shared-with", () => api<WithMe[]>("/notes/shared"), stale).then(
      setApiWithMe,
      fail,
    );
    fetchCached<ByMe[]>("notes:shared-by", () => api<ByMe[]>("/notes/shared?by=you"), stale).then(
      setApiByMe,
      fail,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  useEffect(() => {
    if (isDemo || !folder) return;
    let live = true;
    api<{ items: Item[] }>(`/notes/nodes/${folder}`).then((r) => live && setApiInside(r.items), fail);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder]);

  const withMe = isDemo ? DEMO_SHARED_WITH_ME : apiWithMe;
  const byMe: ByMe[] | null = isDemo
    ? (demoStore?.nodes
        .filter((n) => (n.sharedWith?.length ?? 0) > 0)
        .map((n) => ({
          ...n,
          people: (n.sharedWith ?? [])
            .map((u) => demoConnections.find((c) => c.username === u))
            .filter((x): x is Who => Boolean(x)),
        })) ?? null)
    : apiByMe;
  const inside = isDemo && folder ? (demoStore?.nodes.filter((n) => n.parent === folder) ?? null) : apiInside;
  const setInside = setApiInside;

  const loadNoteBody = async (it: Item): Promise<string> => {
    if (isDemo) {
      const fromWithMe = DEMO_SHARED_WITH_ME.find((x) => x.id === it.id);
      const fromMine = readDemoNotes().nodes.find((x) => x.id === it.id);
      return fromWithMe?.body ?? fromMine?.body ?? "";
    }
    const n = await api<{ body: string }>(`/notes/nodes/${it.id}`);
    return n.body;
  };

  const downloadItem = async (it: Item) => {
    try {
      const msg = await downloadNoteNode(it, loadNoteBody);
      if (msg) showToast({ body: msg });
    } catch (e) {
      fail(e);
    }
  };

  const fileUrlOf = (it: Item): string | null => {
    if (it.kind !== "pdf" && it.kind !== "image") return null;
    if (isDemo) {
      return readDemoNotes().nodes.find((n) => n.id === it.id)?.fileData ?? null;
    }
    return noteFileUrl(it.id);
  };

  const open = (it: Item) => {
    if (it.kind === "folder") {
      setInside(null);
      setPath((p) => [...p, { id: it.id, name: it.name }]);
    } else if (it.kind === "pdf" || it.kind === "image") {
      const url = fileUrlOf(it);
      if (url) setViewingFile({ name: it.name, kind: it.kind, url });
      else showToast({ body: `${it.name} preview unavailable.` });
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
            <PageLoader variant="rows" label="Loading shared notes…" count={4} />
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
                          <Avatar name={w.owner} src={fileAvatarUrl(w.username, w.avatarV)} size="sm" />
                          <span className="hidden text-[13px] text-secondary sm:inline">{w.owner}</span>
                        </HStack>
                      ) : b ? (
                        <HStack gap={1} vAlign="center">
                          {(b.people ?? []).slice(0, 4).map((p) => (
                            <Avatar key={p.username} name={p.name} src={fileAvatarUrl(p.username, p.avatarV)} size="sm" />
                          ))}
                          <span className="hidden text-[13px] text-secondary sm:inline">{(b.people ?? []).map((p) => p.name.split(" ")[0]).join(", ")}</span>
                        </HStack>
                      ) : null
                    }
                    actions={
                      <HStack gap={1}>
                        {(it.kind === "pdf" || it.kind === "image") && (() => {
                          const url = fileUrlOf(it);
                          return url ? (
                            <Button
                              label={`Open ${it.name} in new tab`}
                              isIconOnly
                              size="sm"
                              variant="ghost"
                              icon={<ExternalLink className="size-4" />}
                              onClick={() => openFileInNewTab(url)}
                              className="!text-blue-600 dark:!text-blue-400 hover:!bg-blue-500/10 [&_*]:!text-blue-600 dark:[&_*]:!text-blue-400"
                            />
                          ) : null;
                        })()}
                        <Button
                          label={`Download ${it.name} as ${it.kind === "folder" ? "ZIP" : it.kind === "pdf" ? "PDF" : it.kind === "image" ? "photo" : "Markdown"}`}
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
      {viewingFile && (
        <FilePreviewDialog file={viewingFile} onClose={() => setViewingFile(null)} />
      )}
      {sharing && <ShareDialog item={sharing} onClose={() => setSharing(null)} onSaved={() => setTick((t) => t + 1)} />}
    </FeaturePage>
  );
}
