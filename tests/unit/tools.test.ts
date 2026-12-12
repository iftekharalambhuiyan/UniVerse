import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { TOOL_BY_SLUG, TOOL_CATEGORIES, TOOLS } =
  await jiti.import<typeof import("../../lib/data/tools")>("../../lib/data/tools");

describe("tools registry", () => {
  it("contains unique slugs and valid categories for every tool", () => {
    const slugs = new Set<string>();
    for (const tool of TOOLS) {
      assert.ok(!slugs.has(tool.slug), `Duplicate slug: ${tool.slug}`);
      slugs.add(tool.slug);
      assert.ok(TOOL_CATEGORIES.includes(tool.category), `Invalid category: ${tool.category}`);
      assert.ok(tool.name.trim().length > 0);
      assert.ok(tool.description.trim().length > 0);
      assert.ok(tool.highlights.length > 0);
      assert.equal(TOOL_BY_SLUG[tool.slug], tool);
    }
  });

  it("includes PDF Splitter and Presentation Recorder instead of deprecated tools", () => {
    assert.ok(TOOL_BY_SLUG["pdf-splitter"]);
    assert.ok(TOOL_BY_SLUG["presentation-recorder"]);
    assert.equal(TOOL_BY_SLUG["pdf-compressor"], undefined);
    assert.equal(TOOL_BY_SLUG["webcam-photo"], undefined);
  });
});
