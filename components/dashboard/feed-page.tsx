"use client";

// Feed: posts (text and pictures) by you and your connections, newest first, loading more as you scroll. One reaction
// each, comments, and a larger view of the pictures. Everything is stored on the server.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, MessageCircle, Newspaper, Send, Trash2, X } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage, InlineLoader } from "@/components/dashboard/feature-ui";
import { avatarUrl, useMe } from "@/components/dashboard/use-me";
import { api, apiUpload } from "@/lib/api";
import { fetchCached, readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { REACTIONS } from "@/lib/feed-options";

const MAX_IMAGES = 4;
const MAX_IMAGE_MB = 8;
const API = process.env.NEXT_PUBLIC_API_URL;

type Who = { username: string; name: string; avatarV: string | null };
type Pic = { id: string; w: number; h: number };
type Post = Who & {
  id: string; body: string; createdAt: string; university: string; images: Pic[] | null;
  reactions: Record<string, number> | null; mine: string | null; comments: number;
};
type Comment = Who & { id: string; body: string; createdAt: string };

const photo = (p: Who) =>
  !p.avatarV
    ? undefined
    : p.avatarV.startsWith("/") || p.avatarV.startsWith("data:")
      ? p.avatarV
      : `${API}/files/${encodeURIComponent(p.username)}/avatar?v=${p.avatarV}`;
const src = (id: string) =>
  id.startsWith("/") || id.startsWith("data:") ? id : `${API}/feed/images/${id}`;

const DEMO_POSTS_KEY = "universe:demo-feed-posts";
const DEMO_COMMENTS_KEY = "universe:demo-feed-comments";

const INITIAL_DEMO_POSTS: Post[] = [
  {
    id: "df1",
    username: "nafisa.r",
    name: "Nafisa Rahman",
    avatarV: "/people/nafisa.rahman.jpg",
    university: "BUET",
    createdAt: new Date(Date.now() - 35 * 60000).toISOString(),
    body: "Uploaded our CSE 205 AVL tree & heapify notes to Shared Notes. Good luck to everyone prepping for Thursday's class test!",
    images: [{ id: "/campus/buet.webp", w: 1200, h: 800 }],
    reactions: { like: 14, celebrate: 4 },
    mine: null,
    comments: 2,
  },
  {
    id: "df2",
    username: "rafi_h",
    name: "Rafi Hasan",
    avatarV: "/people/rafi.hasan.jpg",
    university: "BUET",
    createdAt: new Date(Date.now() - 3 * 3600000).toISOString(),
    body: "Anyone heading from Mirpur 10 towards campus around 8:10 tomorrow? We have 2 seats left in our commute group.",
    images: null,
    reactions: { like: 7, helpful: 3 },
    mine: null,
    comments: 1,
  },
  {
    id: "df3",
    username: "sadia.islam",
    name: "Sadia Islam",
    avatarV: "/people/sadia.islam.jpg",
    university: "DU",
    createdAt: new Date(Date.now() - 22 * 3600000).toISOString(),
    body: "Finished cleaning the household survey dataset in Stata. Looking for a teammate comfortable with Python or R for the visualization sprint.",
    images: null,
    reactions: { like: 11 },
    mine: null,
    comments: 0,
  },
];

const INITIAL_DEMO_COMMENTS: Record<string, Comment[]> = {
  df1: [
    {
      id: "dc1",
      username: "rafi_h",
      name: "Rafi Hasan",
      avatarV: "/people/rafi.hasan.jpg",
      body: "These rotation diagrams saved me, thanks Nafisa!",
      createdAt: new Date(Date.now() - 20 * 60000).toISOString(),
    },
    {
      id: "dc2",
      username: "sadia.islam",
      name: "Sadia Islam",
      avatarV: "/people/sadia.islam.jpg",
      body: "Shared with our study group too.",
      createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
    },
  ],
  df2: [
    {
      id: "dc3",
      username: "mahin_c",
      name: "Mahin Chowdhury",
      avatarV: "/people/mahin.chowdhury.jpg",
      body: "I'm in if there's still a spot!",
      createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
  ],
};
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
const card = "rounded-3xl border border-border/70 bg-surface shadow-[0_8px_30px_-12px_rgba(10,22,51,0.35)] transition-shadow hover:shadow-[0_14px_40px_-12px_rgba(10,22,51,0.5)]";

const DEMO_POSTS_EVENT = "universe:demo-feed-changed";
const subscribeDemoPosts = (cb: () => void) => {
  addEventListener(DEMO_POSTS_EVENT, cb);
  addEventListener("storage", cb);
  return () => {
    removeEventListener(DEMO_POSTS_EVENT, cb);
    removeEventListener("storage", cb);
  };
};

export function FeedPage() {
  const showToast = useToast();
  const me = useMe();
  const initialFeed = isDemo ? null : readCache<{ posts: Post[]; next: string | null }>("feed");
  const [apiPosts, setApiPosts] = useState<Post[] | null>(() => initialFeed?.posts ?? null);
  const [next, setNext] = useState<string | null>(() => initialFeed?.next ?? null); // cursor for the next page; null = no more
  const [loading, setLoading] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const fail = useCallback((e: unknown) => showToast({ body: (e as Error).message }), [showToast]);

  const demoRaw = useSyncExternalStore(
    subscribeDemoPosts,
    () => (isDemo ? (localStorage.getItem(DEMO_POSTS_KEY) ?? "__init__") : null),
    () => null,
  );
  const demoPosts: Post[] | null = isDemo
    ? demoRaw === null
      ? null
      : demoRaw === "__init__"
        ? INITIAL_DEMO_POSTS
        : (() => {
            try {
              return JSON.parse(demoRaw) as Post[];
            } catch {
              return INITIAL_DEMO_POSTS;
            }
          })()
    : null;

  const load = useCallback(
    (cursor: string | null, force = false) => {
      if (busy.current) return;
      busy.current = true;
      setLoading(true);
      const req = cursor
        ? api<{ posts: Post[]; next: string | null }>(`/feed?before=${cursor}`)
        : fetchCached<{ posts: Post[]; next: string | null }>(
            "feed",
            () => api<{ posts: Post[]; next: string | null }>("/feed"),
            force ? 0 : 20_000,
          );
      req
        .then((r) => {
          if (!cursor) writeCache("feed", r);
          setApiPosts((p) => [...(cursor ? (p ?? []) : []), ...r.posts]);
          setNext(r.next);
        }, fail)
        .finally(() => {
          busy.current = false;
          setLoading(false);
        });
    },
    [fail],
  );
  useEffect(() => {
    if (isDemo) return;
    load(null);
  }, [load]);

  const posts = isDemo ? demoPosts : apiPosts;

  // Endless scroll: when the marker under the last post comes into view, fetch the next page
  useEffect(() => {
    const el = end.current;
    if (!el || !next) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && load(next), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [next, load, posts]);

  const saveDemoPosts = (updater: (cur: Post[]) => Post[]) => {
    const nextPosts = updater(demoPosts ?? INITIAL_DEMO_POSTS);
    try {
      localStorage.setItem(DEMO_POSTS_KEY, JSON.stringify(nextPosts));
      dispatchEvent(new Event(DEMO_POSTS_EVENT));
    } catch {}
  };
  const setPosts = setApiPosts;

  return (
    <FeaturePage id="feed" title="Feed" description="What you and your connections are sharing.">
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-5">
        <Composer
          me={me}
          onPosted={(demoPost) => {
            if (isDemo && demoPost) saveDemoPosts((l) => [demoPost, ...l]);
            else load(null, true);
          }}
        />
        {posts === null ? (
          <>
            <InlineLoader label="Loading feed…" />
            <Skeleton />
            <Skeleton />
          </>
        ) : posts.length === 0 ? (
          <Blank title="Nothing here yet" body="Posts by you and your connections show up here. Connect with students in Find Peers, or share the first post." />
        ) : (
          posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              mine={isDemo ? p.username === (me?.username ?? "tanvir_01") || p.id.startsWith("demo-") : p.username === me?.username}
              onChange={(patch) => {
                if (isDemo) saveDemoPosts((l) => l.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
                else setPosts((l) => l?.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) ?? null);
              }}
              onDelete={() => {
                if (isDemo) saveDemoPosts((l) => l.filter((x) => x.id !== p.id));
                else api(`/feed/${p.id}`, { method: "DELETE" }).then(() => setPosts((l) => l?.filter((x) => x.id !== p.id) ?? null), fail);
              }}
            />
          ))
        )}
        <div ref={end} className="py-6 text-center">
          {loading && posts !== null ? (
            <Text type="supporting" color="secondary">Loading more…</Text>
          ) : posts && posts.length > 0 && !next ? (
            <Text type="supporting" color="secondary">You&apos;re all caught up.</Text>
          ) : null}
        </div>
      </div>
    </FeaturePage>
  );
}

function Blank({ title, body }: { title: string; body: string }) {
  return (
    <div className={`${card} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
      <span className="grid size-14 place-items-center rounded-full bg-accent/15 text-accent">
        <Newspaper className="size-7" aria-hidden />
      </span>
      <span className="text-[17px] font-semibold text-primary">{title}</span>
      <Text type="supporting" color="secondary">{body}</Text>
    </div>
  );
}

function Skeleton() {
  return (
    <div className={`${card} flex animate-pulse flex-col gap-4 p-4`} aria-hidden>
      <div className="flex items-center gap-3">
        <span className="size-11 rounded-full bg-border/70" />
        <span className="flex flex-col gap-2">
          <span className="h-3 w-32 rounded bg-border/70" />
          <span className="h-3 w-20 rounded bg-border/50" />
        </span>
      </div>
      <span className="h-3 w-full rounded bg-border/60" />
      <span className="h-3 w-2/3 rounded bg-border/60" />
      <span className="h-48 w-full rounded-xl bg-border/50" />
    </div>
  );
}

/** Write a post: text, and up to four pictures with previews */
function Composer({ me, onPosted }: { me: ReturnType<typeof useMe>; onPosted: (demoPost?: Post) => void }) {
  const showToast = useToast();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [posting, setPosting] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const add = (list: FileList | null) => {
    const ok = Array.from(list ?? []).filter((f) => {
      if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return showToast({ body: `${f.name}: use a PNG, JPEG or WebP picture.` }), false;
      if (f.size > MAX_IMAGE_MB * 1048576) return showToast({ body: `${f.name} is too big (max ${MAX_IMAGE_MB} MB).` }), false;
      return true;
    });
    if (files.length + ok.length > MAX_IMAGES) showToast({ body: `You can add up to ${MAX_IMAGES} pictures.` });
    setFiles((l) => [...l, ...ok].slice(0, MAX_IMAGES));
    if (pick.current) pick.current.value = "";
  };
  const publish = async () => {
    setPosting(true);
    if (isDemo) {
      const toDataUrl = (f: File) =>
        new Promise<Pic>((resolve) => {
          const r = new FileReader();
          r.onload = () => resolve({ id: typeof r.result === "string" ? r.result : "", w: 800, h: 600 });
          r.readAsDataURL(f);
        });
      const pics = files.length ? await Promise.all(files.map(toDataUrl)) : null;
      const demoPost: Post = {
        id: `demo-${Date.now()}`,
        username: me?.username ?? "tanvir_01",
        name: me?.name ?? "Tanvir Ahmed",
        avatarV: null,
        university: me?.university ?? "BUET",
        createdAt: new Date().toISOString(),
        body: text.trim(),
        images: pics && pics.length ? pics : null,
        reactions: null,
        mine: null,
        comments: 0,
      };
      setText("");
      setFiles([]);
      setPosting(false);
      onPosted(demoPost);
      return;
    }
    const form = new FormData();
    form.append("body", text.trim());
    files.forEach((f) => form.append("images", f));
    apiUpload("/feed", form)
      .then(() => (setText(""), setFiles([]), onPosted()), (e) => showToast({ body: (e as Error).message }))
      .finally(() => setPosting(false));
  };
  const can = (text.trim() || files.length > 0) && !posting;

  return (
    <div className={`${card} p-5`}>
      <div className="flex gap-4">
        <Avatar name={me?.name ?? "You"} src={avatarUrl(me)} size={48} />
        <textarea
          aria-label="New post"
          placeholder={`What's on your mind${me ? `, ${me.name.split(" ")[0]}` : ""}?`}
          value={text}
          rows={text.length > 120 || files.length ? 4 : 2}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          className="min-h-12 w-full resize-none bg-transparent pt-2.5 text-[17px] leading-relaxed text-primary placeholder:text-secondary focus:outline-none"
        />
      </div>
      {urls.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2 pl-16">
          {urls.map((u, i) => (
            <div key={u} className="relative aspect-square overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt={`Picture ${i + 1} to post`} className="size-full object-cover" />
              <button
                type="button"
                aria-label={`Remove picture ${i + 1}`}
                onClick={() => setFiles((l) => l.filter((_, j) => j !== i))}
                className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/65 text-white hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 pl-16">
        <div className="flex items-center gap-2">
          <Button label="Photo" size="sm" variant="ghost" icon={<ImagePlus className="size-4 text-emerald-500" />} onClick={() => pick.current?.click()} isDisabled={files.length >= MAX_IMAGES} />
          <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" aria-label="Add pictures" onChange={(e) => add(e.target.files)} />
          {text.length > 1800 && <Text type="supporting" color="secondary">{2000 - text.length} left</Text>}
        </div>
        <Button label={posting ? "Posting…" : "Post"} variant="primary" onClick={publish} isDisabled={!can} />
      </div>
    </div>
  );
}

/** The pictures of a post: one big, two side by side, or a grid; click one to see it larger */
function Pictures({ images, name }: { images: Pic[]; name: string }) {
  const [at, setAt] = useState<number | null>(null);
  const n = images.length;
  const tile = (p: Pic, i: number, cls: string) => (
    <button key={p.id} type="button" onClick={() => setAt(i)} aria-label={`Open picture ${i + 1} of ${n} by ${name}`} className={`group relative overflow-hidden focus-visible:outline-2 focus-visible:outline-accent ${cls}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(p.id)} alt={`Picture ${i + 1} by ${name}`} loading="lazy" width={p.w} height={p.h} className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
    </button>
  );
  return (
    <>
      {n === 1 ? (
        <div style={{ aspectRatio: Math.min(1.8, Math.max(1.1, images[0].w / images[0].h)) }} className="flex max-h-[380px] overflow-hidden">{tile(images[0], 0, "w-full")}</div>
      ) : n === 3 ? (
        <div className="grid h-[380px] grid-cols-2 grid-rows-2 gap-1 sm:h-[480px]">
          {tile(images[0], 0, "row-span-2")}
          {tile(images[1], 1, "")}
          {tile(images[2], 2, "")}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-1">{images.map((p, i) => tile(p, i, "aspect-square"))}</div>
      )}
      {at !== null && (
        <Dialog isOpen onOpenChange={(o) => !o && setAt(null)} width={920}>
          <DialogHeader title={n > 1 ? `Picture ${at + 1} of ${n}` : `Picture by ${name}`} onOpenChange={() => setAt(null)} />
          <div className="relative flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(images[at].id)} alt={`Picture ${at + 1} by ${name}`} className="max-h-[75vh] w-auto max-w-full rounded-lg object-contain" />
            {n > 1 && (
              <>
                <button type="button" aria-label="Previous picture" onClick={() => setAt((at + n - 1) % n)} className="absolute left-2 grid size-10 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-accent">
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
                <button type="button" aria-label="Next picture" onClick={() => setAt((at + 1) % n)} className="absolute right-2 grid size-10 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-accent">
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}

function PostCard({ post, mine, onChange, onDelete }: { post: Post; mine: boolean; onChange: (p: Partial<Post>) => void; onDelete: () => void }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const me = useMe();
  const fail = (e: unknown) => showToast({ body: (e as Error).message });
  const total = Object.values(post.reactions ?? {}).reduce((a, b) => a + b, 0);
  const top = REACTIONS.filter((r) => (post.reactions?.[r.kind] ?? 0) > 0)
    .sort((a, b) => (post.reactions?.[b.kind] ?? 0) - (post.reactions?.[a.kind] ?? 0))
    .slice(0, 3);

  // One reaction each: pressing yours again takes it back. Shown at once, and put back if the server refuses
  const react = (kind: string) => {
    const was = { reactions: post.reactions, mine: post.mine };
    const next = post.mine === kind ? null : kind;
    const counts = { ...(post.reactions ?? {}) };
    if (post.mine) counts[post.mine] = (counts[post.mine] ?? 1) - 1;
    if (next) counts[next] = (counts[next] ?? 0) + 1;
    onChange({ reactions: counts, mine: next });
    if (isDemo) return;
    api(`/feed/${post.id}/reaction`, { method: "PUT", body: { kind: next } }).catch((e) => (onChange(was), fail(e)));
  };
  const readDemoComments = (): Record<string, Comment[]> => {
    try {
      const raw = localStorage.getItem(DEMO_COMMENTS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, Comment[]>) : INITIAL_DEMO_COMMENTS;
    } catch {
      return INITIAL_DEMO_COMMENTS;
    }
  };
  const writeDemoComments = (map: Record<string, Comment[]>) => {
    try {
      localStorage.setItem(DEMO_COMMENTS_KEY, JSON.stringify(map));
    } catch {}
  };
  const toggle = () => {
    setOpen((o) => !o);
    if (comments === null) {
      if (isDemo) setComments(readDemoComments()[post.id] ?? []);
      else api<Comment[]>(`/feed/${post.id}/comments`).then(setComments, fail);
    }
  };
  const send = () => {
    if (isDemo) {
      const c: Comment = {
        id: `dc-${Date.now()}`,
        username: me?.username ?? "tanvir_01",
        name: me?.name ?? "Tanvir Ahmed",
        avatarV: null,
        body: text.trim(),
        createdAt: new Date().toISOString(),
      };
      const nextList = [...(comments ?? []), c];
      setComments(nextList);
      const map = readDemoComments();
      map[post.id] = nextList;
      writeDemoComments(map);
      onChange({ comments: post.comments + 1 });
      setText("");
      return;
    }
    api<Comment>(`/feed/${post.id}/comments`, { method: "POST", body: { body: text.trim() } }).then((c) => {
      setComments((l) => [...(l ?? []), c]);
      onChange({ comments: post.comments + 1 });
      setText("");
    }, fail);
  };
  const remove = (c: Comment) => {
    if (isDemo) {
      const nextList = (comments ?? []).filter((x) => x.id !== c.id);
      setComments(nextList);
      const map = readDemoComments();
      map[post.id] = nextList;
      writeDemoComments(map);
      onChange({ comments: Math.max(0, post.comments - 1) });
      return;
    }
    api(`/feed/comments/${c.id}`, { method: "DELETE" }).then(() => {
      setComments((l) => l?.filter((x) => x.id !== c.id) ?? null);
      onChange({ comments: Math.max(0, post.comments - 1) });
    }, fail);
  };

  return (
    <article className={`${card} overflow-hidden`}>
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <HStack gap={3} vAlign="center">
          <Avatar name={post.name} src={photo(post)} size={48} />
          <VStack gap={0}>
            <span className="text-[16px] font-semibold leading-tight text-primary">{post.name}</span>
            <span className="text-[13px] text-secondary">
              {post.university} · {ago(post.createdAt)}
            </span>
          </VStack>
        </HStack>
        {mine && <Button label="Delete post" isIconOnly size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={onDelete} />}
      </div>
      {post.body && <p className="whitespace-pre-wrap break-words px-5 pb-4 text-[17px] leading-relaxed text-primary">{post.body}</p>}
      {post.images && post.images.length > 0 && <Pictures images={post.images} name={post.name} />}

      {(total > 0 || post.comments > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-[13px] text-secondary">
          <span className="flex items-center gap-2">
            {total > 0 && (
              <>
                <span className="flex -space-x-1.5" aria-hidden>
                  {top.map((r) => (
                    <span key={r.kind} className="grid size-6 place-items-center rounded-full border border-surface bg-body text-[13px]">{r.emoji}</span>
                  ))}
                </span>
                <span>{total}</span>
              </>
            )}
          </span>
          {post.comments > 0 && (
            <button type="button" onClick={toggle} className="hover:underline focus-visible:outline-2 focus-visible:outline-accent">
              {post.comments} comment{post.comments === 1 ? "" : "s"}
            </button>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border px-2 py-1.5">
        <HStack gap={0.5}>
          {REACTIONS.map((r) => {
            const on = post.mine === r.kind;
            return (
              <button
                key={r.kind}
                type="button"
                aria-label={r.label}
                aria-pressed={on}
                title={r.label}
                onClick={() => react(r.kind)}
                className={`grid size-10 place-items-center rounded-full text-[20px] transition-all duration-150 hover:scale-125 focus-visible:outline-2 focus-visible:outline-accent ${on ? "scale-110 bg-accent/20 ring-2 ring-accent" : "grayscale-[0.4] hover:grayscale-0"}`}
              >
                <span aria-hidden>{r.emoji}</span>
              </button>
            );
          })}
        </HStack>
        <Button label="Comment" size="sm" variant="ghost" icon={<MessageCircle className="size-4" />} onClick={toggle} />
      </div>

      {open && (
        <div className="flex flex-col gap-3 border-t border-border bg-body/50 px-4 py-4">
          {comments === null ? (
            <InlineLoader label="Loading comments…" />
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2.5">
                <Avatar name={c.name} src={photo(c)} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="rounded-2xl rounded-tl-md bg-surface px-3.5 py-2 ring-1 ring-border">
                    <span className="text-[13px] font-semibold text-primary">{c.name}</span>
                    <p className="whitespace-pre-wrap break-words text-[14px] text-primary">{c.body}</p>
                  </div>
                  <span className="flex items-center gap-1 pl-2 pt-0.5 text-[12px] text-secondary">
                    {ago(c.createdAt)}
                    {c.username === me?.username && (
                      <button type="button" onClick={() => remove(c)} className="rounded px-1 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                        Delete
                      </button>
                    )}
                  </span>
                </div>
              </div>
            ))
          )}
          <HStack gap={2} vAlign="center">
            <Avatar name={me?.name ?? "You"} src={avatarUrl(me)} size="sm" />
            <TextInput label="Write a comment" isLabelHidden placeholder="Write a comment…" value={text} onChange={(v) => setText(v.slice(0, 1000))} width="100%" />
            <Button label="Send comment" isIconOnly variant="primary" size="sm" icon={<Send className="size-4" />} onClick={send} isDisabled={!text.trim()} />
          </HStack>
        </div>
      )}
    </article>
  );
}
