import assert from "node:assert/strict";
import { beforeEach, it } from "node:test";
import { createJiti } from "jiti";

delete process.env.DISHARI_MODELS;
delete process.env.GEMINI_API_KEY;
const jiti = createJiti(import.meta.url, { alias: { "@": process.cwd() }, interopDefault: false, tryNative: false });
const db = jiti("@/lib/server/db");
const http = jiti("@/lib/server/http");
const { POST } = jiti("../../app/api/dishari/route");

const question = "How do I retake a course?";
const source = { doc: "Test handbook", url: "https://example.org/rules", page: 2, quote: "Course retake rules" };
const ask = () => POST(new Request("https://example.org/api/dishari", {
  method: "POST",
  body: JSON.stringify({ question }),
}));

let matches: typeof source[];
beforeEach((t) => {
  assert.ok("mock" in t);
  process.env.OPENROUTER_API_KEY = "test";
  matches = [source];
  t.mock.method(http, "me", async () => ({ id: 1, university: "DU" }));
  t.mock.method(db, "q", async (sql: string, params: unknown[]) => {
    assert.equal(params[0], "DU");
    if (sql.includes("count(*)")) return [{ n: 1 }];
    if (sql.includes("plainto_tsquery")) {
      assert.match(sql, /WHERE university=\$1/);
      assert.equal(params[1], question);
      return matches;
    }
    if (sql.includes("ts_rank(")) return [{ ...source, content: source.quote, chunk_no: 1 }];
    return [];
  });
});

it("tries another model after rate limiting and preserves citations", async (t) => {
  const models: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
    models.push(JSON.parse(String(options.body)).model);
    if (models.length <= 2) return new Response(null, { status: 429 });
    return Response.json({ choices: [{ message: { content: "Test answer\nSOURCE: 1" } }] });
  });
  assert.deepEqual(await (await ask()).json(), { text: "Test answer", sources: [source] });
  assert.equal(new Set(models).size, 3);
});

it("shows a university passage when all models are busy", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 429 }));
  const result = await ask();
  assert.equal(result.status, 200);
  assert.deepEqual((await result.json()).sources, [source]);
});

it("stops after invalid credentials and avoids unrelated excerpts", async (t) => {
  matches = [];
  const request = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 401 }));
  assert.equal((await ask()).status, 503);
  assert.equal(request.mock.callCount(), 1);
});

it("skips requests without a key", async (t) => {
  delete process.env.OPENROUTER_API_KEY;
  const request = t.mock.method(globalThis, "fetch", async () => new Response(null));
  assert.deepEqual((await (await ask()).json()).sources, [source]);
  assert.equal(request.mock.callCount(), 0);
});
