"use client";

// My Notes: you make a workspace first, then folders, typed notes and PDFs inside it, and can share any of them with people
// you are connected to (they show up under Shared Notes). Everything is stored on the server.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, Download, FilePlus2, FolderPlus, GripVertical, ImagePlus, Pencil, Plus, Share2, Trash2, Upload } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { Empty, FeaturePage, PageLoader, PostDialog, errorOf } from "@/components/dashboard/feature-ui";
import { ItemRow, NoteReader, noteFileUrl, openPdf, type Item } from "@/components/dashboard/notes-ui";
import {
  downloadNoteAsMd,
  downloadNoteNode,
} from "@/components/dashboard/notes-download";
import {
  DEMO_NOTES_EVENT,
  demoConnections,
  readDemoNotes,
  writeDemoNotes,
  type DemoNode,
} from "@/components/dashboard/notes-demo";
import { api, apiUpload } from "@/lib/api";
import { fetchCached, readCache, useCachedValue, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { fileAvatarUrl } from "@/lib/people";

const WS_ORDER_KEY = "universe:notes-ws-order-v1";

function applyWorkspaceOrder(list: Workspace[]): Workspace[] {
  try {
    const raw = localStorage.getItem(WS_ORDER_KEY);
    if (!raw) return list;
    const order = JSON.parse(raw) as string[];
    const rank = new Map(order.map((id, i) => [id, i]));
    return [...list].sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999));
  } catch {
    return list;
  }
}

function saveWorkspaceOrder(list: Workspace[]) {
  try {
    localStorage.setItem(WS_ORDER_KEY, JSON.stringify(list.map((w) => w.id)));
  } catch {}
}

type Workspace = { id: string; name: string };
type Crumb = { id: string; name: string };
type Person = { username: string; name: string; avatarV: string | null };

const subscribeDemoNotes = (cb: () => void) => {
  addEventListener(DEMO_NOTES_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_NOTES_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function NotesPage() {
  const showToast = useToast();
  const cachedWorkspaces = isDemo ? null : readCache<Workspace[]>("notes:workspaces");
  const [apiSpaces, setApiSpaces] = useState<Workspace[] | null>(() => cachedWorkspaces);
  const [pickedWsId, setPickedWsId] = useState<string | null>(() => cachedWorkspaces?.[0]?.id ?? null);
  const [path, setPath] = useState<Crumb[]>([]); // the folders you are inside, outermost first
  const [apiItems, setApiItems] = useState<Item[] | null>(() => {
    const firstId = cachedWorkspaces?.[0]?.id;
    return firstId ? readCache<Item[]>(`notes:items:${firstId}:root`) : null;
  });
  const [tick, setTick] = useState(0); // bump to reload the list
  const [naming, setNaming] = useState<"workspace" | "folder" | null>(null);
  const [renaming, setRenaming] = useState<Item | null>(null);
  const [note, setNote] = useState<{ id?: string; name: string; body: string } | null>(null);
  const [viewing, setViewing] = useState<{ id: string; name: string; body: string } | null>(null);
  const [viewingImage, setViewingImage] = useState<{ name: string; url: string } | null>(null);
  const [sharing, setSharing] = useState<Item | null>(null);
  const [ask, setAsk] = useState<{ text: string; yes: () => void } | null>(null);
  const [dragWsId, setDragWsId] = useState<string | null>(null);
  const [dropWsId, setDropWsId] = useState<string | null>(null);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const photoFile = useRef<HTMLInputElement>(null);
  const folder = path.at(-1)?.id ?? null;
  const fail = (e: unknown) => showToast({ body: (e as Error).message });
  const reload = () => setTick((t) => t + 1);

  const demoRaw = useSyncExternalStore(
    subscribeDemoNotes,
    () => (isDemo ? JSON.stringify(readDemoNotes()) : null),
    () => null,
  );
  const demoStore = demoRaw ? (JSON.parse(demoRaw) as ReturnType<typeof readDemoNotes>) : null;

  useEffect(() => {
    if (isDemo) return;
    fetchCached<Workspace[]>(
      "notes:workspaces",
      () => api<Workspace[]>("/notes"),
      20_000,
    ).then((w) => {
      const ordered = applyWorkspaceOrder(w);
      setApiSpaces(ordered);
      writeCache("notes:workspaces", ordered);
      setPickedWsId((cur) => cur ?? ordered[0]?.id ?? null);
    }, fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const spaces = isDemo ? (demoStore?.workspaces ?? null) : apiSpaces;
  const wsId = pickedWsId ?? spaces?.[0]?.id ?? null;
  const activeItemKey = !isDemo && wsId ? `notes:items:${wsId}:${folder ?? "root"}` : "__noop__";
  const cachedFolderItems = useCachedValue<Item[]>(activeItemKey);

  useEffect(() => {
    if (isDemo || !wsId) return;
    const itemKey = `notes:items:${wsId}:${folder ?? "root"}`;
    let live = true;
    api<{ items: Item[] }>(folder ? `/notes/nodes/${folder}` : `/notes/${wsId}`).then(
      (r) => {
        writeCache(itemKey, r.items);
        if (live) setApiItems(r.items);
      },
      fail,
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wsId, folder, tick]);

  const items: Item[] | null = isDemo
    ? demoStore && wsId
      ? demoStore.nodes.filter((n) => n.wsId === wsId && n.parent === folder)
      : null
    : (cachedFolderItems ?? apiItems);
  const setSpaces = setApiSpaces;
  const setWsId = setPickedWsId;
  const setItems = setApiItems;

  const create = (body: { kind: "folder" | "note"; name: string; body?: string }) => {
    if (isDemo && wsId) {
      const store = readDemoNotes();
      const node: DemoNode = {
        id: `dn-${Date.now()}`,
        wsId,
        parent: folder,
        kind: body.kind,
        name: body.name,
        size: null,
        updated: new Date().toISOString(),
        body: body.body ?? "",
        shares: 0,
        sharedWith: [],
      };
      writeDemoNotes({ ...store, nodes: [node, ...store.nodes] });
      reload();
      return;
    }
    return api(`/notes/${wsId}`, { method: "POST", body: { ...body, parent: folder } }).then(reload, fail);
  };
  const goTo = (id: string | null) => {
    setItems(null);
    setWsId(id);
    setPath([]);
  };
  const remove = (it: Item) =>
    setAsk({
      text: it.kind === "folder" ? `Delete the folder "${it.name}" and everything in it?` : `Delete "${it.name}"?`,
      yes: () => {
        if (isDemo) {
          const store = readDemoNotes();
          const drop = new Set<string>([it.id]);
          let added = true;
          while (added) {
            added = false;
            for (const n of store.nodes) {
              if (n.parent && drop.has(n.parent) && !drop.has(n.id)) {
                drop.add(n.id);
                added = true;
              }
            }
          }
          writeDemoNotes({
            ...store,
            nodes: store.nodes.filter((n) => !drop.has(n.id)),
          });
          reload();
          return;
        }
        api(`/notes/nodes/${it.id}`, { method: "DELETE" }).then(reload, fail);
      },
    });
  const loadNote = async (it: Item) => {
    if (isDemo) {
      const found = readDemoNotes().nodes.find((n) => n.id === it.id);
      return { id: it.id, name: it.name, body: found?.body ?? "" };
    }
    const n = await api<{ body: string }>(`/notes/nodes/${it.id}`);
    return { id: it.id, name: it.name, body: n.body };
  };
  const open = async (it: Item) => {
    if (it.kind === "folder") {
      setItems(null);
      setPath((p) => [...p, { id: it.id, name: it.name }]);
    } else if (it.kind === "pdf") {
      if (isDemo) showToast({ body: `${it.name} saved locally in demo mode.` });
      else openPdf(it.id);
    } else if (it.kind === "image") {
      if (isDemo) {
        const found = readDemoNotes().nodes.find((n) => n.id === it.id);
        if (found?.fileData) setViewingImage({ name: it.name, url: found.fileData });
        else showToast({ body: `${it.name} preview unavailable.` });
      } else {
        setViewingImage({ name: it.name, url: noteFileUrl(it.id) });
      }
    } else {
      loadNote(it).then(setViewing, fail);
    }
  };
  const editNote = (it: Item) => {
    loadNote(it).then(setNote, fail);
  };
  const downloadItem = async (it: Item) => {
    try {
      const msg = await downloadNoteNode(it, async (n) => (await loadNote(n)).body);
      if (msg) showToast({ body: msg });
    } catch (e) {
      fail(e);
    }
  };
  const upload = (f?: File, kind: "pdf" | "image" = "pdf") => {
    if (!f) return;
    const isImg = kind === "image";
    if (f.size > 10 * 1048576) {
      return showToast({ body: `That ${isImg ? "photo" : "PDF"} is too big (max 10 MB).` });
    }
    if (isDemo && wsId) {
      const reader = new FileReader();
      reader.onload = () => {
        const store = readDemoNotes();
        const node: DemoNode = {
          id: `dn-${Date.now()}`,
          wsId,
          parent: folder,
          kind,
          name: f.name,
          size: f.size,
          updated: new Date().toISOString(),
          fileData: typeof reader.result === "string" ? reader.result : undefined,
          shares: 0,
          sharedWith: [],
        };
        writeDemoNotes({ ...store, nodes: [node, ...store.nodes] });
        showToast({ body: isImg ? "Photo added." : "PDF added." });
        reload();
      };
      reader.readAsDataURL(f);
      if (file.current) file.current.value = "";
      if (photoFile.current) photoFile.current.value = "";
      return;
    }
    const form = new FormData();
    form.append("file", f);
    if (folder) form.append("parent", folder);
    apiUpload(`/notes/${wsId}`, form).then(
      () => (showToast({ body: isImg ? "Photo uploaded." : "PDF uploaded." }), reload()),
      fail,
    );
    if (file.current) file.current.value = "";
    if (photoFile.current) photoFile.current.value = "";
  };

  // No workspace yet: make one first
  if (spaces && spaces.length === 0)
    return (
      <FeaturePage id="notes" title="My Notes" description="Workspaces, folders, notes and PDFs you can share.">
        <div className="flex max-w-[480px] flex-col gap-4 rounded-[var(--radius-card,1rem)] border border-border p-6">
          <span className="text-[18px] font-semibold text-primary">Create your first workspace</span>
          <Text type="body" color="secondary">A workspace holds your folders, notes and PDFs, for example one per semester or course.</Text>
          <NameForm
            label="Workspace name"
            placeholder="e.g. Spring 2026"
            submit="Create workspace"
            onSubmit={(name) => {
              if (isDemo) {
                const store = readDemoNotes();
                const w = { id: `ws-${Date.now()}`, name };
                writeDemoNotes({ ...store, workspaces: [...store.workspaces, w] });
                setSpaces([w]);
                setWsId(w.id);
                return;
              }
              return api<Workspace>("/notes", { method: "POST", body: { name } }).then((w) => (setSpaces([w]), setWsId(w.id)), fail);
            }}
          />
        </div>
      </FeaturePage>
    );

  const moveItemToFolder = async (itemId: string, targetFolderId: string | null, targetName: string) => {
    const moving = items?.find((x) => x.id === itemId);
    if (!moving || itemId === targetFolderId) return;
    if (isDemo) {
      const store = readDemoNotes();
      writeDemoNotes({
        ...store,
        nodes: store.nodes.map((n) =>
          n.id === itemId ? { ...n, parentId: targetFolderId, updated: new Date().toISOString() } : n,
        ),
      });
      showToast({ body: `Moved "${moving.name}" into "${targetName}".` });
      reload();
      return;
    }
    try {
      await api(`/notes/nodes/${itemId}`, { method: "PATCH", body: { parentId: targetFolderId } });
      showToast({ body: `Moved "${moving.name}" into "${targetName}".` });
      setApiItems((prev) => prev?.filter((x) => x.id !== itemId) ?? null);
      reload();
    } catch (e) {
      fail(e);
    }
  };

  const current = spaces?.find((w) => w.id === wsId);
  return (
    <FeaturePage id="notes" title="My Notes" description="Your workspaces, folders, notes and PDFs. Share any of them with your connections.">
      {spaces === null ? (
        <PageLoader variant="rows" label="Loading notes…" count={4} />
      ) : spaces && (
        <>
          <HStack gap={2} wrap="wrap" vAlign="center">
            {spaces.map((w) => {
              const active = w.id === wsId;
              const isDragging = dragWsId === w.id;
              const isDropTarget = dropWsId === w.id && dragWsId !== null && dragWsId !== w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  draggable
                  onClick={() => goTo(w.id)}
                  onDragStart={(e) => {
                    setDragWsId(w.id);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", w.id);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dropWsId !== w.id) setDropWsId(w.id);
                  }}
                  onDragLeave={() => {
                    if (dropWsId === w.id) setDropWsId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromId = dragWsId ?? e.dataTransfer.getData("text/plain");
                    setDragWsId(null);
                    setDropWsId(null);
                    if (!fromId || fromId === w.id) return;
                    const fromIdx = spaces.findIndex((x) => x.id === fromId);
                    const toIdx = spaces.findIndex((x) => x.id === w.id);
                    if (fromIdx === -1 || toIdx === -1) return;
                    const nextList = [...spaces];
                    const [moved] = nextList.splice(fromIdx, 1);
                    nextList.splice(toIdx, 0, moved);
                    saveWorkspaceOrder(nextList);
                    if (isDemo) {
                      const store = readDemoNotes();
                      writeDemoNotes({ ...store, workspaces: nextList });
                    } else {
                      setApiSpaces(nextList);
                      writeCache("notes:workspaces", nextList);
                    }
                  }}
                  onDragEnd={() => {
                    setDragWsId(null);
                    setDropWsId(null);
                  }}
                  title="Click to open · Drag to reorder"
                  className={`inline-flex cursor-grab items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent ${
                    active
                      ? "bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_16px_-6px_rgba(29,78,216,0.5)]"
                      : "glass-pill border border-border text-primary"
                  } ${isDragging ? "scale-95 opacity-45" : ""} ${
                    isDropTarget ? "ring-2 ring-accent-bg ring-offset-2 ring-offset-transparent" : ""
                  }`}
                >
                  <GripVertical
                    className={`size-3.5 shrink-0 ${active ? "text-white/75" : "text-secondary"}`}
                    aria-hidden
                  />
                  <span>{w.name}</span>
                </button>
              );
            })}
            <Button label="New workspace" size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => setNaming("workspace")} />
            {current && (
              <Button
                label={`Delete workspace ${current.name}`}
                isIconOnly
                size="sm"
                variant="ghost"
                icon={<Trash2 className="size-4" />}
                onClick={() =>
                  setAsk({
                    text: `Delete the workspace "${current.name}" and everything in it?`,
                    yes: () => {
                      if (isDemo) {
                        const store = readDemoNotes();
                        const nextWs = store.workspaces.filter((x) => x.id !== current.id);
                        writeDemoNotes({
                          workspaces: nextWs,
                          nodes: store.nodes.filter((n) => n.wsId !== current.id),
                        });
                        setSpaces(nextWs);
                        goTo(nextWs[0]?.id ?? null);
                        return;
                      }
                      api(`/notes/${current.id}`, { method: "DELETE" }).then(() => (setSpaces((s) => s?.filter((x) => x.id !== current.id) ?? null), goTo(spaces.find((x) => x.id !== current.id)?.id ?? null)), fail);
                    },
                  })
                }
              />
            )}
          </HStack>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1 text-[14px]">
              <button
                type="button"
                className={`rounded-md px-1.5 py-0.5 font-medium text-accent transition-colors hover:underline ${
                  dropFolderId === "__root__" && dragItemId ? "bg-accent-bg/15 ring-2 ring-accent-bg" : ""
                }`}
                onClick={() => (setItems(null), setPath([]))}
                onDragOver={(e) => {
                  if (!dragItemId || path.length === 0) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dropFolderId !== "__root__") setDropFolderId("__root__");
                }}
                onDragLeave={() => {
                  if (dropFolderId === "__root__") setDropFolderId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = dragItemId ?? e.dataTransfer.getData("application/x-note-item");
                  setDragItemId(null);
                  setDropFolderId(null);
                  if (id && path.length > 0) void moveItemToFolder(id, null, current?.name ?? "workspace root");
                }}
              >
                {current?.name}
              </button>
              {path.map((c, i) => (
                <span key={c.id} className="flex items-center gap-1">
                  <ChevronRight className="size-4 text-secondary" aria-hidden />
                  <button
                    type="button"
                    className={`rounded-md px-1.5 py-0.5 font-medium text-accent transition-colors hover:underline ${
                      dropFolderId === c.id && dragItemId ? "bg-accent-bg/15 ring-2 ring-accent-bg" : ""
                    }`}
                    onClick={() => (setItems(null), setPath(path.slice(0, i + 1)))}
                    onDragOver={(e) => {
                      if (!dragItemId || i === path.length - 1) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dropFolderId !== c.id) setDropFolderId(c.id);
                    }}
                    onDragLeave={() => {
                      if (dropFolderId === c.id) setDropFolderId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = dragItemId ?? e.dataTransfer.getData("application/x-note-item");
                      setDragItemId(null);
                      setDropFolderId(null);
                      if (id && i < path.length - 1) void moveItemToFolder(id, c.id, c.name);
                    }}
                  >
                    {c.name}
                  </button>
                </span>
              ))}
            </nav>
            <HStack gap={2} wrap="wrap">
              <Button label="New folder" size="sm" variant="secondary" icon={<FolderPlus className="size-4" />} onClick={() => setNaming("folder")} />
              <Button label="New note" size="sm" variant="secondary" icon={<FilePlus2 className="size-4" />} onClick={() => setNote({ name: "", body: "" })} />
              <Button label="Add photo" size="sm" variant="secondary" icon={<ImagePlus className="size-4" />} onClick={() => photoFile.current?.click()} />
              <Button label="Upload PDF" size="sm" variant="primary" icon={<Upload className="size-4" />} onClick={() => file.current?.click()} />
              <input ref={photoFile} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Upload a photo" onChange={(e) => upload(e.target.files?.[0], "image")} />
              <input ref={file} type="file" accept="application/pdf" className="hidden" aria-label="Upload a PDF" onChange={(e) => upload(e.target.files?.[0], "pdf")} />
            </HStack>
          </HStack>
          {items === null ? (
            <PageLoader variant="rows" label="Loading folder…" count={4} />
          ) : items.length === 0 ? (
            <Empty title="Nothing here yet" body="Create a folder, write a note, add a photo, or upload a PDF." />
          ) : (() => {
            const folders = items.filter((it) => it.kind === "folder");
            const files = items.filter((it) => it.kind !== "folder");
            const renderActions = (it: Item) => (
              <HStack gap={1}>
                <Button
                  label={it.kind === "note" ? `Edit ${it.name}` : `Rename ${it.name}`}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Pencil className="size-4" />}
                  onClick={() => (it.kind === "note" ? editNote(it) : setRenaming(it))}
                  className="!text-blue-600 dark:!text-blue-400 hover:!bg-blue-500/10 [&_*]:!text-blue-600 dark:[&_*]:!text-blue-400"
                />
                <Button
                  label={`Download ${it.name} as ${it.kind === "folder" ? "ZIP" : it.kind === "pdf" ? "PDF" : it.kind === "image" ? "photo" : "Markdown"}`}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Download className="size-4" />}
                  onClick={() => downloadItem(it)}
                  className="!text-emerald-600 dark:!text-emerald-400 hover:!bg-emerald-500/10 [&_*]:!text-emerald-600 dark:[&_*]:!text-emerald-400"
                />
                <Button
                  label={`Share ${it.name}`}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Share2 className="size-4" />}
                  onClick={() => setSharing(it)}
                  className="!text-blue-600 dark:!text-blue-400 hover:!bg-blue-500/10 [&_*]:!text-blue-600 dark:[&_*]:!text-blue-400"
                />
                <Button
                  label={`Delete ${it.name}`}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  icon={<Trash2 className="size-4" />}
                  onClick={() => remove(it)}
                  className="!text-red-600 dark:!text-red-400 hover:!bg-red-500/10 [&_*]:!text-red-600 dark:[&_*]:!text-red-400"
                />
              </HStack>
            );
            return (
              <VStack gap={5}>
                {folders.length > 0 && (
                  <section className="flex flex-col gap-2" aria-label="Folders">
                    <h2 className="px-1 text-[12px] font-semibold uppercase tracking-[0.07em] text-secondary">
                      Folders ({folders.length})
                    </h2>
                    <div className="glass-card overflow-hidden rounded-[1.35rem] border border-border">
                      {folders.map((it) => {
                        const isTarget = dropFolderId === it.id && dragItemId !== null && dragItemId !== it.id;
                        return (
                          <div
                            key={it.id}
                            onDragOver={(e) => {
                              if (!dragItemId || dragItemId === it.id) return;
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              if (dropFolderId !== it.id) setDropFolderId(it.id);
                            }}
                            onDragLeave={() => {
                              if (dropFolderId === it.id) setDropFolderId(null);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const id = dragItemId ?? e.dataTransfer.getData("application/x-note-item");
                              setDragItemId(null);
                              setDropFolderId(null);
                              if (id && id !== it.id) void moveItemToFolder(id, it.id, it.name);
                            }}
                            className={`transition-colors ${
                              isTarget ? "bg-accent-bg/15 ring-2 ring-inset ring-accent-bg" : ""
                            }`}
                          >
                            <ItemRow
                              item={it}
                              onOpen={() => open(it)}
                              actions={renderActions(it)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {files.length > 0 && (
                  <section className="flex flex-col gap-2" aria-label="Files">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-[12px] font-semibold uppercase tracking-[0.07em] text-secondary">
                        Files ({files.length})
                      </h2>
                      {folders.length > 0 && (
                        <span className="text-[12px] text-secondary">
                          Drag a file onto a folder to move it
                        </span>
                      )}
                    </div>
                    <div className="glass-card overflow-hidden rounded-[1.35rem] border border-border">
                      {files.map((it) => (
                        <div
                          key={it.id}
                          draggable
                          onDragStart={(e) => {
                            setDragItemId(it.id);
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("application/x-note-item", it.id);
                          }}
                          onDragEnd={() => {
                            setDragItemId(null);
                            setDropFolderId(null);
                          }}
                          className={`cursor-grab transition-opacity active:cursor-grabbing ${
                            dragItemId === it.id ? "opacity-45" : ""
                          }`}
                        >
                          <ItemRow
                            item={it}
                            onOpen={() => open(it)}
                            actions={renderActions(it)}
                            previewUrl={
                              isDemo && (it.kind === "image" || it.kind === "pdf")
                                ? readDemoNotes().nodes.find((n) => n.id === it.id)?.fileData
                                : undefined
                            }
                            previewText={
                              isDemo && it.kind === "note"
                                ? readDemoNotes().nodes.find((n) => n.id === it.id)?.body
                                : undefined
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </VStack>
            );
          })()}
        </>
      )}

      {renaming && (
        <NameDialog
          key={renaming.id}
          title={renaming.kind === "folder" ? "Rename folder" : renaming.kind === "image" ? "Rename photo" : "Rename PDF"}
          placeholder={renaming.kind === "folder" ? "Folder name" : renaming.kind === "image" ? "Photo name" : "PDF name"}
          initialValue={renaming.name}
          submitLabel="Save"
          onClose={() => setRenaming(null)}
          onSubmit={(name) => {
            if (isDemo) {
              const store = readDemoNotes();
              writeDemoNotes({
                ...store,
                nodes: store.nodes.map((x) =>
                  x.id === renaming.id
                    ? { ...x, name, updated: new Date().toISOString() }
                    : x,
                ),
              });
              reload();
              return;
            }
            return api(`/notes/nodes/${renaming.id}`, {
              method: "PATCH",
              body: { name },
            }).then(reload, fail);
          }}
        />
      )}
      {naming && (
        <NameDialog
          key={naming}
          title={naming === "workspace" ? "New workspace" : "New folder"}
          placeholder={naming === "workspace" ? "e.g. Fall 2026" : "e.g. Data Structures"}
          onClose={() => setNaming(null)}
          onSubmit={(name) => {
            if (naming === "workspace") {
              if (isDemo) {
                const store = readDemoNotes();
                const w = { id: `ws-${Date.now()}`, name };
                writeDemoNotes({ ...store, workspaces: [...store.workspaces, w] });
                setSpaces((s) => [...(s ?? []), w]);
                goTo(w.id);
                return;
              }
              return api<Workspace>("/notes", { method: "POST", body: { name } }).then((w) => (setSpaces((s) => [...(s ?? []), w]), goTo(w.id)), fail);
            }
            return create({ kind: "folder", name });
          }}
        />
      )}
      {viewing && (
        <NoteReader
          title={viewing.name}
          body={viewing.body}
          onClose={() => setViewing(null)}
          onDownload={() => downloadNoteAsMd(viewing.name, viewing.body)}
          onEdit={() => {
            setNote(viewing);
            setViewing(null);
          }}
        />
      )}
      {note && (
        <NoteEditor
          key={note.id ?? "new"}
          note={note}
          onClose={() => setNote(null)}
          onSave={(n) => {
            if (isDemo) {
              if (n.id) {
                const store = readDemoNotes();
                writeDemoNotes({
                  ...store,
                  nodes: store.nodes.map((x) =>
                    x.id === n.id
                      ? { ...x, name: n.name, body: n.body, updated: new Date().toISOString() }
                      : x,
                  ),
                });
                reload();
                return;
              }
              return create({ kind: "note", name: n.name, body: n.body });
            }
            return n.id ? api(`/notes/nodes/${n.id}`, { method: "PATCH", body: { name: n.name, body: n.body } }).then(reload, fail) : create({ kind: "note", name: n.name, body: n.body });
          }}
        />
      )}
      {sharing && <ShareDialog item={sharing} onClose={() => setSharing(null)} onSaved={reload} />}
      {viewingImage && (
        <Dialog isOpen onOpenChange={(o) => !o && setViewingImage(null)} width={720}>
          <DialogHeader title={viewingImage.name} onOpenChange={() => setViewingImage(null)} />
          <VStack gap={4}>
            <div className="flex max-h-[calc(70vh/var(--ui-zoom,1))] items-center justify-center overflow-hidden rounded-2xl border border-border bg-black/5 p-2 dark:bg-white/5">
              {/* eslint-disable-next-line @next/next/no-img-element -- user uploaded note photo */}
              <img
                src={viewingImage.url}
                alt={viewingImage.name}
                className="max-h-[calc(66vh/var(--ui-zoom,1))] max-w-full rounded-xl object-contain"
              />
            </div>
            <HStack gap={2} hAlign="end">
              <Button label="Close" variant="secondary" onClick={() => setViewingImage(null)} />
            </HStack>
          </VStack>
        </Dialog>
      )}
      {ask && (
        <Dialog isOpen onOpenChange={(o) => !o && setAsk(null)} width={420}>
          <DialogHeader title="Are you sure?" onOpenChange={() => setAsk(null)} />
          <VStack gap={4}>
            <Text type="body">{ask.text} This can&apos;t be undone.</Text>
            <HStack gap={2} hAlign="end">
              <Button label="Cancel" variant="secondary" onClick={() => setAsk(null)} />
              <Button label="Delete" variant="primary" onClick={() => (ask.yes(), setAsk(null))} />
            </HStack>
          </VStack>
        </Dialog>
      )}
    </FeaturePage>
  );
}

/** One name field with its button */
function NameForm({ label, placeholder, submit, onSubmit }: { label: string; placeholder: string; submit: string; onSubmit: (name: string) => unknown }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const go = () => (name.trim() ? onSubmit(name.trim()) : setError("Give it a name."));
  return (
    <VStack gap={3}>
      <TextInput label={label} placeholder={placeholder} value={name} onChange={(v) => (setName(v), setError(""))} status={errorOf(error)} />
      <Button label={submit} variant="primary" onClick={go} />
    </VStack>
  );
}

function NoteEditor({ note, onClose, onSave }: { note: { id?: string; name: string; body: string }; onClose: () => void; onSave: (n: { id?: string; name: string; body: string }) => unknown }) {
  const [name, setName] = useState(note.name);
  const [body, setBody] = useState(note.body);
  const [error, setError] = useState("");
  return (
    <PostDialog
      isOpen
      onOpenChange={(o) => !o && onClose()}
      title={note.id ? "Edit note" : "New note"}
      submitLabel="Save"
      onSubmit={() => {
        if (!name.trim()) return (setError("Give it a title."), false);
        onSave({ id: note.id, name: name.trim(), body });
        return true;
      }}
    >
      <TextInput label="Title" value={name} onChange={(v) => (setName(v), setError(""))} status={errorOf(error)} />
      <TextArea label="Note" value={body} onChange={setBody} rows={10} />
    </PostDialog>
  );
}

/** Pick which of your connections can see this note, folder or PDF (a folder shares what is inside it too) */
export function ShareDialog({ item, onClose, onSaved }: { item: Item; onClose: () => void; onSaved: () => void }) {
  const showToast = useToast();
  const [apiPeople, setApiPeople] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<string[]>(() =>
    isDemo ? (readDemoNotes().nodes.find((n) => n.id === item.id)?.sharedWith ?? []) : [],
  );
  useEffect(() => {
    if (isDemo) return;
    Promise.all([api<{ connections: Person[] }>("/connections"), api<{ usernames: string[] }>(`/notes/nodes/${item.id}/shares`)]).then(
      ([c, s]) => (setApiPeople(c.connections), setPicked(s.usernames)),
      (e) => showToast({ body: (e as Error).message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);
  const people = isDemo ? demoConnections : apiPeople;
  const save = () => {
    if (isDemo) {
      const store = readDemoNotes();
      writeDemoNotes({
        ...store,
        nodes: store.nodes.map((n) =>
          n.id === item.id ? { ...n, shares: picked.length, sharedWith: picked } : n,
        ),
      });
      showToast({ body: picked.length ? `Shared with ${picked.length}.` : "Not shared with anyone." });
      onSaved();
      onClose();
      return;
    }
    api(`/notes/nodes/${item.id}/shares`, { method: "PUT", body: { usernames: picked } }).then(
      () => (showToast({ body: picked.length ? `Shared with ${picked.length}.` : "Not shared with anyone." }), onSaved(), onClose()),
      (e) => showToast({ body: (e as Error).message }),
    );
  };
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={440}>
      <DialogHeader title={`Share "${item.name}"`} subtitle={item.kind === "folder" ? "Everything inside the folder is shared too." : "They can read it, not change it."} onOpenChange={onClose} />
      <VStack gap={4}>
        {people === null ? (
          <Text type="supporting" color="secondary">Loading…</Text>
        ) : people.length === 0 ? (
          <Text type="body" color="secondary">You have no connections yet. Connect with students in Find Peers first.</Text>
        ) : (
          <div className="flex max-h-[calc(50vh/var(--ui-zoom,1))] flex-col gap-3 overflow-y-auto overscroll-contain">
            {people.map((p) => (
              <HStack key={p.username} gap={3} vAlign="center">
                <Avatar
                  name={p.name}
                  src={fileAvatarUrl(p.username, p.avatarV)}
                  size="sm"
                />
                <Switch
                  label={p.name}
                  labelSpacing="spread"
                  value={picked.includes(p.username)}
                  onChange={(on) => setPicked((l) => (on ? [...l, p.username] : l.filter((x) => x !== p.username)))}
                />
              </HStack>
            ))}
          </div>
        )}
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button label="Save" variant="primary" onClick={save} isDisabled={people === null} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

function NameDialog({
  title,
  placeholder,
  initialValue = "",
  submitLabel = "Create",
  onClose,
  onSubmit,
}: {
  title: string;
  placeholder: string;
  initialValue?: string;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: (name: string) => unknown;
}) {
  const [name, setName] = useState(initialValue);
  const [error, setError] = useState("");
  return (
    <PostDialog
      isOpen
      onOpenChange={(o) => !o && onClose()}
      title={title}
      submitLabel={submitLabel}
      onSubmit={() => {
        if (!name.trim()) return (setError("Give it a name."), false);
        onSubmit(name.trim());
        return true;
      }}
    >
      <TextInput label="Name" placeholder={placeholder} value={name} onChange={(v) => (setName(v), setError(""))} status={errorOf(error)} />
    </PostDialog>
  );
}
