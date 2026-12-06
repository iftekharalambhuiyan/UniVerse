"use client";

// My Notes: you make a workspace first, then folders, typed notes and PDFs inside it, and can share any of them with people
// you are connected to (they show up under Shared Notes). Everything is stored on the server.
import { useEffect, useRef, useState } from "react";
import { ChevronRight, FilePlus2, FolderPlus, Plus, Share2, Trash2, Upload } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { Empty, FeaturePage, PostDialog, errorOf } from "@/components/dashboard/feature-ui";
import { ItemRow, openPdf, type Item } from "@/components/dashboard/notes-ui";
import { api, apiUpload } from "@/lib/api";
import { isDemo } from "@/lib/auth";

type Workspace = { id: string; name: string };
type Crumb = { id: string; name: string };
type Person = { username: string; name: string; avatarV: string | null };

export function NotesPage() {
  const showToast = useToast();
  const [spaces, setSpaces] = useState<Workspace[] | null>(null);
  const [wsId, setWsId] = useState<string | null>(null);
  const [path, setPath] = useState<Crumb[]>([]); // the folders you are inside, outermost first
  const [items, setItems] = useState<Item[] | null>(null);
  const [tick, setTick] = useState(0); // bump to reload the list
  const [naming, setNaming] = useState<"workspace" | "folder" | null>(null);
  const [note, setNote] = useState<{ id?: string; name: string; body: string } | null>(null);
  const [sharing, setSharing] = useState<Item | null>(null);
  const [ask, setAsk] = useState<{ text: string; yes: () => void } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const folder = path.at(-1)?.id ?? null;
  const fail = (e: unknown) => showToast({ body: (e as Error).message });
  const reload = () => setTick((t) => t + 1);

  useEffect(() => {
    if (isDemo) return;
    api<Workspace[]>("/notes").then((w) => {
      setSpaces(w);
      setWsId((cur) => cur ?? w[0]?.id ?? null);
    }, fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!wsId) return;
    let live = true;
    api<{ items: Item[] }>(folder ? `/notes/nodes/${folder}` : `/notes/${wsId}`).then((r) => live && setItems(r.items), fail);
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wsId, folder, tick]);

  if (isDemo)
    return (
      <FeaturePage id="notes" title="My Notes" description="Workspaces, folders, notes and PDFs you can share.">
        <Empty title="Notes need the API" body="Connect the API to create a workspace and share notes with your connections." />
      </FeaturePage>
    );

  const create = (body: object) => api(`/notes/${wsId}`, { method: "POST", body: { ...body, parent: folder } }).then(reload, fail);
  const goTo = (id: string | null) => {
    setItems(null);
    setWsId(id);
    setPath([]);
  };
  const remove = (it: Item) =>
    setAsk({
      text: it.kind === "folder" ? `Delete the folder "${it.name}" and everything in it?` : `Delete "${it.name}"?`,
      yes: () => api(`/notes/nodes/${it.id}`, { method: "DELETE" }).then(reload, fail),
    });
  const open = async (it: Item) => {
    if (it.kind === "folder") {
      setItems(null);
      setPath((p) => [...p, { id: it.id, name: it.name }]);
    } else if (it.kind === "pdf") openPdf(it.id);
    else api<{ body: string }>(`/notes/nodes/${it.id}`).then((n) => setNote({ id: it.id, name: it.name, body: n.body }), fail);
  };
  const upload = (f?: File) => {
    if (!f) return;
    if (f.size > 10 * 1048576) return showToast({ body: "That PDF is too big (max 10 MB)." });
    const form = new FormData();
    form.append("file", f);
    if (folder) form.append("parent", folder);
    apiUpload(`/notes/${wsId}`, form).then(() => (showToast({ body: "PDF uploaded." }), reload()), fail);
    if (file.current) file.current.value = "";
  };

  // No workspace yet: make one first
  if (spaces && spaces.length === 0)
    return (
      <FeaturePage id="notes" title="My Notes" description="Workspaces, folders, notes and PDFs you can share.">
        <div className="flex max-w-[480px] flex-col gap-4 rounded-[var(--radius-card,1rem)] border border-border p-6">
          <span className="text-[18px] font-semibold text-primary">Create your first workspace</span>
          <Text type="body" color="secondary">A workspace holds your folders, notes and PDFs, for example one per semester or course.</Text>
          <NameForm label="Workspace name" placeholder="e.g. Spring 2026" submit="Create workspace" onSubmit={(name) => api<Workspace>("/notes", { method: "POST", body: { name } }).then((w) => (setSpaces([w]), setWsId(w.id)), fail)} />
        </div>
      </FeaturePage>
    );

  const current = spaces?.find((w) => w.id === wsId);
  return (
    <FeaturePage id="notes" title="My Notes" description="Your workspaces, folders, notes and PDFs. Share any of them with your connections.">
      {spaces && (
        <>
          <HStack gap={2} wrap="wrap" vAlign="center">
            {spaces.map((w) => (
              <Button key={w.id} label={w.name} size="sm" variant={w.id === wsId ? "primary" : "secondary"} onClick={() => goTo(w.id)} />
            ))}
            <Button label="New workspace" size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => setNaming("workspace")} />
            {current && (
              <Button
                label={`Delete workspace ${current.name}`}
                isIconOnly
                size="sm"
                variant="ghost"
                icon={<Trash2 className="size-4" />}
                onClick={() => setAsk({ text: `Delete the workspace "${current.name}" and everything in it?`, yes: () => api(`/notes/${current.id}`, { method: "DELETE" }).then(() => (setSpaces((s) => s?.filter((x) => x.id !== current.id) ?? null), goTo(spaces.find((x) => x.id !== current.id)?.id ?? null)), fail) })}
              />
            )}
          </HStack>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1 text-[14px]">
              <button type="button" className="font-medium text-accent hover:underline" onClick={() => (setItems(null), setPath([]))}>
                {current?.name}
              </button>
              {path.map((c, i) => (
                <span key={c.id} className="flex items-center gap-1">
                  <ChevronRight className="size-4 text-secondary" aria-hidden />
                  <button type="button" className="font-medium text-accent hover:underline" onClick={() => (setItems(null), setPath(path.slice(0, i + 1)))}>
                    {c.name}
                  </button>
                </span>
              ))}
            </nav>
            <HStack gap={2}>
              <Button label="New folder" size="sm" variant="secondary" icon={<FolderPlus className="size-4" />} onClick={() => setNaming("folder")} />
              <Button label="New note" size="sm" variant="secondary" icon={<FilePlus2 className="size-4" />} onClick={() => setNote({ name: "", body: "" })} />
              <Button label="Upload PDF" size="sm" variant="primary" icon={<Upload className="size-4" />} onClick={() => file.current?.click()} />
              <input ref={file} type="file" accept="application/pdf" className="hidden" aria-label="Upload a PDF" onChange={(e) => upload(e.target.files?.[0])} />
            </HStack>
          </HStack>
          {items === null ? (
            <Text type="supporting" color="secondary">Loading…</Text>
          ) : items.length === 0 ? (
            <Empty title="Nothing here yet" body="Create a folder, write a note or upload a PDF." />
          ) : (
            <div className="overflow-hidden rounded-[var(--radius-card,1rem)] border border-border">
              {items.map((it) => (
                <ItemRow
                  key={it.id}
                  item={it}
                  onOpen={() => open(it)}
                  actions={
                    <HStack gap={1}>
                      <Button label={`Share ${it.name}`} isIconOnly size="sm" variant="ghost" icon={<Share2 className="size-4" />} onClick={() => setSharing(it)} />
                      <Button label={`Delete ${it.name}`} isIconOnly size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => remove(it)} />
                    </HStack>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

      {naming && (
        <NameDialog
          key={naming}
          title={naming === "workspace" ? "New workspace" : "New folder"}
          placeholder={naming === "workspace" ? "e.g. Fall 2026" : "e.g. Data Structures"}
          onClose={() => setNaming(null)}
          onSubmit={(name) =>
            naming === "workspace"
              ? api<Workspace>("/notes", { method: "POST", body: { name } }).then((w) => (setSpaces((s) => [...(s ?? []), w]), goTo(w.id)), fail)
              : create({ kind: "folder", name })
          }
        />
      )}
      {note && (
        <NoteEditor
          key={note.id ?? "new"}
          note={note}
          onClose={() => setNote(null)}
          onSave={(n) => (n.id ? api(`/notes/nodes/${n.id}`, { method: "PATCH", body: { name: n.name, body: n.body } }).then(reload, fail) : create({ kind: "note", name: n.name, body: n.body }))}
        />
      )}
      {sharing && <ShareDialog item={sharing} onClose={() => setSharing(null)} onSaved={reload} />}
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
  const [people, setPeople] = useState<Person[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    Promise.all([api<{ connections: Person[] }>("/connections"), api<{ usernames: string[] }>(`/notes/nodes/${item.id}/shares`)]).then(
      ([c, s]) => (setPeople(c.connections), setPicked(s.usernames)),
      (e) => showToast({ body: (e as Error).message }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);
  const save = () =>
    api(`/notes/nodes/${item.id}/shares`, { method: "PUT", body: { usernames: picked } }).then(
      () => (showToast({ body: picked.length ? `Shared with ${picked.length}.` : "Not shared with anyone." }), onSaved(), onClose()),
      (e) => showToast({ body: (e as Error).message }),
    );
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={440}>
      <DialogHeader title={`Share "${item.name}"`} subtitle={item.kind === "folder" ? "Everything inside the folder is shared too." : "They can read it, not change it."} onOpenChange={onClose} />
      <VStack gap={4}>
        {people === null ? (
          <Text type="supporting" color="secondary">Loading…</Text>
        ) : people.length === 0 ? (
          <Text type="body" color="secondary">You have no connections yet. Connect with students in Find Peers first.</Text>
        ) : (
          <div className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto overscroll-contain">
            {people.map((p) => (
              <HStack key={p.username} gap={3} vAlign="center">
                <Avatar name={p.name} src={p.avatarV ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(p.username)}/avatar?v=${p.avatarV}` : undefined} size="sm" />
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

function NameDialog({ title, placeholder, onClose, onSubmit }: { title: string; placeholder: string; onClose: () => void; onSubmit: (name: string) => unknown }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  return (
    <PostDialog
      isOpen
      onOpenChange={(o) => !o && onClose()}
      title={title}
      submitLabel="Create"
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
