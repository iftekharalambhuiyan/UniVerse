import type { NextRequest } from "next/server";
import { q, tx } from "@/lib/server/db";
import { admin, adminUsernames, body, fail, isAdminUsername, route, str } from "@/lib/server/http";
import { INITIAL_AUDIT } from "@/lib/data/platform-data";

type TxRun = <R = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<R[]>;

async function addAudit(run: TxRun, actor: string, action: string, target: string) {
  const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await run(
    `INSERT INTO audit_logs (id, actor, action, target, time_label) VALUES ($1, $2, $3, $4, 'Just now')`,
    [id, actor, action, target],
  );
}

function isStaffAccount(u: { department?: string | null; year?: string | null; university?: string | null }) {
  const dept = (u.department ?? "").trim().toLowerCase();
  const year = (u.year ?? "").trim().toLowerCase();
  const uni = (u.university ?? "").trim().toLowerCase();
  return dept === "administration" || year === "staff" || uni === "universe" || uni === "staff";
}

const DAY = "(now() AT TIME ZONE 'Asia/Dhaka')::date";
// Every timestamped thing a student does; usage is estimated from these (there is no page-view tracking)
const EVENTS = `
  SELECT author_id AS uid, created_at AS t FROM posts
  UNION ALL SELECT author_id, created_at FROM post_comments
  UNION ALL SELECT sender_id, created_at FROM messages
  UNION ALL SELECT sender_id, created_at FROM chat_group_messages
  UNION ALL SELECT owner_id, created_at FROM items
  UNION ALL SELECT user_id, created_at FROM responses
  UNION ALL SELECT w.owner_id, n.updated_at FROM note_nodes n JOIN workspaces w ON w.id = n.workspace_id
  UNION ALL SELECT user_id, created_at FROM tool_opens`;
const RECENT = `recent AS (SELECT uid, t FROM (${EVENTS}) ev WHERE t > now() - interval '30 days')`;

/** Charts for the admin Overview and the Insights tabs, all from PostgreSQL in Dhaka time */
async function insights() {
  const [registrations, heat, [sessions], daily, items, tools, toolDays] = await Promise.all([
    q<{ day: string; n: number }>(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day, count(u.id)::int AS n
       FROM generate_series(${DAY} - 29, ${DAY}, interval '1 day') d
       LEFT JOIN users u ON (u.created_at AT TIME ZONE 'Asia/Dhaka')::date = d AND u.username <> 'universe_official'
       GROUP BY d ORDER BY d`,
    ),
    // weekday (0 = Sunday) × hour; the hour and weekday totals are sums of this
    q<{ d: number; h: number; n: number }>(
      `WITH ${RECENT}
       SELECT extract(dow FROM t AT TIME ZONE 'Asia/Dhaka')::int AS d, extract(hour FROM t AT TIME ZONE 'Asia/Dhaka')::int AS h, count(*)::int AS n
       FROM recent GROUP BY d, h`,
    ),
    // a session is a run of actions with no gap over 30 minutes; each counts at least 2 minutes
    q<{ sessions: number; users: number; avgMin: number; medianMin: number }>(
      `WITH ${RECENT},
       s AS (SELECT uid, t, CASE WHEN t - lag(t) OVER (PARTITION BY uid ORDER BY t) <= interval '30 minutes' THEN 0 ELSE 1 END AS start FROM recent),
       g AS (SELECT uid, t, sum(start) OVER (PARTITION BY uid ORDER BY t) AS sid FROM s),
       x AS (SELECT uid, extract(epoch FROM max(t) - min(t)) / 60 + 2 AS m FROM g GROUP BY uid, sid)
       SELECT count(*)::int AS sessions, count(DISTINCT uid)::int AS users,
              coalesce(round(avg(m)::numeric, 1), 0)::float AS "avgMin",
              coalesce(round((percentile_cont(0.5) WITHIN GROUP (ORDER BY m))::numeric, 1), 0)::float AS "medianMin"
       FROM x`,
    ),
    q<{ day: string; n: number }>(
      `WITH ${RECENT}
       SELECT to_char(d, 'YYYY-MM-DD') AS day, count(DISTINCT r.uid)::int AS n
       FROM generate_series(${DAY} - 13, ${DAY}, interval '1 day') d
       LEFT JOIN recent r ON (r.t AT TIME ZONE 'Asia/Dhaka')::date = d
       GROUP BY d ORDER BY d`,
    ),
    // shortcut: ships the listings for the Insights tabs to tally in the browser; move the tallies into SQL past ~5k listings
    q(
      `SELECT i.id, i.kind, i.university, i.created_at AS "createdAt", i.data, u.username AS owner, u.name AS "ownerName"
       FROM items i JOIN users u ON u.id = i.owner_id
       WHERE i.kind IN ('marketplace','listings','wanted','lost-found','rides','commute-groups','jobs')
       ORDER BY i.created_at DESC LIMIT 5000`,
    ),
    q<{ tool: string; n: number; users: number }>(
      `SELECT tool, count(*)::int AS n, count(DISTINCT user_id)::int AS users FROM tool_opens GROUP BY tool ORDER BY n DESC`,
    ),
    q<{ day: string; n: number }>(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day, count(o.id)::int AS n
       FROM generate_series(${DAY} - 13, ${DAY}, interval '1 day') d
       LEFT JOIN tool_opens o ON (o.created_at AT TIME ZONE 'Asia/Dhaka')::date = d
       GROUP BY d ORDER BY d`,
    ),
  ]);
  return { registrations, heat, sessions, daily, items, tools, toolDays };
}

/** Platform-wide Admin metrics, queues, spaces, users, and audit logs from PostgreSQL */
export const GET = route(async (req: NextRequest) => {
  const actor = await admin(req);
  const [verifications, moderation, audit, spaces, users, itemCounts, [counts], [userStats], analytics, reports, postReports] = await Promise.all([
    q(
      `SELECT id, name, username, university, department, year,
              student_id_no AS "studentIdNo", submitted_at AS "submittedAt", note, status
       FROM id_verifications ORDER BY (status='pending') DESC, created_at ASC`,
    ),
    q(
      `SELECT id, module, title, author, university, reason, flagged, status, created_label AS "createdAt"
       FROM moderation_items ORDER BY (flagged AND status='active') DESC, created_at DESC`,
    ),
    q(
      `SELECT id, actor, action, target, time_label AS time, created_at AS "createdAt"
       FROM audit_logs ORDER BY created_at DESC LIMIT 50`,
    ),
    q(
      `SELECT s.id, s.name, s.description, s.kind, s.scope, s.university, s.official, s.authority, s.avatar,
              (s.base_members + (SELECT count(*)::int FROM space_members m WHERE m.space_id=s.id AND m.status='active'))::int AS members,
              NULL::text AS role, NULL::text AS status, NULL::int AS pending
       FROM spaces s ORDER BY s.official DESC, members DESC, s.name`,
    ),
    q(
      `SELECT username, name, university, department, year,
              (verified_at IS NOT NULL) AS verified,
              profile->>'avatarV' AS "avatarV",
              profile->>'gender' AS gender,
              profile->'skills' AS skills,
              profile->'interests' AS interests,
              profile->>'hometown' AS hometown,
              COALESCE((profile->>'supporterBadge')::boolean, false) AS "supporterBadge",
              (suspended_at IS NOT NULL) AS suspended
       FROM users
       WHERE username <> 'universe_official'
       ORDER BY name LIMIT 5000`,
    ),
    q<{ kind: string; n: number }>(`SELECT kind, count(*)::int AS n FROM items GROUP BY kind`),
    q<{ posts: number; connections: number; messages: number; workspaces: number }>(
      `SELECT
         (SELECT count(*)::int FROM posts) AS posts,
         (SELECT count(*)::int FROM connections WHERE status='accepted') AS connections,
         (SELECT count(*)::int FROM messages) AS messages,
         (SELECT count(*)::int FROM workspaces) AS workspaces`,
    ),
    q<{
      totalAccounts: number;
      activeAccounts: number;
      suspendedAccounts: number;
      staffAccounts: number;
      studentAccounts: number;
      verifiedStudents: number;
    }>(
      `SELECT
         count(*)::int AS "totalAccounts",
         count(*) FILTER (WHERE suspended_at IS NULL)::int AS "activeAccounts",
         count(*) FILTER (WHERE suspended_at IS NOT NULL)::int AS "suspendedAccounts",
         count(*) FILTER (WHERE lower(trim(department))='administration' OR lower(trim(year))='staff' OR lower(trim(university)) IN ('universe','staff'))::int AS "staffAccounts",
         count(*) FILTER (WHERE NOT (lower(trim(department))='administration' OR lower(trim(year))='staff' OR lower(trim(university)) IN ('universe','staff')))::int AS "studentAccounts",
         count(*) FILTER (WHERE verified_at IS NOT NULL AND suspended_at IS NULL AND NOT (lower(trim(department))='administration' OR lower(trim(year))='staff' OR lower(trim(university)) IN ('universe','staff')))::int AS "verifiedStudents"
       FROM users
       WHERE username <> 'universe_official'`,
    ),
    insights(),
    // one row per reported post, newest report first, with every report on it
    q(
      `SELECT i.id, i.kind, i.university, i.data, i.created_at AS "createdAt", o.username AS owner, o.name AS "ownerName",
              max(r.created_at) AS "lastReportedAt",
              json_agg(json_build_object('reason', r.reason, 'details', r.details, 'by', u.username, 'byName', u.name, 'at', r.created_at) ORDER BY r.created_at DESC) AS reports
       FROM item_reports r JOIN items i ON i.id = r.item_id JOIN users o ON o.id = i.owner_id JOIN users u ON u.id = r.reporter_id
       GROUP BY i.id, o.username, o.name ORDER BY "lastReportedAt" DESC LIMIT 500`,
    ),
    // feed posts, in the same shape: the post text and first picture stand in for the listing data
    q(
      `SELECT p.id, 'feed' AS kind, o.university, p.created_at AS "createdAt", o.username AS owner, o.name AS "ownerName",
              json_build_object('body', p.body, 'imageId', (SELECT pi.id FROM post_images pi WHERE pi.post_id=p.id ORDER BY pi.position LIMIT 1)) AS data,
              max(r.created_at) AS "lastReportedAt",
              json_agg(json_build_object('reason', r.reason, 'details', r.details, 'by', u.username, 'byName', u.name, 'at', r.created_at) ORDER BY r.created_at DESC) AS reports
       FROM post_reports r JOIN posts p ON p.id = r.post_id JOIN users o ON o.id = p.author_id JOIN users u ON u.id = r.reporter_id
       GROUP BY p.id, o.username, o.name, o.university ORDER BY "lastReportedAt" DESC LIMIT 500`,
    ),
  ]);

  const byKind = Object.fromEntries(itemCounts.map((r) => [r.kind, r.n]));
  const usersWithRole = (users as { username: string; department?: string | null; year?: string | null; university?: string | null; [k: string]: unknown }[]).map((u) => ({
    ...u,
    isAdmin: isAdminUsername(u.username),
    isStaff: isStaffAccount(u),
  }));
  return {
    currentAdmin: { username: actor.username, name: actor.name },
    verifications,
    moderation,
    audit,
    spaces,
    users: usersWithRole,
    byKind,
    counts,
    userStats,
    analytics,
    reports: [...reports, ...postReports].sort((a, b) => +new Date(String(b.lastReportedAt)) - +new Date(String(a.lastReportedAt))),
  };
});

/** Admin governance & moderation actions persisted atomically in PostgreSQL */
export const POST = route(async (req: NextRequest) => {
  const actor = await admin(req);
  const b = await body(req);
  const action = str(b.action, "action", 40);
  const actorLabel = actor.name || actor.username;

  if (action === "verify") {
    const id = str(b.id, "id", 80);
    const decision = b.decision === "approved" || b.decision === "rejected" ? b.decision : fail(400, "Invalid decision.");
    return tx(async (run) => {
      const [row] = await run<{ name: string; username: string; university: string }>(
        `UPDATE id_verifications SET status=$2 WHERE id=$1 RETURNING name, username, university`,
        [id, decision],
      );
      if (!row) fail(404, "Verification request not found.");
      if (decision === "approved") {
        await run(`UPDATE users SET verified_at = COALESCE(verified_at, now()) WHERE username=$1`, [row.username]);
      }
      await addAudit(
        run,
        actorLabel,
        decision === "approved" ? "Approved ID verification" : "Rejected ID verification",
        `${row.name} (${row.university})`,
      );
      return { ok: true };
    });
  }

  if (action === "moderate") {
    const id = str(b.id, "id", 80);
    const decision = b.decision === "approved" || b.decision === "removed" ? b.decision : fail(400, "Invalid decision.");
    return tx(async (run) => {
      const [row] = await run<{ module: string; title: string }>(
        `UPDATE moderation_items SET status=$2, flagged=false WHERE id=$1 RETURNING module, title`,
        [id, decision],
      );
      if (!row) fail(404, "Moderation item not found.");
      await addAudit(
        run,
        actorLabel,
        decision === "approved" ? "Approved flagged item" : "Removed flagged item",
        `${row.module}: ${row.title}`,
      );
      return { ok: true };
    });
  }

  if (action === "toggle_space_official") {
    const id = str(b.id, "id", 80);
    return tx(async (run) => {
      const [row] = await run<{ name: string; official: boolean }>(
        `UPDATE spaces
         SET official = NOT official,
             authority = CASE WHEN NOT official THEN COALESCE(authority, 'Club') ELSE NULL END
         WHERE id=$1::uuid RETURNING name, official`,
        [id],
      );
      if (!row) fail(404, "Space not found.");
      await addAudit(run, actorLabel, row.official ? "Marked space as Official" : "Moved space to Regular", row.name);
      return { ok: true };
    });
  }

  if (action === "delete_space") {
    const id = str(b.id, "id", 80);
    return tx(async (run) => {
      const [row] = await run<{ name: string }>(`DELETE FROM spaces WHERE id=$1::uuid RETURNING name`, [id]);
      if (!row) fail(404, "Space not found.");
      await addAudit(run, actorLabel, "Deleted space", row.name);
      return { ok: true };
    });
  }

  if (action === "delete_job") {
    const id = str(b.id, "id", 80);
    return tx(async (run) => {
      const [row] = await run<{ title: string; company: string }>(
        `DELETE FROM items WHERE id=$1::uuid AND kind='jobs' RETURNING data->>'title' AS title, data->>'company' AS company`,
        [id],
      );
      if (!row) fail(404, "Job post not found.");
      await addAudit(run, actorLabel, "Removed job post", `${row.title} (${row.company})`);
      return { ok: true };
    });
  }

  if (action === "delete_reported_item" || action === "dismiss_reports") {
    const id = str(b.id, "id", 80);
    const feed = b.kind === "feed";
    return tx(async (run) => {
      const [row] = await run<{ kind: string; title: string }>(
        feed
          ? `SELECT 'feed' AS kind, left(p.body, 60) AS title FROM posts p WHERE p.id=$1::uuid AND EXISTS (SELECT 1 FROM post_reports r WHERE r.post_id=p.id)`
          : `SELECT i.kind, coalesce(i.data->>'title', i.data->>'item') AS title FROM items i WHERE i.id=$1::uuid AND EXISTS (SELECT 1 FROM item_reports r WHERE r.item_id=i.id)`,
        [id],
      );
      if (!row) fail(404, "Reported post not found.");
      const label = `${row.kind}: ${row.title || "Untitled"}`;
      if (action === "delete_reported_item") {
        await run(feed ? `DELETE FROM posts WHERE id=$1::uuid` : `DELETE FROM items WHERE id=$1::uuid`, [id]);
        await addAudit(run, actorLabel, "Took down reported post", label);
      } else {
        await run(feed ? `DELETE FROM post_reports WHERE post_id=$1::uuid` : `DELETE FROM item_reports WHERE item_id=$1::uuid`, [id]);
        await addAudit(run, actorLabel, "Dismissed reports", label);
      }
      return { ok: true };
    });
  }

  if (action === "toggle_suspend") {
    const username = str(b.username, "username", 80);
    if (username.toLowerCase() === actor.username.toLowerCase()) {
      fail(400, "You cannot suspend your own administrator account.");
    }
    if (isAdminUsername(username)) {
      fail(400, "Administrator accounts cannot be suspended.");
    }
    return tx(async (run) => {
      // Serialize concurrent suspension requests so the last-admin invariant cannot race
      await run(`SELECT pg_advisory_xact_lock(hashtext('admin:suspend'))`);
      const [target] = await run<{ id: string; name: string; suspended: boolean }>(
        `SELECT id, name, (suspended_at IS NOT NULL) AS suspended FROM users WHERE lower(username)=lower($1) FOR UPDATE`,
        [username],
      );
      if (!target) fail(404, "User not found.");
      if (!target.suspended && isAdminUsername(username)) {
        const admins = adminUsernames();
        const [activeAdmins] = await run<{ n: number }>(
          `SELECT count(*)::int AS n FROM users WHERE lower(username) = ANY($1) AND suspended_at IS NULL`,
          [admins],
        );
        if ((activeAdmins?.n ?? 0) <= 1) {
          fail(400, "Cannot suspend the last active administrator.");
        }
      }
      const [row] = await run<{ name: string; suspended: boolean }>(
        `UPDATE users
         SET suspended_at = CASE WHEN suspended_at IS NULL THEN now() ELSE NULL END
         WHERE id=$1
         RETURNING name, (suspended_at IS NOT NULL) AS suspended`,
        [target.id],
      );
      await addAudit(run, actorLabel, row.suspended ? "Suspended user" : "Reinstated user", `${row.name} (@${username})`);
      return { ok: true };
    });
  }

  if (action === "reset_audit") {
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DEMO_LOGIN !== "1") {
      fail(403, "Demo audit reset is disabled in production.");
    }
    return tx(async (run) => {
      await run(`DELETE FROM audit_logs`);
      for (const a of INITIAL_AUDIT) {
        await run(
          `INSERT INTO audit_logs (id, actor, action, target, time_label) VALUES ($1, $2, $3, $4, $5)`,
          [a.id, a.actor, a.action, a.target, a.time],
        );
      }
      return { ok: true };
    });
  }

  return fail(400, "Unknown admin action.");
});

