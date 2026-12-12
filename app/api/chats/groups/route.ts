import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { body, fail, me, route, str } from "@/lib/server/http";
import { emitUserUpdate } from "@/lib/server/realtime";

/** Lists the signed-in student's accepted chat groups and pending group invitations */
export const GET = route(async (req: NextRequest) => {
  const { id } = await me(req);
  const groups = await q(
    `SELECT g.id, g.name, g.created_at AS "createdAt",
            o.username AS "ownerUsername", o.name AS "ownerName",
            (SELECT count(*)::int FROM chat_group_members cm WHERE cm.group_id=g.id AND cm.status='accepted') AS "memberCount",
            l.body AS "lastBody", l.created_at AS "lastAt", l.sender_name AS "lastSender",
            (SELECT json_agg(json_build_object('username', mu.username, 'name', mu.name) ORDER BY cm.created_at)
             FROM chat_group_members cm JOIN users mu ON mu.id=cm.user_id
             WHERE cm.group_id=g.id AND cm.status='accepted') AS members
     FROM chat_groups g
     JOIN chat_group_members mine ON mine.group_id=g.id AND mine.user_id=$1 AND mine.status='accepted'
     JOIN users o ON o.id=g.owner_id
     LEFT JOIN LATERAL (
       SELECT m.body, m.created_at, su.name AS sender_name
       FROM chat_group_messages m JOIN users su ON su.id=m.sender_id
       WHERE m.group_id=g.id ORDER BY m.id DESC LIMIT 1
     ) l ON true
     ORDER BY COALESCE(l.created_at, g.created_at) DESC`,
    [id],
  );
  const invites = await q(
    `SELECT g.id AS "groupId", g.name AS "groupName",
            inv.username AS "invitedByUsername", inv.name AS "invitedByName",
            cm.created_at AS "createdAt"
     FROM chat_group_members cm
     JOIN chat_groups g ON g.id=cm.group_id
     LEFT JOIN users inv ON inv.id=cm.invited_by
     WHERE cm.user_id=$1 AND cm.status='pending'
     ORDER BY cm.created_at DESC`,
    [id],
  );
  return { groups, invites };
});

/** Creates a chat group and sends invite notifications to the selected members */
export const POST = route(async (req: NextRequest) => {
  const u = await me(req);
  const b = await body(req);
  const name = str(b.name, "group name", 60);
  const rawMembers = Array.isArray(b.members) ? b.members : [];
  const usernames = [...new Set(rawMembers.map((x) => String(x).trim().toLowerCase()).filter((x) => x && x !== u.username.toLowerCase()))].slice(0, 25);

  const [group] = await q<{ id: string; name: string }>(
    "INSERT INTO chat_groups (name, owner_id) VALUES ($1, $2) RETURNING id, name",
    [name, u.id],
  );
  await q(
    "INSERT INTO chat_group_members (group_id, user_id, status, invited_by) VALUES ($1, $2, 'accepted', $2)",
    [group.id, u.id],
  );

  if (usernames.length > 0) {
    const invited = await q<{ id: string; username: string }>(
      "SELECT id, username FROM users WHERE lower(username) = ANY($1) AND suspended_at IS NULL",
      [usernames],
    );
    for (const member of invited) {
      await q(
        `INSERT INTO chat_group_members (group_id, user_id, status, invited_by)
         VALUES ($1, $2, 'pending', $3) ON CONFLICT (group_id, user_id) DO NOTHING`,
        [group.id, member.id, u.id],
      );
      await q(
        `INSERT INTO notifications (user_id, kind, actor_username, title, href)
         VALUES ($1, 'group_invite', $2, $3, $4)`,
        [
          member.id,
          u.username,
          `${u.name} invited you to join "${group.name}"`,
          `/chat?invite=${group.id}`,
        ],
      );
      emitUserUpdate(member.id);
    }
  } else {
    // Allow creating a group even if members will be invited later; just verify non-empty name
    void fail;
  }

  emitUserUpdate(u.id);
  return group;
});
