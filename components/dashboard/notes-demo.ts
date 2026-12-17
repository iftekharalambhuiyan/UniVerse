import type { Item } from "@/components/dashboard/notes-ui";
import { students } from "@/components/dashboard/samples";

type DemoWorkspace = { id: string; name: string };
export type DemoNode = Item & {
  wsId: string;
  parent: string | null;
  body?: string;
  fileData?: string;
  sharedWith?: string[];
};

type DemoNotesStore = {
  workspaces: DemoWorkspace[];
  nodes: DemoNode[];
};

const KEY = "universe:demo-notes-v1";
export const DEMO_NOTES_EVENT = "universe:demo-notes-changed";
const now = new Date().toISOString();

const INITIAL_STORE: DemoNotesStore = {
  workspaces: [{ id: "ws1", name: "BUET · Semester 4" }],
  nodes: [
    {
      id: "dn1",
      wsId: "ws1",
      parent: null,
      kind: "folder",
      name: "CSE 205 · Data Structures",
      size: null,
      updated: now,
      shares: 1,
      sharedWith: ["nafisa.r"],
    },
    {
      id: "dn2",
      wsId: "ws1",
      parent: "dn1",
      kind: "note",
      name: "AVL Trees & Heapify",
      size: null,
      updated: now,
      body: "1. Balance factor = height(left) - height(right) in {-1, 0, 1}.\n2. LL -> single right rotation; LR -> left then right.\n3. Build-heap runs in O(n) bottom-up.",
      shares: 0,
      sharedWith: [],
    },
    {
      id: "dn3",
      wsId: "ws1",
      parent: "dn1",
      kind: "note",
      name: "Midterm Formula Sheet",
      size: null,
      updated: now,
      body: "Master Theorem: T(n) = aT(n/b) + f(n).\nCompare f(n) against n^(log_b a) for cases 1, 2, and 3.",
      shares: 0,
      sharedWith: [],
    },
    {
      id: "dn4",
      wsId: "ws1",
      parent: null,
      kind: "note",
      name: "Lab Report 4 Checklist",
      size: null,
      updated: now,
      body: "- Zip source files + PDF report\n- Name archive with Student ID\n- Upload on course portal before Sunday 11:59 pm",
      shares: 1,
      sharedWith: ["rafi_h"],
    },
  ],
};

export function readDemoNotes(): DemoNotesStore {
  if (typeof window === "undefined") return INITIAL_STORE;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DemoNotesStore) : INITIAL_STORE;
  } catch {
    return INITIAL_STORE;
  }
}

export function writeDemoNotes(next: DemoNotesStore) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    dispatchEvent(new Event(DEMO_NOTES_EVENT));
  } catch {}
}

export const DEMO_SHARED_WITH_ME: (Item & {
  username: string;
  owner: string;
  avatarV: string | null;
  body: string;
})[] = [
  {
    id: "swm1",
    kind: "note",
    name: "CSE 205 · Graph Algorithms Summary",
    size: null,
    updated: now,
    shares: 1,
    username: "nafisa.r",
    owner: "Nafisa Rahman",
    avatarV: "/people/nafisa.rahman.jpg",
    body: "BFS: shortest path in unweighted graphs, O(V + E).\nDijkstra: non-negative edge weights, O((V + E) log V) with min-heap.\nTopological sort: Kahn's algorithm or DFS finish times on DAGs.",
  },
  {
    id: "swm2",
    kind: "note",
    name: "EEE 201 · Op-Amp Golden Rules",
    size: null,
    updated: now,
    shares: 1,
    username: "rafi_h",
    owner: "Rafi Hasan",
    avatarV: "/people/rafi.hasan.jpg",
    body: "Ideal op-amp assumptions with negative feedback:\n1. Zero input current (I+ = I- = 0).\n2. Virtual short (V+ = V-).\nInverting gain: -Rf / Rin; Non-inverting gain: 1 + Rf / R1.",
  },
];

export const demoConnections: { username: string; name: string; avatarV: string | null }[] =
  students.slice(0, 4).map((s) => ({
    username: s.username,
    name: s.name,
    avatarV: s.avatar ?? null,
  }));
