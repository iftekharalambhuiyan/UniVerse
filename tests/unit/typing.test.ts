import { test } from "node:test";
import assert from "node:assert/strict";
import { isTyping, setTyping } from "../../lib/server/realtime.ts";

test("typing shows only for the person typed to, and clears on send", () => {
  setTyping("a", "b");
  assert.equal(isTyping("a", "b"), true);
  assert.equal(isTyping("b", "a"), false);
  setTyping("a", "b", false);
  assert.equal(isTyping("a", "b"), false);
});
