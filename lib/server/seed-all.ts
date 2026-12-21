import { createHash, randomBytes, scrypt } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Pool } from "pg";
import {
  commuteGroupsAll,
  initialPeers,
  listingsAll,
  lostFoundAll,
  productsAll,
  ridesAll,
  students,
  wantedAll,
} from "../../components/dashboard/samples";
import { INITIAL_DEMO_SPACES, INITIAL_SPACE_POSTS } from "../../components/dashboard/spaces-store";
import { DEMO_LOGIN } from "../auth";
import { canonicalDept } from "../../components/auth/departments";
import { genderOfName } from "../data/gender";
import { demoDistrict, demoInterests, demoSkills } from "../data/demo-profile";
import {
  INITIAL_AUDIT,
  INITIAL_DEADLINES,
  INITIAL_JOBS,
  INITIAL_MODERATION,
  INITIAL_VERIFICATIONS,
} from "../data/platform-data";

const personSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^[.]+|[.]+$/g, "");

/** Deterministic v4-shaped UUID so re-running seed is 100% idempotent without duplicating rows */
export function seedUuid(key: string): string {
  const hex = createHash("sha256").update(`universe:${key}`).digest("hex").slice(0, 32).split("");
  hex[12] = "4";
  hex[16] = ["8", "9", "a", "b"][parseInt(hex[16], 16) & 3];
  return `${hex.slice(0, 8).join("")}-${hex.slice(8, 12).join("")}-${hex.slice(12, 16).join("")}-${hex.slice(16, 20).join("")}-${hex.slice(20, 32).join("")}`;
}

function hashPasswordLocal(pw: string): Promise<string> {
  return new Promise((ok, no) => {
    const salt = randomBytes(16);
    scrypt(pw, salt, 64, (e, k) => (e ? no(e) : ok(`${salt.toString("hex")}:${k.toString("hex")}`)));
  });
}

type SeedPerson = {
  name: string;
  username: string;
  university: string;
  department: string;
  year: string;
  skills?: string[];
  lookingFor?: string;
  bio?: string;
};

export async function seedAllData(pool: Pool) {
  const { prepareImage } = await import("./feed");
  const demoPass = await hashPasswordLocal(DEMO_LOGIN.password);
  const sharedPass = await hashPasswordLocal("1234");

  // 1. Users (primary demo user + official desk + all students + referenced creators)
  await pool.query(
    `INSERT INTO users (email, username, name, university, department, year, password_hash, verified_at, settings, profile)
     VALUES ($1, $2, 'Faisal Rahman', 'BUET', 'Computer Science and Engineering (CSE)', '2nd year', $3, now(),
             '{"visibility":"everyone"}',
             '{"gender":"Male","headline":"CSE sophomore at BUET","bio":"Interested in algorithms, systems, and campus rideshares.","skills":["C++","TypeScript","React","PostgreSQL"],"lookingFor":["Hackathon team","Study group"]}')
     ON CONFLICT (username) DO UPDATE SET
       profile = '{"gender":"Male","headline":"CSE sophomore at BUET","bio":"Interested in algorithms, systems, and campus rideshares.","skills":["C++","TypeScript","React","PostgreSQL"],"lookingFor":["Hackathon team","Study group"]}'::jsonb || users.profile`,
    [`${DEMO_LOGIN.identifier}@stud.buet.ac.bd`, DEMO_LOGIN.identifier, demoPass],
  );

  await pool.query(
    `INSERT INTO users (email, username, name, university, department, year, password_hash, verified_at, settings)
     VALUES ('desk@demo.invalid', 'universe_official', 'UniVerse Campus Desk', 'BUET', 'Administration', 'Staff', $1, now(), '{"visibility":"everyone","inFindPeers":false}')
     ON CONFLICT DO NOTHING`,
    [sharedPass],
  );

  const people = new Map<string, SeedPerson>();
  for (const s of students) {
    people.set(s.name, {
      name: s.name,
      username: s.username,
      university: s.university,
      department: s.department,
      year: s.year,
      skills: s.skills,
      lookingFor: s.lookingFor,
      bio: s.bio,
    });
  }

  const addPerson = (name: string, university = "BUET", department = "CSE", year = "2nd year") => {
    if (!people.has(name) && name !== "Tanvir Ahmed") {
      people.set(name, { name, username: personSlug(name), university, department, year });
    }
  };

  for (const p of [...ridesAll, ...listingsAll, ...wantedAll, ...productsAll, ...lostFoundAll] as {
    by: string;
    university?: string;
    near?: string;
  }[]) {
    addPerson(p.by, p.university ?? p.near ?? "BUET");
  }
  for (const g of commuteGroupsAll) {
    for (const m of g.members) addPerson(m, g.university);
  }
  addPerson("Nadia Karim", "DU");
  addPerson("Mahir Chowdhury", "DU");
  for (const v of INITIAL_VERIFICATIONS) {
    people.set(v.name, {
      name: v.name,
      username: v.username,
      university: v.university,
      department: v.department,
      year: v.year,
    });
  }

  for (const p of people.values()) {
    const profilePatch = JSON.stringify({
      gender: genderOfName(p.name),
      hometown: demoDistrict(p.username),
      interests: demoInterests(p.username),
      skills: p.skills ?? demoSkills(p.username, p.department),
      ...(p.lookingFor ? { lookingFor: [p.lookingFor] } : {}),
      ...(p.bio ? { bio: p.bio } : {}),
    });
    await pool.query(
      `INSERT INTO users (email, username, name, university, department, year, password_hash, verified_at, settings, profile)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now(), '{"visibility":"everyone"}', $8::jsonb)
       ON CONFLICT (username) DO UPDATE SET
         password_hash = EXCLUDED.password_hash,
         settings = '{"visibility":"everyone"}'::jsonb || users.settings,
         profile = $8::jsonb || users.profile
       WHERE users.email LIKE '%@demo.invalid'`,
      [`${p.username}@demo.invalid`, p.username, p.name, p.university, canonicalDept(p.department), p.year, sharedPass, profilePatch],
    );
  }

  // Avatars from public/people/*.jpg
  for (const p of people.values()) {
    const file = join(process.cwd(), "public", "people", `${personSlug(p.name)}.jpg`);
    if (!existsSync(file)) continue;
    await pool.query(
      `INSERT INTO files (owner_id, kind, mime, data)
       SELECT id, 'avatar', 'image/jpeg', $2 FROM users WHERE username=$1 AND email LIKE '%@demo.invalid'
       ON CONFLICT (owner_id, kind) DO UPDATE SET data = EXCLUDED.data`,
      [p.username, readFileSync(file)],
    );
    await pool.query(
      `UPDATE users SET profile = profile || jsonb_build_object('avatarV', $2::bigint)
       WHERE username=$1 AND email LIKE '%@demo.invalid'`,
      [p.username, Math.floor(statSync(file).mtimeMs)],
    );
  }

  // Class routines strictly within 08:00 AM - 05:00 PM
  const COURSES = [
    "CSE 205 Data Structures",
    "MAT 201 Linear Algebra",
    "PHY 101 Physics",
    "ENG 102 English",
    "EEE 201 Circuits",
    "CSE 301 Algorithms",
    "ECO 101 Economics",
    "STA 201 Statistics",
  ];
  const STARTS = ["08:30", "10:00", "11:30", "13:00", "14:30"];
  const allUsersForRoutine = [
    { username: DEMO_LOGIN.identifier },
    ...Array.from(people.values()).map((p) => ({ username: p.username })),
  ];
  let seedIdx = 0;
  for (const u of allUsersForRoutine) {
    seedIdx++;
    const slots: Record<string, string>[] = [];
    ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"].forEach((day, d) => {
      for (let k = 0; k < 2 + ((seedIdx + d) % 2); k++) {
        const i = (seedIdx * 3 + d * 2 + k * 2) % STARTS.length;
        const start = STARTS[i];
        const [h, m] = start.split(":").map(Number);
        const end = `${String(h + 1 + (m + 30 >= 60 ? 1 : 0)).padStart(2, "0")}:${String((m + 30) % 60).padStart(2, "0")}`;
        if (!slots.some((x) => x.day === day && x.start === start)) {
          slots.push({
            id: `s${seedIdx}${d}${k}`,
            day,
            start,
            end,
            course: COURSES[(seedIdx + d * 3 + k * 5) % COURSES.length],
            room: `Room ${200 + ((seedIdx * 7 + d * 11 + k) % 300)}`,
          });
        }
      }
    });
    await pool.query(
      `UPDATE users SET profile = profile || jsonb_build_object('routine', $2::jsonb)
       WHERE username=$1 AND NOT (profile ? 'routine')`,
      [u.username, JSON.stringify(slots)],
    );
  }

  // Lookup helper for user IDs
  const userRows = (await pool.query<{ id: string; username: string; name: string }>("SELECT id, username, name FROM users")).rows;
  const userByUsername = new Map(userRows.map((u) => [u.username.toLowerCase(), u.id]));
  const userByName = new Map(userRows.map((u) => [u.name.toLowerCase(), u.id]));
  const officialId = userByUsername.get("universe_official")!;
  const tanvirId = userByUsername.get(DEMO_LOGIN.identifier.toLowerCase())!;
  const ownerOf = (name?: string) =>
    (name && (userByName.get(name.toLowerCase()) ?? userByUsername.get(name.toLowerCase()))) || officialId;

  // 2. Connections (initialPeers)
  const linkConn = (fromId: string | undefined, toId: string | undefined, status: string) => {
    if (!fromId || !toId || fromId === toId) return Promise.resolve();
    return pool.query(
      `INSERT INTO connections (requester_id, addressee_id, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [fromId, toId, status],
    );
  };
  const studentUsername = (id: string) => students.find((s) => s.id === id)?.username;
  for (const id of initialPeers.connections) await linkConn(userByUsername.get(studentUsername(id) ?? ""), tanvirId, "accepted");
  for (const id of initialPeers.incoming) await linkConn(userByUsername.get(studentUsername(id) ?? ""), tanvirId, "pending");
  for (const id of initialPeers.sent) await linkConn(tanvirId, userByUsername.get(studentUsername(id) ?? ""), "pending");

  // 3. Messages (initial direct chat threads when none exist yet)
  const [{ msgCount }] = (await pool.query<{ msgCount: number }>("SELECT count(*)::int AS \"msgCount\" FROM messages")).rows;
  if (msgCount === 0) {
    const msgs: [string, string, string, number][] = [
      ["nafisa.r", "tanvir_01", "Hey! Did you get a chance to check the AVL rotation notes?", 42],
      ["tanvir_01", "nafisa.r", "Yes! Just opened them in Shared Notes. Super clear.", 38],
      ["nafisa.r", "tanvir_01", "Awesome, let's team up for the hackathon next week if you're free.", 18],
      ["rafi_h", "tanvir_01", "Leaving Mirpur 10 at 8:10 tomorrow for campus. Still joining?", 140],
      ["tanvir_01", "rafi_h", "Count me in! See you at the metro gate.", 125],
      ["sadia.islam", "tanvir_01", "Thanks for sharing the Stata export script!", 420],
    ];
    for (const [fromU, toU, body, minsAgo] of msgs) {
      const sId = userByUsername.get(fromU);
      const rId = userByUsername.get(toU);
      if (sId && rId) {
        await pool.query(
          `INSERT INTO messages (sender_id, recipient_id, body, read_at, created_at)
           VALUES ($1, $2, $3, now(), now() - $4 * interval '1 minute')`,
          [sId, rId, body, minsAgo],
        );
      }
    }
  }

  // 4. Notes & Shared Notes (workspaces, note_nodes, note_shares)
  const tanvirWsId = seedUuid("ws:tanvir:sem4");
  await pool.query(
    `INSERT INTO workspaces (id, owner_id, name) VALUES ($1, $2, 'BUET · Semester 4') ON CONFLICT DO NOTHING`,
    [tanvirWsId, tanvirId],
  );
  const dn1 = seedUuid("note:dn1");
  const dn2 = seedUuid("note:dn2");
  const dn3 = seedUuid("note:dn3");
  const dn4 = seedUuid("note:dn4");
  const notesToSeed: [string, string, string | null, string, string, string][] = [
    [dn1, tanvirWsId, null, "folder", "CSE 205 · Data Structures", ""],
    [
      dn2,
      tanvirWsId,
      dn1,
      "note",
      "AVL Trees & Heapify",
      "1. Balance factor = height(left) - height(right) in {-1, 0, 1}.\n2. LL -> single right rotation; LR -> left then right.\n3. Build-heap runs in O(n) bottom-up.",
    ],
    [
      dn3,
      tanvirWsId,
      dn1,
      "note",
      "Midterm Formula Sheet",
      "Master Theorem: T(n) = aT(n/b) + f(n).\nCompare f(n) against n^(log_b a) for cases 1, 2, and 3.",
    ],
    [
      dn4,
      tanvirWsId,
      null,
      "note",
      "Lab Report 4 Checklist",
      "- Zip source files + PDF report\n- Name archive with Student ID\n- Upload on course portal before Sunday 11:59 pm",
    ],
  ];
  for (const [id, wsId, parentId, kind, name, body] of notesToSeed) {
    await pool.query(
      `INSERT INTO note_nodes (id, workspace_id, parent_id, kind, name, body)
       VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [id, wsId, parentId, kind, name, body],
    );
  }
  const nafisaId = userByUsername.get("nafisa.r");
  const rafiId = userByUsername.get("rafi_h");
  if (nafisaId) {
    await pool.query(`INSERT INTO note_shares (node_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [dn1, nafisaId]);
    const nafWs = seedUuid("ws:nafisa:cse");
    const swm1 = seedUuid("note:swm1");
    await pool.query(`INSERT INTO workspaces (id, owner_id, name) VALUES ($1, $2, 'CSE Notes') ON CONFLICT DO NOTHING`, [nafWs, nafisaId]);
    await pool.query(
      `INSERT INTO note_nodes (id, workspace_id, parent_id, kind, name, body)
       VALUES ($1, $2, NULL, 'note', 'CSE 205 · Graph Algorithms Summary', $3) ON CONFLICT DO NOTHING`,
      [
        swm1,
        nafWs,
        "BFS: shortest path in unweighted graphs, O(V + E).\nDijkstra: non-negative edge weights, O((V + E) log V) with min-heap.\nTopological sort: Kahn's algorithm or DFS finish times on DAGs.",
      ],
    );
    await pool.query(`INSERT INTO note_shares (node_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [swm1, tanvirId]);
  }
  if (rafiId) {
    await pool.query(`INSERT INTO note_shares (node_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [dn4, rafiId]);
    const rafiWs = seedUuid("ws:rafi:eee");
    const swm2 = seedUuid("note:swm2");
    await pool.query(`INSERT INTO workspaces (id, owner_id, name) VALUES ($1, $2, 'EEE Notes') ON CONFLICT DO NOTHING`, [rafiWs, rafiId]);
    await pool.query(
      `INSERT INTO note_nodes (id, workspace_id, parent_id, kind, name, body)
       VALUES ($1, $2, NULL, 'note', 'EEE 201 · Op-Amp Golden Rules', $3) ON CONFLICT DO NOTHING`,
      [
        swm2,
        rafiWs,
        "Ideal op-amp assumptions with negative feedback:\n1. Zero input current (I+ = I- = 0).\n2. Virtual short (V+ = V-).\nInverting gain: -Rf / Rin; Non-inverting gain: 1 + Rf / R1.",
      ],
    );
    await pool.query(`INSERT INTO note_shares (node_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [swm2, tanvirId]);
  }

  // 5. Feed Posts, Images, Comments, Reactions
  const [{ postCount }] = (await pool.query<{ postCount: number }>("SELECT count(*)::int AS \"postCount\" FROM posts")).rows;
  if (postCount === 0) {
    const campusDir = join(process.cwd(), "public", "campus");
    const campusPhotos = existsSync(campusDir)
      ? readdirSync(campusDir).filter((f) => f.endsWith(".webp")).sort()
      : [];

    const TEXTS = [
      "Golden hour at the central field never gets old. Best place on campus to clear your head after classes.",
      "Exam week mood: 4 cups of cha deep, 12 slides left to revise, and somehow still hopeful about tomorrow.",
      "The khichuri and beef tehari stall near Bakshibazar after an evening lab is genuinely 10/10.",
      "Found the quietest corner on the 3rd floor of the library today. Might actually survive finals here.",
      "Hot take: TSC malai cha and fuska right outside the gate beats every expensive cafe in town.",
      "Leaving the exam hall feeling relieved even before checking any answers — that post-exam breeze hits different.",
      "Sunset from the rooftop courtyard today looked straight out of a painting. Love this campus.",
      "Anyone else emotionally attached to the canteen samosa + singara combo during morning classes?",
      "Midterms are testing my memory, my patience, and my sleep schedule all in the same week.",
      "Evening walk past Curzon Hall and the banyan tree area is always the best part of the day.",
    ];
    const AUTHORS = ["rafi_h", "sadia.islam", "nafisa.r", "mahin_c", "arif.h", "maliha.c"];
    for (let i = 0; i < 36; i++) {
      const withPhotos = i % 4 === 3 && campusPhotos.length > 0;
      const k = Math.floor(i / 4);
      const first = campusPhotos[k % Math.max(1, campusPhotos.length)];
      const text = withPhotos
        ? `A good afternoon at ${first.replace(".webp", "").toUpperCase()}. Love this view.`
        : `${TEXTS[i % TEXTS.length]}${i >= TEXTS.length ? ` (#${Math.floor(i / TEXTS.length) + 1})` : ""}`;
      const [post] = (
        await pool.query<{ id: string }>(
          `INSERT INTO posts (author_id, body, created_at)
           SELECT id, $2, now() - $3 * interval '95 minutes' FROM users WHERE username=$1 RETURNING id`,
          [AUTHORS[i % AUTHORS.length], text, 36 - i],
        )
      ).rows;
      if (!post || !withPhotos) continue;
      const files = [
        first,
        ...(k % 2 ? [campusPhotos[(k + 1) % campusPhotos.length]] : []),
        ...(k % 4 === 3 ? [campusPhotos[(k + 2) % campusPhotos.length]] : []),
      ];
      for (const [pos, file] of files.entries()) {
        const img = await prepareImage(readFileSync(join(campusDir, file)));
        await pool.query(
          "INSERT INTO post_images (post_id, position, data, width, height) VALUES ($1,$2,$3,$4,$5)",
          [post.id, pos, img.data, img.width, img.height],
        );
      }
    }

    // Highlighted top posts matching the demo feed
    const df1 = seedUuid("feed:df1");
    const df2 = seedUuid("feed:df2");
    const df3 = seedUuid("feed:df3");
    await pool.query(
      `INSERT INTO posts (id, author_id, body, created_at) VALUES
       ($1, $4, 'Unpopular opinion or pure truth? The evening khichuri & beef tehari near Bakshibazar and TSC malai cha after a long lab day easily beats every fancy cafe in Dhaka. Drop your go-to campus food spot below!', now() - interval '18 hours'),
       ($2, $5, 'Midterm week has me staring at the syllabus at 2 am wondering how 6 chapters got compressed into 3 days. Deep breath — we survived the last semester and we''ll survive this one too. Good luck everyone!', now() - interval '3 hours'),
       ($3, $6, 'Golden hour hits completely differently at the BUET central field and auditorium walkway. Took a quick break here between classes and honestly felt my whole week reset.', now() - interval '35 minutes')
       ON CONFLICT DO NOTHING`,
      [df3, df2, df1, ownerOf("Sadia Islam"), ownerOf("Rafi Hasan"), ownerOf("Nafisa Rahman")],
    );
    const buetWebp = join(campusDir, "buet.webp");
    if (existsSync(buetWebp)) {
      const img = await prepareImage(readFileSync(buetWebp));
      await pool.query(
        "INSERT INTO post_images (post_id, position, data, width, height) VALUES ($1, 0, $2, $3, $4)",
        [df1, img.data, img.width, img.height],
      );
    }
    const comments: [string, string, string, number][] = [
      [df1, "rafi_h", "That breeze near the central field at 5 pm is undefeated!", 20],
      [df1, "sadia.islam", "Best campus spot to unwind after a 3-hour lab.", 10],
      [df2, "mahin_c", "Felt this in my soul. One chapter at a time, we got this!", 120],
      [df3, "nafisa.r", "Bakshibazar bhuna khichuri + TSC cha is literally peak student comfort food.", 720],
    ];
    for (const [postId, u, body, mins] of comments) {
      const uid = userByUsername.get(u);
      if (uid) {
        await pool.query(
          `INSERT INTO post_comments (post_id, author_id, body, created_at)
           VALUES ($1, $2, $3, now() - $4 * interval '1 minute')`,
          [postId, uid, body, mins],
        );
      }
    }
    for (const [postId, u, kind] of [
      [df1, "rafi_h", "like"],
      [df1, "sadia.islam", "love"],
      [df2, "nafisa.r", "like"],
      [df3, "mahin_c", "like"],
    ] as [string, string, string][]) {
      const uid = userByUsername.get(u);
      if (uid) {
        await pool.query(
          `INSERT INTO post_reactions (post_id, user_id, kind) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
          [postId, uid, kind],
        );
      }
    }
  }

  // 6. Spaces & Space Members
  await pool.query(`
    ALTER TABLE spaces DROP CONSTRAINT IF EXISTS spaces_kind_check;
    ALTER TABLE spaces ADD CONSTRAINT spaces_kind_check CHECK (kind IN ('club','group','community','official'));
  `);
  const spaceIdMap = new Map<string, string>();
  const spaceOwners: Record<string, string> = {
    "ds-off-1": "universe_official",
    "ds-off-2": "universe_official",
    "ds-off-club-1": "rafi_h",
    "ds-off-3": "sadia.islam",
    "ds-off-4": "arif.h",
    "ds-stu-1": "nafisa.r",
    "ds-stu-2": DEMO_LOGIN.identifier,
    "ds-stu-3": "arif.h",
    "ds-stu-4": "sadia.islam",
    "ds-stu-5": "farhan_k",
  };

  for (const s of INITIAL_DEMO_SPACES) {
    const id = seedUuid(`space:${s.id}`);
    spaceIdMap.set(s.id, id);
    const ownerUsername = spaceOwners[s.id] ?? DEMO_LOGIN.identifier;
    const ownerUid = userByUsername.get(ownerUsername.toLowerCase()) ?? officialId;
    const activeSeeded = s.status === "active" ? 2 : 1;
    const baseMembers = Math.max(0, s.members - activeSeeded);

    await pool.query(
      `INSERT INTO spaces (id, name, description, kind, scope, university, official, authority, avatar, base_members, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (lower(name)) DO UPDATE SET
         description = EXCLUDED.description,
         kind = EXCLUDED.kind,
         official = EXCLUDED.official,
         authority = EXCLUDED.authority,
         avatar = EXCLUDED.avatar,
         base_members = GREATEST(spaces.base_members, EXCLUDED.base_members)
       RETURNING id`,
      [
        id,
        s.name,
        s.description,
        s.kind,
        s.scope,
        s.university,
        Boolean(s.official),
        s.authority ?? null,
        s.avatar ?? null,
        baseMembers,
        ownerUid,
      ],
    );
    const [existingSp] = (await pool.query<{ id: string }>("SELECT id FROM spaces WHERE lower(name)=lower($1)", [s.name])).rows;
    const realId = existingSp?.id ?? id;
    spaceIdMap.set(s.id, realId);

    await pool.query(
      `INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1, $2, 'admin', 'active') ON CONFLICT DO NOTHING`,
      [realId, ownerUid],
    );
    if (s.status && s.role && ownerUid !== tanvirId) {
      await pool.query(
        `INSERT INTO space_members (space_id, user_id, role, status) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [realId, tanvirId, s.role, s.status],
      );
    }
  }

  // 7. All Feature Items (`items` table)
  const upsertItem = async (
    key: string,
    kind: string,
    ownerId: string,
    university: string,
    data: Record<string, unknown>,
    hoursAgo = 1,
  ) => {
    const id = seedUuid(`${kind}:${key}`);
    await pool.query(
      `INSERT INTO items (id, kind, owner_id, university, data, created_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, now() - $6 * interval '1 hour')
       ON CONFLICT (id) DO NOTHING`,
      [id, kind, ownerId, university, JSON.stringify(data), hoursAgo],
    );
  };

  for (const [idx, g] of commuteGroupsAll.entries()) {
    await upsertItem(g.id, "commute-groups", ownerOf(g.members[0]), g.university, g, idx + 1);
  }
  for (const [idx, r] of ridesAll.entries()) {
    await upsertItem(r.id, "rides", ownerOf(r.by), r.university, r, idx + 1);
  }
  for (const [idx, l] of listingsAll.entries()) {
    await upsertItem(l.id, "listings", ownerOf(l.by), l.near, l, idx + 1);
  }
  for (const [idx, w] of wantedAll.entries()) {
    await upsertItem(w.id, "wanted", ownerOf(w.by), w.university, w, idx + 1);
  }
  for (const p of productsAll) {
    await upsertItem(p.id, "marketplace", ownerOf(p.by), p.university, p, p.posted);
  }
  for (const [idx, lf] of lostFoundAll.entries()) {
    await upsertItem(lf.id, "lost-found", ownerOf(lf.by), lf.university, lf, idx + 2);
  }
  for (const [idx, j] of INITIAL_JOBS.entries()) {
    await upsertItem(j.id, "jobs", officialId, "All", j, idx * 6 + 2);
  }
  for (const [idx, d] of INITIAL_DEADLINES.entries()) {
    await upsertItem(d.id, "deadlines", officialId, "BUET", d, idx + 1);
  }
  for (const [idx, sp] of INITIAL_SPACE_POSTS.entries()) {
    const resolvedSpaceId = sp.spaceId ? (spaceIdMap.get(sp.spaceId) ?? sp.spaceId) : undefined;
    const postOwner = sp.official ? officialId : ownerOf(sp.from);
    await upsertItem(
      sp.id,
      "spaces",
      postOwner,
      sp.university ?? "All",
      { ...sp, spaceId: resolvedSpaceId },
      idx * 4 + 1,
    );
  }

  // 8. Admin Governance Tables (id_verifications, moderation_items, audit_logs)
  for (const v of INITIAL_VERIFICATIONS) {
    await pool.query(
      `INSERT INTO id_verifications (id, name, username, university, department, year, student_id_no, submitted_at, note, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [v.id, v.name, v.username, v.university, v.department, v.year, v.studentIdNo, v.submittedAt, v.note, v.status],
    );
  }
  for (const m of INITIAL_MODERATION) {
    await pool.query(
      `INSERT INTO moderation_items (id, module, title, author, university, reason, flagged, status, created_label)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [m.id, m.module, m.title, m.author, m.university, m.reason, m.flagged, m.status, m.createdAt],
    );
  }
  for (const a of INITIAL_AUDIT) {
    await pool.query(
      `INSERT INTO audit_logs (id, actor, action, target, time_label)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO NOTHING`,
      [a.id, a.actor, a.action, a.target, a.time],
    );
  }
}
