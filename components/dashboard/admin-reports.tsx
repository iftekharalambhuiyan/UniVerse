"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { ListCard, ListRow, Toolbar } from "@/components/dashboard/admin-charts";
import { Chips, Empty, SearchBox, formatRelativeTime, usePaged } from "@/components/dashboard/feature-ui";
import type { AdminItem } from "@/components/dashboard/admin-insights";

export type ReportedItem = AdminItem & {
  lastReportedAt: string;
  reports: { reason: string; details: string; by: string; byName: string; at: string }[];
};

const KIND_LABEL: Record<string, string> = { feed: "Feed post", marketplace: "Marketplace", listings: "Accommodation", wanted: "Looking for a place", "lost-found": "Lost & Found" };
const FILTERS = ["All", "Feed", "Marketplace", "Accommodation", "Lost & Found"] as const;
const s = (v: unknown) => (typeof v === "string" ? v : "");
const taka = (n: unknown) => (typeof n === "number" ? `৳${n.toLocaleString()}` : "");

/** What the post says, as the reporter saw it */
function describe(r: ReportedItem) {
  const d = r.data;
  if (r.kind === "feed") {
    const text = s(d.body);
    return { title: text.length > 80 ? `${text.slice(0, 80)}…` : text || "Photo post", price: "", body: text.length > 80 ? text : "", meta: [] as string[] };
  }
  if (r.kind === "marketplace") return { title: s(d.title), price: taka(d.price), body: s(d.description), meta: [s(d.category), s(d.condition)] };
  if (r.kind === "lost-found") return { title: `${d.kind === "found" ? "Found" : "Lost"}: ${s(d.item)}`, price: "", body: s(d.description), meta: [s(d.category), s(d.where), s(d.when)] };
  if (r.kind === "listings") return { title: s(d.title), price: `${taka(d.rent)} / month`, body: s(d.details), meta: [s(d.type), s(d.area), s(d.for)] };
  return { title: `Looking for a ${s(d.type).toLowerCase()} in ${s(d.areas)}`, price: `up to ${taka(d.budget)} / month`, body: s(d.note), meta: [s(d.moveIn), s(d.for)] };
}

/** User Reports: posts students flagged, with the post itself, every report on it, and take down / dismiss */
export function UserReports({
  reports,
  busyKey,
  onDelete,
  onDismiss,
}: {
  reports: ReportedItem[];
  busyKey: string | null;
  onDelete: (r: ReportedItem, title: string) => void;
  onDismiss: (r: ReportedItem, title: string) => void;
}) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const area = (r: ReportedItem) => (r.kind === "feed" ? "Feed" : r.kind === "marketplace" ? "Marketplace" : r.kind === "lost-found" ? "Lost & Found" : "Accommodation");
  const counts = { All: reports.length, Feed: reports.filter((r) => area(r) === "Feed").length, Marketplace: reports.filter((r) => area(r) === "Marketplace").length, Accommodation: reports.filter((r) => area(r) === "Accommodation").length, "Lost & Found": reports.filter((r) => area(r) === "Lost & Found").length };
  const needle = q.trim().toLowerCase();
  const filtered = reports.filter((r) => {
    if (filter !== "All" && area(r) !== filter) return false;
    const p = describe(r);
    return !needle || [p.title, p.body, r.owner, r.ownerName, r.university, ...r.reports.map((x) => `${x.reason} ${x.details} ${x.by}`)].join(" ").toLowerCase().includes(needle);
  });
  const pages = usePaged(filtered, 6, `${filter}|${q}`);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5">
      <Toolbar>
        <SearchBox label="Search reports" placeholder="Search by post, poster, reason or reporter…" value={q} onChange={setQ} />
        <Chips options={FILTERS} value={filter} onChange={setFilter} counts={counts} />
      </Toolbar>
      {filtered.length === 0 ? (
        <Empty title="No reports" body={q ? "Nothing matches that search." : "When students report a feed, marketplace, accommodation or lost & found post, it shows up here."} />
      ) : (
        <div className="flex flex-col gap-3">
          <ListCard>
            {pages.page.map((r) => {
              const p = describe(r);
              const image = r.kind === "feed" ? (s(r.data.imageId) ? `${process.env.NEXT_PUBLIC_API_URL ?? "/api"}/feed/images/${s(r.data.imageId)}` : "") : s(r.data.image);
              return (
                <ListRow key={r.id}>
                  <div className="flex min-w-0 flex-1 gap-3">
                    {image && (
                      // eslint-disable-next-line @next/next/no-img-element -- uploaded post photo served by our API
                      <img src={image} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[14px] font-semibold leading-tight text-primary">{p.title || "Untitled post"}</span>
                        <Badge label={KIND_LABEL[r.kind] ?? r.kind} />
                        <Badge label={`${r.reports.length} report${r.reports.length === 1 ? "" : "s"}`} variant="red" />
                      </div>
                      <div className="text-[12px] text-secondary">
                        {[p.price, ...p.meta, r.university, `by ${r.ownerName} (@${r.owner})`, `posted ${formatRelativeTime(r.createdAt, "").toLowerCase()}`].filter(Boolean).join(" · ")}
                      </div>
                      {p.body && <div className="line-clamp-2 text-[12.5px] text-primary/80">{p.body}</div>}
                      <ul className="mt-1 flex flex-col gap-1 border-l-2 border-red-500/40 pl-2.5">
                        {r.reports.map((x) => (
                          <li key={`${x.by}-${x.at}`} className="text-[12px] text-secondary">
                            <span className="font-semibold text-red-600 dark:text-red-300">{x.reason}</span>
                            {x.details ? ` · “${x.details}”` : ""} · {x.byName} (@{x.by}) · {formatRelativeTime(x.at, "")}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1">
                    <Button
                      label="Dismiss"
                      size="sm"
                      variant="ghost"
                      icon={<Check className="size-3.5" />}
                      isDisabled={busyKey !== null}
                      onClick={() => onDismiss(r, p.title)}
                    />
                    <Button
                      label={busyKey === `report:${r.id}` ? "Deleting…" : "Delete post"}
                      size="sm"
                      variant="destructive"
                      icon={<Trash2 className="size-3.5" />}
                      isDisabled={busyKey !== null}
                      onClick={() => onDelete(r, p.title)}
                    />
                  </div>
                </ListRow>
              );
            })}
          </ListCard>
          {pages.pager}
        </div>
      )}
    </div>
  );
}
