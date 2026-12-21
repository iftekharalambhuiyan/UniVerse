const string = { type: "string" };
const integer = { type: "integer" };
const boolean = { type: "boolean" };
const uuid = { type: "string", format: "uuid" };
const time = { type: "string", format: "date-time" };
const nullable = schema => ({ ...schema, nullable: true });
const list = items => ({ type: "array", items });
const object = (properties, required = Object.keys(properties)) => ({
  type: "object", properties, ...(required.length ? { required } : {}),
});
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const choice = (...values) => ({ type: "string", enum: values });
const ref = name => ({ $ref: "#/components/schemas/" + name });
const json = (schema, example) => ({ "application/json": { schema, example } });
const query = (name, description, schema = string, required = false) =>
  ({ name, in: "query", description, schema, required });
const binary = { type: "string", format: "binary" };
const id = "c57d13bf-3369-4d23-a35a-b3ad2444fd41";
const itemId = "00a92764-3326-43b0-bd5e-1e70bf36f8b1";
const createdAt = "2026-09-01T09:30:00Z";
const identity = { username: string, name: string, avatarV: nullable(string) };
const student = { ...identity, university: string, department: string, year: string };
const person = { username: "nila_demo", name: "Nila Rahman", avatarV: null };
const peer = { ...person, university: "Example University", department: "CSE", year: "2" };
const profileFields = {
  username: string, email: string, name: string, university: string, department: string,
  year: string, settings: { type: "object" }, profile: { type: "object" },
};
const profile = {
  username: "demo_student", email: "student@example.org", name: "Sam Karim",
  university: peer.university, department: "CSE", year: "3", settings: {}, profile: {},
};
const workspace = { id, name: "Computer science" };
const node = { id: itemId, name: "Graph traversal", kind: "note", size: null, updated: createdAt, shares: 0 };
const message = { id: 42, mine: true, body: "See you at the library.", createdAt };
const reaction = choice("like", "love", "wow", "sad");
const post = { id, body: "Study group meets at 3 pm in the library.", createdAt };
const postFields = { id: uuid, body: string, createdAt: time };
const spaceKind = choice("club", "community", "group");
const scope = choice("university", "cross");
const ok = { ok: true };
const schemas = {
  Error: object({ detail: string }),
  Success: object({ ok: boolean }),
  Profile: object(profileFields),
  Workspace: object({ id: uuid, name: string }),
  NoteItem: object({ id: uuid, name: string, kind: choice("note", "folder", "pdf", "image"),
    size: nullable(integer), updated: time, shares: integer }),
  Comment: object({ ...postFields, ...identity }),
  Message: object({ id: integer, mine: boolean, body: string, createdAt: time }),
  Post: object({
    ...postFields, ...identity, university: string, comments: integer,
    images: nullable(list(object({ id: uuid, w: integer, h: integer }))),
    reactions: nullable({ type: "object", additionalProperties: integer }), mine: nullable(reaction),
    pollVotes: nullable({ type: "object", additionalProperties: integer }), myPollVote: nullable(integer),
  }),
  Space: object({ id: uuid, name: string, description: string, kind: choice(...spaceKind.enum, "official"), scope,
    authority: nullable(string), avatar: nullable(string),
    university: nullable(string), members: integer, role: nullable(string), status: nullable(string),
    official: boolean, pending: nullable(integer) }),
  Notification: object({ id: uuid, title: string, kind: string, actorUsername: nullable(string),
    href: nullable(string), readAt: nullable(time), createdAt: time }),
};
const errorMessages = {
  400: "Invalid request", 401: "Sign in first.", 403: "Access denied", 404: "Not found.",
  409: "Conflicting request", 410: "Invitation expired", 413: "Upload too large", 415: "Unsupported file type",
  502: "Email delivery failed", 503: "Service temporarily unavailable",
  429: "Too many tries. Wait a few minutes and try again.", 500: "Something went wrong. Try again.",
};
const paths = {};
const tags = [];
function group(name, description) {
  tags.push({ name, description });
  return (method, path, operationId, summary, schema, example, options = {}) => {
    const { body, form, errors = [], status = 200, parameters = [], security, description } = options;
    const responses = { [status]: { description: summary, content: options.content ?? json(schema, example) } };
    const requiresSession = security?.length !== 0;
    for (const code of new Set([...(requiresSession ? [401] : []), 500, ...errors])) {
      const detail = options.errorExamples?.[code] ?? errorMessages[code];
      responses[code] = { description: detail, content: json(ref("Error"), { detail }) };
    }
    const pathParams = [...path.matchAll(/{(\w+)}/g)].map(([, key]) => {
      const param = options.pathParams?.[key] ?? (key === "username" ? [string, person.username] : [uuid, id]);
      return { name: key, in: "path", required: true, schema: param[0], example: param[1] };
    });
    const entry = paths["/api/" + path] ??= {};
    entry[method] = {
      tags: [name], summary, operationId, description, security, responses,
      parameters: [...pathParams, ...parameters],
      ...((body || form) && { requestBody: { required: true, content: {
        ...(body && json(...body)), ...(form && { "multipart/form-data": { schema: form } }),
      } } }),
    };
  };
}

const notes = group("Notes", "Workspaces, files and study notes");
notes("get", "notes/count", "countNotes", "Count notes and PDFs", object({ n: integer }), { n: 12 },
  { description: "Counts notes and PDFs across all your workspaces. Folders and images are excluded." });
notes("get", "notes", "listWorkspaces", "List your workspaces", list(ref("Workspace")), [workspace]);
notes("post", "notes", "createWorkspace", "Create a workspace", ref("Workspace"), workspace,
  { body: [object({ name: text(60) }), { name: workspace.name }], errors: [400, 429] });
notes("get", "notes/{id}", "getWorkspace", "Browse a workspace", object({ name: string, items: list(ref("NoteItem")) }),
  { name: workspace.name, items: [node] }, { errors: [404] });
notes("post", "notes/{id}", "addItem", "Add a note, folder or file", ref("NoteItem"), node, {
  description: "Use JSON for notes and folders. Send a PDF, PNG, JPEG or WebP up to 10 MB as multipart form data.",
  body: [object({ kind: choice("note", "folder"), name: text(120), body: { ...string, maxLength: 50000 },
    parent: nullable(uuid) }, ["kind", "name"]), { name: node.name, kind: "note", body: "Breadth-first search" }],
  form: object({ file: binary, parent: uuid }, ["file"]), errors: [400, 404, 413, 415, 429],
});
notes("delete", "notes/{id}", "deleteWorkspace", "Delete a workspace and its contents", ref("Success"), ok, { errors: [404] });

const feed = group("Feed", "Posts, comments and reactions");
feed("get", "feed", "getFeed", "Read the latest posts", object({ posts: list(ref("Post")), next: nullable(string) }),
  { posts: [{ ...post, ...person, university: peer.university, comments: 1, images: null, reactions: { like: 2 },
    mine: "like", pollVotes: null, myPollVote: null }], next: null },
  { parameters: [query("before", "Cursor from the previous page. Each page contains up to ten posts.", { ...string, pattern: "^[0-9]+$" })] });
feed("post", "feed", "createPost", "Publish a post", object(postFields), post, {
  description: "Include text or at least one picture. Each image can be up to 8 MB.",
  body: [object({ body: text(2000) }), { body: post.body }],
  form: object({ body: { ...string, maxLength: 2000 }, images: { ...list(binary), maxItems: 4 } }, []),
  errors: [400, 413, 429],
});
feed("delete", "feed/{id}", "deletePost", "Delete your post", ref("Success"), ok);
const comment = { ...person, id: itemId, createdAt, body: "I'll bring my notes." };
feed("get", "feed/{id}/comments", "listComments", "Read comments", list(ref("Comment")), [comment], { errors: [404] });
feed("post", "feed/{id}/comments", "addComment", "Comment on a post", ref("Comment"), comment,
  { body: [object({ body: text(1000) }), { body: comment.body }], errors: [400, 404, 429] });
feed("get", "feed/{id}/reaction", "listReactions", "List reactions", list(object({ ...identity, kind: reaction })),
  [{ ...person, kind: "like" }], { errors: [404] });
feed("put", "feed/{id}/reaction", "reactToPost", "Set or remove your reaction", ref("Success"), ok,
  { body: [object({ kind: { ...nullable(reaction), enum: [...reaction.enum, null] } }), { kind: "like" }],
    description: "Send a null kind to remove your reaction.", errors: [400, 404, 429] });

const spaces = group("Spaces", "Campus communities and membership");
const community = { name: "Robotics Club", description: "Weekly robotics workshops", kind: "club", scope: "university" };
spaces("get", "spaces", "listSpaces", "Find campus spaces", list(ref("Space")),
  [{ ...community, id, university: peer.university, members: 64, role: "member", status: "active", pending: null, official: false, authority: null, avatar: null }],
  { parameters: [query("q", "Search by name or description.", { ...string, maxLength: 80 })] });
spaces("post", "spaces", "createSpace", "Create a space", object({ id: uuid }), { id }, {
  body: [object({ name: { ...text(60), minLength: 3 }, description: { ...string, maxLength: 500 }, kind: spaceKind, scope }), community],
  errors: [400, 409, 429],
});
spaces("get", "spaces/{id}/members", "listMembers", "List space members",
  list(object({ ...identity, university: string, role: string, status: string })),
  [{ ...person, university: peer.university, role: "member", status: "active" }], { errors: [404] });
spaces("post", "spaces/{id}/join", "joinSpace", "Request membership", object({ status: string }),
  { status: "pending" }, { errors: [400, 404, 409, 429] });
spaces("delete", "spaces/{id}/join", "leaveSpace", "Leave a space or cancel a request", ref("Success"), ok, { errors: [400, 404] });

const people = group("People", "Student profiles and connections");
people("get", "me", "getMe", "View your profile", object({ ...profileFields, id: uuid, isAdmin: boolean }),
  { ...profile, id, isAdmin: false });
people("patch", "me", "updateMe", "Update your profile", object({ ...profileFields, id: uuid }), { ...profile, id }, {
  body: [object({ name: text(100), username: text(20), department: text(200), year: text(50),
    settings: { type: "object" }, profile: { type: "object" } }, []), { name: profile.name }], errors: [400, 409, 429],
});
people("get", "peers", "findPeers", "Search verified students",
  list(object({ ...student, skills: list(string), bio: string, lookingFor: nullable(list(string)), supporterBadge: boolean })),
  [{ ...peer, skills: ["Robotics"], bio: "Building a line follower", lookingFor: null, supporterBadge: false }],
  { parameters: [query("q", "Name or username"), query("university", "University name")] });
const contacts = list(object({ ...identity, university: string }));
people("get", "connections", "getConnections", "List connections and requests",
  object({ connections: contacts, incoming: contacts, sent: contacts }),
  { connections: [{ ...person, university: peer.university }], incoming: [], sent: [] });
people("post", "connections", "connect", "Request a connection",
  object({ ok: boolean, status: choice("accepted", "pending") }), { ok: true, status: "pending" },
  { body: [object({ username: string }), { username: person.username }], errors: [400, 404] });
people("delete", "connections", "disconnect", "Remove a connection or request", ref("Success"), ok,
  { parameters: [query("username", "Student username", string, true)], errors: [400, 404] });

const chats = group("Chats", "Direct messages and conversations");
chats("get", "chats", "listChats", "List recent conversations",
  list(object({ ...student, lastBody: string, lastAt: time, lastMine: boolean, unread: integer })),
  [{ ...peer, lastBody: message.body, lastAt: createdAt, lastMine: true, unread: 0 }]);
chats("get", "chats/{username}", "getChat", "Read a conversation",
  object({ person: object({ ...student, id: uuid }), messages: list(ref("Message")), typing: boolean }),
  { person: { ...peer, id: itemId }, messages: [message], typing: false },
  { description: "On the live API, opening a conversation marks incoming messages as read.",
    parameters: [query("after", "Only messages after this ID", integer)], errors: [404] });
chats("post", "chats/{username}", "sendMessage", "Send a message", ref("Message"), message,
  { status: 201, body: [object({ body: text(2000) }), { body: message.body }], errors: [400, 403, 404, 429] });
chats("put", "chats/{username}", "setTyping", "Send a typing indicator", ref("Success"), ok, { errors: [400, 403, 404, 429] });
chats("delete", "chats/{username}", "unsendMessage", "Unsend your message",
  object({ ok: boolean, id: integer }), { ok: true, id: 42 },
  { parameters: [query("id", "Message ID", { ...integer, minimum: 1 }, true)], errors: [400, 404] });

const alerts = group("Notifications", "Student activity and read status");
alerts("get", "notifications", "listNotifications", "List the latest 25 notifications", list(ref("Notification")),
  [{ id, title: "Nila accepted your connection request", kind: "connection_accepted", actorUsername: person.username,
    href: "/connections", readAt: null, createdAt }]);
alerts("post", "notifications", "readNotifications", "Mark notifications as read", ref("Success"), ok,
  { description: "Send an ID for one notification or an empty object for all notifications.",
    body: [object({ id: uuid }, []), { id }] });

const auth = group("Authentication", "Sign-in and session management");
auth("get", "me/session", "getSession", "Inspect the current session",
  object({ device: string, browser: string, os: string, mobile: boolean, ip: string }),
  { device: "Chrome on Windows", browser: "Chrome", os: "Windows", mobile: false, ip: "192.0.2.1" });
auth("post", "auth/sign-in", "signIn", "Sign in with email or username",
  object({ ok: boolean, me: ref("Profile") }), { ok: true, me: profile }, {
    description: "Successful sign-in sets HttpOnly access and refresh cookies.",
    security: [], body: [object({ identifier: text(200), password: { ...text(200), format: "password" },
      portal: choice("student", "admin") }, ["identifier", "password"]),
    { identifier: profile.username, password: "example-only", portal: "student" }],
    errors: [400, 401, 403, 429], errorExamples: { 401: "Wrong email, username or password." },
  });
auth("post", "auth/refresh", "refreshSession", "Rotate session cookies", ref("Success"), ok,
  { security: [{ refreshCookie: [] }], errorExamples: { 401: "Sign in again." } });
auth("post", "auth/sign-out", "signOut", "Sign out on this device", ref("Success"), ok, { security: [] });
auth("post", "auth/sign-out-all", "signOutAll", "Revoke all refresh sessions", ref("Success"), ok);

const record = { type: "object", additionalProperties: true };
const rows = list(record);
const fileTypes = (...types) => Object.fromEntries(types.map(type => [type, { schema: binary }]));
const imageContent = fileTypes("image/jpeg");
const fileContent = fileTypes("image/jpeg", "image/webp", "image/png", "application/pdf");
const upload = object({ file: binary });
const password = { ...text(200), minLength: 8, format: "password" };
const email = { ...text(200), format: "email" };
const code = { ...string, pattern: "^[0-9]{6}$" };
const registration = { ...profile, university: "BUET", email: "demo_student@example.org",
  gender: "Prefer not to say", password: "example-only" };
delete registration.settings;
delete registration.profile;
auth("post", "auth/sign-up", "registerStudent", "Start student registration", ref("Success"), ok, {
  description: "Use a supported university code and its matching email domain. The example address is fictional. Verify the emailed code to finish registration.",
  security: [], errors: [400, 409, 429, 502],
  body: [object({ email, username: { ...string, pattern: "^[a-z0-9_.]{3,20}$" }, name: text(100),
    department: text(200), year: text(50), university: text(200), gender: choice("Male", "Female", "Other", "Prefer not to say"),
    password }), registration],
});
auth("post", "auth/otp/request", "resendCode", "Resend a registration code", ref("Success"), ok, {
  description: "Returns the same result even when no registration is pending.",
  security: [], errors: [400, 429, 502], body: [object({ email }), { email: profile.email }],
});
auth("post", "auth/otp/verify", "verifyEmail", "Verify registration and start a session", ref("Success"), ok, {
  security: [], errors: [400, 409, 429], body: [object({ email, code }), { email: profile.email, code: "123456" }],
});
auth("post", "auth/reset/request", "requestReset", "Request a password reset code", ref("Success"), ok, {
  description: "Accepts email or username. The response does not reveal whether the account exists.",
  security: [], errors: [400, 429], body: [object({ identifier: text(200) }), { identifier: profile.username }],
});
auth("post", "auth/reset/confirm", "resetPassword", "Reset a password with an emailed code", ref("Success"), ok, {
  security: [], errors: [400, 429], body: [object({ identifier: text(200), code, password }),
    { identifier: profile.username, code: "123456", password: "example-only" }],
});
auth("post", "auth/password", "changePassword", "Change your password and renew this session", ref("Success"), ok, {
  description: "Revokes previous refresh sessions. The new password must differ from the current one.",
  errors: [400, 403, 429], body: [object({ current: { ...text(200), format: "password" }, next: password }),
    { current: "example-current", next: "example-new" }],
});
people("delete", "me", "deleteAccount", "Permanently delete your account", ref("Success"), ok, {
  description: "Requires your password. Deletes owned data and clears session cookies.",
  body: [object({ password: { ...text(200), format: "password" } }), { password: "example-only" }], errors: [400, 403],
});
people("get", "profiles/{username}", "getStudent", "View a student profile",
  object({ username: string, name: string, university: string, department: string, year: string,
    avatarUrl: nullable(string), cv: nullable(object({ url: string, name: string, size: integer })) }),
  { username: peer.username, name: peer.name, university: peer.university, department: peer.department,
    year: peer.year, avatarUrl: null, cv: null }, { description: "A private CV is visible only to its owner.", errors: [404] });
people("get", "me/export", "exportAccount", "Download your account data",
  object({ account: object({ ...profileFields, id: uuid }),
    messages: list(object({ id: integer, body: string, createdAt: time, from: string, to: string })),
    items: list(object({ kind: string, data: record, createdAt: time })),
    files: list(object({ kind: string, mime: string, bytes: integer })),
    connections: list(object({ requester: string, addressee: string, status: string })) }),
  { account: { ...profile, id }, messages: [], items: [], files: [], connections: [] },
  { description: "JSON attachment with file metadata. Uploaded files are excluded." });

const files = group("Files", "Profile photos, CVs and student identification");
for (const [key, suffix, label, sample] of [
  ["avatar", "Avatar", "profile photo", { avatarV: 1780000000000 }],
  ["cv", "Cv", "CV", { cvName: "sample.pdf", cvSize: 48500, cvV: 1780000000000 }],
  ["idcard", "IdFront", "student ID front", { idCardV: 1780000000000 }],
  ["idcardback", "IdBack", "student ID back", { idCardBackV: 1780000000000 }],
]) {
  files("post", "me/" + key, "upload" + suffix, "Upload your " + label, record, sample, {
    form: upload, errors: [400, 413, 415, 429],
    description: (key === "cv" ? "PDF up to 5 MB." : "PNG, JPEG or WebP up to " + (key === "avatar" ? 2 : 5) + " MB.") +
      " Returns the updated profile fields.",
  });
  files("delete", "me/" + key, "remove" + suffix, "Remove your " + label, record, { bio: "Robotics student" },
    { description: "Returns the remaining profile fields." });
}
files("get", "files/{username}/{kind}", "getStudentFile", "Retrieve a permitted profile file", binary, null, {
  content: fileContent, errors: [404],
  description: "CVs require ownership or sharing permission. Only owners and administrators can see ID cards. Unavailable files return 404.",
  pathParams: { kind: [choice("avatar", "cv", "idcard", "idcardback"), "avatar"] },
  parameters: [query("inline", "Set to 1 to display a CV inline.", choice("1"))],
});

const shares = object({ usernames: { ...list(string), maxItems: 200 } });
const shareExample = { usernames: [peer.username] };
const noteFields = schemas.NoteItem.properties;
const updatedItem = object({ id: uuid, name: string, kind: noteFields.kind, size: noteFields.size, updated: time });
notes("get", "notes/shared", "sharedNotes", "List notes shared with you or by you",
  list({ allOf: [ref("NoteItem"), object({ username: string, owner: string, avatarV: nullable(string),
    people: nullable(list(object(identity))) }, [])] }),
  [{ ...node, username: person.username, owner: person.name, avatarV: null }],
  { parameters: [query("by", "Set to you for outgoing shares and their recipients.", choice("you"))] });
notes("get", "notes/nodes/{nid}", "getNode", "Read a note or open a folder",
  object({ id: uuid, name: string, kind: noteFields.kind, mine: boolean, body: string, items: list(ref("NoteItem")) },
    ["id", "name", "kind", "mine"]),
  { id: itemId, name: node.name, kind: "note", mine: true, body: "Breadth-first search" }, { errors: [404] });
notes("patch", "notes/nodes/{nid}", "updateNode", "Rename, edit or move an item", updatedItem,
  { id: itemId, name: "Algorithms", kind: "note", size: null, updated: createdAt }, {
    description: "Only the owner can edit. Set parentId to null to move to the workspace root.",
    body: [object({ name: text(120), body: { ...string, maxLength: 50000 }, parentId: nullable(uuid) }, []),
      { name: "Algorithms", parentId: null }], errors: [400, 404],
  });
notes("delete", "notes/nodes/{nid}", "deleteNode", "Delete an item and its descendants", ref("Success"), ok, { errors: [404] });
notes("get", "notes/nodes/{nid}/file", "getNoteFile", "Download a shared or owned PDF or photo", binary, null,
  { content: fileContent, errors: [404] });
notes("get", "notes/nodes/{nid}/shares", "getShares", "List recipients of your item", shares, shareExample, { errors: [404] });
notes("put", "notes/nodes/{nid}/shares", "replaceShares", "Replace sharing permissions", shares, shareExample,
  { description: "Only connections can receive shares. Send an empty list to revoke all shares.",
    errors: [400, 404], body: [shares, shareExample] });

const reportOptions = {
  errors: [400, 404, 409, 429], description: "Report another student's post once. Send an empty details string if there is no extra context.",
  body: [object({ reason: choice("Scam or fraud", "Fake or misleading", "Prohibited item", "Offensive content", "Spam or duplicate", "Other"),
    details: { ...string, maxLength: 500 } }), { reason: "Spam or duplicate", details: "Repeated content" }],
};
feed("delete", "feed/comments/{cid}", "deleteComment", "Delete your own comment", ref("Success"), ok);
feed("get", "feed/images/{iid}", "getFeedImage", "View an accessible post image", binary, null,
  { content: imageContent, errors: [404] });
feed("post", "feed/{id}/report", "reportPost", "Report a feed post", ref("Success"), ok, reportOptions);
feed("put", "feed/{id}/poll", "vote", "Vote in a poll or withdraw a vote",
  object({ pollVotes: schemas.Post.properties.pollVotes, myPollVote: nullable(integer) }),
  { pollVotes: { "0": 3, "1": 4 }, myPollVote: 1 }, {
    description: "Use a zero-based option index or null to withdraw.",
    body: [object({ optionIndex: nullable({ ...integer, minimum: 0, maximum: 9 }) }), { optionIndex: 1 }],
    errors: [400, 404, 429],
  });

const items = group("Items", "Marketplace, accommodation, jobs, deadlines, rides and lost property");
const itemKinds = choice("jobs", "deadlines", "spaces", "commute-groups", "rides", "listings", "wanted", "lost-found", "marketplace");
const pathParams = { kind: [itemKinds, "marketplace"] };
const responseType = choice("apply", "ask", "join", "reply", "helpful", "save", "done");
const itemData = { ...record, description: "Feature-specific JSON object of up to 10,000 serialized characters." };
const listing = { id: itemId, title: "Algorithms textbook", category: "Books", price: 450, condition: "Good",
  university: peer.university, by: profile.name, posted: 1, description: "Second edition, paperback", negotiable: true };
const itemFields = { id: uuid, data: itemData, university: string, createdAt: time, owner: string,
  ownerName: string, mine: boolean, responded: list(responseType) };
const item = { id, data: listing, university: peer.university, createdAt, owner: profile.username, ownerName: profile.name,
  mine: true, responded: [] };
const decision = choice("accepted", "declined");
const itemPath = "items/{kind}/{id}";
const respondPath = itemPath + "/respond";
items("get", "items/{kind}", "listItems", "Browse up to 200 items by kind",
  list(object({ ...itemFields, requestCount: integer, myJoinStatus: nullable(string) })),
  [{ ...item, requestCount: 0, myJoinStatus: null }], {
    pathParams, errors: [404], parameters: [query("university", "University short code")],
    description: "Newest first. Use marketplace for goods, listings or wanted for housing, lost-found for missing property, and rides or commute-groups for transport.",
  });
items("post", "items/{kind}", "createItem", "Publish an item", object(itemFields), item, {
  pathParams, status: 201, errors: [400, 403, 404], body: [object({ data: itemData }), { data: listing }],
  description: "The university comes from the account. Space posts require membership and a data.spaceId value.",
});
items("patch", itemPath, "updateItem", "Merge changes into your item", object({ id: uuid, data: itemData }),
  { id, data: { ...listing, price: 400 } }, {
    pathParams, errors: [400, 404], body: [object({ data: itemData }), { data: { price: 400 } }],
  });
items("delete", itemPath, "deleteItem", "Delete your item", ref("Success"), ok, { pathParams, errors: [404] });
items("post", itemPath + "/report", "reportItem", "Report an item", ref("Success"), ok, { ...reportOptions, pathParams });
items("get", respondPath, "listResponses", "Review responses to your item",
  list(object({ ...identity, type: choice("apply", "ask", "join", "reply"), data: record, createdAt: time, university: string })),
  [{ ...person, type: "ask", data: { message: "Is it available?" }, createdAt, university: peer.university }],
  { pathParams, errors: [403, 404], description: "Only the owner can read applications, questions, join requests and replies." });
items("post", respondPath, "respondToItem", "Add or update your response", ref("Success"), ok, {
  pathParams, errors: [400, 403, 404],
  body: [object({ type: responseType, data: itemData }, ["type"]), { type: "ask", data: { message: "Is it available?" } }],
});
items("patch", respondPath, "reviewJoin", "Approve or decline a join request", object({ status: decision }), { status: "accepted" }, {
  pathParams, errors: [400, 403, 404], description: "Only the item owner can decide a pending request.",
  body: [object({ username: string, status: decision }), { username: person.username, status: "accepted" }],
});
items("delete", respondPath, "withdrawResponse", "Withdraw your response", ref("Success"), ok, {
  pathParams, errors: [400, 404], parameters: [query("type", "Response to withdraw", responseType, true)],
});
items("post", "items/images", "uploadItemImage", "Upload a listing photo", object({ id: uuid, url: string }),
  { id, url: "/api/items/images/" + id }, {
    status: 201, form: upload, errors: [400, 413, 415, 429], description: "One JPEG, PNG or WebP file up to 8 MB.",
  });
items("get", "items/images/{id}", "getItemImage", "Fetch a listing photo", binary, null, { content: imageContent, errors: [404] });

const inviteAction = choice("accept", "decline");
const contact = { ...identity, university: string };
const friend = { ...person, university: peer.university };
spaces("get", "spaces/invites", "getInvites", "List moderator invitations",
  list(object({ ...contact, spaceId: uuid, spaceName: string, createdAt: time })),
  [{ ...friend, spaceId: id, spaceName: community.name, createdAt }]);
spaces("post", "spaces/invites", "answerInvite", "Respond to a moderator invitation",
  object({ status: choice("moderator", "declined") }), { status: "moderator" }, {
    errors: [400, 404, 410], body: [object({ spaceId: uuid, action: inviteAction }), { spaceId: id, action: "accept" }],
  });
spaces("get", "spaces/{id}/moderators", "listCandidates", "Review moderator candidates",
  list(object({ ...contact, state: choice("moderator", "invited", "none") })), [{ ...friend, state: "invited" }],
  { description: "Space admins can see their connections and each person's invitation status.", errors: [404] });
spaces("post", "spaces/{id}/moderators", "inviteModerator", "Invite a connection to moderate", ref("Success"), ok, {
  description: "Only admins of student spaces can invite moderators.",
  body: [object({ username: text(40) }), { username: peer.username }], errors: [400, 403, 404, 409, 429],
});
spaces("patch", "spaces/{id}/members/{username}", "manageMember", "Review a member or pending request", ref("Success"), ok, {
  description: "Moderators and admins can review requests. Only admins can demote moderators.",
  body: [object({ action: choice("approve", "decline", "remove", "demote") }), { action: "approve" }], errors: [400, 403, 404],
});

const groups = group("Groups", "Group conversations, members and invitations");
const groupInfo = { id, name: "Algorithms study group" };
const groupSchema = object({ id: uuid, name: string });
const invitees = { ...list(string), maxItems: 25 };
const member = { username: peer.username, name: peer.name, university: peer.university, status: "accepted" };
const memberSchema = object({ username: string, name: string, university: string, status: choice("accepted", "pending", "declined") });
const groupMessage = { ...message, senderUsername: profile.username, senderName: profile.name };
const groupMessageFields = { ...schemas.Message.properties, senderUsername: string, senderName: string };
const groupMessages = "chats/groups/{id}/messages";
groups("get", "chats/groups", "listGroups", "List your groups and pending invitations", object({
  groups: list(object({ ...groupSchema.properties, createdAt: time, ownerUsername: string, ownerName: string,
    memberCount: integer, lastBody: nullable(string), lastAt: nullable(time), lastSender: nullable(string),
    members: list(object({ username: string, name: string })) })),
  invites: list(object({ groupId: uuid, groupName: string, invitedByUsername: nullable(string),
    invitedByName: nullable(string), createdAt: time })),
}), { groups: [{ ...groupInfo, createdAt, ownerUsername: profile.username, ownerName: profile.name,
  memberCount: 2, lastBody: message.body, lastAt: createdAt, lastSender: profile.name,
  members: [{ username: profile.username, name: profile.name }, { username: peer.username, name: peer.name }] }], invites: [] });
groups("post", "chats/groups", "createGroup", "Create a group and send invitations", groupSchema, groupInfo, {
  body: [object({ name: text(60), members: invitees }, ["name"]), { name: groupInfo.name, members: [person.username] }], errors: [400],
});
groups("post", "chats/groups/{id}/invite", "inviteGroupMembers", "Invite more students to a group",
  object({ ok: boolean, invited: integer }), { ok: true, invited: 1 }, {
    errors: [400, 403, 404], body: [object({ members: { ...invitees, minItems: 1 } }), { members: [peer.username] }],
  });
groups("post", "chats/groups/{id}/respond", "answerGroupInvite", "Answer a group invitation",
  object({ status: decision, groupId: uuid, groupName: string }), { status: "accepted", groupId: id, groupName: groupInfo.name },
  { errors: [400, 404], body: [object({ action: inviteAction }), { action: "accept" }] });
const members = [member, { ...member, username: profile.username, name: profile.name }];
groups("get", groupMessages, "getGroupMessages", "Read group messages and membership",
  object({ group: groupSchema, members: list(memberSchema), allMembers: list(memberSchema),
    counts: object({ accepted: integer, pending: integer, declined: integer }),
    messages: list(object({ ...groupMessageFields, senderAvatarV: nullable(string) })) }),
  { group: groupInfo, members, allMembers: members, counts: { accepted: 2, pending: 0, declined: 0 },
    messages: [{ ...groupMessage, senderAvatarV: null }] },
  { description: "Accepted members can read up to 200 messages in ascending order.", errors: [403, 404] });
groups("post", groupMessages, "sendGroupMessage", "Send a group message", object(groupMessageFields), groupMessage,
  { errors: [400, 403, 404], body: [object({ body: text(2000) }), { body: message.body }] });
groups("delete", groupMessages, "deleteGroupMessage", "Unsend your group message",
  object({ ok: boolean, id: integer }), { ok: true, id: message.id },
  { errors: [400, 403, 404], parameters: [query("id", "Message ID", { ...integer, minimum: 1 }, true)] });

const campus = group("Campus", "Dashboard, class schedules and live updates");
const links = object({ connections: list(object(student)), incoming: list(object(student)), sent: list(object(student)) });
const linked = { connections: [peer], incoming: [], sent: [] };
const routine = list(object({ ...identity, routine: list(object({
  id: string, day: string, start: string, end: string, course: string, room: string,
})) }));
const liveSchema = object({ peersCount: integer, noteCount: integer, unreadChats: integer,
  connections: links, notifications: rows, itemsSig: { type: "object", additionalProperties: string } });
const snapshot = { peersCount: 15, noteCount: 12, unreadChats: 0, connections: linked, notifications: [], itemsSig: {} };
campus("get", "dashboard", "getDashboard", "Load the dashboard cards",
  object({ noteCount: integer, spaces: rows, deadlines: rows, marketplace: rows,
    notes: list(object({ id: uuid, name: string, kind: string, updatedAt: time })) }),
  { noteCount: 12, spaces: [], deadlines: [{ title: "Project demo", inDays: 2 }],
    notes: [{ id: itemId, name: node.name, kind: node.kind, updatedAt: createdAt }],
    marketplace: [{ ...listing, _createdAt: createdAt }] },
  { description: "Up to three entries per card, including upcoming deadlines and recent notes." });
campus("get", "routine", "getRoutine", "View class routines for your connections", routine, [{ ...person, routine: [] }]);
campus("get", "bootstrap", "getBootstrap", "Load the initial campus data",
  object({ me: ref("Profile"), noteCount: integer, itemsByKind: { type: "object", additionalProperties: list(object(itemFields)) },
    spaces: rows, peers: rows, connections: links, notifications: rows, chats: rows, routine,
    feed: object({ posts: rows, next: nullable(string) }), workspaces: list(ref("Workspace")), sharedWith: rows, sharedBy: rows }),
  { me: profile, noteCount: 12, itemsByKind: { marketplace: [item] }, spaces: [], peers: [peer],
    connections: linked, notifications: [], chats: [], routine: [], feed: { posts: [], next: null },
    workspaces: [workspace], sharedWith: [], sharedBy: [] });
campus("get", "realtime", "getUpdates", "Stream changes or poll for a snapshot", liveSchema, snapshot, {
  description: "The live API emits sync events over a server-sent event stream. Use poll=1 for one JSON snapshot. The demo always returns a single snapshot.",
  parameters: [query("poll", "Choose 1 for a JSON response.", { ...choice("1"), example: "1" })],
  content: { ...json(liveSchema, snapshot), "text/event-stream": { schema: string,
    example: "event: sync\ndata: " + JSON.stringify(snapshot) + "\n\n" } },
});
paths["/api/realtime"].get.responses[204] = { description: "No snapshot available" };
const tools = group("Tools", "Dishari AI and tool activity");
tools("post", "dishari", "askDishari", "Ask Dishari a campus question",
  object({ text: string, sources: list(object({ doc: string, url: string, page: integer, quote: string })) }),
  { text: "The example handbook lists the opening time as 9 am.",
    sources: [{ doc: "Sample handbook", url: "https://example.org/handbook.pdf", page: 3, quote: "Library opens at 9 am." }] },
  { description: "Uses the signed-in student's university. Only the last six conversation turns are considered.",
    errors: [400, 429, 503], body: [object({ question: text(1000),
      history: list(object({ from: choice("you", "dishari"), text: { ...string, maxLength: 1500 } })) }, ["question"]),
    { question: "When does the library open?", history: [] }] });
tools("post", "usage", "recordToolOpen", "Record a tool opening", ref("Success"), ok, {
  body: [object({ tool: { ...text(60), pattern: "^[a-z0-9-]+$" } }), { tool: "calculator" }], errors: [400, 429],
});

const admin = group("Administration", "Administrator access required on the live service");
const stats = object({ totalAccounts: integer, activeAccounts: integer, suspendedAccounts: integer,
  staffAccounts: integer, studentAccounts: integer, verifiedStudents: integer });
const daily = list(object({ day: string, n: integer }));
admin("get", "admin", "getAdminOverview", "Review moderation queues and analytics",
  object({ currentAdmin: object({ username: string, name: string }), verifications: rows, moderation: rows,
    audit: rows, spaces: list(ref("Space")), users: rows, reports: rows, userStats: stats,
    byKind: { type: "object", additionalProperties: integer },
    counts: object({ posts: integer, connections: integer, messages: integer, workspaces: integer }),
    analytics: object({ registrations: daily, heat: list(object({ d: integer, h: integer, n: integer })),
      sessions: object({ sessions: integer, users: integer, avgMin: { type: "number" }, medianMin: { type: "number" } }),
      daily, items: rows, tools: list(object({ tool: string, n: integer, users: integer })), toolDays: daily }) }),
  { currentAdmin: { username: "example_admin", name: "Demo administrator" },
    verifications: [], moderation: [], audit: [], spaces: [], users: [], reports: [], byKind: { marketplace: 1 },
    userStats: { totalAccounts: 3, activeAccounts: 3, suspendedAccounts: 0, staffAccounts: 1, studentAccounts: 2, verifiedStudents: 2 },
    counts: { posts: 4, connections: 1, messages: 5, workspaces: 2 },
    analytics: { registrations: [], heat: [], daily: [], items: [], tools: [], toolDays: [],
      sessions: { sessions: 3, users: 2, avgMin: 8, medianMin: 7 } } },
  { description: "Admins only. The example contains fabricated totals and empty queues.", errors: [403] });
admin("post", "admin", "adminAction", "Apply an administrative decision", ref("Success"), ok, {
  description: "Admins only. Choose an action and supply its target. The demo audit reset is disabled in production.",
  errors: [400, 403, 404],
  body: [{ oneOf: [
    object({ action: choice("verify"), id: text(80), decision: choice("approved", "rejected") }),
    object({ action: choice("moderate"), id: text(80), decision: choice("approved", "removed") }),
    object({ action: choice("toggle_space_official", "delete_space", "delete_job"), id: text(80) }),
    object({ action: choice("delete_reported_item", "dismiss_reports"), id: text(80), kind: string }, ["action", "id"]),
    object({ action: choice("toggle_suspend"), username: text(80) }),
    object({ action: choice("reset_audit") }),
  ] }, { action: "moderate", id: "sample-entry", decision: "approved" }],
});

export default {
  openapi: "3.0.3",
  info: { title: "UniVerse BD API", version: "1.1.0",
    description: "Student and administration endpoints. Examples are fictional. The live API uses HttpOnly session cookies. Importing this document into a client targets the live service." },
  servers: [{ url: "https://uni-verse-bd.up.railway.app", description: "UniVerse BD" }],
  security: [{ accessCookie: [] }],
  components: { schemas, securitySchemes: {
    accessCookie: { type: "apiKey", in: "cookie", name: "universe_access" },
    refreshCookie: { type: "apiKey", in: "cookie", name: "universe_refresh" },
  } },
  tags, paths,
};
