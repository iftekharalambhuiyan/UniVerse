// Calls to the backend with the session cookies. A 401 first tries /auth/refresh (the 15-minute access token ran out)
// and repeats the call once; if that fails too, the person has to sign in again.
const RAW_API = process.env.NEXT_PUBLIC_API_URL;

export function getApiBase() {
  if (!RAW_API) return RAW_API;
  if (typeof window !== "undefined" && /^https?:\/\/[^/]+\.vercel\.app\/api\/?$/i.test(RAW_API)) {
    return "/api";
  }
  return RAW_API;
}

// Keep API resolved dynamically per-environment so all Vercel domain aliases stay same-origin
const apiUrl = (path: string) => `${getApiBase()}${path}`;

export class ApiFail extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// every call that gets a 401 at the same time shares one refresh: a refresh token only works once
let refreshing: Promise<boolean> | null = null;
const refresh = () =>
  (refreshing ??= fetch(apiUrl("/auth/refresh"), { method: "POST", credentials: "include" })
    .then((r) => r.ok, () => false)
    .finally(() => {
      refreshing = null;
    }));

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const go = () =>
    fetch(apiUrl(path), {
      method: init.method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  let res = await go();
  if (res.status === 401 && (await refresh())) res = await go();
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFail(res.status, typeof data?.detail === "string" ? data.detail : "Something went wrong. Try again.");
  return data as T;
}

/** Ends the session on the server. keepalive lets it finish even while the page navigates away. */
export const signOut = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("universe:signed-out"));
  if (RAW_API) fetch(apiUrl("/auth/sign-out"), { method: "POST", credentials: "include", keepalive: true }).catch(() => {});
};

/** A form upload (the browser sets the multipart boundary itself, so no JSON Content-Type); same refresh-and-retry as api() */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const go = () => fetch(apiUrl(path), { method: "POST", credentials: "include", body: form });
  let res = await go();
  if (res.status === 401 && (await refresh())) res = await go();
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFail(res.status, typeof data?.detail === "string" ? data.detail : "Upload failed. Try again.");
  return data as T;
}
