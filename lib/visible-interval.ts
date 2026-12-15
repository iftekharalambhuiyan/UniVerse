/** setInterval that does nothing while the tab is hidden and fires once when it comes back. Returns a cleanup. */
export function visibleInterval(fn: () => void, ms: number): () => void {
  const id = setInterval(() => document.visibilityState === "visible" && fn(), ms);
  const onShow = () => document.visibilityState === "visible" && fn();
  document.addEventListener("visibilitychange", onShow);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", onShow);
  };
}
