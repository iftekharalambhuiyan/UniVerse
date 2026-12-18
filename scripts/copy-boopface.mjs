// BoopFace lazy-loads its skins with import(new URL(...)), which Turbopack can't bundle,
// so its browser files are served as-is from /boopface/ (copied from node_modules before dev and build).
import { cpSync, rmSync } from "node:fs";

const from = "node_modules/boopface";
const to = "public/boopface";
rmSync(to, { recursive: true, force: true });
cpSync(`${from}/boopface.js`, `${to}/boopface.js`);
cpSync(`${from}/src`, `${to}/src`, { recursive: true, filter: (p) => !p.endsWith(".map") });
console.log("boopface copied to", to);
