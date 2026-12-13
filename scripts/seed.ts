import "dotenv/config";
import { Pool } from "pg";
import { q } from "../lib/server/db";
import { seedAllData } from "../lib/server/seed-all";
import { seedUniversities } from "../lib/server/seed-universities";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// a first query makes the app create its tables (SCHEMA in lib/server/db.ts)
q("select 1")
  .then(() => seedAllData(pool))
  .then(() => seedUniversities(pool))
  .then(async () => {
    const tables = [
      "users",
      "connections",
      "files",
      "messages",
      "workspaces",
      "note_nodes",
      "note_shares",
      "posts",
      "post_images",
      "post_comments",
      "post_reactions",
      "spaces",
      "space_members",
      "items",
      "id_verifications",
      "moderation_items",
      "audit_logs",
    ];
    for (const t of tables) {
      const { rows } = await pool.query<{ c: number }>(`SELECT count(*)::int AS c FROM ${t}`);
      console.log(`${t}: ${rows[0].c}`);
    }
    await pool.end();
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });

