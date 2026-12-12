import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const {
  body,
  checkPassword,
  fail,
  hashCode,
  hashPassword,
  ip,
  limit,
  newCode,
  route,
  str,
} = await jiti.import<typeof import("../../lib/server/http")>("../../lib/server/http");

describe("server http utilities", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hashed = await hashPassword("secret-pass-123");
    assert.ok(hashed.includes(":"));
    assert.equal(await checkPassword("secret-pass-123", hashed), true);
    assert.equal(await checkPassword("wrong-pass", hashed), false);
  });

  it("generates 6-digit OTP codes and deterministic SHA-256 hashes", () => {
    const code = newCode();
    assert.match(code, /^\d{6}$/);
    assert.equal(hashCode("123456"), hashCode("123456"));
    assert.notEqual(hashCode("123456"), hashCode("654321"));
  });

  it("validates strings and JSON request bodies", async () => {
    assert.equal(str("  hello  ", "msg", 10), "hello");
    assert.throws(() => str("", "msg"), /Check msg/);
    assert.throws(() => str("x".repeat(11), "msg", 10), /Check msg/);

    const okReq = new Request("http://localhost/test", {
      method: "POST",
      body: JSON.stringify({ name: "UniVerse" }),
    });
    assert.deepEqual(await body(okReq), { name: "UniVerse" });

    const badReq = new Request("http://localhost/test", {
      method: "POST",
      body: JSON.stringify(["not", "an", "object"]),
    });
    await assert.rejects(() => body(badReq), /Send a JSON object/);
  });

  it("enforces rate limits per key", () => {
    const key = `test-limit-${Date.now()}`;
    limit(key, 2, 10_000);
    limit(key, 2, 10_000);
    assert.throws(() => limit(key, 2, 10_000), /Too many tries/);
  });

  it("extracts client IP from x-forwarded-for", () => {
    const req = new Request("http://localhost", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    assert.equal(ip(req), "203.0.113.10");
    assert.equal(ip(new Request("http://localhost")), "local");
  });

  it("wraps route handlers and maps ApiError to {detail}", async () => {
    const okHandler = route(async () => ({ created: true }));
    const okRes = await okHandler();
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { created: true });

    const apiErrHandler = route(async () => fail(403, "Forbidden action."));
    const errRes = await apiErrHandler();
    assert.equal(errRes.status, 403);
    assert.deepEqual(await errRes.json(), { detail: "Forbidden action." });
  });
});
