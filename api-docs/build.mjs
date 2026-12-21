import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";
import SwaggerParser from "@apidevtools/swagger-parser";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import swaggerPath from "swagger-ui-dist/absolute-path.js";
import spec from "./openapi.mjs";

const serialized = JSON.stringify(spec, null, 2);
const resolved = await SwaggerParser.validate(JSON.parse(serialized));
const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
for (const [path, methods] of Object.entries(resolved.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    const payloads = [op.requestBody, ...Object.values(op.responses)];
    for (const payload of payloads) {
      const media = payload?.content?.["application/json"];
      if (!media) continue;
      assert(ajv.validate(media.schema, media.example), method + " " + path + " " + ajv.errorsText());
    }
  }
}
const ids = new Set();
const fixtures = new Map();
const handlers = new Set();
for (const file of await readdir("../app/api", { recursive: true })) {
  const name = file.replaceAll("\\", "/");
  if (!name.endsWith("/route.ts")) continue;
  const path = "/api/" + name.slice(0, -"/route.ts".length).replace(/\[(\w+)\]/g, "{$1}");
  const source = await readFile("../app/api/" + name, "utf8");
  const methods = [...source.matchAll(/^export\s+(?:const|(?:async\s+)?function)\s+(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\b/gm)];
  assert(methods.length, "No handler found in " + file);
  for (const [, method] of methods) handlers.add(method + " " + path);
}
for (const [path, methods] of Object.entries(spec.paths)) {
  for (const [method, operation] of Object.entries(methods)) {
    const { operationId, responses } = operation;
    const key = method.toUpperCase() + " " + path;
    assert(handlers.delete(key), "No route handler for " + key);
    assert(!ids.has(operationId), "Duplicate operation ID " + operationId);
    ids.add(operationId);
    const content = (responses[200] ?? responses[201]).content;
    if (content["image/jpeg"]?.schema.format === "binary" && method === "get") {
      fixtures.set(operationId, null);
      continue;
    }
    const example = content["application/json"].example;
    assert(example != null, "Missing response example for " + operationId);
    if (method === "get") fixtures.set(operationId, example);
  }
}
assert.equal(handlers.size, 0, "Undocumented handlers: " + [...handlers].join(", "));
await mkdir("dist/examples", { recursive: true });
for (const [name, example] of fixtures) {
  if (example === null) await copyFile("../public/marketplace/books.jpg", "dist/examples/" + name + ".jpg");
  else await writeFile("dist/examples/" + name + ".json", JSON.stringify(example, null, 2));
}
await writeFile("dist/openapi.json", serialized);
for (const file of ["swagger-ui.css", "swagger-ui-bundle.js", "swagger-ui-bundle.js.LICENSE.txt", "LICENSE", "NOTICE"]) {
  await copyFile(join(swaggerPath(), file), "dist/" + file);
}
for (const file of ["index.html", "docs.css", "docs.js"]) {
  await copyFile(file, "dist/" + file);
}
await copyFile("../app/icon.svg", "dist/icon.svg");
console.log("Verified %d operations on %d paths. Built %d GET examples.", ids.size, Object.keys(spec.paths).length, fixtures.size);
