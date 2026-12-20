"use client";

// Real animated walking, idle & sleeping companion pets powered by MIT-licensed vscode-pets GIF sprites.
import { useEffect, useRef, useState } from "react";
import { PET_OPTIONS, useSettings, type PetKind } from "@/components/dashboard/settings-store";

type PetState = {
  kind: PetKind;
  x: number; // percent across the strip (6..92)
  dir: 1 | -1; // 1 = facing right, -1 = facing left
  mode: "walk" | "sleep" | "idle";
  durationMs: number;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function pickNext(prev: PetState): PetState {
  if (prev.mode === "walk") {
    const r = Math.random();
    if (r < 0.42) {
      return { ...prev, mode: "sleep", durationMs: Math.round(rand(5500, 10000)) };
    }
    return { ...prev, mode: "idle", durationMs: Math.round(rand(2200, 3800)) };
  }
  // Pick a destination at least 20% away so the pet always visibly moves while walking
  let target = rand(8, 90);
  if (Math.abs(target - prev.x) < 20) {
    target = prev.x > 50 ? rand(8, 30) : rand(68, 90);
  }
  const dist = Math.abs(target - prev.x);
  const speedPctPerSec =
    prev.kind === "turtle"
      ? rand(2.6, 3.6)
      : prev.kind === "panda"
        ? rand(3.6, 4.8)
        : prev.kind === "duck" || prev.kind === "chicken"
          ? rand(4.5, 6.2)
          : rand(5.2, 7.6);
  return {
    ...prev,
    x: target,
    dir: target >= prev.x ? 1 : -1,
    mode: "walk",
    durationMs: Math.max(2400, Math.round((dist / speedPctPerSec) * 1000)),
  };
}

function createInitialPet(kind: PetKind, index: number, total: number): PetState {
  const startX = total > 1 ? 14 + (index / (total - 1)) * 68 : 28;
  return {
    kind,
    x: startX,
    dir: index % 2 === 0 ? 1 : -1,
    mode: "idle",
    durationMs: 400 + index * 300,
  };
}

export function DashboardPets() {
  const [{ pets }] = useSettings();
  const [stateMap, setStateMap] = useState<Partial<Record<PetKind, PetState>>>({});
  const timersRef = useRef<Map<PetKind, number>>(new Map());

  const schedulePet = (kind: PetKind, delayMs: number) => {
    const prevTimer = timersRef.current.get(kind);
    if (prevTimer) window.clearTimeout(prevTimer);
    const id = window.setTimeout(() => {
      setStateMap((prev) => {
        const cur = prev[kind];
        if (!cur) return prev;
        const next = pickNext(cur);
        schedulePet(kind, next.durationMs);
        return { ...prev, [kind]: next };
      });
    }, delayMs);
    timersRef.current.set(kind, id);
  };

  // Start independent timers for newly active pets and clear removed ones
  useEffect(() => {
    const active = new Set(pets);
    for (const [kind, id] of timersRef.current.entries()) {
      if (!active.has(kind)) {
        window.clearTimeout(id);
        timersRef.current.delete(kind);
      }
    }
    pets.forEach((kind, i) => {
      if (!timersRef.current.has(kind)) {
        const initial = createInitialPet(kind, i, pets.length);
        schedulePet(kind, initial.durationMs);
        queueMicrotask(() => {
          setStateMap((prev) => (prev[kind] ? prev : { ...prev, [kind]: initial }));
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pets]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers.values()) window.clearTimeout(id);
      timers.clear();
    };
  }, []);

  const actors = pets.map((kind, i) => stateMap[kind] ?? createInitialPet(kind, i, pets.length));

  // atX: where the pet is on screen right now; mid-walk its state already holds the destination
  const togglePet = (kind: PetKind, atX: number) => {
    setStateMap((prev) => {
      const cur = prev[kind];
      if (!cur) return prev;
      const next: PetState =
        cur.mode === "sleep"
          ? pickNext({ ...cur, mode: "idle" })
          : { ...cur, x: atX, mode: "sleep", durationMs: Math.round(rand(6000, 10000)) };
      schedulePet(kind, next.durationMs);
      return { ...prev, [kind]: next };
    });
  };

  if (pets.length === 0) {
    return (
      <div
        aria-hidden
        className="relative mt-auto h-11 min-h-[44px] w-full shrink-0"
      />
    );
  }

  return (
    <div
      aria-label="Dashboard pets"
      className="relative mt-auto flex h-11 min-h-[44px] w-full shrink-0 select-none items-end overflow-x-clip overflow-y-visible px-4"
    >
      {actors.map((actor) => {
        const meta = PET_OPTIONS.find((o) => o.id === actor.kind);
        if (!meta) return null;
        const isSleeping = actor.mode === "sleep";
        const spriteSrc = `/pets/${actor.kind}-${actor.mode}.gif`;
        return (
          <button
            key={actor.kind}
            type="button"
            onClick={(e) => {
              const btn = e.currentTarget.getBoundingClientRect();
              const strip = e.currentTarget.parentElement!.getBoundingClientRect();
              togglePet(actor.kind, ((btn.left + btn.width / 2 - strip.left) / strip.width) * 100);
            }}
            onTransitionEnd={(e) => {
              if (e.propertyName === "left" && actor.mode === "walk") {
                setStateMap((prev) => {
                  const cur = prev[actor.kind];
                  if (!cur || cur.mode !== "walk") return prev;
                  const next = pickNext(cur);
                  schedulePet(actor.kind, next.durationMs);
                  return { ...prev, [actor.kind]: next };
                });
              }
            }}
            title={
              isSleeping
                ? `${meta.label} is sleeping — click to wake`
                : `${meta.label} — click for a nap`
            }
            aria-label={`${meta.label}, ${isSleeping ? "sleeping" : actor.mode}`}
            style={{
              left: `${actor.x}%`,
              transition:
                actor.mode === "walk"
                  ? `left ${actor.durationMs}ms linear`
                  : "none",
            }}
            className="group absolute bottom-0 z-20 flex -translate-x-1/2 cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isSleeping && (
              <span
                aria-hidden
                className="pointer-events-none absolute -top-3 right-1 flex items-end gap-0.5 text-[11px] font-semibold text-accent"
              >
                <span className="pet-zzz-1">z</span>
                <span className="pet-zzz-2 text-[13px]">Z</span>
              </span>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element -- animated 8fps pixel GIF sprites */}
            <img
              src={spriteSrc}
              alt=""
              draggable={false}
              className={`h-11 w-auto max-w-[60px] object-contain object-bottom drop-shadow-[0_3px_6px_rgba(15,23,42,0.18)] ${
                actor.kind === "totoro" ? "h-12" : ""
              }`}
              style={{
                imageRendering: "pixelated",
                transform: `scaleX(${actor.dir})`,
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
