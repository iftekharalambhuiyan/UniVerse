import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");

describe("database schema & API route integration", () => {
  it("defines chat group tables in SCHEMA and checks them in ensureReady()", () => {
    const dbSource = fs.readFileSync(path.join(ROOT, "lib/server/db.ts"), "utf8");
    const requiredTables = [
      "users",
      "sessions",
      "items",
      "connections",
      "messages",
      "chat_groups",
      "chat_group_members",
      "chat_group_messages",
      "workspaces",
      "note_nodes",
      "posts",
      "spaces",
      "notifications",
    ];
    for (const table of requiredTables) {
      assert.ok(
        dbSource.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
        `Missing CREATE TABLE for ${table}`,
      );
    }

    // Regression test: ensureReady must check chat_groups tables so existing DBs auto-migrate
    const ensureReadyBlock = dbSource.slice(dbSource.indexOf("async function ensureReady"));
    for (const table of ["notifications", "chat_groups", "chat_group_members", "chat_group_messages"]) {
      assert.ok(
        ensureReadyBlock.includes(`to_regclass('public.${table}') IS NOT NULL`),
        `ensureReady() must check to_regclass('public.${table}')`,
      );
    }
  });

  it("exports expected HTTP handlers for chat DMs and group routes", () => {
    const dmRoute = fs.readFileSync(path.join(ROOT, "app/api/chats/[username]/route.ts"), "utf8");
    assert.match(dmRoute, /export const GET = route/);
    assert.match(dmRoute, /export const POST = route/);
    assert.match(dmRoute, /export const DELETE = route/);

    const groupsRoute = fs.readFileSync(path.join(ROOT, "app/api/chats/groups/route.ts"), "utf8");
    assert.match(groupsRoute, /export const GET = route/);
    assert.match(groupsRoute, /export const POST = route/);

    const respondRoute = fs.readFileSync(
      path.join(ROOT, "app/api/chats/groups/[id]/respond/route.ts"),
      "utf8",
    );
    assert.match(respondRoute, /export const POST = route/);

    const groupMsgRoute = fs.readFileSync(
      path.join(ROOT, "app/api/chats/groups/[id]/messages/route.ts"),
      "utf8",
    );
    assert.match(groupMsgRoute, /export const GET = route/);
    assert.match(groupMsgRoute, /export const POST = route/);
    assert.match(groupMsgRoute, /export const DELETE = route/);
  });

  it("removes replaced tool files and keeps new tool files wired", () => {
    assert.equal(fs.existsSync(path.join(ROOT, "components/dashboard/tools/pdf-compressor.tsx")), false);
    assert.equal(fs.existsSync(path.join(ROOT, "components/dashboard/tools/webcam-photo.tsx")), false);
    assert.equal(fs.existsSync(path.join(ROOT, "components/dashboard/tools/pdf-splitter.tsx")), true);
    assert.equal(fs.existsSync(path.join(ROOT, "components/dashboard/tools/presentation-recorder.tsx")), true);

    const peersUi = fs.readFileSync(path.join(ROOT, "components/dashboard/peers-page.tsx"), "utf8");
    assert.ok(peersUi.includes("confirmRemove"));
    assert.ok(peersUi.includes("Remove connection?"));
  });
});
