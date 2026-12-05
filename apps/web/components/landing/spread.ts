type Point = { x: number; y: number };

/**
 * Nudges screen points apart until no two are closer than `gap` px, each staying as near its true spot as it can.
 * Deterministic, so the same campuses always land in the same places.
 */
export function spread(points: Point[], gap: number): Point[] {
  const p = points.map((q) => ({ ...q }));
  const push = () => {
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j].x - p[i].x;
        let dy = p[j].y - p[i].y;
        let d = Math.hypot(dx, dy);
        if (d >= gap) continue;
        // Coincident points: split them along a fixed, index-based direction
        if (d < 0.01) [dx, dy, d] = [Math.cos(i + j), Math.sin(i + j), 1];
        const k = (gap - d) / 2 / d;
        p[i].x -= dx * k;
        p[i].y -= dy * k;
        p[j].x += dx * k;
        p[j].y += dy * k;
      }
  };
  for (let it = 0; it < 240; it++) {
    push();
    // Gentle pull home keeps the cluster tight around its real location
    p.forEach((q, i) => {
      q.x += (points[i].x - q.x) * 0.03;
      q.y += (points[i].y - q.y) * 0.03;
    });
  }
  for (let it = 0; it < 60; it++) push(); // finish with no pull, so the gap holds
  if (process.env.NODE_ENV !== "production")
    console.assert(
      p.every((a, i) =>
        p.every(
          (b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) > gap - 0.5,
        ),
      ),
      "spread: points still overlap",
    );
  return p;
}
