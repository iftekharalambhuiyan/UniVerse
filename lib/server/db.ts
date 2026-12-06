import { Pool } from "pg";
import { DEMO_LOGIN } from "@/lib/auth";
import {
  commuteGroupsAll, initialPeers, listingsAll, lostFoundAll, productsAll, ridesAll, students, wantedAll,
} from "@/components/dashboard/samples";

const g = globalThis as unknown as { pool?: Pool; ready?: Promise<void> };
const pool = (g.pool ??= new Pool({ connectionString: process.env.DATABASE_URL }));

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
  expires_at timestamptz NOT NULL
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
CREATE TABLE IF NOT EXISTS files (
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('avatar','cv')),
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
  kind text NOT NULL CHECK (kind IN ('folder','note','pdf')),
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
  kind text NOT NULL CHECK (kind IN ('club','group','community')),
  scope text NOT NULL CHECK (scope IN ('university','cross')),
  university text CHECK ((scope='university') = (university IS NOT NULL)),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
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
`;

// The demo account from the sign-in page: verified, so it signs in with no email code. Only when NEXT_PUBLIC_DEMO_LOGIN=1.
async function seedDemo() {
  if (process.env.NEXT_PUBLIC_DEMO_LOGIN !== "1") return;
  const { hashPassword } = await import("./http");
  await pool.query(
    `INSERT INTO users (email,username,name,university,department,year,password_hash,verified_at)
     VALUES ($1,$2,'Tanvir Ahmed','BUET','Computer Science and Engineering (CSE)','2nd year',$3, now())
     ON CONFLICT DO NOTHING`,
    [`${DEMO_LOGIN.identifier}@stud.buet.ac.bd`, DEMO_LOGIN.identifier, await hashPassword(DEMO_LOGIN.password)],
  );
  // Every person the sample pages show (Find Peers, rides, listings, marketplace, lost & found) is a real account, so each
  // can be messaged and signed in to. shortcut: one shared password, "1234", for all of them while this is a demo; it is
  // only ever created when NEXT_PUBLIC_DEMO_LOGIN=1, so keep that off anywhere real people sign up.
  const known = await hashPassword("1234");
  const people = new Map<string, { name: string; username: string; university: string; department: string; year: string }>();
  for (const s of students) people.set(s.name, s);
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^[.]+|[.]+$/g, "");
  const add = (name: string, university?: string) => {
    if (!people.has(name)) people.set(name, { name, username: slug(name), university: university || "BUET", department: "CSE", year: "2nd year" });
  };
  for (const p of [...ridesAll, ...listingsAll, ...wantedAll, ...productsAll, ...lostFoundAll] as { by: string; university?: string }[]) add(p.by, p.university);
  for (const g of commuteGroupsAll) for (const m of g.members) add(m, g.university);
  for (const p of people.values())
    await pool.query(
      `INSERT INTO users (email,username,name,university,department,year,password_hash,verified_at,settings)
       VALUES ($1,$2,$3,$4,$5,$6,$7, now(), '{"visibility":"everyone"}')
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash,
         settings = '{"visibility":"everyone"}'::jsonb || users.settings
       WHERE users.email LIKE '%@demo.invalid'`, // never touch a real person's account that happens to share a username
      [`${p.username}@demo.invalid`, p.username, p.name, p.university, p.department, p.year, known],
    );
  // Their photos (public/people) go in as profile pictures too, so chats and connections show them through the API
  const { existsSync, readFileSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { personSlug } = await import("@/lib/people");
  for (const p of people.values()) {
    const file = join(process.cwd(), "public", "people", `${personSlug(p.name)}.jpg`);
    if (!existsSync(file)) continue;
    await pool.query(
      `INSERT INTO files (owner_id,kind,mime,data) SELECT id,'avatar','image/jpeg',$2 FROM users WHERE username=$1 AND email LIKE '%@demo.invalid'
       ON CONFLICT (owner_id,kind) DO UPDATE SET data = EXCLUDED.data`,
      [p.username, readFileSync(file)],
    );
    await pool.query(
      `UPDATE users SET profile = profile || jsonb_build_object('avatarV', $2::bigint) WHERE username=$1 AND email LIKE '%@demo.invalid'`,
      [p.username, Math.floor(statSync(file).mtimeMs)],
    );
  }
  // Everyone gets a made-up class routine (Sun to Thu), so My Routine has friends to show who is in class. Only when they have none.
  const COURSES = ["CSE 205 Data Structures", "MAT 201 Linear Algebra", "PHY 101 Physics", "ENG 102 English", "EEE 201 Circuits", "CSE 301 Algorithms", "ECO 101 Economics", "STA 201 Statistics"];
  const STARTS = ["08:30", "10:00", "11:30", "13:00", "14:30"];
  let seed = 0;
  for (const p of people.values()) {
    seed++;
    const slots: Record<string, string>[] = [];
    ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].forEach((day, d) => {
      for (let k = 0; k < 2 + ((seed + d) % 2); k++) {
        const i = (seed * 3 + d * 2 + k * 2) % STARTS.length;
        const start = STARTS[i];
        const [h, m] = start.split(":").map(Number);
        const end = `${String(h + 1 + (m + 30 >= 60 ? 1 : 0)).padStart(2, "0")}:${String((m + 30) % 60).padStart(2, "0")}`;
        if (!slots.some((x) => x.day === day && x.start === start))
          slots.push({ id: `s${seed}${d}${k}`, day, start, end, course: COURSES[(seed + d * 3 + k * 5) % COURSES.length], room: `Room ${200 + ((seed * 7 + d * 11 + k) % 300)}` });
      }
    });
    await pool.query(
      `UPDATE users SET profile = profile || jsonb_build_object('routine', $2::jsonb) WHERE username=$1 AND email LIKE '%@demo.invalid' AND NOT (profile ? 'routine')`,
      [p.username, JSON.stringify(slots)],
    );
  }
  // Some feed posts from the sample students, oldest first, so the feed has something to scroll. Only while there are no posts at all.
  const [{ posts }] = (await pool.query("SELECT count(*)::int AS posts FROM posts")).rows;
  if (posts === 0) {
    const TEXTS = [
      "Just finished my Data Structures lab. Linked lists finally make sense!",
      "Anyone up for a Linear Algebra study group this weekend? Library, 4 pm Saturday.",
      "The canteen khichuri today was unreal. 10/10.",
      "Reminder: course registration closes soon. Don't leave it to the last day!",
      "Looking for a teammate for next month's hackathon. Frontend or backend, both welcome.",
      "Rain again, and the rickshaw fare just doubled. Dhaka never changes.",
      "Shared my Physics notes with the batch group. Hope they help!",
      "The BRAC alumni talk on Friday was really useful. Taking notes on interview tips.",
      "Who has a spare scientific calculator for tomorrow's test?",
      "Cricket match on the field after class. Everyone's invited.",
    ];
    const AUTHORS = ["rafi_h", "sadia.islam", "nafisa.r", "mahin_c", "arif.h", "maliha.c"];
    const { readdirSync, readFileSync: read } = await import("node:fs");
    const { join: path } = await import("node:path");
    const { prepareImage } = await import("./feed");
    const dir = path(process.cwd(), "public", "campus");
    const photos = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort();
    for (let i = 0; i < 36; i++) {
      const withPhotos = i % 4 === 3;
      const k = Math.floor(i / 4);
      const first = photos[k % photos.length];
      const text = withPhotos
        ? `A good afternoon at ${first.replace(".webp", "").toUpperCase()}. Love this view.`
        : `${TEXTS[i % TEXTS.length]}${i >= TEXTS.length ? ` (#${Math.floor(i / TEXTS.length) + 1})` : ""}`;
      const [post] = (await pool.query(
        `INSERT INTO posts (author_id, body, created_at) SELECT id, $2, now() - $3 * interval '95 minutes' FROM users WHERE username=$1 RETURNING id`,
        [AUTHORS[i % AUTHORS.length], text, 36 - i],
      )).rows;
      if (!post || !withPhotos) continue;
      // every other photo post has two pictures, one has three
      const files = [first, ...(k % 2 ? [photos[(k + 1) % photos.length]] : []), ...(k % 4 === 3 ? [photos[(k + 2) % photos.length]] : [])];
      for (const [pos, file] of files.entries()) {
        const img = await prepareImage(read(path(dir, file)));
        await pool.query("INSERT INTO post_images (post_id, position, data, width, height) VALUES ($1,$2,$3,$4,$5)", [post.id, pos, img.data, img.width, img.height]);
      }
    }
  }
  // A few sample clubs and groups, only while there are none
  const [{ spaces }] = (await pool.query("SELECT count(*)::int AS spaces FROM spaces")).rows;
  if (spaces === 0) {
    const SAMPLE: [string, string, string, string, string | null, string, [string, string, string][]][] = [
      ["BUET Robotics Society", "Builds line followers, drones and robot arms. Weekly workshops; all batches welcome.", "club", "university", "BUET", "rafi_h", [["mahin_c", "member", "pending"]]],
      ["BUET Debating Club", "Weekly parliamentary debates and an inter-department tournament every term.", "club", "university", "BUET", "sadia.islam", [[DEMO_LOGIN.identifier, "member", "active"]]],
      ["BUET CSE Study Group", "Problem sets, past papers and doubt-clearing sessions for CSE students.", "group", "university", "BUET", "nafisa.r", []],
      ["DU Photography Club", "Photo walks around campus and Old Dhaka, plus monthly exhibitions.", "club", "university", "DU", "mahin_c", []],
      ["Hackathon Hub BD", "Find teammates and share hackathon openings across every university.", "community", "cross", null, "arif.h", [[DEMO_LOGIN.identifier, "member", "pending"]]],
      ["Women in Tech Bangladesh", "Mentorship, talks and referrals for women studying computing and engineering.", "community", "cross", null, "maliha.c", []],
      ["Open Source BD", "Contribute to open source together: first issues, code reviews and meetups.", "group", "cross", null, "rafi_h", [["sadia.islam", "moderator", "active"], ["arif.h", "member", "active"]]],
    ];
    for (const [name, description, kind, scope, university, owner, others] of SAMPLE) {
      const [sp] = (await pool.query(
        "INSERT INTO spaces (name, description, kind, scope, university, created_by) SELECT $1,$2,$3,$4,$5,id FROM users WHERE username=$6 RETURNING id",
        [name, description, kind, scope, university, owner],
      )).rows;
      if (!sp) continue;
      await pool.query("INSERT INTO space_members (space_id, user_id, role, status) SELECT $1,id,'admin','active' FROM users WHERE username=$2", [sp.id, owner]);
      for (const [who, role, status] of others)
        await pool.query("INSERT INTO space_members (space_id, user_id, role, status) SELECT $1,id,$3,$4 FROM users WHERE username=$2 ON CONFLICT DO NOTHING", [sp.id, who, role, status]);
    }
  }
  // The demo account starts with the connections and requests Find Peers shows (only while it has none at all)
  const [{ n }] = (await pool.query(
    "SELECT count(*)::int AS n FROM connections c JOIN users u ON u.id IN (c.requester_id, c.addressee_id) WHERE u.username=$1",
    [DEMO_LOGIN.identifier],
  )).rows;
  if (n === 0) {
    const name = (id: string) => students.find((s) => s.id === id)?.username;
    const link = (from: string | undefined, to: string | undefined, status: string) =>
      pool.query(
        `INSERT INTO connections (requester_id, addressee_id, status)
         SELECT a.id, b.id, $3 FROM users a, users b WHERE a.username=$1 AND b.username=$2 ON CONFLICT DO NOTHING`,
        [from, to, status],
      );
    for (const id of initialPeers.connections) await link(name(id), DEMO_LOGIN.identifier, "accepted");
    for (const id of initialPeers.incoming) await link(name(id), DEMO_LOGIN.identifier, "pending");
    for (const id of initialPeers.sent) await link(DEMO_LOGIN.identifier, name(id), "pending");
  }
}

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  await (g.ready ??= pool.query(SCHEMA).then(seedDemo, (e) => { g.ready = undefined; throw e; }));
  return (await pool.query(text, params)).rows as T[];
}
