// Embed a university's scraped pages into doc_chunks for Dishari AI.
// Usage: npm run docs:ingest -- <UNIVERSITY> <pages.jsonl> [--resume]
// --resume skips URLs that already have chunks, to finish a run cut short by the embedding quota
// pages.jsonl lines: { url, title, pages: [[pageNo, text], ...] }
import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { q } from "../lib/server/db";

config({ path: [".env.local", ".env"] });

const [university, file, flag] = process.argv.slice(2);
if (!university || !file) throw new Error("Usage: docs:ingest <UNIVERSITY> <pages.jsonl>");
const KEY = process.env.GEMINI_API_KEY;
if (!KEY) throw new Error("GEMINI_API_KEY is not set");

const MAX = 1200; // characters per chunk, about 250 words

/** Paragraph-aware chunks; a paragraph longer than MAX is cut at sentence ends */
export function chunk(text: string): string[] {
  const paras = text.split(/\n+/).map((s) => s.replace(/\s+/g, " ").trim()).filter((s) => s.length > 1);
  const out: string[] = [];
  let cur = "";
  for (const p of paras.flatMap((p) => (p.length > MAX ? p.match(/[^.!?]+[.!?]*\s*/g) ?? [p] : [p]))) {
    if (cur && cur.length + p.length + 1 > MAX) {
      out.push(cur);
      cur = "";
    }
    cur = cur ? `${cur}\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out.filter((c) => c.length >= 80); // menus and stray labels
}

async function embed(texts: string[], title: string): Promise<number[][]> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents",
      {
        method: "POST",
        headers: { "x-goog-api-key": KEY!, "Content-Type": "application/json" },
        body: JSON.stringify({
          requests: texts.map((t) => ({
            model: "models/gemini-embedding-001",
            content: { parts: [{ text: t }] },
            taskType: "RETRIEVAL_DOCUMENT",
            title,
            outputDimensionality: 768,
          })),
        }),
      },
    );
    if (r.ok) {
      const vs = ((await r.json()) as { embeddings: { values: number[] }[] }).embeddings.map((e) => e.values);
      // 768-dim Gemini vectors are not unit length; normalise so cosine and dot agree
      return vs.map((v) => {
        const n = Math.hypot(...v) || 1;
        return v.map((x) => x / n);
      });
    }
    if ((r.status === 429 || r.status >= 500) && attempt < 8) {
      await new Promise((ok) => setTimeout(ok, 15_000 * (attempt + 1)));
      continue;
    }
    throw new Error(`embed ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
}

async function main() {
  await q("select 1"); // creates the schema, including doc_chunks
  const seen = new Set<string>(); // nav/footer text repeats on every page
  let total = 0;
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    const rec = JSON.parse(line) as { url: string; title: string; pages: [number, string][] };
    if (flag === "--resume") {
      const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM doc_chunks WHERE university=$1 AND url=$2", [university, rec.url]);
      if (n) continue;
    }
    const rows: { page: number; no: number; content: string }[] = [];
    for (const [page, text] of rec.pages) {
      chunk(text).forEach((c, no) => {
        const h = createHash("sha1").update(c).digest("hex");
        if (seen.has(h)) return;
        seen.add(h);
        rows.push({ page, no, content: c });
      });
    }
    await q("DELETE FROM doc_chunks WHERE university=$1 AND url=$2", [university, rec.url]);
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      const vecs = await embed(batch.map((b) => b.content), rec.title);
      for (const [j, b] of batch.entries()) {
        await q(
          `INSERT INTO doc_chunks (university, doc, url, page, chunk_no, content, embedding)
           VALUES ($1,$2,$3,$4,$5,$6,$7::vector)`,
          [university, rec.title, rec.url, b.page, b.no, b.content, JSON.stringify(vecs[j])],
        );
      }
    }
    total += rows.length;
    console.log(rows.length, rec.title);
  }
  console.log("chunks stored:", total);
  process.exit(0);
}

void main();
