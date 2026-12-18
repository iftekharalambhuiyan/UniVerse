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

/** Platform-wide Admin metrics, queues, spaces, users, and audit logs from PostgreSQL */
export const GET = route(async (req: NextRequest) => {
  const actor = await admin(req);
  const [verifications, moderation, audit, spaces, users, itemCounts, [counts], [userStats]] = await Promise.all([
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

