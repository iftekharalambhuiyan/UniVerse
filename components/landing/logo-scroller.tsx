"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type LogoItem = { short: string; name: string; hasLogo: boolean };

/** Logos in four rows that scroll sideways, with a button at each end */
export function LogoScroller({ items }: { items: LogoItem[] }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = () => {
    const el = box.current;
    if (el) setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  };
  useEffect(() => {
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, []);
  const go = (dir: 1 | -1) => box.current?.scrollBy({ left: dir * box.current.clientWidth * 0.8, behavior: "smooth" });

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
    <div className="relative w-full">
      {arrow(-1, edge.start)}
      <div ref={box} onScroll={measure} className="overflow-x-auto scroll-smooth px-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <ul className="mx-auto grid w-max grid-flow-col grid-rows-4 gap-3">
          {items.map((u) => (
            <li key={u.short}>
              {u.hasLogo ? (
                // Small static webp files; next/image would add nothing here
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/logos/${u.short.toLowerCase()}.webp`}
                  alt={u.name}
                  title={u.name}
                  width={160}
                  height={160}
                  loading="lazy"
                  decoding="async"
                  className="size-14 rounded-full bg-white object-contain p-2 shadow-[0_1px_2px_rgb(0_0_0/0.12)] ring-1 ring-black/5 transition-[scale] duration-200 ease-(--ease-out) hover:scale-110"
                />
              ) : (
                <span
                  title={u.name}
                  className="grid size-14 place-items-center rounded-full bg-white text-[11px] font-semibold text-slate-600 ring-1 ring-black/5"
                >
                  {u.short.slice(0, 4)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
      {arrow(1, edge.end)}
    </div>
  );
}
