// Client-side download helpers for Notes:
// - Normal notes -> .md file
// - PDFs -> .pdf file
// - Folders (recursively) -> .zip archive

import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { readDemoNotes } from "@/components/dashboard/notes-demo";
import type { Item } from "@/components/dashboard/notes-ui";

function sanitizeFileName(name: string, fallback = "untitled") {
  const cleaned = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim();
  return cleaned || fallback;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function noteToMarkdown(name: string, body: string) {
  const trimmed = body.trim();
  if (trimmed.startsWith("# ")) return `${body}\n`;
  return `# ${name}\n\n${body}`;
}

export function downloadNoteAsMd(name: string, body: string) {
  const md = noteToMarkdown(name, body);
  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
  triggerDownload(blob, `${sanitizeFileName(name, "note")}.md`);
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(",");
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function downloadPdfBytes(name: string, bytes: Uint8Array) {
  const safe = sanitizeFileName(name, "document");
  const filename = safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  triggerDownload(new Blob([copy], { type: "application/pdf" }), filename);
}

// CRC-32 table for standard ZIP archives
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Minimal Store (method 0) ZIP builder with zero external dependencies. */
function buildZip(entries: { path: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.path);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); // Local file header signature
    lv.setUint16(4, 20, true); // Version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // Compression: 0 (store)
    lv.setUint16(10, 0, true); // Mod time
    lv.setUint16(12, 0x5421, true); // Mod date
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); // Central directory signature
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    localParts.push(local, entry.data);
    centralParts.push(central);
    offset += local.length + size;
  }

  let centralSize = 0;
  for (const c of centralParts) centralSize += c.length;

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [...localParts, ...centralParts, eocd].map((u) => {
    const copy = new Uint8Array(u.byteLength);
    copy.set(u);
    return copy.buffer;
  });
  return new Blob(blobParts, { type: "application/zip" });
}

async function downloadFolderAsZip(
  folder: Item,
  getChildren: (folderId: string) => Promise<Item[]>,
  getNoteBody: (item: Item) => Promise<string>,
  getPdfBytes: (item: Item) => Promise<Uint8Array | null>,
) {
  const enc = new TextEncoder();
  const entries: { path: string; data: Uint8Array }[] = [];

  const walk = async (folderId: string, prefix: string) => {
    const children = await getChildren(folderId);
    if (children.length === 0) {
      entries.push({ path: `${prefix}/`, data: new Uint8Array(0) });
      return;
    }
    for (const child of children) {
      const safe = sanitizeFileName(child.name);
      if (child.kind === "folder") {
        await walk(child.id, `${prefix}/${safe}`);
      } else if (child.kind === "note") {
        const body = await getNoteBody(child);
        entries.push({
          path: `${prefix}/${safe}.md`,
          data: enc.encode(noteToMarkdown(child.name, body)),
        });
      } else if (child.kind === "pdf") {
        const bytes = await getPdfBytes(child);
        if (bytes) {
          const pdfName = safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
          entries.push({ path: `${prefix}/${pdfName}`, data: bytes });
        }
      }
    }
  };

  const rootName = sanitizeFileName(folder.name, "folder");
  await walk(folder.id, rootName);
  const zip = buildZip(entries);
  triggerDownload(zip, `${rootName}.zip`);
}

async function fetchPdfBytes(it: Item): Promise<Uint8Array | null> {
  if (isDemo) {
    const found = readDemoNotes().nodes.find((n) => n.id === it.id);
    return found?.fileData ? dataUrlToBytes(found.fileData) : null;
  }
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/notes/nodes/${it.id}/file`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("Failed to download PDF.");
  return new Uint8Array(await res.arrayBuffer());
}

/** Downloads a folder (.zip), note (.md), or PDF (.pdf) using demo storage or the API. */
export async function downloadNoteNode(
  it: Item,
  getNoteBody: (item: Item) => Promise<string>,
): Promise<string | null> {
  if (it.kind === "folder") {
    await downloadFolderAsZip(
      it,
      async (folderId) => {
        if (isDemo) return readDemoNotes().nodes.filter((n) => n.parent === folderId);
        const r = await api<{ items: Item[] }>(`/notes/nodes/${folderId}`);
        return r.items;
      },
      getNoteBody,
      fetchPdfBytes,
    );
    return `Downloaded ${it.name}.zip`;
  }
  if (it.kind === "note") {
    downloadNoteAsMd(it.name, await getNoteBody(it));
    return null;
  }
  const bytes = await fetchPdfBytes(it);
  if (!bytes) return "Upload this PDF again to download it in demo mode.";
  await downloadPdfBytes(it.name, bytes);
  return null;
}

