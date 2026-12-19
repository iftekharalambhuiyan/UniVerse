import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";
import { connected, ITEM } from "@/lib/server/notes";

type BootstrapRow = {
  payload: {
    noteCount: number;
    items: {
      kind: string;
      id: string;
      data: Record<string, unknown>;
      university: string;
      createdAt: string;
      owner: string;
      ownerName: string;
      mine: boolean;
      responded: string[];
    }[];
    spaces: unknown[];
    peers: unknown[];
    connections: { rel: string; username: string; name: string; university: string; department: string; year: string; avatarV: string | null }[];
    notifications: unknown[];
    chats: unknown[];
    routine: unknown[];
    feed: { seq: string }[];
    workspaces: unknown[];
    sharedWith: unknown[];
    sharedBy: unknown[];
  };
};

/** Single-SQL-query bootstrap returning all signed-in campus data in one DB round-trip */
export const GET = route(async (req: NextRequest) => {
  const u = await me(req);

  const [{ payload }] = await q<BootstrapRow>(
    `SELECT json_build_object(
       'noteCount', (
         SELECT count(*)::int FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
         WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')
       ),
       'items', COALESCE((
         SELECT json_agg(t ORDER BY t."createdAt" DESC) FROM (
           SELECT i.kind, i.id, i.data, i.university, i.created_at AS "createdAt",
                  o.username AS owner, o.name AS "ownerName", i.owner_id = $1 AS mine,
                  COALESCE(r.types, '{}') AS responded
           FROM items i
           JOIN users o ON o.id=i.owner_id
           LEFT JOIN (
             SELECT item_id, array_agg(type) AS types FROM responses WHERE user_id=$1 GROUP BY item_id
           ) r ON r.item_id=i.id
           ORDER BY i.created_at DESC LIMIT 500
         ) t
       ), '[]'::json),
       'spaces', COALESCE((
         SELECT json_agg(t ORDER BY t.members DESC, t.name) FROM (
           SELECT s.id, s.name, s.description, s.kind, s.scope, s.university, s.official, s.authority, s.avatar, m.role, m.status,
             (s.base_members + (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='active'))::int AS members,
             CASE WHEN m.status='active' AND m.role IN ('admin','moderator')
               THEN (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='pending') END AS pending
           FROM spaces s LEFT JOIN space_members m ON m.space_id=s.id AND m.user_id=$1
           WHERE (s.scope='cross' OR s.university=$2)
           ORDER BY members DESC, s.name LIMIT 100
         ) t
       ), '[]'::json),
       'peers', COALESCE((
         SELECT json_agg(t ORDER BY t.name) FROM (
           SELECT username, name, university, department, year,
                  profile->>'avatarV' AS "avatarV",
                  COALESCE(profile->'skills', '[]'::jsonb) AS skills,
                  COALESCE(profile->>'bio', '') AS bio,
                  profile->'lookingFor' AS "lookingFor",
                  COALESCE((profile->>'supporterBadge')::boolean, false) AS "supporterBadge"
           FROM users
           WHERE verified_at IS NOT NULL AND suspended_at IS NULL AND id<>$1
             AND username <> 'universe_official'
           ORDER BY name
         ) t
       ), '[]'::json),
       'notifications', COALESCE((
         SELECT json_agg(t ORDER BY t."createdAt" DESC) FROM (
           SELECT id, kind, actor_username AS "actorUsername", title, href, read_at AS "readAt", created_at AS "createdAt"
           FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 25
         ) t
       ), '[]'::json),
       'connections', COALESCE((
         SELECT json_agg(t ORDER BY t.created_at DESC) FROM (
           SELECT CASE WHEN c.status='accepted' THEN 'connections' WHEN c.addressee_id=$1 THEN 'incoming' ELSE 'sent' END AS rel,
                  p.username, p.name, p.university, p.department, p.year, p.profile->>'avatarV' AS "avatarV", c.created_at
           FROM connections c JOIN users p ON p.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
           WHERE $1 IN (c.requester_id, c.addressee_id)
         ) t
       ), '[]'::json),
       'chats', COALESCE((
         SELECT json_agg(t ORDER BY t."lastAt" DESC) FROM (
           SELECT p.username, p.name, p.university, p.department, p.year,
                  l.body AS "lastBody", l.created_at AS "lastAt", l.sender_id = $1 AS "lastMine",
                  (SELECT count(*)::int FROM messages m WHERE m.sender_id=p.id AND m.recipient_id=$1 AND m.read_at IS NULL) AS unread
           FROM (SELECT DISTINCT CASE WHEN sender_id=$1 THEN recipient_id ELSE sender_id END AS other
                 FROM messages WHERE $1 IN (sender_id, recipient_id)) c
           JOIN users p ON p.id = c.other
           JOIN LATERAL (SELECT body, created_at, sender_id FROM messages m
                         WHERE (sender_id=$1 AND recipient_id=p.id) OR (sender_id=p.id AND recipient_id=$1)
                         ORDER BY id DESC LIMIT 1) l ON true
         ) t
       ), '[]'::json),
       'routine', COALESCE((
         SELECT json_agg(t ORDER BY t.name) FROM (
           SELECT p.username, p.name, p.profile->>'avatarV' AS "avatarV", COALESCE(p.profile->'routine', '[]'::jsonb) AS routine
           FROM connections c JOIN users p ON p.id = CASE WHEN c.requester_id=$1 THEN c.addressee_id ELSE c.requester_id END
           WHERE $1 IN (c.requester_id, c.addressee_id) AND c.status='accepted'
         ) t
       ), '[]'::json),
       'feed', COALESCE((
         SELECT json_agg(t ORDER BY t.seq DESC) FROM (
           SELECT p.seq, p.id, p.body, p.created_at AS "createdAt", a.username, a.name, a.profile->>'avatarV' AS "avatarV", a.university,
             (SELECT json_agg(json_build_object('id', i.id, 'w', i.width, 'h', i.height) ORDER BY i.position) FROM post_images i WHERE i.post_id=p.id) AS images,
             (SELECT json_object_agg(kind, n) FROM (SELECT kind, count(*)::int AS n FROM post_reactions WHERE post_id=p.id GROUP BY kind) r) AS reactions,
             (SELECT kind FROM post_reactions WHERE post_id=p.id AND user_id=$1) AS mine,
             (SELECT json_object_agg(option_index, n) FROM (SELECT option_index, count(*)::int AS n FROM post_poll_votes WHERE post_id=p.id GROUP BY option_index) pv) AS "pollVotes",
             (SELECT option_index FROM post_poll_votes WHERE post_id=p.id AND user_id=$1) AS "myPollVote",
             (SELECT count(*)::int FROM post_comments WHERE post_id=p.id) AS comments
           FROM posts p JOIN users a ON a.id=p.author_id
           WHERE (p.author_id=$1 OR ${connected("$1", "p.author_id")})
           ORDER BY p.seq DESC LIMIT 11
         ) t
       ), '[]'::json),
       'workspaces', COALESCE((
         SELECT json_agg(t ORDER BY t.created_at) FROM (
           SELECT id, name, created_at FROM workspaces WHERE owner_id=$1
         ) t
       ), '[]'::json),
       'sharedWith', COALESCE((
         SELECT json_agg(t ORDER BY t.shared_at DESC) FROM (
           SELECT n.id, n.kind, n.name, n.size, n.updated_at AS updated, 0 AS shares,
                  o.username, o.name AS owner, o.profile->>'avatarV' AS "avatarV", s.created_at AS shared_at
           FROM note_shares s JOIN note_nodes n ON n.id=s.node_id JOIN workspaces w ON w.id=n.workspace_id JOIN users o ON o.id=w.owner_id
           WHERE s.user_id=$1 AND ${connected("$1", "o.id")}
         ) t
       ), '[]'::json),
       'sharedBy', COALESCE((
         SELECT json_agg(t ORDER BY t.updated DESC) FROM (
           SELECT ${ITEM},
             (SELECT json_agg(json_build_object('username', u2.username, 'name', u2.name, 'avatarV', u2.profile->>'avatarV') ORDER BY u2.name)
              FROM note_shares s JOIN users u2 ON u2.id=s.user_id WHERE s.node_id=n.id AND ${connected("w.owner_id", "u2.id")}) AS people
           FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id
           WHERE w.owner_id=$1 AND EXISTS (SELECT 1 FROM note_shares s WHERE s.node_id=n.id)
         ) t
       ), '[]'::json)
     ) AS payload`,
    [u.id, u.university],
  );

  const itemsByKind: Record<string, unknown[]> = {};
  for (const row of payload.items) {
    const { kind, ...rest } = row;
    (itemsByKind[kind] ??= []).push(rest);
  }

  const byRel = (rel: string) =>
    payload.connections
      .filter((c) => c.rel === rel)
      .map(({ rel: _rel, ...rest }) => {
        void _rel;
        return rest;
      });

  const posts = payload.feed.slice(0, 10).map(({ seq, ...p }) => {
    void seq;
    return p;
  });

  const meClean = {
    username: u.username,
    email: u.email,
    name: u.name,
    university: u.university,
    department: u.department,
    year: u.year,
    settings: u.settings,
    profile: u.profile,
  };

  return {
    me: meClean,
    noteCount: payload.noteCount,
    itemsByKind,
    spaces: payload.spaces,
    peers: payload.peers,
    connections: {
      connections: byRel("connections"),
      incoming: byRel("incoming"),
      sent: byRel("sent"),
    },
    notifications: payload.notifications,
    chats: payload.chats,
    routine: payload.routine,
    feed: { posts, next: payload.feed.length > 10 ? payload.feed[9].seq : null },
    workspaces: payload.workspaces,
    sharedWith: payload.sharedWith,
    sharedBy: payload.sharedBy,
  };
});
