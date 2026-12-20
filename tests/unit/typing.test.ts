import { test } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const { isTyping, setTyping } = await jiti.import<typeof import("../../lib/server/realtime")>("../../lib/server/realtime");

test("typing shows only for the person typed to, and clears on send", () => {
  setTyping("a", "b");
  assert.equal(isTyping("a", "b"), true);
  assert.equal(isTyping("b", "a"), false);
  setTyping("a", "b", false);
  assert.equal(isTyping("a", "b"), false);
});
