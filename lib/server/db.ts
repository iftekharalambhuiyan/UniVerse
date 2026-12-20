import { AsyncLocalStorage } from "node:async_hooks";
import { Client, Pool } from "pg";

type DbScope = { client?: Client; connecting?: Promise<Client> };
type DbRunner = { query: Pool["query"] };

const IS_SERVERLESS = Boolean(process.env.VERCEL);
const g = globalThis as unknown as { pool?: Pool; ready?: Promise<void> };
const als = new AsyncLocalStorage<DbScope>();

function getPool() {
  return (g.pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 2,
    idleTimeoutMillis: 2000,
    connectionTimeoutMillis: 8000,
    allowExitOnIdle: true,
  }));
}

async function getScopeClient(scope: DbScope): Promise<Client> {
  if (scope.client) return scope.client;
  if (!scope.connecting) {
    scope.connecting = (async () => {
      const c = new Client({
        connectionString: process.env.DATABASE_URL,
        connectionTimeoutMillis: 8000,
      });
      await c.connect();
      scope.client = c;
      return c;
    })();
  }
  return scope.connecting;
}

/**
 * Wraps an HTTP request on serverless so all queries in the request share one single Postgres
 * connection and close it immediately before Vercel freezes the Lambda.
 */
export async function withDbScope<T>(fn: () => Promise<T>): Promise<T> {
  if (!IS_SERVERLESS) return fn();
  const scope: DbScope = {};
  try {
    return await als.run(scope, fn);
  } finally {
    const client = scope.client ?? (await scope.connecting?.catch(() => undefined));
    if (client) await client.end().catch(() => {});
  }
}

// shortcut: schema is created on first query (idempotent); switch to real migrations before the schema changes.
// Feature posts share one table (items.data holds the page-specific fields) instead of one table per feature.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  name text NOT NULL,
  university text NOT NULL,
  department text NOT NULL,
  year text NOT NULL,
  password_hash text NOT NULL,
  verified_at timestamptz,
  settings jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS otp_codes (
  email text PRIMARY KEY,
  code_hash text NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  pending jsonb,
  purpose text NOT NULL DEFAULT 'verify'
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  university text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS items_kind ON items (kind, created_at DESC);
CREATE TABLE IF NOT EXISTS item_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  data bytea NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS responses (
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, user_id, type)
);
CREATE TABLE IF NOT EXISTS connections (
  requester_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (requester_id, addressee_id),
  CHECK (requester_id <> addressee_id)
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile jsonb NOT NULL DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
CREATE TABLE IF NOT EXISTS files (
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('avatar','cv','idcard','idcardback')),
  mime text NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, kind)
);
CREATE TABLE IF NOT EXISTS messages (
  id serial PRIMARY KEY,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (sender_id <> recipient_id)
);
CREATE INDEX IF NOT EXISTS messages_pair ON messages (sender_id, recipient_id, id);
CREATE INDEX IF NOT EXISTS messages_unread ON messages (recipient_id) WHERE read_at IS NULL;
CREATE TABLE IF NOT EXISTS chat_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS chat_group_members (
  group_id uuid NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  invited_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS chat_group_members_user ON chat_group_members (user_id, status);
CREATE TABLE IF NOT EXISTS chat_group_messages (
  id serial PRIMARY KEY,
  group_id uuid NOT NULL REFERENCES chat_groups(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_group_messages_group ON chat_group_messages (group_id, id);
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS note_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES note_nodes(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('folder','note','pdf','image')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 50000),
  mime text,
  data bytea,
  size int,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS note_nodes_parent ON note_nodes (workspace_id, parent_id);
CREATE TABLE IF NOT EXISTS note_shares (
  node_id uuid NOT NULL REFERENCES note_nodes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (node_id, user_id)
);
CREATE INDEX IF NOT EXISTS note_shares_user ON note_shares (user_id);
CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seq bigserial NOT NULL UNIQUE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
-- a post may be only pictures, so the text may be empty (the API still needs text or a picture)
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_body_check;
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_body_len;
ALTER TABLE posts ADD CONSTRAINT posts_body_len CHECK (length(body) <= 2000);
CREATE TABLE IF NOT EXISTS post_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  position int NOT NULL,
  data bytea NOT NULL,
  width int NOT NULL,
  height int NOT NULL
);
CREATE INDEX IF NOT EXISTS post_images_post ON post_images (post_id, position);
CREATE INDEX IF NOT EXISTS posts_author ON posts (author_id, seq DESC);
CREATE TABLE IF NOT EXISTS post_reactions (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('like','love','haha','wow','sad')),
  PRIMARY KEY (post_id, user_id)
);
CREATE TABLE IF NOT EXISTS post_poll_votes (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  option_index int NOT NULL CHECK (option_index BETWEEN 0 AND 9),
  PRIMARY KEY (post_id, user_id)
);
CREATE TABLE IF NOT EXISTS post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS post_comments_post ON post_comments (post_id, created_at);
-- Spaces: clubs and groups. scope 'university' = only that university's students; 'cross' = open to everyone.
-- Joining is a request (status 'pending') until an admin or moderator approves it.
CREATE TABLE IF NOT EXISTS spaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 3 AND 60),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 500),
  kind text NOT NULL CHECK (kind IN ('club','group','community','official')),
  scope text NOT NULL CHECK (scope IN ('university','cross')),
  university text CHECK ((scope='university') = (university IS NOT NULL)),
  official boolean NOT NULL DEFAULT false,
  authority text,
  avatar text,
  base_members int NOT NULL DEFAULT 0,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- both sides of the student ID card are uploads too
ALTER TABLE files DROP CONSTRAINT IF EXISTS files_kind_check;
ALTER TABLE files ADD CONSTRAINT files_kind_check CHECK (kind IN ('avatar','cv','idcard','idcardback'));
ALTER TABLE spaces DROP CONSTRAINT IF EXISTS spaces_kind_check;
ALTER TABLE spaces ADD CONSTRAINT spaces_kind_check CHECK (kind IN ('club','group','community','official'));
ALTER TABLE spaces ADD COLUMN IF NOT EXISTS official boolean NOT NULL DEFAULT false;
ALTER TABLE spaces ADD COLUMN IF NOT EXISTS authority text;
ALTER TABLE spaces ADD COLUMN IF NOT EXISTS avatar text;
ALTER TABLE spaces ADD COLUMN IF NOT EXISTS base_members int NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS spaces_name ON spaces (lower(name));
CREATE TABLE IF NOT EXISTS space_members (
  space_id uuid NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin','moderator','member')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (space_id, user_id)
);
CREATE INDEX IF NOT EXISTS space_members_user ON space_members (user_id);
-- An admin's invitation to moderate a space; the invitee accepts or declines it from Find Peers > Requests
CREATE TABLE IF NOT EXISTS space_mod_invites (
  space_id uuid NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invited_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (space_id, user_id)
);
CREATE TABLE IF NOT EXISTS id_verifications (
  id text PRIMARY KEY,
  name text NOT NULL,
  username text NOT NULL,
  university text NOT NULL,
  department text NOT NULL,
  year text NOT NULL,
  student_id_no text NOT NULL,
  submitted_at text NOT NULL,
  note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS moderation_items (
  id text PRIMARY KEY,
  module text NOT NULL,
  title text NOT NULL,
  author text NOT NULL,
  university text NOT NULL,
  reason text NOT NULL,
  flagged boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active',
  created_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- A student flagging a marketplace or accommodation post for the admins; deleting the post clears its reports
CREATE TABLE IF NOT EXISTS item_reports (
  item_id uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, reporter_id)
);
CREATE TABLE IF NOT EXISTS post_reports (
  post_id uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, reporter_id)
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id text PRIMARY KEY,
  actor text NOT NULL,
  action text NOT NULL,
  target text NOT NULL,
  time_label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  actor_username text,
  title text NOT NULL,
  href text NOT NULL DEFAULT '/peers',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications (user_id, created_at DESC);
-- Dishari AI: university documents split into chunks, embedded with gemini-embedding-001 (768 dims)
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE IF NOT EXISTS doc_chunks (
  id bigserial PRIMARY KEY,
  university text NOT NULL,
  doc text NOT NULL,
  url text NOT NULL,
  page int NOT NULL DEFAULT 1,
  chunk_no int NOT NULL,
  content text NOT NULL,
  embedding vector(768) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (university, url, page, chunk_no)
);
CREATE INDEX IF NOT EXISTS doc_chunks_embedding ON doc_chunks USING hnsw (embedding vector_cosine_ops);
-- One row each time a signed-in student opens a tool (tools run in the browser, so this is the only usage signal)
CREATE TABLE IF NOT EXISTS tool_opens (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tool_opens_time ON tool_opens (created_at DESC);
CREATE INDEX IF NOT EXISTS doc_chunks_university ON doc_chunks (university);
`;

async function ensureReady(db: DbRunner) {
  let hasBaseData = false;
  try {
    const { rows } = await db.query<{ hasBase: boolean; hasAllTables: boolean }>(
      `SELECT
         (EXISTS (SELECT 1 FROM users WHERE username='tanvir_01') AND EXISTS (SELECT 1 FROM items)) AS "hasBase",
         (to_regclass('public.notifications') IS NOT NULL
           AND to_regclass('public.chat_groups') IS NOT NULL
           AND to_regclass('public.chat_group_members') IS NOT NULL
           AND to_regclass('public.chat_group_messages') IS NOT NULL
           AND to_regclass('public.item_images') IS NOT NULL
           AND to_regclass('public.post_poll_votes') IS NOT NULL
           AND to_regclass('public.doc_chunks') IS NOT NULL) AS "hasAllTables"`,
    );
    hasBaseData = Boolean(rows[0]?.hasBase);
    if (rows[0]?.hasBase && rows[0]?.hasAllTables) {
      // Idempotently widen note_nodes.kind constraint on existing DBs to allow photos
      await db.query(
        `DO $$ BEGIN
           IF EXISTS (
             SELECT 1 FROM pg_constraint
             WHERE conname = 'note_nodes_kind_check'
               AND pg_get_constraintdef(oid) NOT LIKE '%image%'
           ) THEN
             ALTER TABLE note_nodes DROP CONSTRAINT note_nodes_kind_check;
             ALTER TABLE note_nodes ADD CONSTRAINT note_nodes_kind_check
               CHECK (kind IN ('folder','note','pdf','image'));
           END IF;
         END $$;`,
      );
      await db.query(`ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS pending jsonb`);
      // A code only works for what it was sent for: sign-up verification or password reset
      await db.query(`ALTER TABLE otp_codes ADD COLUMN IF NOT EXISTS purpose text NOT NULL DEFAULT 'verify'`);
      return;
    }
  } catch {
    // Tables missing on a blank database — initialize schema below.
  }
  await db.query(SCHEMA);
  if (!hasBaseData && process.env.NEXT_PUBLIC_DEMO_LOGIN === "1") {
    const { seedAllData } = await import("./seed-all");
    await seedAllData(db as Pool);
  }
}

export async function withRealtimeDb(
  fn: (run: <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>) => Promise<void>,
) {
  if (IS_SERVERLESS) {
    const c = new Client({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 8000,
    });
    await c.connect();
    try {
      await (g.ready ??= ensureReady(c).catch((e) => { g.ready = undefined; throw e; }));
      await fn(async <T = Record<string, unknown>>(text: string, params: unknown[] = []) => {
        return (await c.query(text, params)).rows as T[];
      });
    } finally {
      await c.end().catch(() => {});
    }
    return;
  }
  const pool = getPool();
  await (g.ready ??= ensureReady(pool).catch((e) => { g.ready = undefined; throw e; }));
  await fn(async <T = Record<string, unknown>>(text: string, params: unknown[] = []) => {
    return (await pool.query(text, params)).rows as T[];
  });
}

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  const scope = IS_SERVERLESS ? als.getStore() : undefined;
  let db: DbRunner;
  if (scope) {
    db = await getScopeClient(scope);
  } else if (IS_SERVERLESS) {
    // Fallback if called outside route(): ephemeral single connection closed right after the query
    const c = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000 });
    await c.connect();
    try {
      await (g.ready ??= ensureReady(c).catch((e) => { g.ready = undefined; throw e; }));
      return (await c.query(text, params)).rows as T[];
    } finally {
      await c.end().catch(() => {});
    }
  } else {
    db = getPool();
  }
  await (g.ready ??= ensureReady(db).catch((e) => { g.ready = undefined; throw e; }));
  return (await db.query(text, params)).rows as T[];
}

/** Runs `fn` inside a single PostgreSQL transaction (BEGIN / COMMIT / ROLLBACK). */
export async function tx<T>(
  fn: (run: <R = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<R[]>) => Promise<T>,
): Promise<T> {
  const exec = async (client: { query: Pool["query"] }) => {
    await (g.ready ??= ensureReady(client).catch((e) => { g.ready = undefined; throw e; }));
    await client.query("BEGIN");
    try {
      const res = await fn(async <R = Record<string, unknown>>(text: string, params: unknown[] = []) => {
        return (await client.query(text, params)).rows as R[];
      });
      await client.query("COMMIT");
      return res;
    } catch (e) {
      await client.query("ROLLBACK").catch(() => {});
      throw e;
    }
  };
  const scope = IS_SERVERLESS ? als.getStore() : undefined;
  if (scope) return exec(await getScopeClient(scope));
  if (IS_SERVERLESS) {
    const c = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000 });
    await c.connect();
    try {
      return await exec(c);
    } finally {
      await c.end().catch(() => {});
    }
  }
  const client = await getPool().connect();
  try {
    return await exec(client);
  } finally {
    client.release();
  }
}
