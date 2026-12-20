const g = globalThis as unknown as {
  universeUserListeners?: Map<string, Set<() => void>>;
};

function listeners() {
  return (g.universeUserListeners ??= new Map<string, Set<() => void>>());
}

export function subscribeUserEvents(userId: string, cb: () => void) {
  const map = listeners();
  let set = map.get(userId);
  if (!set) {
    set = new Set();
    map.set(userId, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
    if (set && set.size === 0) map.delete(userId);
  };
}

export function emitUserUpdate(userId: string) {
  listeners().get(userId)?.forEach((cb) => cb());
}

// shortcut: typing state lives in this server's memory, fine for one instance; move it to the database or Redis when scaling out.
const typingAt = ((globalThis as unknown as { universeTyping?: Map<string, number> }).universeTyping ??= new Map<string, number>());
const TYPING_MS = 5000;

/** `from` is typing a message to `to` right now */
export function setTyping(from: string, to: string, on = true) {
  if (on) typingAt.set(`${from}>${to}`, Date.now());
  else typingAt.delete(`${from}>${to}`);
}

/** Whether `from` typed to `to` in the last few seconds */
export function isTyping(from: string, to: string) {
  const at = typingAt.get(`${from}>${to}`);
  return at !== undefined && Date.now() - at < TYPING_MS;
}

export function emitBroadcastUpdate() {
  listeners().forEach((set) => set.forEach((cb) => cb()));
}

