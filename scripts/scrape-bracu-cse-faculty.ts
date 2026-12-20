// Scrape every BRACU CSE faculty profile into pages.jsonl for Dishari AI (then run docs:ingest BRACU <file>).
// Usage: npx jiti scripts/scrape-bracu-cse-faculty.ts <out.jsonl>
// Each profile becomes one record; long sections are split into pages that each start with the person's name,
// so a chunk about publications still says whose publications they are.
import { writeFileSync } from "node:fs";
import { parseHTML } from "linkedom";

const LIST = "https://cse.bracu.ac.bd/faculty_list";

const PAGE = 900; // characters of body per page: with the ~250-character header it stays one 1200-character ingest chunk

const get = async (url: string) => {
  for (let attempt = 0; ; attempt++) {
    // a dropped connection is retried like a 5xx
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; UniVerse-Dishari/1.0)" } }).catch(() => null);
    if (r?.ok) return r.text();
    if (attempt >= 3) throw new Error(`${url}: ${r?.status ?? "network error"}`);
    await new Promise((ok) => setTimeout(ok, 3000 * (attempt + 1)));
  }
};

const clean = (s: string | null | undefined) =>
  (s ?? "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();

/** Text of an element with one line per block, so lists and paragraphs stay apart */
function blockText(el: Element | null): string {
  if (!el) return "";
  el.querySelectorAll("p, li, br, h1, h2, h3, h4, h5, h6, tr, div").forEach((b) => b.append("\n"));
  return clean(el.textContent);
}

export type Faculty = {
  url: string;
  name: string;
  initial: string;
  designation: string;
  email: string;
  websites: string[];
  address: string;
  sections: [string, string][];
};

export function parseProfile(url: string, html: string): Faculty {
  const { document } = parseHTML(html);
  const name = clean(document.querySelector("p.text-3xl")?.textContent);
  const designation = clean(document.querySelector("p.text-lg.italic")?.textContent);
  const card = document.querySelector("p.text-3xl")?.parentElement;
  const email = clean(card?.textContent).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? "";
  const websites = [...(card?.querySelectorAll("a[href^='http']") ?? [])].map((a) => a.getAttribute("href")!).filter(Boolean);
  const labels = [...(card?.querySelectorAll("p") ?? [])];
  const addrLabel = labels.find((p) => clean(p.textContent) === "Address");
  const address = clean(addrLabel?.nextElementSibling?.textContent).replace(/\n/g, ", ").replace(/,\s*,/g, ",");
  const initial = clean(document.querySelector("h1#initial")?.textContent);

  const sections: [string, string][] = [];
  const tabNames = [...document.querySelectorAll(".section-tab-link-btn")].map((a) => clean(a.textContent));
  document.querySelectorAll(".tab-view").forEach((tab, i) => {
    const text = blockText(tab.querySelector(".ck-content"));
    if (text) sections.push([tabNames[i] || "Details", text]);
  });

  // Thesis supervision card: accepting or not, role, level, type
  const thesisH = [...document.querySelectorAll("h4")].find((h) => clean(h.textContent) === "Thesis");
  const thesisCard = thesisH?.closest("div.px-4");
  if (thesisCard) {
    const status = clean(thesisCard.querySelector("p.text-sm.font-semibold")?.textContent);
    const rows = [...thesisCard.querySelectorAll("tr")].map((tr) => {
      const [k, v] = [...tr.querySelectorAll("td")].map((td) => clean(td.textContent).replace(/\n/g, ", "));
      return `${k} ${v}`;
    });
    sections.push(["Thesis supervision", [`Thesis supervision status: ${status || "not stated"}`, ...rows].join("\n")]);
  }
  const interestH = [...document.querySelectorAll("h4")].find((h) => clean(h.textContent) === "Research Interest");
  const interest = blockText(interestH?.closest("div.p-2")?.querySelector(".ck-content") ?? null);
  if (interest) sections.push(["Research interest", interest]);
  const synopsisH = [...document.querySelectorAll("h4")].find((h) => clean(h.textContent) === "Synopsis");
  const synopsis = [...(synopsisH?.parentElement?.querySelectorAll("a.link") ?? [])].map((a) => `- ${clean(a.textContent)}`);
  if (synopsis.length) sections.push(["Thesis topics offered (synopsis)", synopsis.join("\n")]);

  return { url, name, initial, designation, email, websites, address, sections };
}

/** Pages for ingest: a contact page, then each section split to fit, every page headed with who it is about */
export function toPages(f: Faculty): [number, string][] {
  const who = `${f.name}${f.initial ? ` (initial ${f.initial})` : ""}, ${f.designation || "Faculty"}, Department of Computer Science and Engineering (CSE), BRAC University (BRACU)`;
  const pages: string[] = [
    [
      `BRACU CSE faculty profile: ${who}.`,
      f.email && `Email: ${f.email}`,
      f.address && `Office address: ${f.address}`,
      f.websites.length ? `Websites: ${f.websites.join(", ")}` : "",
      `Profile page: ${f.url}`,
    ]
      .filter(Boolean)
      .join("\n"),
  ];
  for (const [title, text] of f.sections) {
    let cur = "";
    // long paragraphs are cut at sentence ends so no page outgrows one chunk
    const lines = text.split("\n").flatMap((l) => (l.length > PAGE ? (l.match(/[^.!?]+[.!?]*\s*/g) ?? [l]) : [l]));
    for (const line of lines) {
      if (cur && cur.length + line.length > PAGE) {
        pages.push(`${title} of ${who}:\n${cur}`);
        cur = "";
      }
      cur = cur ? `${cur}\n${line}` : line.slice(0, PAGE);
    }
    if (cur) pages.push(`${title} of ${who}:\n${cur}`);
  }
  return pages.map((t, i) => [i + 1, t]);
}

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("Usage: scrape-bracu-cse-faculty.ts <out.jsonl>");
  const { document } = parseHTML(await get(LIST));
  const urls = [...new Set([...document.querySelectorAll("a[href*='/faculty_profile/']")].map((a) => a.getAttribute("href")!))];
  console.log("profiles:", urls.length);
  const people: Faculty[] = [];
  for (const [i, url] of urls.entries()) {
    try {
      const f = parseProfile(url, await get(url));
      if (f.name) people.push(f);
      else console.warn("no name:", url);
    } catch (e) {
      console.warn(String(e));
    }
    if (i % 25 === 0) console.log(i, "/", urls.length);
    await new Promise((ok) => setTimeout(ok, 250)); // be gentle with the department's server
  }
  people.sort((a, b) => a.name.localeCompare(b.name));
  const lines = people.map((f) =>
    JSON.stringify({ url: f.url, title: `BRACU CSE faculty: ${f.name}`, pages: toPages(f) }),
  );
  // One directory record so "who is XYZ" by initials, or "list the professors", has a direct answer
  const rows = people.map((f) => `${f.name}${f.initial ? ` (${f.initial})` : ""}: ${f.designation || "Faculty"}${f.email ? `, ${f.email}` : ""}`);
  const dir: [number, string][] = [];
  for (let i = 0; i < rows.length; i += 12) {
    dir.push([dir.length + 1, `BRACU CSE Department faculty directory (name, initial, designation, email), part ${dir.length + 1}:\n${rows.slice(i, i + 12).join("\n")}`]);
  }
  const byRank = Object.entries(
    people.reduce<Record<string, string[]>>((m, f) => ((m[f.designation || "Faculty"] ??= []).push(f.name), m), {}),
  ).map(([d, names]) => `BRACU CSE faculty with designation ${d} (${names.length}): ${names.join(", ")}`);
  byRank.forEach((t) => dir.push([dir.length + 1, t.slice(0, 1150)]));
  dir.unshift([0, `The BRACU CSE Department (Computer Science and Engineering, BRAC University) lists ${people.length} faculty members on ${LIST}.`]);
  lines.push(JSON.stringify({ url: LIST, title: "BRACU CSE faculty directory", pages: dir }));
  writeFileSync(out, lines.join("\n") + "\n");
  console.log("faculty written:", people.length);
}

if (process.argv[1]?.includes("scrape-bracu-cse-faculty")) void main();
