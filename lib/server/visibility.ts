/** SQL condition: may the signed-in student see this profile? Own profile always; otherwise by the owner's "who can see my
 *  profile" choice (default: their university). Pass the placeholder numbers of the viewer's id, university and department. */
export const visibleTo = (a: string, viewer: number, uni: number, dep: number) => {
  const v = `COALESCE(${a}.settings->>'visibility','university')`;
  return `(${a}.id=$${viewer} OR ${v}='everyone'
    OR (${v}='university' AND ${a}.university=$${uni})
    OR (${v}='department' AND ${a}.university=$${uni} AND ${a}.department=$${dep}))`;
};
