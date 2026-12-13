"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { UniversityDialog } from "@/components/landing/university-dialog";

export type LogoItem = { short: string; name: string; hasLogo: boolean };

const SIZE = 56; // px, size-14
const GAP = 12; // px, gap-3
const STEP = SIZE + GAP;
const ROWS = 4;

/** Logos in four rows that scroll sideways a whole column at a time, with a button at each end. Click one for its details. */
export function LogoScroller({ items }: { items: LogoItem[] }) {
  const outer = useRef<HTMLDivElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  const [cols, setCols] = useState(8); // columns that fit, so no circle is ever cut by the edge
  const [edge, setEdge] = useState({ start: true, end: false });
  const [open, setOpen] = useState<LogoItem | null>(null);

  const measure = () => {
    const el = box.current;
    if (el) setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  };
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const fit = () => setCols(Math.max(1, Math.floor((el.clientWidth - 2 * 48 + GAP) / STEP)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(measure, [cols]);

  const total = Math.ceil(items.length / ROWS);
  const tail = ((cols - (total % cols)) % cols) * STEP; // fills the last page so every page starts on a whole column
  const go = (dir: 1 | -1) => box.current?.scrollBy({ left: dir * cols * STEP, behavior: "smooth" });
  const step = (d: -1 | 1) => {
    if (!open) return;
    const i = items.findIndex((x) => x.short === open.short);
    setOpen(items[(i + d + items.length) % items.length]);
  };

  const arrow = (dir: 1 | -1, off: boolean) => (
    <button
      type="button"
      aria-label={dir === 1 ? "Scroll logos right" : "Scroll logos left"}
      disabled={off}
      onClick={() => go(dir)}
      className={`absolute top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-border bg-surface text-primary shadow-md transition-opacity hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-0 ${dir === 1 ? "right-0" : "left-0"}`}
    >
      {dir === 1 ? <ChevronRight className="size-5" aria-hidden /> : <ChevronLeft className="size-5" aria-hidden />}
    </button>
  );

  return (
    <div ref={outer} className="relative w-full px-12">
      {arrow(-1, edge.start)}
      <div
        ref={box}
        onScroll={measure}
        style={{ width: cols * STEP - GAP }}
        className="mx-auto snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <ul className="grid w-max grid-flow-col grid-rows-4 gap-3" style={{ paddingRight: tail }}>
          {items.map((u) => (
            <li key={u.short} className="snap-start">
              <button
                type="button"
                onClick={() => setOpen(u)}
                title={u.name}
                aria-label={`${u.name}, details`}
                className="block rounded-full transition-[scale] duration-200 ease-(--ease-out) hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {u.hasLogo ? (
                  // Small static webp files; next/image would add nothing here
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/logos/${u.short.toLowerCase()}.webp`}
                    alt=""
                    width={160}
                    height={160}
                    loading="lazy"
                    decoding="async"
                    className="size-14 rounded-full bg-white object-contain p-2 shadow-[0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-black/5"
                  />
                ) : (
                  <span className="grid size-14 place-items-center rounded-full bg-white text-[11px] font-semibold text-slate-600 ring-1 ring-black/5">
                    {u.short.slice(0, 4)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {arrow(1, edge.end)}
      {open && <UniversityDialog u={open} onClose={() => setOpen(null)} onStep={step} />}
    </div>
  );
}
