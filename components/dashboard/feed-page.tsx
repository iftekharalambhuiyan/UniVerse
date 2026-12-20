"use client";

// Feed: posts (text and pictures) by you and your connections, newest first, loading more as you scroll. One reaction
// each, comments, and a larger view of the pictures. Everything is stored on the server.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, Fragment } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, BarChart3, ChevronLeft, ChevronRight, EyeOff, ImagePlus, Link2, MapPin, MessageCircle, Newspaper, RefreshCw, Send, Smile, Trash2, X } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage, InlineLoader, formatRelativeTime } from "@/components/dashboard/feature-ui";
import { SponsoredAdCard } from "@/components/dashboard/monetization-ui";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import { usePortalStore } from "@/components/portals/portal-store";
import { useProfile } from "@/components/dashboard/profile-store";
import { avatarUrl, useMe } from "@/components/dashboard/use-me";
import { api, apiUpload } from "@/lib/api";
import { fetchCached, readCache, writeCache } from "@/lib/api-cache";
import { isDemo } from "@/lib/auth";
import { REACTIONS } from "@/lib/feed-options";
import { ReportButton } from "@/components/dashboard/report-button";

const MAX_IMAGES = 4;
const MAX_IMAGE_MB = 8;
const API = process.env.NEXT_PUBLIC_API_URL;

type Who = { username: string; name: string; avatarV: string | null };
type Pic = { id: string; w: number; h: number };
type Post = Who & {
  id: string; body: string; createdAt: string; university: string; images: Pic[] | null;
  reactions: Record<string, number> | null; mine: string | null;
  pollVotes?: Record<string, number> | null; myPollVote?: number | null;
  comments: number;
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
    body: "Golden hour hits completely differently at the BUET central field and auditorium walkway. Took a quick break here between classes and honestly felt my whole week reset.",
    images: [{ id: "/campus/buet.webp", w: 1200, h: 800 }],
    reactions: { like: 18, celebrate: 5 },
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
    body: "Midterm week has me staring at the syllabus at 2 am wondering how 6 chapters got compressed into 3 days. Deep breath — we survived the last semester and we'll survive this one too. Good luck everyone!",
    images: null,
    reactions: { like: 24, helpful: 6 },
    mine: null,
    comments: 1,
  },
  {
    id: "df3",
    username: "sadia.islam",
    name: "Sadia Islam",
    avatarV: "/people/sadia.islam.jpg",
    university: "DU",
    createdAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    body: "Unpopular opinion or pure truth? The evening khichuri & beef tehari near Bakshibazar and TSC malai cha after a long lab day easily beats every fancy cafe in Dhaka. Drop your go-to campus food spot below!",
    images: null,
    reactions: { like: 31, celebrate: 4 },
    mine: null,
    comments: 1,
  },
];

const INITIAL_DEMO_COMMENTS: Record<string, Comment[]> = {
  df1: [
    {
      id: "dc1",
      username: "rafi_h",
      name: "Rafi Hasan",
      avatarV: "/people/rafi.hasan.jpg",
      body: "That breeze near the central field at 5 pm is undefeated!",
      createdAt: new Date(Date.now() - 20 * 60000).toISOString(),
    },
    {
      id: "dc2",
      username: "sadia.islam",
      name: "Sadia Islam",
      avatarV: "/people/sadia.islam.jpg",
      body: "Best campus spot to unwind after a 3-hour lab.",
      createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
    },
  ],
  df2: [
    {
      id: "dc3",
      username: "mahin_c",
      name: "Mahin Chowdhury",
      avatarV: "/people/mahin.chowdhury.jpg",
      body: "Felt this in my soul. One chapter at a time, we got this!",
      createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    },
  ],
  df3: [
    {
      id: "dc4",
      username: "nafisa.r",
      name: "Nafisa Rahman",
      avatarV: "/people/nafisa.rahman.jpg",
      body: "Bakshibazar bhuna khichuri + TSC cha is literally peak student comfort food.",
      createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    },
  ],
};
const ago = (iso: string) => formatRelativeTime(iso);
const card = "feed-glass-card rounded-3xl border";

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
  const router = useRouter();
  const showToast = useToast();
  const me = useMe();
  const profile = useProfile();
  const demo = useMonetizationDemo();
  const portal = usePortalStore();
  const userCampus = me?.university || profile.university;
  const userDept = me?.department || profile.department;
  const userYear = me?.year || profile.year;
  const matchingPortalAd = portal.state.ads.find(
    (a) =>
      a.status === "Active" &&
      (a.approvalStatus ?? "approved") === "approved" &&
      (a.paymentStatus ?? "paid") === "paid" &&
      a.clicks < a.maxClicks &&
      (a.audience.university === "All" ||
        a.audience.university.toLowerCase() === userCampus.toLowerCase()) &&
      (a.audience.department === "All" ||
        a.audience.department.toLowerCase() === userDept.toLowerCase()) &&
      (a.audience.year === "All" ||
        a.audience.year.toLowerCase() === userYear.toLowerCase()),
  );
  const matchingLegacyAd = demo.state.campaigns.find(
    (c) =>
      c.status === "active" &&
      (c.campus === "All campuses" ||
        c.campus.toLowerCase() === userCampus.toLowerCase()),
  );
  const renderSponsoredAd = (note?: string) => {
    if (matchingPortalAd) {
      return (
        <SponsoredAdCard
          ad={{
            sponsor: matchingPortalAd.sponsor,
            category: matchingPortalAd.category,
            headline: matchingPortalAd.headline,
            details: matchingPortalAd.details,
            campus:
              matchingPortalAd.audience.university === "All"
                ? "All campuses"
                : matchingPortalAd.audience.university,
            ctaLabel: matchingPortalAd.ctaLabel,
            packageLabel: matchingPortalAd.audience.university,
          }}
          note={note}
          onAction={() => {
            portal.recordAdClick(matchingPortalAd.id);
            showToast({ body: `Opened "${matchingPortalAd.sponsor}" campus offer.` });
          }}
        />
      );
    }
    if (matchingLegacyAd) {
      return (
        <SponsoredAdCard
          ad={matchingLegacyAd}
          note={note}
          onAction={() =>
            showToast({ body: `Opened "${matchingLegacyAd.sponsor}" campus offer.` })
          }
        />
      );
    }
    return null;
  };
  const initialFeed = isDemo ? null : readCache<{ posts: Post[]; next: string | null }>("feed");
  const [apiPosts, setApiPosts] = useState<Post[] | null>(() => initialFeed?.posts ?? null);
  const [next, setNext] = useState<string | null>(() => initialFeed?.next ?? null); // cursor for the next page; null = no more
  const [loading, setLoading] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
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
    load(null, true);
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

  const backToTopAndRefresh = () => {
    const scroller = document.querySelector<HTMLElement>('[role="main"]');
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (!isDemo) {
      load(null, true);
    } else {
      dispatchEvent(new Event(DEMO_POSTS_EVENT));
    }
  };

  return (
    <FeaturePage id="feed" title="Feed" description="What you and your connections are sharing.">
      <div ref={topRef} className="mx-auto flex w-full max-w-[1080px] flex-col gap-5">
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
          <>
            <Blank title="Nothing here yet" body="Posts by you and your connections show up here. Connect with students in Find Peers, or share the first post." />
            {renderSponsoredAd()}
          </>
        ) : (
          <>
            {posts.map((p, idx) => (
              <Fragment key={p.id}>
                <PostCard
                  post={p}
                  mine={
                    isDemo
                      ? p.username.toLowerCase() === (me?.username ?? "tanvir_01").toLowerCase() || p.id.startsWith("demo-")
                      : p.username.toLowerCase() === (me?.username ?? "").toLowerCase()
                  }
                  onChange={(patch) => {
                    if (isDemo) saveDemoPosts((l) => l.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
                    else
                      setPosts((l) => {
                        const updated = l?.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) ?? null;
                        if (updated) writeCache("feed", { posts: updated, next });
                        return updated;
                      });
                  }}
                  onDelete={() => {
                    if (isDemo) saveDemoPosts((l) => l.filter((x) => x.id !== p.id));
                    else
                      api(`/feed/${p.id}`, { method: "DELETE" }).then(() => {
                        setPosts((l) => {
                          const updated = l?.filter((x) => x.id !== p.id) ?? null;
                          if (updated) writeCache("feed", { posts: updated, next });
                          return updated;
                        });
                        showToast({ body: "Post deleted." });
                      }, fail);
                  }}
                />
                {idx === 1 && renderSponsoredAd()}
              </Fragment>
            ))}
            {posts.length === 1 && renderSponsoredAd()}
          </>
        )}
        <div ref={end} className="py-6 text-center">
          {loading && posts !== null ? (
            <Text type="supporting" color="secondary">Loading more…</Text>
          ) : posts && posts.length > 0 && !next ? (
            <Text type="supporting" color="secondary">You&apos;re all caught up.</Text>
          ) : null}
        </div>
      </div>

      <button
        type="button"
        onClick={backToTopAndRefresh}
        aria-label="Back to top and refresh feed"
        title="Back to top & refresh feed"
        className="fixed bottom-4 right-3 z-40 p-2 text-accent drop-shadow-[0_4px_12px_rgba(37,99,235,0.28)] transition-all hover:-translate-y-0.5 hover:brightness-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-accent sm:bottom-auto sm:right-6 sm:top-1/2 sm:-translate-y-1/2 sm:hover:-translate-y-[54%] xl:right-28"
      >
        {loading ? (
          <RefreshCw className="size-5 animate-spin text-accent" aria-hidden />
        ) : (
          <ArrowUp className="size-6" strokeWidth={2.4} aria-hidden />
        )}
      </button>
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

const ANON_PREFIX = "[[anon]]\n";
const ANON_ADJECTIVES = [
  "Blue", "Silent", "Swift", "Quiet", "Bright", "Calm",
  "Silver", "Clever", "Gentle", "Brave", "Lucky", "Frosty",
  "Misty", "Cobalt", "Kind", "Curious",
];
const ANON_ANIMALS = [
  "Falcon", "Fox", "Owl", "Panda", "Dolphin", "Otter",
  "Tiger", "Sparrow", "Badger", "Lynx", "Koala", "Penguin",
  "Rabbit", "Wolf", "Deer", "Turtle",
];

function anonNameFor(postId: string): string {
  let hash = 0;
  for (let i = 0; i < postId.length; i++) {
    hash = (hash * 31 + postId.charCodeAt(i)) >>> 0;
  }
  const adj = ANON_ADJECTIVES[hash % ANON_ADJECTIVES.length];
  const animal = ANON_ANIMALS[(hash >> 8) % ANON_ANIMALS.length];
  return `${adj} ${animal}`;
}

function parseAnonymous(body: string): { isAnon: boolean; cleanBody: string } {
  const match = body.match(/^\[\[anon\]\]\s*/);
  if (match) {
    return { isAnon: true, cleanBody: body.slice(match[0].length) };
  }
  return { isAnon: false, cleanBody: body };
}

const URL_RE = /(https?:\/\/[^\s<>"']+)/g;

function renderLinkedText(text: string) {
  const parts = text.split(URL_RE);
  return parts.map((part, idx) => {
    if (idx % 2 === 1 && /^https?:\/\//i.test(part)) {
      const clean = part.replace(/[.,;:!?)]+$/, "");
      const trail = part.slice(clean.length);
      return (
        <span key={idx}>
          <a
            href={clean}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-accent underline decoration-accent/40 underline-offset-2 transition-colors hover:decoration-accent"
          >
            {clean}
          </a>
          {trail}
        </span>
      );
    }
    return part;
  });
}

const FEELINGS = [
  "😊 Happy",
  "📚 Studying",
  "☕ Need coffee",
  "🔥 Motivated",
  "🎉 Celebrating",
  "🤔 Thinking",
  "😴 Tired",
] as const;

/** Write a post: text, pictures, feeling/activity, campus location, link, or quick poll */
function Composer({ me, onPosted }: { me: ReturnType<typeof useMe>; onPosted: (demoPost?: Post) => void }) {
  const showToast = useToast();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [feeling, setFeeling] = useState<string | null>(null);
  const [location, setLocation] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>([]);
  const [anonymous, setAnonymous] = useState(false);
  const [activeTool, setActiveTool] = useState<"feeling" | "location" | "link" | "poll" | null>(null);
  const [posting, setPosting] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const toggleTool = (tool: "feeling" | "location" | "link" | "poll") => {
    setActiveTool((cur) => {
      const next = cur === tool ? null : tool;
      if (next === "poll" && pollOptions.length === 0) setPollOptions(["", ""]);
      return next;
    });
  };

  const resetAll = () => {
    setText("");
    setFiles([]);
    setFeeling(null);
    setLocation("");
    setLinkUrl("");
    setPollOptions([]);
    setAnonymous(false);
    setActiveTool(null);
  };

  const buildBody = () => {
    const parts: string[] = [];
    const headerMeta = [feeling, location.trim() ? `📍 ${location.trim()}` : ""].filter(Boolean);
    if (text.trim()) parts.push(text.trim());
    const cleanPoll = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (cleanPoll.length >= 2) {
      parts.push(["📊 Poll:", ...cleanPoll.map((o, i) => `${i + 1}. ${o}`)].join("\n"));
    }
    if (linkUrl.trim()) parts.push(`🔗 ${linkUrl.trim()}`);
    if (headerMeta.length) parts.push(headerMeta.join(" · "));
    const content = parts.join("\n\n");
    return (anonymous ? `${ANON_PREFIX}${content}` : content).slice(0, 2000);
  };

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
    const finalBody = buildBody();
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
        body: finalBody,
        images: pics && pics.length ? pics : null,
        reactions: null,
        mine: null,
        comments: 0,
      };
      resetAll();
      setPosting(false);
      onPosted(demoPost);
      return;
    }
    const form = new FormData();
    form.append("body", finalBody);
    files.forEach((f) => form.append("images", f));
    apiUpload("/feed", form)
      .then(
        () => (resetAll(), onPosted(), showToast({ body: "Posted. Your connections will see it in their feed." })),
        (e) => showToast({ body: (e as Error).message }),
      )
      .finally(() => setPosting(false));
  };
  const hasPoll = pollOptions.filter((o) => o.trim()).length >= 2;
  const can = (text.trim() || files.length > 0 || feeling || location.trim() || linkUrl.trim() || hasPoll) && !posting;

  return (
    <div className={`${card} p-5`}>
      <div className="flex gap-4">
        {anonymous ? (
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-accent-bg/15 text-accent"
          >
            <EyeOff className="size-5" />
          </span>
        ) : (
          <Avatar name={me?.name ?? "You"} src={avatarUrl(me)} size={48} />
        )}
        <textarea
          aria-label="New post"
          placeholder={`What's on your mind${me ? `, ${me.name.split(" ")[0]}` : ""}?`}
          value={text}
          rows={text.length > 120 || files.length || activeTool ? 3 : 2}
          onChange={(e) => setText(e.target.value.slice(0, 2000))}
          className="min-h-12 w-full resize-none bg-transparent pt-2.5 text-[17px] leading-relaxed text-primary placeholder:text-secondary focus:outline-none"
        />
      </div>

      {/* Selected attachment chips */}
      {(feeling || location.trim() || linkUrl.trim()) && (
        <div className="mt-2 flex flex-wrap gap-2 sm:pl-16">
          {feeling && (
            <button
              type="button"
              onClick={() => setFeeling(null)}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[12px] font-medium text-primary"
            >
              {feeling}
              <X className="size-3 text-secondary" aria-hidden />
            </button>
          )}
          {location.trim() && (
            <button
              type="button"
              onClick={() => setLocation("")}
              className="glass-pill inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-[12px] font-medium text-primary"
            >
              <MapPin className="size-3 text-rose-500" aria-hidden />
              {location.trim()}
              <X className="size-3 text-secondary" aria-hidden />
            </button>
          )}
          {linkUrl.trim() && (
            <button
              type="button"
              onClick={() => setLinkUrl("")}
              className="glass-pill inline-flex max-w-xs items-center gap-1.5 truncate rounded-full border border-border px-3 py-1 text-[12px] font-medium text-accent"
            >
              <Link2 className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{linkUrl.trim()}</span>
              <X className="size-3 shrink-0 text-secondary" aria-hidden />
            </button>
          )}
        </div>
      )}

      {/* Expandable option panel */}
      {activeTool === "feeling" && (
        <div className="mt-3 flex flex-wrap gap-2 sm:pl-16">
          {FEELINGS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setFeeling((cur) => (cur === item ? null : item));
                setActiveTool(null);
              }}
              className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
                feeling === item
                  ? "border-accent-bg bg-accent-bg text-white"
                  : "border-border bg-white/40 text-primary hover:border-accent-bg/60 dark:bg-white/5"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {activeTool === "location" && (
        <div className="mt-3 sm:pl-16">
          <TextInput
            label="Campus location"
            isLabelHidden
            placeholder="e.g. BUET Cafeteria, TSC, Central Library"
            value={location}
            onChange={(v) => setLocation(v.slice(0, 80))}
            onEnter={() => setActiveTool(null)}
            width="100%"
            hasAutoFocus
          />
        </div>
      )}

      {activeTool === "link" && (
        <div className="mt-3 sm:pl-16">
          <TextInput
            label="Attach a link"
            isLabelHidden
            type="url"
            placeholder="https://example.com"
            value={linkUrl}
            onChange={(v) => setLinkUrl(v.slice(0, 300))}
            onEnter={() => setActiveTool(null)}
            width="100%"
            hasAutoFocus
          />
        </div>
      )}

      {activeTool === "poll" && (
        <div className="mt-3 flex flex-col gap-2 sm:pl-16">
          {pollOptions.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1">
                <TextInput
                  label={`Option ${idx + 1}`}
                  isLabelHidden
                  placeholder={`Option ${idx + 1}`}
                  value={opt}
                  onChange={(v) =>
                    setPollOptions((prev) => prev.map((x, j) => (j === idx ? v.slice(0, 80) : x)))
                  }
                  width="100%"
                />
              </div>
              {pollOptions.length > 2 && (
                <button
                  type="button"
                  aria-label={`Remove option ${idx + 1}`}
                  onClick={() => setPollOptions((prev) => prev.filter((_, j) => j !== idx))}
                  className="grid size-8 place-items-center rounded-full text-secondary hover:bg-wash hover:text-primary"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          ))}
          <div className="flex items-center gap-2">
            {pollOptions.length < 4 && (
              <Button
                label="Add option"
                size="sm"
                variant="ghost"
                onClick={() => setPollOptions((prev) => [...prev, ""])}
              />
            )}
            <Button
              label="Remove poll"
              size="sm"
              variant="ghost"
              onClick={() => {
                setPollOptions([]);
                setActiveTool(null);
              }}
            />
          </div>
        </div>
      )}

      {urls.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:pl-16">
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
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 sm:pl-16">
        <div className="flex flex-wrap items-center gap-1">
          <Button label="Photo" size="sm" variant="ghost" icon={<ImagePlus className="size-4 text-emerald-500" />} onClick={() => pick.current?.click()} isDisabled={files.length >= MAX_IMAGES} />
          <Button label="Feeling" size="sm" variant="ghost" icon={<Smile className="size-4 text-amber-500" />} onClick={() => toggleTool("feeling")} />
          <Button label="Location" size="sm" variant="ghost" icon={<MapPin className="size-4 text-rose-500" />} onClick={() => toggleTool("location")} />
          <Button label="Link" size="sm" variant="ghost" icon={<Link2 className="size-4 text-blue-600 dark:text-blue-400" />} onClick={() => toggleTool("link")} />
          <Button label="Poll" size="sm" variant="ghost" icon={<BarChart3 className="size-4 text-blue-500" />} onClick={() => toggleTool("poll")} />
          <button
            type="button"
            data-active={anonymous ? "true" : undefined}
            onClick={() => setAnonymous((a) => !a)}
            title="Hide your name and photo on this post"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-all focus-visible:outline-2 focus-visible:outline-accent ${
              anonymous
                ? "bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_-4px_rgba(29,78,216,0.5)]"
                : "text-secondary hover:bg-wash hover:text-primary"
            }`}
          >
            <EyeOff className="size-4" aria-hidden />
            <span>Anonymous</span>
          </button>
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
        <div style={{ aspectRatio: Math.min(1.8, Math.max(1.1, images[0].w / images[0].h)) }} className="flex max-h-[380px] w-full overflow-hidden">{tile(images[0], 0, "w-full")}</div>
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
            <img src={src(images[at].id)} alt={`Picture ${at + 1} by ${name}`} className="max-h-[calc(75vh/var(--ui-zoom,1))] w-auto max-w-full rounded-lg object-contain" />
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

function parsePoll(body: string): { before: string; options: string[]; after: string } | null {
  const match = body.match(/📊 Poll:\r?\n((?:\d+\.\s+.+(?:\r?\n|$))+)/);
  if (!match || match.index === undefined) return null;
  const options = match[1]
    .trim()
    .split(/\r?\n/)
    .map((line) => line.replace(/^\d+\.\s+/, "").trim())
    .filter(Boolean);
  if (options.length < 2) return null;
  const before = body.slice(0, match.index).trim();
  const after = body.slice(match.index + match[0].length).trim();
  return { before, options, after };
}

function InteractivePoll({
  options,
  pollVotes,
  myPollVote,
  onVote,
}: {
  options: string[];
  pollVotes?: Record<string, number> | null;
  myPollVote?: number | null;
  onVote: (idx: number) => void;
}) {
  const counts = options.map((_, idx) => pollVotes?.[String(idx)] ?? 0);
  const myChoice = myPollVote ?? null;
  const totalVotes = counts.reduce((sum, n) => sum + n, 0);

  return (
    <div className="mx-5 mb-4 flex flex-col gap-2" role="group" aria-label="Poll">
      {options.map((opt, idx) => {
        const selected = myChoice === idx;
        const pct = totalVotes > 0 ? Math.round((counts[idx] / totalVotes) * 100) : 0;
        return (
          <button
            key={`${idx}-${opt}`}
            type="button"
            data-voted={selected ? "true" : undefined}
            onClick={() => onVote(idx)}
            className={`relative overflow-hidden rounded-2xl border px-4 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-accent ${
              selected
                ? "border-accent-bg/70 shadow-xs"
                : "border-border hover:border-accent-bg/45"
            }`}
          >
            {/* Animated vote percentage fill bar */}
            <span
              aria-hidden
              className={`absolute inset-y-0 left-0 transition-[width] duration-300 ease-out ${
                selected ? "bg-accent-bg/25" : "bg-accent-bg/10"
              }`}
              style={{ width: `${pct}%` }}
            />
            <span className="relative z-10 flex items-center justify-between gap-3 text-[14px]">
              <span className={`font-medium ${selected ? "text-accent" : "text-primary"}`}>
                {selected ? "✓ " : ""}
                {opt}
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-secondary">
                {pct}%
              </span>
            </span>
          </button>
        );
      })}
      <span className="px-1 text-[12px] text-secondary tabular-nums">
        {totalVotes} {totalVotes === 1 ? "vote" : "votes"}
        {myChoice !== null ? " · Click your choice to undo or pick another" : " · Tap an option to vote"}
      </span>
    </div>
  );
}

/** Who reacted to a post, like Facebook: an All tab and one per reaction, each person with the reaction they gave */
function ReactionsDialog({ post, onClose }: { post: Post; onClose: () => void }) {
  const [people, setPeople] = useState<(Who & { kind: string })[] | null>(isDemo ? [] : null);
  const [tab, setTab] = useState<string>("all");
  useEffect(() => {
    if (!isDemo) api<(Who & { kind: string })[]>(`/feed/${post.id}/reaction`).then(setPeople, () => setPeople([]));
  }, [post.id]);
  const counts = REACTIONS.map((r) => ({ ...r, n: people ? people.filter((p) => p.kind === r.kind).length : (post.reactions?.[r.kind] ?? 0) })).filter((r) => r.n > 0);
  const shown = (people ?? []).filter((p) => tab === "all" || p.kind === tab);
  const emoji = (k: string) => REACTIONS.find((r) => r.kind === k)?.emoji ?? "";
  return (
    <Dialog isOpen onOpenChange={(o) => !o && onClose()} width={420}>
      <DialogHeader title="Reactions" onOpenChange={onClose} />
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2" role="tablist">
        {[{ kind: "all", label: `All ${people?.length ?? Object.values(post.reactions ?? {}).reduce((a, b) => a + b, 0)}` }, ...counts.map((r) => ({ kind: r.kind, label: `${r.emoji} ${r.n}` }))].map((t) => (
          <button
            key={t.kind}
            type="button"
            role="tab"
            aria-selected={tab === t.kind}
            onClick={() => setTab(t.kind)}
            className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${tab === t.kind ? "bg-accent/20 text-accent" : "text-secondary hover:bg-wash"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="max-h-[calc(60vh/var(--ui-zoom,1))] overflow-y-auto overscroll-contain pt-2">
        {people === null ? (
          <InlineLoader label="Loading reactions…" />
        ) : shown.length === 0 ? (
          <p className="py-4 text-center text-[13px] text-secondary">{isDemo ? "Names show up once you're signed in." : "No reactions here."}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {shown.map((p) => (
              <li key={p.username} className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                <span className="relative">
                  <Avatar name={p.name} src={photo(p)} size="md" />
                  <span aria-hidden className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-surface text-[12px]">{emoji(p.kind)}</span>
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-primary">{p.name}</span>
                <span className="sr-only">{REACTIONS.find((r) => r.kind === p.kind)?.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}

function PostCard({ post, mine, onChange, onDelete }: { post: Post; mine: boolean; onChange: (p: Partial<Post>) => void; onDelete: () => void }) {
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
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

  const votePoll = (idx: number) => {
    const was = { pollVotes: post.pollVotes, myPollVote: post.myPollVote };
    const prevChoice = post.myPollVote ?? null;
    const nextChoice = prevChoice === idx ? null : idx;
    const counts = { ...(post.pollVotes ?? {}) };
    if (prevChoice !== null) counts[String(prevChoice)] = Math.max(0, (counts[String(prevChoice)] ?? 1) - 1);
    if (nextChoice !== null) counts[String(nextChoice)] = (counts[String(nextChoice)] ?? 0) + 1;
    onChange({ pollVotes: counts, myPollVote: nextChoice });
    if (isDemo) return;
    api<{ pollVotes: Record<string, number> | null; myPollVote: number | null }>(`/feed/${post.id}/poll`, {
      method: "PUT",
      body: { optionIndex: nextChoice },
    }).then(
      (res) => onChange({ pollVotes: res.pollVotes, myPollVote: res.myPollVote }),
      (e) => (onChange(was), fail(e)),
    );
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

  const { isAnon, cleanBody } = parseAnonymous(post.body);

  return (
    <article className={`${card} overflow-hidden`}>
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <HStack gap={3} vAlign="center">
          {isAnon ? (
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-accent-bg/15 text-accent"
            >
              <EyeOff className="size-5" />
            </span>
          ) : (
            <Avatar name={post.name} src={photo(post)} size={48} />
          )}
          <VStack gap={0}>
            <span className="text-[16px] font-semibold leading-tight text-primary">
              {isAnon ? anonNameFor(post.id) : post.name}
            </span>
            <span className="text-[13px] text-secondary">
              {post.university} · {ago(post.createdAt)}
            </span>
          </VStack>
        </HStack>
        {mine && (
          confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <Button label="Cancel" size="sm" variant="ghost" onClick={() => setConfirmDelete(false)} />
              <Button
                label="Delete"
                size="sm"
                variant="destructive"
                icon={<Trash2 className="size-3.5" aria-hidden />}
                onClick={() => {
                  setConfirmDelete(false);
                  onDelete();
                }}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete post"
              title="Delete post"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium text-secondary transition-colors hover:bg-red-500/10 hover:text-red-500 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Trash2 className="size-3.5" aria-hidden />
              <span>Delete</span>
            </button>
          )
        )}
      </div>
      {(() => {
        const poll = cleanBody ? parsePoll(cleanBody) : null;
        if (!poll) {
          return cleanBody ? (
            <p className="whitespace-pre-wrap break-words px-5 pb-4 text-[17px] leading-relaxed text-primary">
              {renderLinkedText(cleanBody)}
            </p>
          ) : null;
        }
        return (
          <>
            {poll.before && (
              <p className="whitespace-pre-wrap break-words px-5 pb-3 text-[17px] leading-relaxed text-primary">
                {renderLinkedText(poll.before)}
              </p>
            )}
            <InteractivePoll
              options={poll.options}
              pollVotes={post.pollVotes}
              myPollVote={post.myPollVote}
              onVote={votePoll}
            />
            {poll.after && (
              <p className="whitespace-pre-wrap break-words px-5 pb-4 text-[15px] leading-relaxed text-secondary">
                {renderLinkedText(poll.after)}
              </p>
            )}
          </>
        );
      })()}
      {post.images && post.images.length > 0 && <Pictures images={post.images} name={post.name} />}

      {(total > 0 || post.comments > 0) && (
        <div className="flex items-center justify-between px-4 pt-3 text-[13px] text-secondary">
          <span className="flex items-center gap-2">
            {total > 0 && (
              <button
                type="button"
                onClick={() => setShowReactions(true)}
                aria-label={`See who reacted (${total})`}
                className="flex items-center gap-2 rounded-full hover:underline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="flex -space-x-1.5" aria-hidden>
                  {top.map((r) => (
                    <span key={r.kind} className="grid size-6 place-items-center rounded-full border border-surface bg-body text-[13px]">{r.emoji}</span>
                  ))}
                </span>
                <span>{total}</span>
              </button>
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
        <HStack gap={0.5}>
          <Button label="Comment" size="sm" variant="ghost" icon={<MessageCircle className="size-4" />} onClick={toggle} />
          {!mine && <ReportButton path={`/feed/${post.id}`} title={`${post.name}'s post`} />}
        </HStack>
      </div>
      {showReactions && <ReactionsDialog post={post} onClose={() => setShowReactions(false)} />}

      {open && (
        <div className="flex flex-col gap-3 border-t border-border/60 px-5 py-4">
          {comments === null ? (
            <InlineLoader label="Loading comments…" />
          ) : comments.length === 0 ? (
            <p className="py-1 text-center text-[13px] text-secondary">
              No comments yet — be the first to reply.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {comments.map((c) => {
                const isMineComment = c.username.toLowerCase() === (me?.username ?? "").toLowerCase();
                return (
                  <div key={c.id} className="group flex items-start gap-2.5">
                    <Avatar name={c.name} src={photo(c)} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="glass-comment inline-block max-w-full rounded-2xl rounded-tl-md px-3.5 py-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[13px] font-semibold text-primary">{c.name}</span>
                          <span className="text-[11px] text-secondary">{ago(c.createdAt)}</span>
                        </div>
                        <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px] leading-snug text-primary">
                          {c.body}
                        </p>
                      </div>
                      {isMineComment && (
                        <div className="pl-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => remove(c)}
                            className="inline-flex items-center gap-1 rounded px-1 text-[11px] font-medium text-secondary transition-colors hover:text-red-500 focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            <Trash2 className="size-3" aria-hidden />
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Unified Liquid Glass comment composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) send();
            }}
            className="flex items-center gap-2.5 pt-1"
          >
            <Avatar name={me?.name ?? "You"} src={avatarUrl(me)} size="sm" />
            <div className="glass-pill flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border py-1 pl-4 pr-1 focus-within:border-accent-bg/60 focus-within:ring-2 focus-within:ring-accent-bg/20">
              <input
                type="text"
                aria-label="Write a comment"
                placeholder="Write a comment…"
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 1000))}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-[14px] text-primary placeholder:text-secondary/80 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send comment"
                disabled={!text.trim()}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#2b63f0] to-[#1d4ed8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_-4px_rgba(29,78,216,0.5)] transition-all hover:brightness-110 active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Send className="size-3.5" aria-hidden />
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
}
