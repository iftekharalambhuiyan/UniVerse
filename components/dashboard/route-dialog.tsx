"use client";

// Details popup for a commute post: the facts plus a map with the route. Posts only store place names, so each is looked
// up on OpenStreetMap (Nominatim) and the road route comes from the public OSRM server; if that fails the map draws a
// straight line. Only the two place names leave the browser. shortcut: public demo servers, rate limited and no uptime
// promise; put a geocoding/routing service of our own (or store coordinates with the post) before real traffic.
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

const places = new Map<string, LngLat | null>();
async function find(place: string, signal: AbortSignal): Promise<LngLat | null> {
  if (places.has(place)) return places.get(place)!;
  let hit: LngLat | null = null;
  // a bare area name ("Mirpur 10") is usually in Dhaka, so try that second
  for (const q of [place, `${place}, Dhaka`]) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=bd&q=${encodeURIComponent(q)}`, { signal });
    const [first] = (await r.json()) as { lon: string; lat: string }[];
    if (first) { hit = [Number(first.lon), Number(first.lat)]; break; }
  }
  places.set(place, hit);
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
        style: `https://tiles.openfreemap.org/styles/${isDark ? "dark" : "positron"}`,
        center: [90.4, 23.8],
        zoom: 9,
        attributionControl: { compact: true },
      });
      const loaded = new Promise<void>((res) => map!.once("load", () => res()));
      try {
        const a = await find(info.from, abort.signal);
        const b = await find(info.to, abort.signal);
        await loaded;
        if (abort.signal.aborted) return;
        const found = [a, b].filter((p): p is LngLat => !!p);
        found.forEach((p, i) => new maplibre.Marker({ color: i === 0 || !b ? "#2563eb" : "#dc2626" }).setLngLat(p).addTo(map!));
        if (!a || !b) {
          if (found[0]) map.jumpTo({ center: found[0], zoom: 13 });
          return setStatus(`Couldn't find ${!a ? info.from : info.to} on the map.`);
        }
        let line: LngLat[] = [a, b];
        let km = "";
        try {
          const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.join(",")};${b.join(",")}?overview=full&geometries=geojson`, { signal: abort.signal });
          const route = (await r.json()).routes?.[0];
          if (route) { line = route.geometry.coordinates; km = `${(route.distance / 1000).toFixed(1)} km by road · about ${Math.round(route.duration / 60)} min`; }
        } catch {
          if (abort.signal.aborted) return;
        }
        map.addSource("route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } } });
        map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#2563eb", "line-width": 5, ...(km ? {} : { "line-dasharray": [2, 2] }) } });
        const bounds = line.reduce((bb, p) => bb.extend(p), new maplibre.LngLatBounds(line[0], line[0]));
        map.fitBounds(bounds, { padding: 48, duration: 0 });
        setStatus(km || "Straight-line view; the road route isn't available right now.");
      } catch {
        if (!abort.signal.aborted) setStatus("The map couldn't load. Check your connection and try again.");
      }
    })();
    return () => { abort.abort(); map?.remove(); };
  }, [info.from, info.to, isDark]);

  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={640}>
      <DialogHeader title={`${info.from} → ${info.to}`} subtitle="Ride details" onOpenChange={onClose} />
      <div className="slim-scroll max-h-[calc(75vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pr-1 pt-2">
        <VStack gap={4}>
          <div ref={box} role="img" aria-label={`Map of the route from ${info.from} to ${info.to}`} className="h-64 w-full shrink-0 overflow-hidden rounded-xl bg-wash sm:h-72" />
          <Text type="supporting" color="secondary" role="status">{status}</Text>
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
          {info.note && <Text type="body" color="secondary">{info.note}</Text>}
          <HStack hAlign="end"><Button label="Close" variant="secondary" onClick={onClose} /></HStack>
        </VStack>
      </div>
    </Dialog>
  );
}
