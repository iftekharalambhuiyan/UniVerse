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

export function emitBroadcastUpdate() {
  listeners().forEach((set) => set.forEach((cb) => cb()));
}

