import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { data, kind, KINDS, response, uuid } =
  await jiti.import<typeof import("../../lib/server/items")>("../../lib/server/items");

describe("server items validators", () => {
  it("validates allowed item kinds", () => {
    for (const k of KINDS) assert.equal(kind(k), k);
    assert.throws(() => kind("nonexistent"), /Not found/);
  });

  it("validates response types", () => {
    assert.equal(response("join"), "join");
    assert.equal(response("save"), "save");
    assert.throws(() => response("invalid"), /Unknown response type/);
  });

  it("validates JSON data objects and size limit", () => {
    assert.deepEqual(data({ title: "Hello" }), { title: "Hello" });
    assert.throws(() => data([]), /Check data/);
    assert.throws(() => data(null), /Check data/);
    assert.throws(() => data({ big: "x".repeat(10_005) }), /Check data/);
  });

  it("validates UUID strings", () => {
    const id = "550e8400-e29b-41d4-a716-446655440000";
    assert.equal(uuid(id), id);
    assert.throws(() => uuid("not-a-uuid"), /Not found/);
  });
});
