import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { admin, body, fail, isAdminUsername, route, str } from "@/lib/server/http";
import { INITIAL_AUDIT } from "@/lib/data/platform-data";

async function addAudit(actor: string, action: string, target: string) {
  const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await q(
    `INSERT INTO audit_logs (id, actor, action, target, time_label) VALUES ($1, $2, $3, $4, 'Just now')`,
    [id, actor, action, target],
  );
}

/** Platform-wide Admin metrics, queues, spaces, users, and audit logs from PostgreSQL */
export const GET = route(async (req: NextRequest) => {
  await admin(req);
  const [verifications, moderation, audit, spaces, users, itemCounts, [counts]] = await Promise.all([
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
      `SELECT id, actor, action, target, time_label AS time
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
  ]);

  const byKind = Object.fromEntries(itemCounts.map((r) => [r.kind, r.n]));
  const usersWithRole = (users as { username: string; [k: string]: unknown }[]).map((u) => ({
    ...u,
    isAdmin: isAdminUsername(u.username),
  }));
  return { verifications, moderation, audit, spaces, users: usersWithRole, byKind, counts };
});

/** Admin governance & moderation actions persisted in PostgreSQL */
export const POST = route(async (req: NextRequest) => {
  const actor = await admin(req);
  const b = await body(req);
  const action = str(b.action, "action", 40);

  if (action === "verify") {
    const id = str(b.id, "id", 80);
    const decision = b.decision === "approved" || b.decision === "rejected" ? b.decision : fail(400, "Invalid decision.");
    const [row] = await q<{ name: string; username: string; university: string }>(
      `UPDATE id_verifications SET status=$2 WHERE id=$1 RETURNING name, username, university`,
      [id, decision],
    );
    if (!row) fail(404, "Verification request not found.");
    if (decision === "approved") {
      await q(`UPDATE users SET verified_at = COALESCE(verified_at, now()) WHERE username=$1`, [row.username]);
    }
    await addAudit("Admin", decision === "approved" ? "Approved ID verification" : "Rejected ID verification", `${row.name} (${row.university})`);
    return { ok: true };
  }

  if (action === "moderate") {
    const id = str(b.id, "id", 80);
    const decision = b.decision === "approved" || b.decision === "removed" ? b.decision : fail(400, "Invalid decision.");
    const [row] = await q<{ module: string; title: string }>(
      `UPDATE moderation_items SET status=$2, flagged=false WHERE id=$1 RETURNING module, title`,
      [id, decision],
    );
    if (!row) fail(404, "Moderation item not found.");
    await addAudit("Admin", decision === "approved" ? "Approved flagged item" : "Removed flagged item", `${row.module}: ${row.title}`);
    return { ok: true };
  }

  if (action === "toggle_space_official") {
    const id = str(b.id, "id", 80);
    const [row] = await q<{ name: string; official: boolean }>(
      `UPDATE spaces
       SET official = NOT official,
           authority = CASE WHEN NOT official THEN COALESCE(authority, 'Club') ELSE NULL END
       WHERE id=$1::uuid RETURNING name, official`,
      [id],
    );
    if (!row) fail(404, "Space not found.");
    await addAudit("Admin", row.official ? "Marked space as Official" : "Moved space to Regular", row.name);
    return { ok: true };
  }

  if (action === "delete_space") {
    const id = str(b.id, "id", 80);
    const [row] = await q<{ name: string }>(`DELETE FROM spaces WHERE id=$1::uuid RETURNING name`, [id]);
    if (!row) fail(404, "Space not found.");
    await addAudit("Admin", "Deleted space", row.name);
    return { ok: true };
  }

  if (action === "toggle_suspend") {
    const username = str(b.username, "username", 80);
    if (isAdminUsername(username) || username.toLowerCase() === actor.username.toLowerCase()) {
      fail(400, "Admin accounts cannot be suspended.");
    }
    const [row] = await q<{ name: string; suspended: boolean }>(
      `UPDATE users
       SET suspended_at = CASE WHEN suspended_at IS NULL THEN now() ELSE NULL END
       WHERE username=$1
       RETURNING name, (suspended_at IS NOT NULL) AS suspended`,
      [username],
    );
    if (!row) fail(404, "User not found.");
    await addAudit("Admin", row.suspended ? "Suspended user" : "Reinstated user", `${row.name} (@${username})`);
    return { ok: true };
  }

  if (action === "reset_audit") {
    await q(`DELETE FROM audit_logs`);
    for (const a of INITIAL_AUDIT) {
      await q(
        `INSERT INTO audit_logs (id, actor, action, target, time_label) VALUES ($1, $2, $3, $4, $5)`,
        [a.id, a.actor, a.action, a.target, a.time],
      );
    }
    return { ok: true };
  }

  return fail(400, "Unknown admin action.");
});

