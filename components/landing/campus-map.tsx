"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ChevronLeft, ChevronRight, Info, X } from "lucide-react";
import {
  Typeahead,
  TypeaheadItem,
  createStaticSource,
} from "@astryxdesign/core/Typeahead";
import Link from "next/link";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { details, universities } from "@/components/landing/universities";
import { spread } from "@/components/landing/spread";
import { campusPhotos } from "@/components/landing/campus-photos";
import { animateNetwork } from "@/components/landing/network-energy";
import { useColorMode } from "@/components/theme-mode";

type University = (typeof universities)[number];

const BANGLADESH: [[number, number], [number, number]] = [
  [88.0, 20.6],
  [92.7, 26.65],
];

// OpenFreeMap styles, free and keyless: neutral Dark, or Positron in light mode
const STYLE = {
  dark: {
    url: "https://tiles.openfreemap.org/styles/dark",
    accent: "#2563eb",
    halo: "#111111",
    text: "#f5f5f5",
    land: "#313133",
    water: "#2b3e5c",
    label: "#a3a3a3",
    pulse: "#60a5fa",
    spark: "#ffffff",
  },
  light: {
    url: "https://tiles.openfreemap.org/styles/positron",
    accent: "#1d4ed8",
    halo: "#ffffff",
    text: "#141414",
    land: "#f1f1f2",
    water: "#c7d7f6",
    label: "#6b6b6b",
    pulse: "#2563eb",
    spark: "#1e3a8a",
  },
};

// Division cities, labelled by us at country zoom; the base map's own labels wait until you zoom in
const cities = {
  type: "FeatureCollection" as const,
  features: (
    [
      ["Dhaka", 90.4125, 23.8103, 4.6], // pushed clear of the Dhaka campus cluster
      ["Chattogram", 91.7832, 22.3569],
      ["Rajshahi", 88.6042, 24.3745],
      ["Khulna", 89.5403, 22.8456],
      ["Sylhet", 91.8687, 24.8949],
      ["Rangpur", 89.2752, 25.7439],
      ["Mymensingh", 90.4203, 24.7471],
      ["Barishal", 90.3535, 22.701],
    ] as const
  ).map(([name, lon, lat, offset = 0.9]) => ({
    type: "Feature" as const,
    properties: { name, offset },
    geometry: { type: "Point" as const, coordinates: [lon, lat] },
  })),
};

const search = createStaticSource(
  universities.map((u) => ({ id: u.short, label: u.name })),
  { keywords: (item) => [item.id] },
);

// Mask cut from Natural Earth's Bangladesh border (public domain): the world with the country as holes,
// painted in the page colour so only Bangladesh shows and the map has no visible edge.
const MASK_URL = "/bangladesh-mask.geojson";

/** First opaque background behind el, as rgb(): MapLibre cannot parse the theme's oklch colours */
function pageColour(el: HTMLElement) {
  const ctx = document.createElement("canvas").getContext("2d")!;
  for (let e: HTMLElement | null = el; e; e = e.parentElement) {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = getComputedStyle(e).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === 255) return `rgb(${r}, ${g}, ${b})`;
  }
  return "rgb(255, 255, 255)";
}

const DOT_GAP = 15; // px between campus dot centres, so each one is its own click target
const STREET = 15; // zoom for a searched campus: streets and place names show
const NEAR = 9; // above this zoom campuses sit at their real spots; below it, spread out

/**
 * A static map of Bangladesh (MapLibre GL + OpenFreeMap tiles) with every university campus in Campus Blue,
 * joined by faint lines into one network. Crowded campuses (Dhaka) are nudged apart, each with a thin
 * leader line to its real spot. Hover names a campus and click opens its details; search flies to it.
 */
/** The map draws its style once and updates paint colors in place on light/dark switches without reloading */
export function CampusMap() {
  const { isDark } = useColorMode();
  return <CampusMapIn isDark={isDark} />;
}

function CampusMapIn({ isDark }: { isDark: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibreMap>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;
  const [selected, setSelected] = useState<University>();
  // The searched campus the map has flown to
  const [focus, setFocus] = useState<University>();
  const focusRef = useRef<University>(undefined);
  const [hover, setHover] = useState<{ name: string; x: number; y: number }>();
  // Hidden until the mask has drawn, so neighbouring countries never flash in
  const [ready, setReady] = useState(false);

  // Ring the chosen campus on the map
  useEffect(() => {
    const m = map.current;
    if (m?.getLayer("campus-selected"))
      m.setFilter("campus-selected", [
        "==",
        ["get", "short"],
        selected?.short ?? "",
      ]);
  }, [selected]);

  const selectedIndex = selected
    ? universities.findIndex((u) => u.short === selected.short)
    : -1;

  const stepUniversity = (delta: -1 | 1) => {
    if (selectedIndex < 0) return;
    const next =
      universities[
        (selectedIndex + delta + universities.length) % universities.length
      ];
    setSelected(next);
    if (focus) setFocus(next);
  };

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") stepUniversity(-1);
      else if (e.key === "ArrowRight") stepUniversity(1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  // Fly to the searched campus, or back out to the whole country (flyTo honours reduced motion)
  useEffect(() => {
    focusRef.current = focus;
    const m = map.current;
    if (!m?.getLayer("campus-focus")) return;
    m.setFilter("campus-focus", ["==", ["get", "short"], focus?.short ?? ""]);
    if (focus)
      m.flyTo({
        center: [focus.at[1], focus.at[0]],
        zoom: STREET,
        duration: 2400,
      });
    else m.fitBounds(BANGLADESH, { padding: 32, duration: 1600 });
  }, [focus]);

  useEffect(() => {
    let cancelled = false;
    let instance: MapLibreMap | undefined;
    let stopEnergy = () => {};

    import("maplibre-gl").then((maplibregl) => {
      if (cancelled || !box.current) return;
      // The worker is served from public/maplibre (copied on postinstall); the bundler cannot resolve it
      maplibregl.setWorkerUrl(
        new URL("/maplibre/maplibre-gl-worker.mjs", location.origin).href,
      );
      const theme = isDarkRef.current ? STYLE.dark : STYLE.light;
      const m = new maplibregl.Map({
        container: box.current,
        style: theme.url,
        bounds: BANGLADESH,
        fitBoundsOptions: { padding: 32 },
        // Static: no zoom, pan or rotate, so the page scrolls straight past it
        scrollZoom: false,
        dragPan: false,
        dragRotate: false,
        doubleClickZoom: false,
        boxZoom: false,
        touchZoomRotate: false,
        touchPitch: false,
        keyboard: false,
        attributionControl: false,
      });
      instance = m;
      map.current = m;

      // Screen positions only make sense at the current size, so this reruns on resize
      // Campus positions as drawn (after spreading), shared with the network animation
      let nodes: [number, number][] = [];
      const layout = () => {
        const home = universities.map((u) => m.project([u.at[1], u.at[0]]));
        const at = spread(
          home.map(({ x, y }) => ({ x, y })),
          DOT_GAP,
        );
        const shown = at.map((p) => m.unproject([p.x, p.y]).toArray());
        nodes = shown;
        const fc = <T,>(features: T[]) => ({
          type: "FeatureCollection" as const,
          features,
        });
        (m.getSource("campuses") as GeoJSONSource).setData(
          fc(
            universities.map((u, i) => ({
              type: "Feature" as const,
              properties: { short: u.short },
              geometry: { type: "Point" as const, coordinates: shown[i] },
            })),
          ),
        );
        (m.getSource("leaders") as GeoJSONSource).setData(
          fc(
            universities.flatMap((u, i) =>
              Math.hypot(at[i].x - home[i].x, at[i].y - home[i].y) < 3
                ? []
                : [
                    {
                      type: "Feature" as const,
                      properties: {},
                      geometry: {
                        type: "LineString" as const,
                        coordinates: [[u.at[1], u.at[0]], shown[i]],
                      },
                    },
                  ],
            ),
          ),
        );
        // Every campus joined to every other: one network
        (m.getSource("network") as GeoJSONSource).setData(
          fc(
            shown.flatMap((a, i) =>
              shown.slice(i + 1).map((b) => ({
                type: "Feature" as const,
                properties: {},
                geometry: { type: "LineString" as const, coordinates: [a, b] },
              })),
            ),
          ),
        );
      };
      const page = pageColour(box.current);

      m.on("load", () => {
        // Quiet base map: soft land and muted blue rivers; roads and its labels only once zoomed in
        for (const l of m.getStyle().layers) {
          if (/^(highway|railway|road)/.test(l.id))
            m.setLayerZoomRange(
              l.id,
              Math.max(l.minzoom ?? 0, 8),
              l.maxzoom ?? 24,
            );
          else if (l.type === "symbol")
            m.setLayerZoomRange(
              l.id,
              Math.max(l.minzoom ?? 0, 9),
              l.maxzoom ?? 24,
            );
          else if (l.type === "background")
            m.setPaintProperty(l.id, "background-color", theme.land);
          else if (l.id.startsWith("water") && l.type === "fill")
            m.setPaintProperty(l.id, "fill-color", theme.water);
          else if (l.id.startsWith("water") && l.type === "line")
            m.setPaintProperty(l.id, "line-color", theme.water);
        }

        m.addSource("mask", { type: "geojson", data: MASK_URL });
        m.addLayer({
          id: "outside-bangladesh",
          type: "fill",
          source: "mask",
          paint: { "fill-color": page, "fill-antialias": false },
        });
        m.addLayer({
          id: "bangladesh-border",
          type: "line",
          source: "mask",
          paint: {
            "line-color": theme.accent,
            "line-opacity": 0.45,
            "line-width": 1.25,
          },
        });
        m.addSource("cities", { type: "geojson", data: cities });
        m.addLayer({
          id: "city-label",
          type: "symbol",
          source: "cities",
          maxzoom: 9,
          layout: {
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 12,
            "text-variable-anchor": ["left", "right", "top", "bottom"],
            "text-radial-offset": ["get", "offset"],
          },
          paint: {
            "text-color": theme.label,
            "text-halo-color": theme.land,
            "text-halo-width": 1.25,
          },
        });

        for (const id of ["network", "leaders", "campuses"])
          m.addSource(id, {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          });
        m.addLayer({
          id: "network",
          type: "line",
          source: "network",
          maxzoom: NEAR,
          paint: {
            "line-color": theme.accent,
            "line-opacity": 0.1,
            "line-width": 0.6,
          },
        });
        m.addLayer({
          id: "leaders",
          type: "line",
          source: "leaders",
          maxzoom: NEAR,
          paint: {
            "line-color": theme.label,
            "line-opacity": 0.6,
            "line-width": 1,
          },
        });
        m.addLayer({
          id: "campus-selected",
          type: "circle",
          source: "campuses",
          maxzoom: NEAR,
          filter: ["==", ["get", "short"], ""],
          paint: {
            "circle-radius": 11,
            "circle-color": "transparent",
            "circle-stroke-color": theme.accent,
            "circle-stroke-width": 2,
          },
        });
        m.addLayer({
          id: "campus",
          type: "circle",
          source: "campuses",
          maxzoom: NEAR,
          paint: {
            "circle-color": theme.accent,
            "circle-radius": 5.5,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5,
          },
        });

        // Zoomed in: every campus at its real spot, named
        m.addSource("campuses-real", {
          type: "geojson",
          data: {
            type: "FeatureCollection",
            features: universities.map((u) => ({
              type: "Feature",
              properties: { short: u.short, name: u.name },
              geometry: { type: "Point", coordinates: [u.at[1], u.at[0]] },
            })),
          },
        });
        m.addLayer({
          id: "campus-focus",
          type: "circle",
          source: "campuses-real",
          minzoom: NEAR,
          filter: ["==", ["get", "short"], ""],
          paint: {
            "circle-radius": 16,
            "circle-color": theme.accent,
            "circle-opacity": 0.15,
            "circle-stroke-color": theme.accent,
            "circle-stroke-width": 2,
          },
        });
        m.addLayer({
          id: "campus-real",
          type: "circle",
          source: "campuses-real",
          minzoom: NEAR,
          paint: {
            "circle-color": theme.accent,
            "circle-radius": 7,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
          },
        });
        m.addLayer({
          id: "campus-real-label",
          type: "symbol",
          source: "campuses-real",
          minzoom: 12,
          layout: {
            "text-field": ["get", "name"],
            "text-font": ["Noto Sans Regular"],
            "text-size": 13,
            "text-anchor": "top",
            "text-offset": [0, 1.1],
            "text-max-width": 12,
          },
          paint: {
            "text-color": theme.text,
            "text-halo-color": theme.halo,
            "text-halo-width": 1.5,
          },
        });
        layout();
        // The spread layout is worked out at country view, so a resize while zoomed in waits for the way back
        let stale = false;
        m.on("resize", () => {
          const f = focusRef.current;
          if (f) {
            m.jumpTo({ center: [f.at[1], f.at[0]], zoom: STREET });
            stale = true;
          } else {
            m.fitBounds(BANGLADESH, { padding: 32, animate: false });
            layout();
          }
        });
        m.on("moveend", () => {
          if (stale && !focusRef.current) {
            stale = false;
            layout();
          }
        });

        m.once("idle", () => {
          setReady(true);
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
            stopEnergy = animateNetwork(
              m,
              () => nodes,
              theme.pulse,
              theme.spark,
              "campus-selected",
            );
        });

        const at = (short: unknown) =>
          universities.find((x) => x.short === short);
        const dots = ["campus", "campus-real"];
        m.on("click", dots, (e) =>
          setSelected(at(e.features?.[0]?.properties?.short)),
        );
        m.on("mousemove", dots, (e) => {
          const u = at(e.features?.[0]?.properties?.short);
          m.getCanvas().style.cursor = "pointer";
          if (u) setHover({ name: u.name, x: e.point.x, y: e.point.y });
        });
        m.on("mouseleave", dots, () => {
          m.getCanvas().style.cursor = "";
          setHover(undefined);
        });
      });
    });

    return () => {
      cancelled = true;
      stopEnergy();
      instance?.remove();
      map.current = null;
    };
  }, []);

  // Restyle existing map layers in place on light/dark toggle without reloading the map
  useEffect(() => {
    const m = map.current;
    if (!m || !m.getLayer("outside-bangladesh")) return;
    const theme = isDark ? STYLE.dark : STYLE.light;
    const customIds = new Set([
      "outside-bangladesh",
      "bangladesh-border",
      "city-label",
      "network",
      "leaders",
      "campus-selected",
      "campus",
      "campus-focus",
      "campus-real",
      "campus-real-label",
    ]);
    const apply = () => {
      for (const l of m.getStyle().layers) {
        if (customIds.has(l.id)) continue;
        if (l.type === "background") {
          m.setPaintProperty(l.id, "background-color", theme.land);
        } else if (l.id.startsWith("water") && l.type === "fill") {
          m.setPaintProperty(l.id, "fill-color", theme.water);
        } else if (l.id.startsWith("water") && l.type === "line") {
          m.setPaintProperty(l.id, "line-color", theme.water);
        } else if (l.type === "fill") {
          m.setPaintProperty(
            l.id,
            "fill-color",
            isDark ? "#2c2c30" : "#e5e7eb",
          );
        } else if (l.type === "line") {
          m.setPaintProperty(
            l.id,
            "line-color",
            isDark ? "#434348" : "#d1d5db",
          );
        } else if (l.type === "symbol") {
          m.setPaintProperty(l.id, "text-color", theme.label);
          m.setPaintProperty(l.id, "text-halo-color", theme.land);
        }
      }
      if (box.current) {
        m.setPaintProperty(
          "outside-bangladesh",
          "fill-color",
          pageColour(box.current),
        );
      }
      m.setPaintProperty("bangladesh-border", "line-color", theme.accent);
      m.setPaintProperty("city-label", "text-color", theme.label);
      m.setPaintProperty("city-label", "text-halo-color", theme.land);
      m.setPaintProperty("network", "line-color", theme.accent);
      m.setPaintProperty("leaders", "line-color", theme.label);
      m.setPaintProperty("campus-selected", "circle-stroke-color", theme.accent);
      m.setPaintProperty("campus", "circle-color", theme.accent);
      m.setPaintProperty("campus-focus", "circle-color", theme.accent);
      m.setPaintProperty("campus-focus", "circle-stroke-color", theme.accent);
      m.setPaintProperty("campus-real", "circle-color", theme.accent);
      m.setPaintProperty("campus-real-label", "text-color", theme.text);
      m.setPaintProperty("campus-real-label", "text-halo-color", theme.halo);
    };
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(apply);
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [isDark]);

  return (
    <figure
      className="campus-map flex w-full flex-col gap-4"
      data-zoomed={focus ? "" : undefined}
    >
      <figcaption className="sr-only">
        Map of Bangladesh with every university campus marked and joined in one
        network. Click a campus for its details, or search above to zoom into
        it.
      </figcaption>
      <Typeahead
        label="Find Your University"
        isLabelHidden
        placeholder="Find Your University"
        startIcon="search"
        size="lg"
        width="min(100%, 24rem)"
        containerClassName="self-center"
        hasEntriesOnFocus
        maxMenuItems={38}
        searchSource={search}
        value={focus ? { id: focus.short, label: focus.name } : null}
        onChange={(item) =>
          setFocus(universities.find((x) => x.short === item?.id))
        }
        renderItem={(item) => (
          <TypeaheadItem
            item={item}
            description={item.id}
            icon={
              // eslint-disable-next-line @next/next/no-img-element -- 160px webp logos, next/image adds nothing here
              <img
                src={`/logos/${item.id.toLowerCase()}.webp`}
                alt=""
                width={160}
                height={160}
                className="size-8 rounded-full bg-logo-plate object-contain p-1"
              />
            }
          />
        )}
      />
      <div
        className={`relative h-[min(36rem,70svh)] w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      >
        {/* Inline: maplibre-gl.css (unlayered) would override a utility class back to position: relative */}
        <div ref={box} style={{ position: "absolute", inset: 0 }} />
        {/* Required map credit (OpenStreetMap's licence), kept to a small info link */}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          title="Map data © OpenStreetMap contributors · Tiles by OpenFreeMap"
          aria-label="Map data © OpenStreetMap contributors, tiles by OpenFreeMap"
          className="absolute bottom-1 right-1 z-10 grid size-7 place-items-center rounded-full text-secondary/60 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Info className="size-4" aria-hidden />
        </a>
        {focus && (
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
            <div className="flex max-w-full items-center gap-3 rounded-full border border-primary/10 bg-body/90 py-1.5 pl-5 pr-1.5 shadow-lg backdrop-blur">
              <span className="truncate text-[15px] font-medium text-primary">
                {focus.name}
              </span>
              <button
                type="button"
                onClick={() => setSelected(focus)}
                className="h-9 shrink-0 rounded-full bg-accent-bg px-4 text-[14px] font-semibold text-on-accent transition-colors hover:bg-accent-bg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                See details
              </button>
              <button
                type="button"
                onClick={() => setFocus(undefined)}
                aria-label="Back to all of Bangladesh"
                title="Back to all of Bangladesh"
                className="grid size-9 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        )}
        {hover && (
          <span
            aria-hidden
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-[13px] font-medium text-surface shadow-lg"
            style={{ left: hover.x, top: hover.y }}
          >
            {hover.name}
          </span>
        )}
      </div>

      {selected && (
        <Dialog
          isOpen
          onOpenChange={(open) => !open && setSelected(undefined)}
          width={480}
          padding={0}
          className="overflow-visible!"
        >
          <button
            type="button"
            onClick={() => stepUniversity(-1)}
            aria-label="Previous university"
            className="absolute top-1/2 -left-3 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-lg ring-1 ring-border transition-[transform,background-color] duration-150 hover:scale-105 hover:bg-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 sm:-left-15 sm:size-11"
          >
            <ChevronLeft className="size-5" strokeWidth={2} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => stepUniversity(1)}
            aria-label="Next university"
            className="absolute top-1/2 -right-3 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-surface text-primary shadow-lg ring-1 ring-border transition-[transform,background-color] duration-150 hover:scale-105 hover:bg-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 sm:-right-15 sm:size-11"
          >
            <ChevronRight className="size-5" strokeWidth={2} aria-hidden />
          </button>
          <div className="overflow-hidden rounded-[inherit]">
            {campusPhotos[selected.short.toLowerCase()] && (
            <figure className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized 880x400 webp */}
              <img
                src={`/campus/${selected.short.toLowerCase()}.webp`}
                alt={`${selected.name} campus`}
                width={880}
                height={400}
                className="aspect-[11/5] w-full object-cover"
              />
              {/* Most photos are CC BY-SA, which requires this credit */}
              <figcaption className="absolute bottom-2 right-3 max-w-[80%] truncate text-[11px] text-white/85 [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">
                Photo:{" "}
                <a
                  href={campusPhotos[selected.short.toLowerCase()].source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-2 hover:underline"
                >
                  {campusPhotos[selected.short.toLowerCase()].artist}
                </a>
                , {campusPhotos[selected.short.toLowerCase()].license}
              </figcaption>
            </figure>
          )}
          <div className="px-6 pt-5">
            <DialogHeader
              title={selected.name}
              subtitle={`${selected.short} · ${details[selected.short].kind} university`}
              onOpenChange={(open) => !open && setSelected(undefined)}
              startContent={
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/logos/${selected.short.toLowerCase()}.webp`}
                  alt=""
                  width={160}
                  height={160}
                  className="size-11 rounded-full bg-logo-plate object-contain p-1.5"
                />
              }
            />
          </div>
          <div className="flex flex-col gap-6 p-6 pt-4">
            <p className="text-pretty text-[15px] leading-relaxed text-secondary">
              {details[selected.short].summary}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[15px]">
              {(
                [
                  ["Campus", details[selected.short].city],
                  ["Founded", details[selected.short].founded],
                  ["Type", details[selected.short].kind],
                ] as const
              ).map(([k, v]) => (
                <Fragment key={k}>
                  <dt className="text-secondary">{k}</dt>
                  <dd className="font-medium text-primary">{v}</dd>
                </Fragment>
              ))}
              <dt className="text-secondary">Website</dt>
              <dd>
                <a
                  href={`https://${details[selected.short].web}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  {details[selected.short].web}
                </a>
              </dd>
            </dl>
            <Link
              href="/auth/sign-up"
              className="inline-flex h-11 items-center justify-center rounded-full bg-accent-bg px-5 text-[15px] font-semibold text-on-accent transition-colors hover:bg-accent-bg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Join with your {selected.short} email
            </Link>
          </div>
          </div>
        </Dialog>
      )}
    </figure>
  );
}
