import { existsSync } from "node:fs";
import { join } from "node:path";
import { allUniversities } from "@/components/landing/universities";
import { LogoScroller } from "@/components/landing/logo-scroller";

/** Every university as a logo, four rows scrolling sideways. Ones without a logo file yet show their initials. */
export function LogoWall() {
  const items = allUniversities
    .map((u) => ({
    short: u.short,
    name: u.name,
    hasLogo: existsSync(join(process.cwd(), "public", "logos", `${u.short.toLowerCase()}.webp`)),
  }))
    .sort((a, b) => Number(b.hasLogo) - Number(a.hasLogo)); // logos first; the sort is stable, so the original order is kept within each group
  return <LogoScroller items={items} />;
}
