"use client";

// Who you are connected to, who asked you, and who you asked. With the API connected it lives on the server (this file
// keeps a copy and pushes your changes back); in demo mode it uses a directed edge graph in localStorage so requests
// sent from one account arrive in the recipient's incoming requests and accepting connects both accounts.
import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { fetchCached, readCache, subscribeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import { initialPeers, students } from "@/components/dashboard/samples";
import { pushDemoNotification } from "@/components/dashboard/use-notifications";

export type Peers = typeof initialPeers;
export type Person = {
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  photo?: string;
};
type PeopleLists = {
  connections: Person[];
  incoming: Person[];
  sent: Person[];
};
type ApiPerson = Omit<Person, "photo"> & { avatarV: string | null };

const EMPTY: Peers = { connections: [], incoming: [], sent: [] };
let snap: Peers = EMPTY; // student ids, for the Find Peers cards
let people: PeopleLists | null = null; // everyone, including students who are not in the sample list
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (
  listeners.add(l), () => void listeners.delete(l)
);

const idOf = (username: string) =>
  students.find((s) => s.username.toLowerCase() === username.toLowerCase())?.id ??
  username;
const usernameOf = (id: string) =>
  students.find((s) => s.id === id)?.username ?? id;

// ---- Demo directed edge graph (from -> to) ----

type Edge = { from: string; to: string; status: "pending" | "accepted" };
const GRAPH_KEY = "universe:demo-peer-graph-v1";
const GRAPH_EVENT = "universe:demo-peer-graph-updated";

function initialEdges(): Edge[] {
  const edges: Edge[] = [];
  for (const id of initialPeers.connections) {
    const u = usernameOf(id);
    if (u) edges.push({ from: u, to: "tanvir_01", status: "accepted" });
  }
  for (const id of initialPeers.incoming) {
    const u = usernameOf(id);
    if (u) edges.push({ from: u, to: "tanvir_01", status: "pending" });
  }
  for (const id of initialPeers.sent) {
    const u = usernameOf(id);
    if (u) edges.push({ from: "tanvir_01", to: u, status: "pending" });
  }
  return edges;
}

function readGraph(): Edge[] {
  if (typeof window === "undefined") return initialEdges();
  try {
    const raw = localStorage.getItem(GRAPH_KEY);
    return raw ? (JSON.parse(raw) as Edge[]) : initialEdges();
  } catch {
    return initialEdges();
  }
}

function writeGraph(next: Edge[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GRAPH_KEY, JSON.stringify(next));
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel("universe:realtime");
      ch.postMessage({ type: "demo-peers" });
      ch.close();
    }
  } catch {}
  dispatchEvent(new Event(GRAPH_EVENT));
}

function resolveDemoPerson(username: string): Person {
  const u = username.toLowerCase();
  if (u === "tanvir_01") {
    return {
      username: "tanvir_01",
      name: "Tanvir Ahmed",
      university: "BUET",
      department: "Computer Science and Engineering (CSE)",
      year: "2nd year",
    };
  }
  const s = students.find((x) => x.username.toLowerCase() === u);
  if (s) {
    return {
      username: s.username,
      name: s.name,
      university: s.university,
      department: s.department,
      year: s.year,
      photo: s.avatar,
    };
  }
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("universe:demo-accounts-v1");
    if (raw) {
      const accs = JSON.parse(raw) as {
        name: string;
        username: string;
        university: string;
        department: string;
        year: string;
      }[];
      const found = accs.find((a) => a.username.toLowerCase() === u);
      if (found) return found;
    }
  } catch {}
  }
  return {
    username,
    name: username,
    university: "UniVerse",
    department: "Student",
    year: "",
  };
}

export function resolveDemoStudent(idOrUsername: string) {
  const key = idOrUsername.toLowerCase();
  const fromSample = students.find(
    (s) => s.id.toLowerCase() === key || s.username.toLowerCase() === key,
  );
  if (fromSample) return fromSample;
  const p = resolveDemoPerson(usernameOf(idOrUsername) ?? idOrUsername);
  return {
    id: p.username,
    name: p.name,
    username: p.username,
    university: p.university,
    department: p.department,
    year: p.year,
    skills: [] as string[],
    lookingFor: "Collaboration",
    bio: "",
    avatar: p.photo ?? "/people/tanvir.hasan.jpg",
  };
}

function demoPeopleFor(meUsername: string): PeopleLists {
  const meL = meUsername.toLowerCase();
  const edges = readGraph();
  const connections: Person[] = [];
  const incoming: Person[] = [];
  const sent: Person[] = [];
  const seenConn = new Set<string>();

  for (const e of edges) {
    const f = e.from.toLowerCase();
    const t = e.to.toLowerCase();
    if (f !== meL && t !== meL) continue;
    const other = f === meL ? e.to : e.from;
    const otherL = other.toLowerCase();
    if (e.status === "accepted") {
      if (!seenConn.has(otherL)) {
        seenConn.add(otherL);
        connections.push(resolveDemoPerson(other));
      }
    } else if (t === meL) {
      incoming.push(resolveDemoPerson(other));
    } else {
      sent.push(resolveDemoPerson(other));
    }
  }
  return { connections, incoming, sent };
}

function demoPeersFor(meUsername: string): Peers {
  const lists = demoPeopleFor(meUsername);
  const toId = (p: Person) => idOf(p.username) ?? p.username;
  return {
    connections: lists.connections.map(toId),
    incoming: lists.incoming.map(toId),
    sent: lists.sent.map(toId),
  };
}

function setDemoPeers(
  meUsername: string,
  next: Peers | ((p: Peers) => Peers),
) {
  const meL = meUsername.toLowerCase();
  const cur = demoPeersFor(meUsername);
  const nxt = typeof next === "function" ? next(cur) : next;
  let edges = readGraph();

  const samePair = (e: Edge, otherU: string) => {
    const f = e.from.toLowerCase();
    const t = e.to.toLowerCase();
    const oL = otherU.toLowerCase();
    return (f === meL && t === oL) || (f === oL && t === meL);
  };

  // Sent added
  for (const id of nxt.sent.filter((x) => !cur.sent.includes(x))) {
    const otherU = usernameOf(id) ?? id;
    const existing = edges.find((e) => samePair(e, otherU));
    if (existing) {
      if (existing.status === "pending" && existing.to.toLowerCase() === meL) {
        edges = edges.map((e) =>
          e === existing ? { ...e, status: "accepted" } : e,
        );
        pushDemoNotification(otherU, {
          kind: "connection_accepted",
          actorUsername: meUsername,
          title: `${resolveDemoPerson(meUsername).name} accepted your connection request`,
          href: "/connections",
        });
      }
    } else {
      edges = [...edges, { from: meUsername, to: otherU, status: "pending" }];
    }
  }
  // Sent cancelled
  for (const id of cur.sent.filter((x) => !nxt.sent.includes(x))) {
    const otherU = usernameOf(id) ?? id;
    edges = edges.filter(
      (e) => !(e.status === "pending" && e.from.toLowerCase() === meL && e.to.toLowerCase() === otherU.toLowerCase()),
    );
  }
  // Incoming accepted or declined
  for (const id of cur.incoming.filter((x) => !nxt.incoming.includes(x))) {
    const otherU = usernameOf(id) ?? id;
    if (nxt.connections.includes(id)) {
      edges = edges.map((e) =>
        e.status === "pending" && e.from.toLowerCase() === otherU.toLowerCase() && e.to.toLowerCase() === meL
          ? { ...e, status: "accepted" }
          : e,
      );
      pushDemoNotification(otherU, {
        kind: "connection_accepted",
        actorUsername: meUsername,
        title: `${resolveDemoPerson(meUsername).name} accepted your connection request`,
        href: "/connections",
      });
    } else {
      edges = edges.filter(
        (e) => !(e.status === "pending" && e.from.toLowerCase() === otherU.toLowerCase() && e.to.toLowerCase() === meL),
      );
    }
  }
  // Connection removed
  for (const id of cur.connections.filter((x) => !nxt.connections.includes(x))) {
    const otherU = usernameOf(id) ?? id;
    edges = edges.filter((e) => !(e.status === "accepted" && samePair(e, otherU)));
  }

  writeGraph(edges);
}

const subscribeGraph = (cb: () => void) => {
  addEventListener(GRAPH_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(GRAPH_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

// ---- Server sync (when API is connected) ----

const toPerson = (p: ApiPerson): Person => ({
  username: p.username,
  name: p.name,
  university: p.university,
  department: p.department,
  year: p.year,
  // a student without an uploaded photo keeps the sample picture, if they have one
  photo: p.avatarV
    ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(p.username)}/avatar?v=${p.avatarV}`
    : students.find((s) => s.username === p.username)?.avatar,
});

let inflight: Promise<void> | null = null;
let peersFetchedAt = 0;

function applyConnections(d: { [K in keyof PeopleLists]: ApiPerson[] }) {
  peersFetchedAt = Date.now();
  people = {
    connections: d.connections.map(toPerson),
    incoming: d.incoming.map(toPerson),
    sent: d.sent.map(toPerson),
  };
  const ids = (l: Person[]) =>
    l.map((p) => idOf(p.username)).filter((x): x is string => !!x);
  snap = {
    connections: ids(people.connections),
    incoming: ids(people.incoming),
    sent: ids(people.sent),
  };
  emit();
}

export const refreshPeers = (force = false) => {
  if (isDemo) return Promise.resolve();
  if (!force) {
    const cached = readCache<{ [K in keyof PeopleLists]: ApiPerson[] }>("connections");
    if (cached && (!people || Date.now() - peersFetchedAt < 10_000)) {
      applyConnections(cached);
      if (Date.now() - peersFetchedAt < 10_000) return Promise.resolve();
    }
  }
  return (inflight ??= fetchCached(
    "connections",
    () => api<{ [K in keyof PeopleLists]: ApiPerson[] }>("/connections"),
    force ? 0 : 10_000,
  )
    .then((d) => {
      applyConnections(d);
    })
    .catch(() => {})
    .finally(() => {
      inflight = null;
    }));
};

function resetPeersMemory() {
  snap = EMPTY;
  people = null;
  peersFetchedAt = 0;
  inflight = null;
  emit();
}

if (typeof window !== "undefined") {
  subscribeCache("connections", () => {
    const cached = readCache<{ [K in keyof PeopleLists]: ApiPerson[] }>("connections");
    if (cached) applyConnections(cached);
    else resetPeersMemory();
  });
  window.addEventListener("universe:signed-out", resetPeersMemory);
  const syncOnReturn = () => {
    if (isDemo || document.visibilityState === "hidden") return;
    if (Date.now() - peersFetchedAt > 2_000) void refreshPeers(true);
  };
  window.addEventListener("focus", syncOnReturn);
  document.addEventListener("visibilitychange", syncOnReturn);
}

const post = (id: string) =>
  api("/connections", { method: "POST", body: { username: usernameOf(id) } });
const del = (username?: string) =>
  api(`/connections?username=${encodeURIComponent(username ?? "")}`, {
    method: "DELETE",
  });

/** Same shape as useState: the new lists are shown at once, and the difference is sent to the server */
function setServer(next: Peers | ((p: Peers) => Peers)) {
  const cur = snap;
  const nxt = typeof next === "function" ? next(cur) : next;
  snap = nxt;
  emit();
  const calls: Promise<unknown>[] = [];
  nxt.sent
    .filter((id) => !cur.sent.includes(id))
    .forEach((id) => calls.push(post(id)));
  cur.sent
    .filter((id) => !nxt.sent.includes(id))
    .forEach((id) => calls.push(del(usernameOf(id))));
  // an incoming request that is now a connection was accepted; one that just vanished was declined
  cur.incoming
    .filter((id) => !nxt.incoming.includes(id))
    .forEach((id) =>
      calls.push(nxt.connections.includes(id) ? post(id) : del(usernameOf(id))),
    );
  cur.connections
    .filter((id) => !nxt.connections.includes(id))
    .forEach((id) => calls.push(del(usernameOf(id))));
  Promise.allSettled(calls).then((results) => {
    const rejected = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    if (rejected && typeof window !== "undefined") {
      const msg =
        rejected.reason instanceof Error
          ? rejected.reason.message
          : "Could not update connection.";
      window.dispatchEvent(new CustomEvent("universe:peers-error", { detail: msg }));
    }
    return refreshPeers(true);
  });
}

/** Drop-in for useStored("peers", initialPeers) */
export function usePeers(): [
  Peers,
  (next: Peers | ((p: Peers) => Peers)) => void,
] {
  const profile = useProfile();
  const demoRaw = useSyncExternalStore(
    subscribeGraph,
    () => (isDemo ? JSON.stringify(demoPeersFor(profile.username)) : ""),
    () => "",
  );
  const server = useSyncExternalStore(
    subscribe,
    () => snap,
    () => EMPTY,
  );
  useEffect(() => {
    if (!isDemo) refreshPeers();
  }, []);
  if (isDemo) {
    let parsed: Peers = EMPTY;
    try {
      if (demoRaw) parsed = JSON.parse(demoRaw) as Peers;
    } catch {}
    return [parsed, (next) => setDemoPeers(profile.username, next)];
  }
  return [server, setServer];
}

/** The people behind each list, with names and photos (null until the first answer) */
export function usePeople(): PeopleLists | null {
  const profile = useProfile();
  const demoRaw = useSyncExternalStore(
    subscribeGraph,
    () => (isDemo ? JSON.stringify(demoPeopleFor(profile.username)) : ""),
    () => "",
  );
  const server = useSyncExternalStore(
    subscribe,
    () => people,
    () => null,
  );
  useEffect(() => {
    if (!isDemo) refreshPeers();
  }, []);
  if (!isDemo) return server;
  try {
    return demoRaw
      ? (JSON.parse(demoRaw) as PeopleLists)
      : { connections: [], incoming: [], sent: [] };
  } catch {
    return { connections: [], incoming: [], sent: [] };
  }
}

/** Removes one connection by username (works for any student, not only the sample ones) */
export async function removeConnection(
  username: string,
  setLocal?: (f: (p: Peers) => Peers) => void,
) {
  if (isDemo) {
    const id = idOf(username) ?? username;
    if (setLocal) {
      setLocal((p) => ({
        ...p,
        connections: p.connections.filter((x) => x !== id),
      }));
    } else {
      const oL = username.toLowerCase();
      writeGraph(
        readGraph().filter(
          (e) =>
            !(
              e.status === "accepted" &&
              (e.from.toLowerCase() === oL || e.to.toLowerCase() === oL)
            ),
        ),
      );
    }
    return;
  }
  await del(username).catch(() => {});
  await refreshPeers(true);
}
