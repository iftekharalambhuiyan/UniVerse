import { q } from "./db";
import { fail } from "./http";

/** Two accepted connections, in either direction ($a and $b are placeholders for the two user ids) */
export const connected = (a: string, b: string) =>
  `EXISTS (SELECT 1 FROM connections c WHERE c.status='accepted' AND ((c.requester_id=${a} AND c.addressee_id=${b}) OR (c.addressee_id=${a} AND c.requester_id=${b})))`;

export type Node = {
  id: string; kind: "folder" | "note" | "pdf" | "image"; name: string; body: string; mime: string | null;
  workspace_id: string; owner_id: string; mine: boolean;
};

/**
 * A note, folder or PDF you may read: yours, or shared with you (on it or on any folder above it) by someone you are still
 * connected to. 404 either way, so a stranger cannot tell what exists. `own` asks for the owner only.
 */
export async function node(id: string, userId: string, own = false) {
  const [n] = /^[0-9a-f-]{36}$/i.test(id)
    ? await q<Node & { shared: boolean }>(
        `WITH RECURSIVE up AS (
           SELECT id, parent_id FROM note_nodes WHERE id=$1
           UNION ALL SELECT p.id, p.parent_id FROM note_nodes p JOIN up ON p.id=up.parent_id)
         SELECT n.id, n.kind, n.name, n.body, n.mime, n.workspace_id, w.owner_id, (w.owner_id=$2) AS mine,
           EXISTS (SELECT 1 FROM up JOIN note_shares s ON s.node_id=up.id WHERE s.user_id=$2 AND ${connected("$2", "w.owner_id")}) AS shared
         FROM note_nodes n JOIN workspaces w ON w.id=n.workspace_id WHERE n.id=$1`,
        [id, userId],
      )
    : [];
  if (!n || !(n.mine || (!own && n.shared))) fail(404, "Not found.");
  return n;
}

/** What a list row needs; shares is how many people you shared it with (counted for the owner only) */
export const ITEM = `n.id, n.kind, n.name, n.size, n.updated_at AS updated,
  (SELECT count(*)::int FROM note_shares s WHERE s.node_id=n.id) AS shares`;

export const childrenOf = (workspace: string, parent: string | null, mine: boolean) =>
  q<{ shares: number }>(
    `SELECT ${ITEM} FROM note_nodes n WHERE n.workspace_id=$1 AND n.parent_id IS NOT DISTINCT FROM $2
     ORDER BY (n.kind='folder') DESC, lower(n.name)`,
    [workspace, parent],
  ).then((rows) => rows.map((r) => (mine ? r : { ...r, shares: 0 })));
