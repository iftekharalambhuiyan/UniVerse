import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { me, route } from "@/lib/server/http";
import { visibleTo } from "@/lib/server/visibility";

/** Verified students other than you. ?q= matches name or username, ?university= narrows it */
export const GET = route(async (req: NextRequest) => {
  const u = await me(req);
  const p = req.nextUrl.searchParams;
  const text = (p.get("q") ?? "").replace(/[\\%_]/g, "\\$&");
  return q(
    `SELECT username, name, university, department, year,
            profile->>'avatarV' AS "avatarV",
            COALESCE(profile->'skills', '[]'::jsonb) AS skills,
            COALESCE(profile->>'bio', '') AS bio,
            profile->'lookingFor' AS "lookingFor"
     FROM users
     WHERE verified_at IS NOT NULL AND suspended_at IS NULL AND id<>$1
       AND username <> 'universe_official'
       AND COALESCE(settings->>'inFindPeers','true') <> 'false'
       AND ($2='' OR name ILIKE '%'||$2||'%' OR username ILIKE '%'||$2||'%')
       AND ($3::text IS NULL OR university=$3)
       AND ${visibleTo("users", 1, 4, 5)}
     ORDER BY name LIMIT 100`,
    [u.id, text, p.get("university"), u.university, u.department],
  );
});
