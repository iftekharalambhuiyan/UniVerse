"use client";

import { Fragment, useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { universityInfo } from "@/components/landing/universities";
import { campusPhotos } from "@/components/landing/campus-photos";
import { UniMark } from "@/components/landing/uni-mark";
import { lenis } from "@/components/motion/motion-root";

/** Full-page modal: page scroll stops while it's open */
function ModalFrame({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    lenis?.stop();
    return () => {
      lenis?.start();
    };
  }, []);
  return (
    <Dialog isOpen onOpenChange={(open) => !open && onClose()} width={480} padding={0} className="overflow-visible!">
      {children}
    </Dialog>
  );
}

/** Popup inside the nearest positioned parent (the map), over a dimmed backdrop; Escape or a backdrop click closes it */
function InlineFrame({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-[inherit] bg-black/45 p-3 backdrop-blur-[2px] sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-label={label}
        className="relative flex max-h-full w-full max-w-[480px] flex-col rounded-2xl bg-surface shadow-2xl ring-1 ring-border"
      >
        {children}
      </div>
    </div>
  );
}

/** The details popup for one university, shared by the map and the logo wall. Arrows to the neighbours show when onStep is given; inline keeps it inside the map. */
export function UniversityDialog({
  u,
  onClose,
  onStep,
  inline,
}: {
  u: { short: string; name: string };
  onClose: () => void;
  onStep?: (delta: -1 | 1) => void;
  inline?: boolean;
}) {
  const router = useRouter();
  const info = universityInfo(u.short);
  if (!info) return null;
  const Frame = inline ? InlineFrame : ModalFrame;
  return (
          <Frame label={u.name} onClose={onClose}>
            {onStep && (
              <>
                <button
                  type="button"
                  onClick={() => onStep(-1)}
                  aria-label="Previous university"
                  className={`absolute top-1/2 -left-3 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-lg ring-1 ring-border transition-[transform,background-color] duration-150 hover:scale-105 hover:bg-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95${inline ? "" : " sm:-left-15 sm:size-11"}`}
                >
                  <ChevronLeft className="size-5" strokeWidth={2} aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => onStep(1)}
                  aria-label="Next university"
                  className={`absolute top-1/2 -right-3 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-lg ring-1 ring-border transition-[transform,background-color] duration-150 hover:scale-105 hover:bg-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95${inline ? "" : " sm:-right-15 sm:size-11"}`}
                >
                  <ChevronRight className="size-5" strokeWidth={2} aria-hidden />
                </button>
              </>
            )}
            <div
              data-lenis-prevent
              className="slim-scroll max-h-[85vh] min-h-0 overflow-y-auto overscroll-contain rounded-[inherit]"
            >
              {campusPhotos[u.short.toLowerCase()] && (
              <figure className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 880x400 webp */}
                <img
                  src={`/campus/${u.short.toLowerCase()}.webp`}
                  alt={`${u.name} campus`}
                  width={880}
                  height={400}
                  className="aspect-[11/5] w-full object-cover"
                />
                {/* Most photos are CC BY-SA, which requires this credit */}
                <figcaption className="absolute bottom-2 right-3 max-w-[80%] truncate text-[11px] text-white/85 [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">
                  Photo:{" "}
                  <a
                    href={campusPhotos[u.short.toLowerCase()].source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    {campusPhotos[u.short.toLowerCase()].artist}
                  </a>
                  , {campusPhotos[u.short.toLowerCase()].license}
                </figcaption>
              </figure>
            )}
            <div className="px-6 pt-5">
              <DialogHeader
                title={u.name}
                subtitle={`${u.short} · ${info.kind} university`}
                onOpenChange={(open) => !open && onClose()}
                startContent={
                  <UniMark short={u.short} className="size-11 rounded-full p-1.5" />
                }
              />
            </div>
            <div className="flex flex-col gap-6 p-6 pt-4">
              <p className="text-pretty text-[15px] leading-relaxed text-secondary">
                {info.summary}
              </p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[15px]">
                {(
                  [
                    ...(info.city ? ([["Campus", info.city]] as const) : []),
                    ...(info.founded ? ([["Founded", info.founded]] as const) : []),
                    ["Type", info.kind],
                  ] as readonly (readonly [string, string | number])[]
                ).map(([k, v]) => (
                  <Fragment key={k}>
                    <dt className="text-secondary">{k}</dt>
                    <dd className="min-w-0 break-words font-medium text-primary">{v}</dd>
                  </Fragment>
                ))}
                {info.web && (
                  <>
                    <dt className="text-secondary">Website</dt>
                    <dd className="min-w-0 break-all">
                      <a
                        href={`https://${info.web}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-accent underline-offset-4 hover:underline"
                      >
                        {info.web}
                      </a>
                    </dd>
                  </>
                )}
              </dl>
              {info.web ? (
                <button
                  type="button"
                  onClick={() => {
                    const href = `/auth/sign-up?university=${encodeURIComponent(u.short)}`;
                    onClose();
                    document.body.style.pointerEvents = "";
                    document.body.style.overflow = "";
                    document.body.removeAttribute("data-scroll-locked");
                    requestAnimationFrame(() => router.push(href));
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-accent-bg px-5 text-[15px] font-semibold text-on-accent transition-colors hover:bg-accent-bg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Join with your {u.short} email
                </button>
              ) : (
                <p className="text-[14px] text-secondary">
                  This university has no website on the UGC list yet, so email sign-up is not available for it.
                </p>
              )}
            </div>
            </div>
          </Frame>
  );
}
