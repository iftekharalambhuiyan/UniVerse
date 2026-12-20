"use client";

// Marketplace: buy and sell between verified students. Search, category filter, condition and sort.
import { useRouter } from "next/navigation";
import { photoOf, usernameOf } from "@/lib/people";
import { useEffect, useRef, useState } from "react";
import { BarChart3, Plus, ShoppingBag, Sparkles, User } from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { ReportButton } from "@/components/dashboard/report-button";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
  ImagePlaceholder,
  ImageUploadField,
  Meta,
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  formatRelativeTime,
  taka,
  uploadItemImage,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import {
  BoostAnalyticsDialog,
  BoostListingDialog,
  PROMOTED_CARD_CLASS,
  PromotedBadge,
  type BoostTarget,
} from "@/components/dashboard/monetization-ui";
import {
  SEED_MARKET_ID,
  makeSeedProduct,
  sortWithBoost,
  useMonetizationDemo,
  type DemoBoost,
} from "@/components/dashboard/monetization-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { DISTRICTS_BY_DIVISION, placeOf } from "@/components/landing/uni-places";
import { useProfile } from "@/components/dashboard/profile-store";
import {
  CATEGORIES,
  CONDITIONS,
  productsAll,
  type Category,
  type Product,
} from "@/components/dashboard/samples";

const ALL = ["All", ...CATEGORIES] as const;
// [min, max) in taka
const PRICES: { value: string; label: string; range: [number, number] }[] = [
  { value: "any", label: "Any price", range: [0, Infinity] },
  { value: "u500", label: "Under ৳500", range: [0, 500] },
  { value: "500-1000", label: "৳500 – ৳1,000", range: [500, 1000] },
  { value: "1000-5000", label: "৳1,000 – ৳5,000", range: [1000, 5000] },
  { value: "5000-10000", label: "৳5,000 – ৳10,000", range: [5000, 10000] },
  { value: "10000-50000", label: "৳10,000 – ৳50,000", range: [10000, 50000] },
  { value: "50000+", label: "৳50,000 and above", range: [50000, Infinity] },
];

const SORTS = [
  { value: "new", label: "Newest first" },
  { value: "low", label: "Price: low to high" },
  { value: "high", label: "Price: high to low" },
];

export const ago = (h: number) =>
  h < 1
    ? "Just now"
    : h < 24
      ? `${h} h ago`
      : h < 48
        ? "Yesterday"
        : `${Math.floor(h / 24)} days ago`;

function Tile({
  category,
  src,
  alt,
  large,
}: {
  category: Category;
  src?: string;
  alt?: string;
  large?: boolean;
}) {
  if (!src) {
    return (
      <ImagePlaceholder
        className={large ? "aspect-[2/1] w-full" : "aspect-[4/3] w-full"}
      />
    );
  }
  return (
    <span
      className={`block overflow-hidden rounded-lg bg-black/5 dark:bg-white/5 ${large ? "aspect-[2/1] w-full" : "aspect-[4/3] w-full"}`}
    >
      <img
        src={src}
        alt={alt || category}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </span>
  );
}

export function MarketplacePage() {
  const profile = useProfile();
  const showToast = useToast();
  const demo = useMonetizationDemo();
  const [tab, setTab] = useState<"browse" | "mine">("browse");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof ALL)[number]>("All");
  const [condition, setCondition] = useState("any");
  const [sort, setSort] = useState("new");
  const [district, setDistrict] = useState("any");
  const [price, setPrice] = useState("any");
  const [mine, setMine] = useStored<Product[]>("market-mine", []);
  const apiProducts = useItemKind<Product>("marketplace");
  const router = useRouter();
  const [open, setOpen] = useState<(Product & { _owner?: string; _createdAt?: string }) | null>(null);
  const [selling, setSelling] = useState(false);
  const [boostTarget, setBoostTarget] = useState<BoostTarget | null>(null);
  const [analyticsBoost, setAnalyticsBoost] = useState<DemoBoost | null>(null);
  const seedOwned = !demo.state.removedSeeds.includes(SEED_MARKET_ID)
    ? [makeSeedProduct(profile.name, profile.username, profile.university)]
    : [];
  const all: (Product & { _owner?: string; _createdAt?: string })[] = isDemo
    ? [...mine, ...seedOwned, ...productsAll]
    : [...seedOwned, ...(apiProducts.rows ?? [])];
  const loading = !isDemo && apiProducts.rows === null;
  const myIds = new Set([
    ...(isDemo
      ? mine.map((m) => m.id)
      : (apiProducts.rows ?? []).filter((m) => m._mine).map((m) => m.id)),
    ...seedOwned.map((m) => m.id),
  ]);

  const messageSeller = (p: Product & { _owner?: string }) => {
    const about = `Hi ${p.by.split(" ")[0]}, I'm interested in your "${p.title}" (${p.category} · ${p.condition} · ${taka(p.price)}${p.negotiable ? ", negotiable" : ""}). Is it still available?`;
    router.push(
      `/chat?with=${encodeURIComponent(p._owner || usernameOf(p.by))}&about=${encodeURIComponent(about)}`,
    );
  };

  const markAsSold = (id: string) => {
    if (id === SEED_MARKET_ID) {
      demo.removeSeedListing(SEED_MARKET_ID, "marketplace");
    } else if (isDemo) {
      setMine((m) => m.filter((x) => x.id !== id));
    } else {
      void apiProducts.remove(id);
    }
    if (open?.id === id) setOpen(null);
    showToast({ body: "Marked as sold and taken down." });
  };

  const [lo, hi] = PRICES.find((r) => r.value === price)?.range ?? [0, Infinity];
  // Browse is other people's listings; yours are under My items
  const scoped = all.filter((p) => myIds.has(p.id) === (tab === "mine"));
  const search = scoped.filter(
    (p) =>
      (condition === "any" || p.condition === condition) &&
      (district === "any" || placeOf(p.university)?.district === district) &&
      p.price >= lo &&
      p.price < hi &&
      (!q.trim() ||
        `${p.title} ${p.description} ${p.university}`
          .toLowerCase()
          .includes(q.trim().toLowerCase())),
  );
  const counts = Object.fromEntries(
    ALL.map((c) => [
      c,
      c === "All"
        ? search.length
        : search.filter((p) => p.category === c).length,
    ]),
  ) as Record<(typeof ALL)[number], number>;
  const [nowMs] = useState(() => (typeof window === "undefined" ? 0 : Date.now()));
  const createdMs = (p: Product & { _createdAt?: string }) =>
    p._createdAt ? new Date(p._createdAt).getTime() : nowMs - p.posted * 3_600_000;
  const shown = sortWithBoost(
    search
      .filter((p) => cat === "All" || p.category === cat)
      .sort((a, b) =>
        sort === "low"
          ? a.price - b.price
          : sort === "high"
            ? b.price - a.price
            : createdMs(b) - createdMs(a),
      ),
    (id) => demo.isBoosted("marketplace", id),
  );
  const pages = usePaged(shown, 12, `${tab}|${q}|${cat}|${condition}|${sort}|${district}|${price}`);

  const seenViewsRef = useRef<Set<string>>(new Set());
  const visibleBoostKey =
    tab === "browse"
      ? pages.page
          .map((p) => p.id)
          .filter((id) => demo.isBoosted("marketplace", id))
          .join(",")
      : "";
  useEffect(() => {
    if (!visibleBoostKey) return;
    const ids = visibleBoostKey.split(",").filter((id) => !seenViewsRef.current.has(id));
    if (!ids.length) return;
    ids.forEach((id) => seenViewsRef.current.add(id));
    demo.recordBoostViews("marketplace", ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleBoostKey]);

  const openBoostFor = (p: Product) =>
    setBoostTarget({
      section: "marketplace",
      itemId: p.id,
      title: p.title,
      subtitle: `${p.category} · ${taka(p.price)}`,
    });

  return (
    <FeaturePage
      id="market"
      title="Marketplace"
      description="Buy and sell with students you can trust: every seller is a verified student."
      action={
        <Button
          label="Sell an item"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setSelling(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as "browse" | "mine")}
          hasDivider
        >
          <Tab
            value="browse"
            label="Browse"
            icon={<ShoppingBag className="size-4" />}
            endContent={<Badge label={String(all.filter((p) => !myIds.has(p.id)).length)} />}
          />
          <Tab
            value="mine"
            label="My items"
            icon={<User className="size-4" />}
            endContent={<Badge label={String(all.filter((p) => myIds.has(p.id)).length)} />}
          />
        </TabList>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
          <SearchBox
            label="Search the marketplace"
            placeholder="Search for books, calculators, cycles…"
            value={q}
            onChange={setQ}
          />
          <Selector
            label="Location"
            isLabelHidden
            hasSearch
            searchPlaceholder="Search districts…"
            options={[
              { value: "any", label: "All of Bangladesh" },
              ...DISTRICTS_BY_DIVISION.map((g) => ({
                type: "section" as const,
                title: `${g.division} Division`,
                options: g.districts.map((d) => ({ value: d, label: d })),
              })),
            ]}
            value={district}
            onChange={(v) => setDistrict(v ?? "any")}
          />
          <Selector
            label="Price range"
            isLabelHidden
            options={PRICES.map(({ value, label }) => ({ value, label }))}
            value={price}
            onChange={(v) => setPrice(v ?? "any")}
          />
          <Selector
            label="Condition"
            isLabelHidden
            options={[
              { value: "any", label: "Any condition" },
              ...CONDITIONS.map((c) => ({ value: c, label: c })),
            ]}
            value={condition}
            onChange={(v) => setCondition(v ?? "any")}
          />
          <Selector
            label="Sort"
            isLabelHidden
            options={SORTS}
            value={sort}
            onChange={(v) => setSort(v ?? "new")}
          />
        </div>
        <Chips options={ALL} value={cat} onChange={setCat} counts={counts} />
        <Meta>
          {shown.length} {shown.length === 1 ? "item" : "items"}
          {cat !== "All" && ` in ${cat}`}
          {q.trim() && ` matching “${q.trim()}”`}
        </Meta>

        {loading ? (
          <PageLoader variant="market" label="Loading marketplace…" />
        ) : shown.length ? (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {pages.page.map((p) => (
                <div
                  key={p.id}
                  className={`glass-card group flex flex-col justify-between gap-3 rounded-[1.35rem] border border-border p-3 text-left transition-[border-color,translate] duration-200 hover:-translate-y-0.5 hover:border-accent-bg/40 ${
                    demo.isBoosted("marketplace", p.id) ? PROMOTED_CARD_CLASS : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (demo.isBoosted("marketplace", p.id)) {
                        demo.recordBoostClick("marketplace", p.id);
                      }
                      setOpen(p);
                    }}
                    className="flex flex-col gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <Tile category={p.category} src={p.image} alt={p.title} />
                    <span className="flex flex-col gap-1 px-1">
                      {demo.isBoosted("marketplace", p.id) && (
                        <span className="pb-0.5">
                          <PromotedBadge />
                        </span>
                      )}
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[17px] font-semibold text-primary">
                          {taka(p.price)}
                        </span>
                        <Badge label={p.condition} />
                      </span>
                      <span className="line-clamp-2 text-[14px] leading-snug text-primary">
                        {p.title}
                      </span>
                      <span className="text-[12px] text-secondary">
                        {p.university} · {formatRelativeTime(p._createdAt, ago(p.posted))}
                      </span>
                    </span>
                  </button>
                  <div className="px-1 pt-0.5">
                    {myIds.has(p.id) ? (
                      <HStack gap={1.5} wrap="wrap">
                        {demo.getBoost("marketplace", p.id) ? (
                          <Button
                            label="Analytics"
                            size="sm"
                            variant="secondary"
                            icon={<BarChart3 className="size-3.5" />}
                            onClick={() => setAnalyticsBoost(demo.getBoost("marketplace", p.id))}
                          />
                        ) : (
                          <Button
                            label="Boost"
                            size="sm"
                            variant="secondary"
                            icon={<Sparkles className="size-3.5" />}
                            onClick={() => openBoostFor(p)}
                          />
                        )}
                        <Button
                          label="Mark as sold"
                          size="sm"
                          variant="ghost"
                          onClick={() => markAsSold(p.id)}
                        />
                      </HStack>
                    ) : (
                      <HStack gap={2}>
                        <Button
                          label="Message seller"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            if (demo.isBoosted("marketplace", p.id)) {
                              demo.recordBoostClick("marketplace", p.id);
                            }
                            messageSeller(p);
                          }}
                        />
                        <ReportButton path={`/items/marketplace/${p.id}`} title={p.title} />
                      </HStack>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {pages.pager}
          </>
        ) : (
          <Empty
            title="Nothing matches"
            body="Try another word or category, or clear the filters."
          />
        )}
      </VStack>

      {/* Item detail */}
      <Dialog
        isOpen={open !== null}
        onOpenChange={(o) => !o && setOpen(null)}
        width={520}
      >
        {open && (
          <>
            <DialogHeader
              title={open.title}
              subtitle={`${open.category} · ${open.condition}`}
              onOpenChange={() => setOpen(null)}
            />
            <VStack gap={4}>
              <div className="pt-4">
                <Tile category={open.category} src={open.image} alt={open.title} large />
              </div>
              <HStack hAlign="between" vAlign="center">
                <span className="text-[26px] font-semibold tracking-[-0.01em] text-primary">
                  {taka(open.price)}
                </span>
                {open.negotiable && (
                  <Badge label="Price negotiable" variant="info" />
                )}
              </HStack>
              <Text type="body">{open.description}</Text>
              <HStack gap={3} vAlign="center">
                <Avatar name={open.by} src={photoOf(open.by)} size="md" />
                <VStack gap={0}>
                  <Text type="body">{open.by}</Text>
                  <Meta>
                    Verified {open.university} student · posted{" "}
                    {formatRelativeTime(open._createdAt, ago(open.posted)).toLowerCase()}
                  </Meta>
                </VStack>
              </HStack>
              <HStack gap={2} hAlign="end" wrap="wrap">
                {myIds.has(open.id) ? (
                  <>
                    {demo.getBoost("marketplace", open.id) ? (
                      <Button
                        label="Analytics"
                        variant="secondary"
                        icon={<BarChart3 className="size-4" />}
                        onClick={() => {
                          const b = demo.getBoost("marketplace", open.id);
                          setOpen(null);
                          setAnalyticsBoost(b);
                        }}
                      />
                    ) : (
                      <Button
                        label="Boost"
                        variant="secondary"
                        icon={<Sparkles className="size-4" />}
                        onClick={() => {
                          const target = open;
                          setOpen(null);
                          openBoostFor(target);
                        }}
                      />
                    )}
                    <Button
                      label="Mark as sold"
                      variant="ghost"
                      onClick={() => markAsSold(open.id)}
                    />
                  </>
                ) : (
                  <>
                    {open._owner && <ReportButton path={`/items/marketplace/${open.id}`} title={open.title} size="md" />}
                    <Button
                      label="Message seller"
                      variant="primary"
                      onClick={() => messageSeller(open)}
                    />
                  </>
                )}
              </HStack>
            </VStack>
          </>
        )}
      </Dialog>

      <BoostListingDialog
        target={boostTarget}
        onClose={() => setBoostTarget(null)}
        onConfirm={(days, price) => {
          if (!boostTarget) return;
          demo.confirmBoost({
            section: boostTarget.section,
            itemId: boostTarget.itemId,
            title: boostTarget.title,
            subtitle: boostTarget.subtitle,
            price,
            days,
          });
          showToast({ body: `"${boostTarget.title}" boosted for ${days} days.` });
          setBoostTarget(null);
        }}
      />

      <BoostAnalyticsDialog
        boost={analyticsBoost}
        onClose={() => setAnalyticsBoost(null)}
        onStop={(b) => {
          demo.removeBoost(b.section, b.itemId);
          showToast({ body: `Stopped boost on "${b.title}".` });
        }}
      />

      <SellDialog
        isOpen={selling}
        onOpenChange={setSelling}
        by={profile.name}
        university={profile.university}
        onPost={(p) => {
          if (isDemo) {
            setMine((m) => [{ ...p, _createdAt: new Date().toISOString() } as Product, ...m]);
          } else {
            void apiProducts.create(p);
          }
          setCat("All");
        }}
      />
    </FeaturePage>
  );
}

function SellDialog({
  isOpen,
  onOpenChange,
  onPost,
  by,
  university,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onPost: (p: Product) => void;
  by: string;
  university: string;
}) {
  const showToast = useToast();
  const empty = {
    title: "",
    category: "",
    price: "",
    condition: "",
    description: "",
  };
  const [f, setF] = useState(empty);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [negotiable, setNegotiable] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    const price = Number(f.price.replace(/[^\d]/g, ""));
    if (!f.title.trim()) e.title = "What are you selling?";
    if (!f.category) e.category = "Choose a category.";
    if (!price) e.price = "Enter a price in taka.";
    if (!f.condition) e.condition = "Choose the condition.";
    setErrors(e);
    if (Object.keys(e).length) return false;
    let image: string | undefined;
    if (imageFile) {
      try {
        image = await uploadItemImage(imageFile);
      } catch (err) {
        showToast({ body: (err as Error).message });
        return false;
      }
    }
    onPost({
      id: `mine-${Date.now().toString(36)}`,
      title: f.title.trim(),
      category: f.category as Category,
      price,
      condition: f.condition as Product["condition"],
      university,
      by,
      posted: 0,
      description: f.description.trim() || "Message me for details.",
      negotiable,
      ...(image ? { image } : {}),
    });
    setF(empty);
    setImageFile(null);
    setNegotiable(false);
    showToast({ body: "Listed. Buyers on UniVerse can now message you." });
    return true;
  };

  return (
    <PostDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Sell an item"
      subtitle="Only verified students see listings. Meet on campus to hand over."
      submitLabel="List item"
      onSubmit={submit}
    >
      <TextInput
        label="Title"
        placeholder="e.g. Casio fx-991EX calculator"
        value={f.title}
        onChange={set("title")}
        status={errorOf(errors.title)}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Selector
          label="Category"
          placeholder="Choose"
          options={[...CATEGORIES]}
          value={f.category || undefined}
          onChange={set("category")}
          status={errorOf(errors.category)}
        />
        <Selector
          label="Condition"
          placeholder="Choose"
          options={[...CONDITIONS]}
          value={f.condition || undefined}
          onChange={set("condition")}
          status={errorOf(errors.condition)}
        />
        <TextInput
          label="Price (৳)"
          placeholder="e.g. 1200"
          value={f.price}
          onChange={set("price")}
          status={errorOf(errors.price)}
        />
      </div>
      <TextArea
        label="Description"
        isOptional
        placeholder="What's included, any marks or faults…"
        value={f.description}
        onChange={set("description")}
        rows={3}
      />
      <ImageUploadField file={imageFile} onChange={setImageFile} />
      <Switch
        label="Price is negotiable"
        value={negotiable}
        onChange={setNegotiable}
      />
    </PostDialog>
  );
}
