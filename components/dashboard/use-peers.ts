"use client";

// Who you are connected to, who asked you, and who you asked. With the API connected it lives on the server (this file
// keeps a copy and pushes your changes back); in demo mode it stays in this browser, as before.
import { useEffect, useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { useStored } from "@/components/dashboard/local-store";
import { initialPeers, students } from "@/components/dashboard/samples";

export type Peers = typeof initialPeers;
export type Person = { username: string; name: string; university: string; department: string; year: string; photo?: string };
export type PeopleLists = { connections: Person[]; incoming: Person[]; sent: Person[] };
type ApiPerson = Omit<Person, "photo"> & { avatarV: string | null };

const EMPTY: Peers = { connections: [], incoming: [], sent: [] };
let snap: Peers = EMPTY; // student ids, for the Find Peers cards
let people: PeopleLists | null = null; // everyone, including students who are not in the sample list
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

const idOf = (username: string) => students.find((s) => s.username === username)?.id;
const usernameOf = (id: string) => students.find((s) => s.id === id)?.username;
const toPerson = (p: ApiPerson): Person => ({
  username: p.username, name: p.name, university: p.university, department: p.department, year: p.year,
  // a student without an uploaded photo keeps the sample picture, if they have one
  photo: p.avatarV ? `${process.env.NEXT_PUBLIC_API_URL}/files/${encodeURIComponent(p.username)}/avatar?v=${p.avatarV}` : students.find((s) => s.username === p.username)?.avatar,
});

let inflight: Promise<void> | null = null;
export const refreshPeers = () =>
  (inflight ??= api<{ [K in keyof PeopleLists]: ApiPerson[] }>("/connections")
    .then((d) => {
      people = { connections: d.connections.map(toPerson), incoming: d.incoming.map(toPerson), sent: d.sent.map(toPerson) };
      const ids = (l: Person[]) => l.map((p) => idOf(p.username)).filter((x): x is string => !!x);
      snap = { connections: ids(people.connections), incoming: ids(people.incoming), sent: ids(people.sent) };
      emit();
    })
    .catch(() => {})
    .finally(() => {
      inflight = null;
    }));

const post = (id: string) => api("/connections", { method: "POST", body: { username: usernameOf(id) } });
const del = (username?: string) => api(`/connections?username=${encodeURIComponent(username ?? "")}`, { method: "DELETE" });

/** Same shape as useState: the new lists are shown at once, and the difference is sent to the server */
function setServer(next: Peers | ((p: Peers) => Peers)) {
  const cur = snap;
  const nxt = typeof next === "function" ? next(cur) : next;
  snap = nxt;
  emit();
  const calls: Promise<unknown>[] = [];
  nxt.sent.filter((id) => !cur.sent.includes(id)).forEach((id) => calls.push(post(id)));
  cur.sent.filter((id) => !nxt.sent.includes(id)).forEach((id) => calls.push(del(usernameOf(id))));
  // an incoming request that is now a connection was accepted; one that just vanished was declined
  cur.incoming.filter((id) => !nxt.incoming.includes(id)).forEach((id) => calls.push(nxt.connections.includes(id) ? post(id) : del(usernameOf(id))));
  cur.connections.filter((id) => !nxt.connections.includes(id)).forEach((id) => calls.push(del(usernameOf(id))));
  Promise.allSettled(calls).then(refreshPeers);
}

/** Drop-in for useStored("peers", initialPeers) */
export function usePeers(): [Peers, (next: Peers | ((p: Peers) => Peers)) => void] {
  const [local, setLocal] = useStored("peers", initialPeers);
  const server = useSyncExternalStore(subscribe, () => snap, () => EMPTY);
  useEffect(() => {
    if (!isDemo) refreshPeers();
  }, []);
  return isDemo ? [local, setLocal] : [server, setServer];
}

/** The people behind each list, with names and photos (null until the first answer) */
export function usePeople(): PeopleLists | null {
  const [local] = useStored("peers", initialPeers);
  const server = useSyncExternalStore(subscribe, () => people, () => null);
  useEffect(() => {
    if (!isDemo) refreshPeers();
  }, []);
  if (!isDemo) return server;
  const some = (ids: string[]) =>
    ids.flatMap((id) => students.find((s) => s.id === id) ?? []).map((s) => ({ username: s.username, name: s.name, university: s.university, department: s.department, year: s.year, photo: s.avatar }));
  return { connections: some(local.connections), incoming: some(local.incoming), sent: some(local.sent) };
}

/** Removes one connection by username (works for any student, not only the sample ones) */
export async function removeConnection(username: string, setLocal?: (f: (p: Peers) => Peers) => void) {
  if (isDemo) {
    const id = idOf(username);
    if (id && setLocal) setLocal((p) => ({ ...p, connections: p.connections.filter((x) => x !== id) }));
    return;
  }
  await del(username).catch(() => {});
  await refreshPeers();
}
