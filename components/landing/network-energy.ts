import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";

// The campus network comes alive: first every link draws itself from node to node (shortest links first),
// then signals shoot along the links like current: a short streak, dark at the tail and white-hot at the tip,
// hopping campus to campus, and each campus sparks as one arrives.
// Nothing draws until the intro loader is gone. Callers skip this under prefers-reduced-motion; it pauses while the map is off screen.

type P = [number, number];
type Feature = GeoJSON.Feature;

const INTRO = 1800; // ms over which links start drawing
const DRAW = 600; // ms for one link to draw
const PULSES = 16;
const TAIL = 0.32; // streak length, as a share of the link it runs along
const RING = 700; // ms a campus ring lasts
const AFTER_INTRO = 900; // ms after the intro loader lifts (html.ready), once the map has faded in
const SHOWN_BELOW = 9; // same as the network layer's maxzoom: no pulses on the street map

const lerp = (a: P, b: P, t: number): P => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const ease = (t: number) => 1 - (1 - t) ** 3;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const collection = (features: Feature[]) => ({
  type: "FeatureCollection" as const,
  features,
});
const segment = (a: P, b: P, o = 1): Feature => ({
  type: "Feature",
  properties: { o },
  geometry: { type: "LineString", coordinates: [a, b] },
});
const point = (p: P, props: Record<string, number> = {}): Feature => ({
  type: "Feature",
  properties: props,
  geometry: { type: "Point", coordinates: p },
});

/** Draw-in of the "network" source, then travelling pulses. Returns a stop function. */
export function animateNetwork(
  m: MapLibreMap,
  nodes: () => P[],
  colour: string,
  spark: string, // the streak's tip: white on the dark map, deep blue on the light one
  below: string,
) {
  m.addSource("energy-ring", { type: "geojson", data: collection([]) });
  // lineMetrics gives line-progress, so the streak can fade along its length
  m.addSource("energy-trail", {
    type: "geojson",
    data: collection([]),
    lineMetrics: true,
  });
  m.addLayer(
    {
      id: "energy-ring",
      type: "circle",
      source: "energy-ring",
      maxzoom: SHOWN_BELOW,
      paint: {
        "circle-radius": ["get", "r"],
        "circle-color": "transparent",
        "circle-stroke-color": colour,
        "circle-stroke-width": 1.5,
        "circle-stroke-opacity": ["get", "o"],
      },
    },
    below,
  );
  m.addLayer(
    {
      id: "energy-trail",
      type: "line",
      source: "energy-trail",
      maxzoom: SHOWN_BELOW,
      layout: { "line-cap": "round" },
      paint: {
        "line-width": 2.4,
        "line-opacity": ["get", "o"],
        "line-gradient": [
          "interpolate",
          ["linear"],
          ["line-progress"],
          0,
          "rgba(0,0,0,0)",
          0.55,
          colour,
          0.92,
          colour,
          1,
          spark,
        ],
      },
    },
    below,
  );
  const src = (id: string) => m.getSource(id) as GeoJSONSource;

  // Every pair of campuses, shortest first, so the network grows outwards from the clusters
  const n0 = nodes();
  const pairs: [number, number][] = [];
  for (let i = 0; i < n0.length; i++)
    for (let j = i + 1; j < n0.length; j++) pairs.push([i, j]);
  pairs.sort((a, b) => dist(n0[a[0]], n0[a[1]]) - dist(n0[b[0]], n0[b[1]]));

  // A pulse usually hops to one of the six nearest campuses, now and then across the country
  const next = (from: number) => {
    const n = nodes();
    if (Math.random() < 0.15) {
      const j = Math.floor(Math.random() * (n.length - 1));
      return j >= from ? j + 1 : j;
    }
    const near = n
      .map((p, j) => [j, dist(p, n[from])] as const)
      .filter(([j]) => j !== from)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 6);
    return near[Math.floor(Math.random() * near.length)][0];
  };
  const travel = (a: number, b: number) =>
    280 + dist(nodes()[a], nodes()[b]) * 420;

  // Set once the intro is gone; until then t is -Infinity, so no link or pulse is drawn
  let start = Infinity;
  const pulses = Array.from({ length: PULSES }, (_, k) => {
    const from = Math.floor(Math.random() * n0.length);
    const to = next(from);
    return { from, to, k, t0: Infinity, dur: travel(from, to) };
  });
  const rings: { node: number; t: number }[] = [];
  let drawn = false;

  let raf = 0;
  let visible = true;
  let paused = false;
  const frame = (now: number) => {
    if (
      start === Infinity &&
      document.documentElement.classList.contains("ready")
    ) {
      start = now + AFTER_INTRO;
      for (const p of pulses) p.t0 = start + INTRO + DRAW / 2 + p.k * 220;
    }
    const n = nodes();
    const t = now - start;

    if (!drawn) {
      const features = pairs.flatMap(([i, j], k) => {
        const p = ease(clamp01((t - (k / pairs.length) * INTRO) / DRAW));
        return p > 0 ? [segment(n[i], lerp(n[i], n[j], p))] : [];
      });
      src("network").setData(collection(features));
      drawn = t > INTRO + DRAW;
    }

    const trails: Feature[] = [];
    for (const p of pulses) {
      if (now < p.t0) continue;
      // Back from a pause: restart the hop rather than replay the missed ones
      if (now - p.t0 > p.dur * 3) p.t0 = now;
      while (now - p.t0 >= p.dur) {
        rings.push({ node: p.to, t: p.t0 + p.dur });
        p.t0 += p.dur;
        p.from = p.to;
        p.to = next(p.from);
        p.dur = travel(p.from, p.to);
      }
      const q = (now - p.t0) / p.dur;
      const a = n[p.from];
      const b = n[p.to];
      // One streak per signal; the gradient runs tail to tip, and a little flicker makes it read as current
      trails.push(
        segment(
          lerp(a, b, Math.max(0, q - TAIL)),
          lerp(a, b, q),
          0.75 + 0.25 * Math.random(),
        ),
      );
    }
    while (rings.length && now - rings[0].t > RING) rings.shift();
    src("energy-trail").setData(collection(trails));
    src("energy-ring").setData(
      collection(
        rings.map(({ node, t: born }) => {
          const k = clamp01((now - born) / RING);
          return point(n[node], { r: 5 + 7 * k, o: 0.7 * (1 - k) });
        }),
      ),
    );

    if (visible) raf = requestAnimationFrame(frame);
    else paused = true;
  };
  raf = requestAnimationFrame(frame);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && paused) {
      paused = false;
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(m.getContainer());

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
  };
}
