"use client";

// Details popup for a commute post: verified Dhaka/university landmarks + OpenFreeMap Liberty/Dark tiles + OSRM road route.
import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { photoOf } from "@/lib/people";
import { useColorMode } from "@/components/theme-mode";

type LngLat = [number, number];
export type RouteInfo = {
  from: string; to: string; rows: [string, string][]; note: string;
  /** The people on the post: its members, or the one who posted it. Hidden = the organiser keeps them private */
  people?: { title: string; names: string[]; usernames?: Record<string, string>; hidden?: boolean };
};

// Accurate coordinates for common Bangladesh campuses & Dhaka hubs (prevents wrong/slow Nominatim matches)
const KNOWN_PLACES: Record<string, LngLat> = {
  "brac university": [90.4243, 23.7726],
  bracu: [90.4243, 23.7726],
  buet: [90.3926, 23.7266],
  "dhaka university": [90.3959, 23.7339],
  du: [90.3959, 23.7339],
  nsu: [90.4256, 23.8151],
  "north south university": [90.4256, 23.8151],
  iub: [90.4277, 23.8155],
  aiub: [90.4273, 23.8221],
  ewu: [90.4256, 23.7686],
  uiu: [90.4496, 23.7979],
  aust: [90.4066, 23.7636],
  cuet: [91.9711, 22.4619],
  ruet: [88.6285, 24.3636],
  kuet: [89.5024, 22.8998],
  sust: [91.8319, 24.9172],
  dhanmondi: [90.3742, 23.7465],
  "dhanmondi 27": [90.3712, 23.7524],
  "dhanmondi 32": [90.3767, 23.752],
  mirpur: [90.3654, 23.8069],
  "mirpur 10": [90.3688, 23.8071],
  "mirpur 11": [90.3694, 23.8186],
  "mirpur 12": [90.3649, 23.8286],
  "mirpur 1": [90.3532, 23.7956],
  uttara: [90.3995, 23.8759],
  "uttara sector 3": [90.3939, 23.8634],
  "uttara sector 7": [90.3971, 23.8712],
  "uttara sector 10": [90.3917, 23.8842],
  "uttara sector 11": [90.3886, 23.8748],
  banani: [90.4043, 23.7937],
  gulshan: [90.4152, 23.7925],
  "gulshan 1": [90.4167, 23.7808],
  "gulshan 2": [90.4152, 23.794],
  mohakhali: [90.4005, 23.7778],
  farmgate: [90.3872, 23.7577],
  shahbagh: [90.3958, 23.7389],
  badda: [90.4258, 23.7805],
  "merul badda": [90.4246, 23.7722],
  rampura: [90.4214, 23.7618],
  bashundhara: [90.4267, 23.8135],
  mohammadpur: [90.3589, 23.7658],
  motijheel: [90.4172, 23.733],
  jatrabari: [90.4357, 23.7104],
  khilgaon: [90.426, 23.751],
  malibagh: [90.4148, 23.7495],
  mugda: [90.4335, 23.7334],
  savar: [90.2667, 23.8583],
  azimpur: [90.386, 23.7294],
  palashi: [90.3895, 23.727],
  niketan: [90.4119, 23.775],
  baridhara: [90.4235, 23.8012],
};

const places = new Map<string, LngLat | null>();
async function find(place: string, signal: AbortSignal): Promise<LngLat | null> {
  const key = place.trim().toLowerCase().replace(/\s+/g, " ");
  if (KNOWN_PLACES[key]) return KNOWN_PLACES[key];
  if (places.has(key)) return places.get(key)!;
  let hit: LngLat | null = null;
  for (const q of [`${place}, Dhaka, Bangladesh`, `${place}, Bangladesh`, place]) {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bd&viewbox=88.0,26.65,92.7,20.6&bounded=1&q=${encodeURIComponent(q)}`,
      { signal },
    );
    const [first] = (await r.json()) as { lon: string; lat: string }[];
    if (first) {
      hit = [Number(first.lon), Number(first.lat)];
      break;
    }
  }
  places.set(key, hit);
  return hit;
}

export function RouteDialog({
  info,
  onClose,
  onPerson,
}: {
  info: RouteInfo;
  onClose: () => void;
  onPerson: (name: string, username?: string) => void;
}) {
  const { isDark } = useColorMode();
  const box = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Finding the route…");

  useEffect(() => {
    const abort = new AbortController();
    let map: MapLibreMap | undefined;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (abort.signal.aborted || !box.current) return;
      maplibre.setWorkerUrl(new URL("/maplibre/maplibre-gl-worker.mjs", location.origin).href);
      map = new maplibre.Map({
        container: box.current,
        style: `https://tiles.openfreemap.org/styles/${isDark ? "dark" : "liberty"}`,
        center: [90.4, 23.77],
        zoom: 11,
        attributionControl: { compact: true },
      });
      const loaded = new Promise<void>((res) => map!.once("load", () => res()));
      try {
        const [a, b] = await Promise.all([
          find(info.from, abort.signal),
          find(info.to, abort.signal),
        ]);
        await loaded;
        if (abort.signal.aborted) return;

        if (a) {
          new maplibre.Marker({ color: "#16a34a" })
            .setLngLat(a)
            .setPopup(new maplibre.Popup({ offset: 24 }).setText(`From: ${info.from}`))
            .addTo(map!);
        }
        if (b) {
          new maplibre.Marker({ color: "#ef4444" })
            .setLngLat(b)
            .setPopup(new maplibre.Popup({ offset: 24 }).setText(`To: ${info.to}`))
            .addTo(map!);
        }

        if (!a || !b) {
          const single = a ?? b;
          if (single) map.jumpTo({ center: single, zoom: 13 });
          return setStatus(`Couldn't find ${!a ? info.from : info.to} on the map.`);
        }

        let line: LngLat[] = [a, b];
        let km = "";
        try {
          const r = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${a.join(",")};${b.join(",")}?overview=full&geometries=geojson`,
            { signal: abort.signal },
          );
          const route = (await r.json()).routes?.[0];
          if (route) {
            line = route.geometry.coordinates;
            km = `${(route.distance / 1000).toFixed(1)} km by road · about ${Math.round(route.duration / 60)} min`;
          }
        } catch {
          if (abort.signal.aborted) return;
        }

        map.addSource("route", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } },
        });
        // Outer casing for crisp contrast on both Liberty light and Dark map tiles
        map.addLayer({
          id: "route-casing",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": isDark ? "#0b1120" : "#ffffff",
            "line-width": 8,
            "line-opacity": 0.9,
          },
        });
        map.addLayer({
          id: "route",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": isDark ? "#38bdf8" : "#2563eb",
            "line-width": 4.5,
            ...(km ? {} : { "line-dasharray": [2, 2] }),
          },
        });
        const bounds = line.reduce((bb, p) => bb.extend(p), new maplibre.LngLatBounds(line[0], line[0]));
        map.fitBounds(bounds, { padding: 52, duration: 0 });
        setStatus(km || "Straight-line view; the road route isn't available right now.");
      } catch {
        if (!abort.signal.aborted) setStatus("The map couldn't load. Check your connection and try again.");
      }
    })();
    return () => {
      abort.abort();
      map?.remove();
    };
  }, [info.from, info.to, isDark]);

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={640}>
      <DialogHeader title={`${info.from} → ${info.to}`} subtitle="Ride details" onOpenChange={onClose} />
      <div className="slim-scroll max-h-[calc(75vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pr-1 pt-2">
        <VStack gap={4}>
          <div ref={box} role="img" aria-label={`Map of the route from ${info.from} to ${info.to}`} className="h-64 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-wash sm:h-72" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-secondary">
            <Text type="supporting" color="secondary" role="status">{status}</Text>
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-600" />Start</span>
              <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-red-500" />Destination</span>
            </span>
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
            {info.rows.map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="text-[12px] text-secondary">{k}</dt>
                <dd className="break-words text-[14px] font-medium text-primary">{v}</dd>
              </div>
            ))}
          </dl>
          {info.people && (
            <VStack gap={2}>
              <Text type="supporting" color="secondary">{info.people.title}</Text>
              {info.people.hidden ? (
                <Text type="body" color="secondary">The organiser keeps the member list private.</Text>
              ) : (
                <HStack gap={2} wrap="wrap">
                  {info.people.names.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => onPerson(n, info.people?.usernames?.[n])}
                      aria-label={`View ${n}'s profile`}
                      className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-3 text-[13px] font-medium text-primary transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <Avatar name={n} src={photoOf(n)} size="sm" />
                      {n}
                    </button>
                  ))}
                </HStack>
              )}
            </VStack>
          )}
          <HStack hAlign="end">
            <Button label="Close" variant="secondary" onClick={onClose} />
          </HStack>
        </VStack>
      </div>
    </Dialog>
  );
}
