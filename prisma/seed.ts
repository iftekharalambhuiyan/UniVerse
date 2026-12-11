import "dotenv/config";
import { Pool } from "pg";
import { seedAllData } from "../lib/server/seed-all";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

seedAllData(pool)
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

