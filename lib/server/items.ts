import { fail } from "./http";

// One table backs every feature page; `kind` is the page's list and `data` its page-specific fields.
export const KINDS = ["jobs", "deadlines", "spaces", "commute-groups", "rides", "listings", "wanted", "lost-found", "marketplace"];
// What a user can do to someone else's post (apply, ask, join, reply) or to any post (helpful, save, done)
export const RESPONSES = ["apply", "ask", "join", "reply", "helpful", "save", "done"];
export const TO_OWNER = ["apply", "ask", "join", "reply"];

export const kind = (k: string) => (KINDS.includes(k) ? k : fail(404, "Not found."));
export const response = (t: unknown) => (typeof t === "string" && RESPONSES.includes(t) ? t : fail(400, "Unknown response type."));

/** A JSON object of at most 10 KB */
export function data(v: unknown, name = "data") {
  if (!v || typeof v !== "object" || Array.isArray(v) || JSON.stringify(v).length > 10_000) fail(400, `Check ${name}.`);
  return v as Record<string, unknown>;
}

export const uuid = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : fail(404, "Not found.");
