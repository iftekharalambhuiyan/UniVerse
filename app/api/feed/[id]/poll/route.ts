import type { NextRequest } from "next/server";
import { q } from "@/lib/server/db";
import { visiblePost } from "@/lib/server/feed";
import { body, fail, limit, me, route } from "@/lib/server/http";

/** { optionIndex }: your vote on a post's poll (0..9), or { optionIndex: null } to undo it */
export const PUT = route(async (req: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const u = await me(req);
  await visiblePost(id, u.id);
  limit(`poll:${u.id}`, 300, 60 * 60_000);
  const { optionIndex } = await body(req);
  if (optionIndex === null) {
    await q("DELETE FROM post_poll_votes WHERE post_id=$1 AND user_id=$2", [id, u.id]);
  } else if (typeof optionIndex === "number" && Number.isInteger(optionIndex) && optionIndex >= 0 && optionIndex <= 9) {
    await q(
      "INSERT INTO post_poll_votes (post_id, user_id, option_index) VALUES ($1,$2,$3) ON CONFLICT (post_id, user_id) DO UPDATE SET option_index=$3",
      [id, u.id, optionIndex],
    );
  } else {
    fail(400, "Check optionIndex.");
  }
  const [row] = await q<{ pollVotes: Record<string, number> | null; myPollVote: number | null }>(
    `SELECT
       (SELECT json_object_agg(option_index, n) FROM (SELECT option_index, count(*)::int AS n FROM post_poll_votes WHERE post_id=$1 GROUP BY option_index) pv) AS "pollVotes",
       (SELECT option_index FROM post_poll_votes WHERE post_id=$1 AND user_id=$2) AS "myPollVote"`,
    [id, u.id],
  );
  return row ?? { pollVotes: null, myPollVote: null };
});
