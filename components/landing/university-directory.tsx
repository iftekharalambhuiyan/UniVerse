"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { allUniversities } from "@/components/landing/universities";

const KINDS = ["All", "Public", "Private", "International"] as const;

/** Searchable list of every UGC-recognised university */
export function UniversityDirectory() {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All");
  const needle = q.trim().toLowerCase();
  const shown = allUniversities.filter(
    (u) =>
      (kind === "All" || (kind === "International" ? u.kind === "International" || u.kind === "CBHE" : u.kind === kind)) &&
      (!needle || `${u.name} ${u.short}`.toLowerCase().includes(needle)),
  );
  return (
    <div className="flex w-full flex-col gap-4 rounded-[1.5rem] border border-[var(--lg-border)] p-5 [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-primary">
          All {allUniversities.length} universities in Bangladesh
        </h3>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${kind === k ? "border-transparent bg-accent-bg text-white" : "border-border text-secondary hover:bg-wash"}`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 rounded-full border border-border px-4 py-2 focus-within:outline-2 focus-within:outline-accent">
        <Search className="size-4 text-secondary" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or short name…"
          aria-label="Search universities"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-primary outline-none placeholder:text-secondary"
        />
      </label>
      <ul className="grid max-h-[22rem] gap-x-6 overflow-y-auto overscroll-contain sm:grid-cols-2">
        {shown.map((u) => (
          <li key={u.short} className="flex items-center justify-between gap-3 border-b border-border py-2.5">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-medium text-primary">{u.name}</div>
              <div className="text-[12px] text-secondary">
                {u.short} · {u.kind}
              </div>
            </div>
            {u.web && (
              <a
                href={`https://${u.web}`}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-[12px] text-accent hover:underline"
              >
                Website
              </a>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="py-3 text-[14px] text-secondary">No university matches.</li>}
      </ul>
    </div>
  );
}
