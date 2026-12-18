"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Info, X } from "lucide-react";
import {
  Typeahead,
  TypeaheadItem,
  createStaticSource,
} from "@astryxdesign/core/Typeahead";
import { mapUniversities as universities } from "@/components/landing/universities";
import { animateNetwork } from "@/components/landing/network-energy";
import { UniMark } from "@/components/landing/uni-mark";
import NextLink from "next/link";
import { universityInfo } from "@/components/landing/universities";
import { campusPhotos } from "@/components/landing/campus-photos";
import { spread } from "@/components/landing/spread";
import { useColorMode } from "@/components/theme-mode";

type University = (typeof universities)[number];

const PEEK_W = 288;

/** Frosted "liquid glass" surface: translucent, blurred and saturated, with a light top edge */
const GLASS =
  "bg-white/60 text-primary ring-1 ring-white/60 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgb(255_255_255/0.7),0_16px_40px_rgb(15_23_42/0.18)] dark:bg-slate-900/45 dark:ring-white/15 dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_16px_40px_rgb(0_0_0/0.45)]";

/** Card beside a campus dot: photo, facts and a short summary on hover; pinned (on click) it adds the full summary, website, sign-up and close */
function CampusPeek({
  u,
  x,
  y,
  boxW,
  onClose,
}: {
  u: University;
  x: number;
  y: number;
  boxW: number;
  onClose?: () => void;
}) {
  const info = universityInfo(u.short);
  // the pinned card skips the photo so it fits above the campus on a zoomed map
  const photo = !onClose && campusPhotos[u.short.toLowerCase()];
  const left = Math.min(Math.max(x - PEEK_W / 2, 8), Math.max(8, boxW - PEEK_W - 8));
  // above the dot unless there's no room for it there (rough heights: photo 104, header 60, facts 64, summary 40-80, pinned links 84)
  const est = (photo ? 104 : 0) + 60 + 64 + (onClose ? 80 + 84 : 40);
  const below = y - 14 - est < 8;
  const facts = [
    ["Type", info?.kind],
    ["Campus", info?.city],
    ["Founded", info?.founded],
  ].filter((f): f is [string, string | number] => Boolean(f[1]));
  return (
    <div
      role={onClose ? "dialog" : undefined}
      aria-label={onClose ? u.name : undefined}
      aria-hidden={onClose ? undefined : true}
      className={`absolute z-20 overflow-hidden rounded-2xl text-left ${GLASS} ${onClose ? "" : "pointer-events-none"}`}
      style={{ left, top: below ? y + 14 : y - 14, width: PEEK_W, transform: below ? undefined : "translateY(-100%)" }}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- pre-sized webp
        <img src={`/campus/${u.short.toLowerCase()}.webp`} alt="" className="h-26 w-full object-cover" />
      )}
      <div className="flex flex-col gap-2.5 p-3.5">
        <div className="flex items-start gap-2.5">
          <UniMark short={u.short} className="size-9 shrink-0 rounded-full bg-white/70 p-1" />
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-snug text-primary">{u.name}</p>
            <p className="text-[12px] text-secondary">{u.short}</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1 -mt-1 grid size-7 shrink-0 place-items-center rounded-full text-secondary transition-colors hover:bg-white/20 hover:text-primary focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
        {facts.length > 0 && (
          <dl className="grid grid-cols-3 gap-1.5">
            {facts.map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-lg bg-white/25 px-2 py-1.5 dark:bg-white/8">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-secondary">{k}</dt>
                <dd className="truncate text-[12px] font-semibold text-primary">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {info?.summary && (
          <p className={`text-[12.5px] leading-relaxed text-secondary ${onClose ? "" : "line-clamp-2"}`}>{info.summary}</p>
        )}
        {onClose && (
          <>
            {info?.web && (
              <a
                href={`https://${info.web}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[13px] font-medium text-accent underline-offset-4 hover:underline"
              >
                {info.web}
              </a>
            )}
            {info?.web && (
              <NextLink
                href={`/auth/sign-up?university=${encodeURIComponent(u.short)}`}
                className="inline-flex h-9 items-center justify-center rounded-full bg-accent-bg px-4 text-[13px] font-semibold text-on-accent transition-colors hover:bg-accent-bg/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Join with your {u.short} email
              </NextLink>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const BANGLADESH: [[number, number], [number, number]] = [
  [88.0, 20.6],
  [92.7, 26.65],
];

// OpenFreeMap styles, free and keyless: neutral Dark, or Positron in light mode
const STYLE = {
  dark: {
    url: "https://tiles.openfreemap.org/styles/dark",
    accent: "#60a5fa",
    halo: "#0c1426",
    text: "#eff6ff",
    land: "#172642",
    water: "#2563eb",
    label: "#93c5fd",
    pulse: "#38bdf8",
    spark: "#ffffff",
  },
  light: {
    url: "https://tiles.openfreemap.org/styles/positron",
    accent: "#1d4ed8",
    halo: "#ffffff",
    text: "#0f172a",
    land: "#dbeafe",
    water: "#60a5fa",
    label: "#1e3a8a",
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
function pageColour(el: HTMLElement, dark?: boolean) {
  void el;
  const theme = dark === undefined ? document.documentElement.getAttribute("data-resolved-theme") : dark ? "dark" : "light";
  // Pure white in light mode (vanishes with mix-blend-mode: multiply)
  // Pure black in dark mode (vanishes with mix-blend-mode: screen)
  return theme === "dark" ? "rgb(0, 0, 0)" : "rgb(255, 255, 255)";
}

const DOT_GAP = 9; // px between campus dot centres, so each one is its own click target
const STREET = 15; // zoom for a searched campus: streets and place names show
const NEAR = 9; // above this zoom campuses sit at their real spots; below it, spread out

/**
 * A static map of Bangladesh (MapLibre GL + OpenFreeMap tiles) with every university campus in Campus Blue,
 * Crowded campuses (Dhaka) are nudged apart, each with a thin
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
  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);
  const [selected, setSelected] = useState<University>();
  // The searched campus the map has flown to
  const [focus, setFocus] = useState<University>();
  const focusRef = useRef<University>(undefined);
  const [hover, setHover] = useState<{ u: University; x: number; y: number; w: number }>();
  // Where the pinned campus sits ([lng, lat]), and its screen point, re-projected whenever the map moves
  const pinAt = useRef<[number, number]>(undefined);
  const [pinPt, setPinPt] = useState<{ x: number; y: number; w: number }>();
  const placePin = () => {
    const m = map.current;
    if (!m || !pinAt.current) return setPinPt(undefined);
    const pt = m.project(pinAt.current);
    setPinPt({ x: pt.x, y: pt.y, w: m.getContainer().clientWidth });
  };
  const pin = (at: [number, number]) => {
    pinAt.current = at;
    placePin();
  };
  // Hidden until the mask has drawn, so neighbouring countries never flash in
  const [ready, setReady] = useState(false);
  const [zoomed, setZoomed] = useState(false);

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
    pin([next.at[1], next.at[0]]);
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
    // wheel zoom in close view stays between city and street level; country view has no limits
    m.setMinZoom(focus ? 11 : null);
    m.setMaxZoom(focus ? 18 : null);
    if (focus)
      m.flyTo({
        center: [focus.at[1], focus.at[0]],
        zoom: STREET,
        duration: 2400,
        // campus sits low in the frame so its card fits above it
        offset: [0, 90],
      });
    else m.fitBounds(BANGLADESH, { padding: 32, duration: 1600 });
    // drag to look around a zoomed-in campus (hand cursor); the country view stays static so the page scrolls past it
    // and wheel-zoom in close view; both stay off at country view
    if (focus) {
      m.dragPan.enable();
      m.scrollZoom.enable();
    } else {
      m.dragPan.disable();
      m.scrollZoom.disable();
    }
    m.getCanvas().style.cursor = focus ? "grab" : "";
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
      // Campus positions as drawn (after spreading), shared with the pulse animation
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
      };
      const page = pageColour(box.current, isDarkRef.current);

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
            "text-font": ["Noto Sans Bold"],
            "text-size": 13,
            "text-variable-anchor": ["left", "right", "top", "bottom"],
            "text-radial-offset": ["get", "offset"],
          },
          paint: {
            "text-color": theme.text,
            "text-halo-color": theme.halo,
            "text-halo-width": 2.2,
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
            "line-opacity": 0, // links stay invisible; only the pulses between campuses show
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
            "circle-radius": 8,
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
            "circle-radius": 3.5,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 0.8,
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
            "circle-radius": 4.8,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.1,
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
          if (!focusRef.current) setZoomed(false);
          if (stale && !focusRef.current) {
            stale = false;
            layout();
          }
        });
        let revealed = false;
        const revealIfReady = () => {
          if (revealed || cancelled) return;
          if (!m.isStyleLoaded() || !m.getSource("mask") || !m.isSourceLoaded("mask")) return;
          revealed = true;
          m.off("sourcedata", revealIfReady);
          m.off("idle", revealIfReady);
          m.triggerRepaint();
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              if (cancelled) return;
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
          });
        };
        m.on("sourcedata", revealIfReady);
        m.on("idle", revealIfReady);
        revealIfReady();

        const at = (short: unknown) =>
          universities.find((x) => x.short === short);
        const dots = ["campus", "campus-real"];
        m.on("click", dots, (e) => {
          const u = at(e.features?.[0]?.properties?.short);
          if (!u) return;
          setZoomed(true);
          setFocus(u);
          setSelected(u);
          pin([u.at[1], u.at[0]]);
          setHover(undefined);
        });
        m.on("move", placePin);
        m.on("mousemove", dots, (e) => {
          const u = at(e.features?.[0]?.properties?.short);
          m.getCanvas().style.cursor = "pointer";
          if (u) setHover({ u, x: e.point.x, y: e.point.y, w: m.getContainer().clientWidth });
        });
        m.on("dragstart", () => (m.getCanvas().style.cursor = "grabbing"));
        m.on("dragend", () => (m.getCanvas().style.cursor = m.dragPan.isEnabled() ? "grab" : ""));
        m.on("mouseleave", dots, () => {
          m.getCanvas().style.cursor = m.dragPan.isEnabled() ? "grab" : "";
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once; pin and placePin only touch refs and setters
  }, []);

  // Restyle existing map layers in place on light/dark toggle without reloading or 300ms WebGL fade lag
  useLayoutEffect(() => {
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
    const snap = (id: string, prop: string, value: string) => {
      try {
        m.setPaintProperty(id, `${prop}-transition` as never, { duration: 0 } as never);
      } catch {}
      m.setPaintProperty(id, prop as never, value as never);
    };

    for (const l of m.getStyle().layers) {
      if (customIds.has(l.id)) continue;
      if (l.type === "background") {
        snap(l.id, "background-color", theme.land);
      } else if (l.id.startsWith("water") && l.type === "fill") {
        snap(l.id, "fill-color", theme.water);
      } else if (l.id.startsWith("water") && l.type === "line") {
        snap(l.id, "line-color", theme.water);
      } else if (l.type === "fill") {
        snap(l.id, "fill-color", isDark ? "#1c2e4f" : "#cfe2fc");
      } else if (l.type === "line") {
        snap(l.id, "line-color", isDark ? "#2f4b7a" : "#93c5fd");
      } else if (l.type === "symbol") {
        snap(l.id, "text-color", theme.label);
        snap(l.id, "text-halo-color", theme.land);
      }
    }
    if (box.current) {
      snap("outside-bangladesh", "fill-color", pageColour(box.current, isDark));
    }
    snap("bangladesh-border", "line-color", theme.accent);
    snap("city-label", "text-color", theme.text);
    snap("city-label", "text-halo-color", theme.halo);
    snap("network", "line-color", theme.accent);
    snap("leaders", "line-color", theme.label);
    snap("campus-selected", "circle-stroke-color", theme.accent);
    snap("campus", "circle-color", theme.accent);
    snap("campus-focus", "circle-color", theme.accent);
    snap("campus-focus", "circle-stroke-color", theme.accent);
    snap("campus-real", "circle-color", theme.accent);
    snap("campus-real-label", "text-color", theme.text);
    snap("campus-real-label", "text-halo-color", theme.halo);
    m.triggerRepaint();
  }, [isDark]);

  return (
    <figure
      className="campus-map flex w-full flex-col gap-4"
      data-zoomed={focus || zoomed ? "" : undefined}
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
        size="md"
        width={focus ? "min(100%, 28rem)" : "min(100%, 18rem)"}
        containerClassName="self-center"
        hasEntriesOnFocus
        maxMenuItems={universities.length}
        searchSource={search}
        value={focus ? { id: focus.short, label: focus.name } : null}
        onChange={(item) => {
          const u = universities.find((x) => x.short === item?.id);
          if (u) setZoomed(true);
          setFocus(u);
        }}
        renderItem={(item) => (
          <TypeaheadItem
            item={item}
            description={item.id}
            icon={
              <UniMark short={item.id} className="size-8 rounded-full p-1" />
            }
          />
        )}
      />
      <div
        // close view: the wheel zooms the map instead of smooth-scrolling the page
        data-lenis-prevent={focus ? "" : undefined}
        className={`relative h-[min(36rem,70svh)] w-full overflow-hidden ${ready ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        {/* Inline: maplibre-gl.css (unlayered) would override a utility class back to position: relative */}
        <div ref={box} className="campus-map-blend" style={{ position: "absolute", inset: 0 }} />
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
        {focus && !(selected && pinPt) && (
          <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
            <div className="flex max-w-full items-center gap-3 rounded-full border border-primary/10 bg-body/90 py-1.5 pl-5 pr-1.5 shadow-lg backdrop-blur">
              <span className="truncate text-[15px] font-medium text-primary">
                {focus.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelected(focus);
                  pin([focus.at[1], focus.at[0]]);
                }}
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
        {hover && hover.u.short !== selected?.short && (
          <CampusPeek u={hover.u} x={hover.x} y={hover.y} boxW={hover.w} />
        )}
        {selected && pinPt && (
          <CampusPeek u={selected} x={pinPt.x} y={pinPt.y} boxW={pinPt.w} onClose={() => setSelected(undefined)} />
        )}
      </div>
    </figure>
  );
}
