import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { genderOfName } =
  await jiti.import<typeof import("../../lib/data/gender")>("../../lib/data/gender");

describe("genderOfName", () => {
  it("identifies known female first names", () => {
    assert.equal(genderOfName("Ayesha Rahman"), "Female");
    assert.equal(genderOfName("  Sadia Islam "), "Female");
  });

  it("identifies known male first names", () => {
    assert.equal(genderOfName("Tanvir Ahmed"), "Male");
    assert.equal(genderOfName("Fahim Hossain"), "Male");
  });

  it("falls back to Prefer not to say for unknown names", () => {
    assert.equal(genderOfName("Jordan Lee"), "Prefer not to say");
    assert.equal(genderOfName(""), "Prefer not to say");
  });
});
