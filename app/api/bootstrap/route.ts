import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";
import { connected } from "@/lib/server/notes";
import { visibleTo } from "@/lib/server/visibility";

/** Single-connection bootstrap returning cached campus lists in one round-trip for instant navigation */
export const GET = route(async (req: NextRequest) => {
  const u = await me(req);

  const [[nc], itemRows, spaces, peers, feedRows, workspaces] = await Promise.all([
    q<{ n: number }>(
      "SELECT count(*)::int AS n FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id WHERE w.owner_id=$1 AND n.kind IN ('note','pdf')",
      [u.id],
    ),
    q<{
      kind: string;
      id: string;
      data: Record<string, unknown>;
      university: string;
      createdAt: string;
      owner: string;
      ownerName: string;
      mine: boolean;
      responded: string[];
    }>(
      `SELECT i.kind, i.id, i.data, i.university, i.created_at AS "createdAt",
              o.username AS owner, o.name AS "ownerName", i.owner_id = $1 AS mine,
              COALESCE((SELECT array_agg(type) FROM responses r WHERE r.item_id=i.id AND r.user_id=$1), '{}') AS responded
       FROM items i JOIN users o ON o.id=i.owner_id
       ORDER BY i.created_at DESC LIMIT 500`,
      [u.id],
    ),
    q(
      `SELECT s.id, s.name, s.description, s.kind, s.scope, s.university, s.official, s.authority, s.avatar, m.role, m.status,
         (s.base_members + (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='active'))::int AS members,
         CASE WHEN m.status='active' AND m.role IN ('admin','moderator')
           THEN (SELECT count(*)::int FROM space_members x WHERE x.space_id=s.id AND x.status='pending') END AS pending
       FROM spaces s LEFT JOIN space_members m ON m.space_id=s.id AND m.user_id=$1
       WHERE (s.scope='cross' OR s.university=$2)
       ORDER BY members DESC, s.name LIMIT 100`,
      [u.id, u.university],
    ),
    q(
      `SELECT username, name, university, department, year,
              profile->>'avatarV' AS "avatarV",
              COALESCE(profile->'skills', '[]'::jsonb) AS skills,
              COALESCE(profile->>'bio', '') AS bio,
              profile->'lookingFor' AS "lookingFor"
       FROM users
       WHERE verified_at IS NOT NULL AND suspended_at IS NULL AND id<>$1
         AND username <> 'universe_official'
         AND COALESCE(settings->>'inFindPeers','true') <> 'false'
         AND ${visibleTo("users", 1, 2, 3)}
       ORDER BY name LIMIT 100`,
      [u.id, u.university, u.department],
    ),
    q<{ seq: string }>(
      `SELECT p.seq, p.id, p.body, p.created_at AS "createdAt", u.username, u.name, u.profile->>'avatarV' AS "avatarV", u.university,
         (SELECT json_agg(json_build_object('id', i.id, 'w', i.width, 'h', i.height) ORDER BY i.position) FROM post_images i WHERE i.post_id=p.id) AS images,
         (SELECT json_object_agg(kind, n) FROM (SELECT kind, count(*)::int AS n FROM post_reactions WHERE post_id=p.id GROUP BY kind) r) AS reactions,
         (SELECT kind FROM post_reactions WHERE post_id=p.id AND user_id=$1) AS mine,
         (SELECT count(*)::int FROM post_comments WHERE post_id=p.id) AS comments
       FROM posts p JOIN users u ON u.id=p.author_id
       WHERE (p.author_id=$1 OR ${connected("$1", "p.author_id")})
       ORDER BY p.seq DESC LIMIT 11`,
      [u.id],
    ),
    q("SELECT id, name FROM workspaces WHERE owner_id=$1 ORDER BY created_at", [u.id]),
  ]);

  const itemsByKind: Record<string, unknown[]> = {};
  for (const row of itemRows) {
    const { kind, ...rest } = row;
    (itemsByKind[kind] ??= []).push(rest);
  }

  const posts = feedRows.slice(0, 10).map(({ seq, ...p }) => {
    void seq;
    return p;
  });

  return {
    noteCount: nc?.n ?? 0,
    itemsByKind,
    spaces,
    peers,
    feed: { posts, next: feedRows.length > 10 ? feedRows[9].seq : null },
    workspaces,
  };
});

