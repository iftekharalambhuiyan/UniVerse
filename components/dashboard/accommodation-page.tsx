"use client";

// Accommodation: seats, rooms, flats and hostels on offer, and students looking for a place by type and area.
import { useRouter } from "next/navigation";
import { photoOf, usernameOf } from "@/lib/people";
import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  MapPin,
  Plus,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Avatar } from "@astryxdesign/core/Avatar";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { useToast } from "@astryxdesign/core/Toast";
import {
  Chips,
  Empty,
  FeaturePage,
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
  SEED_ACCOM_ID,
  makeSeedAccommodation,
  sortWithBoost,
  useMonetizationDemo,
  type DemoBoost,
} from "@/components/dashboard/monetization-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { ReportButton } from "@/components/dashboard/report-button";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import {
  PLACE_TYPES,
  listingsAll,
  wantedAll,
  type Gender,
  type Listing,
  type PlaceType,
  type Wanted,
} from "@/components/dashboard/samples";

const TYPES = ["All", ...PLACE_TYPES] as const;
const FOR = ["Anyone", "Female only", "Male only"];
const BUDGETS = [
  { value: "any", label: "Any rent" },
  { value: "3000", label: "Up to ৳3,000" },
  { value: "5000", label: "Up to ৳5,000" },
  { value: "8000", label: "Up to ৳8,000" },
  { value: "12000", label: "Up to ৳12,000" },
  { value: "25000", label: "Up to ৳25,000" },
];

const matches = (q: string, ...fields: string[]) =>
  !q.trim() ||
  fields.some((f) => f.toLowerCase().includes(q.trim().toLowerCase()));

const PLACE_FALLBACK_GALLERY: Record<PlaceType, string[]> = {
  Seat: ["/accommodation/seat.jpg", "/accommodation/seat-2.jpg", "/accommodation/study-desk.jpg"],
  Room: ["/accommodation/room.jpg", "/accommodation/room-2.jpg", "/accommodation/study-desk.jpg"],
  Flat: ["/accommodation/flat.jpg", "/accommodation/flat-2.jpg", "/accommodation/sublet-2.jpg"],
  Hostel: ["/accommodation/hostel.jpg", "/accommodation/hostel-2.jpg", "/accommodation/seat-2.jpg"],
  Sublet: ["/accommodation/sublet.jpg", "/accommodation/sublet-2.jpg", "/accommodation/room-2.jpg"],
};

function PlacePhoto({ listing }: { listing: Listing }) {
  const photos =
    listing.images && listing.images.length > 0
      ? listing.images
      : listing.image
        ? [listing.image, ...PLACE_FALLBACK_GALLERY[listing.type].filter((u) => u !== listing.image)]
        : PLACE_FALLBACK_GALLERY[listing.type];

  const [index, setIndex] = useState(0);
  const safeIdx = index % photos.length;
  const go = (delta: number) =>
    setIndex((prev) => (prev + delta + photos.length) % photos.length);

  return (
    <div className="group relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-black/5 dark:bg-white/5">
      <img
        src={photos[safeIdx]}
        alt={`${listing.type} — ${listing.title} (photo ${safeIdx + 1} of ${photos.length})`}
        className="h-full w-full object-cover transition-transform duration-300"
        loading="lazy"
      />
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
            aria-label="Next photo"
            className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-white"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
          <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            {safeIdx + 1} / {photos.length}
          </span>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/40 px-2 py-1 backdrop-blur-sm">
            {photos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`View photo ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === safeIdx ? "w-4 bg-white" : "w-1.5 bg-white/55 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Opens a chat with whoever posted it, with the first message already written about the post (you read it, add to it, send it) */
function AskButton({ label, by, owner, about, onAsk }: { label: string; by: string; owner?: string; about: string; onAsk?: () => void }) {
  const router = useRouter();
  return (
    <Button
      label={label}
      size="sm"
      variant="primary"
      onClick={() => {
        onAsk?.();
        router.push(
          `/chat?with=${encodeURIComponent(owner || usernameOf(by))}&about=${encodeURIComponent(about)}`,
        );
      }}
    />
  );
}

export function AccommodationPage() {
  const showToast = useToast();
  const profile = useProfile();
  const demo = useMonetizationDemo();
  const [tab, setTab] = useState<"offers" | "wanted" | "mine">("offers");
  const [q, setQ] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]>("All");
  const [forWho, setForWho] = useState("Anyone");
  const [budget, setBudget] = useState("any");
  const [mine, setMine] = useStored<{ offers: Listing[]; wanted: Wanted[] }>(
    "accommodation-mine",
    { offers: [], wanted: [] },
  );
  const apiListings = useItemKind<Listing>("listings");
  const apiWanted = useItemKind<Wanted>("wanted");
  const [open, setOpen] = useState(false);
  const [boostTarget, setBoostTarget] = useState<BoostTarget | null>(null);
  const [analyticsBoost, setAnalyticsBoost] = useState<DemoBoost | null>(null);

  const seedOwned = !demo.state.removedSeeds.includes(SEED_ACCOM_ID)
    ? [makeSeedAccommodation(profile.name, profile.username, profile.university)]
    : [];
  const allOffers: (Listing & { _owner?: string; _createdAt?: string })[] = isDemo
    ? [...mine.offers, ...seedOwned, ...listingsAll]
    : [...seedOwned, ...(apiListings.rows ?? [])];
  const allWanted: (Wanted & { _owner?: string; _createdAt?: string })[] = isDemo
    ? [...mine.wanted, ...wantedAll]
    : (apiWanted.rows ?? []);
  const offersLoading = !isDemo && apiListings.rows === null;
  const wantedLoading = !isDemo && apiWanted.rows === null;
  const myIds = new Set([
    ...(isDemo
      ? [...mine.offers, ...mine.wanted].map((x) => x.id)
      : [
          ...(apiListings.rows ?? []).filter((x) => x._mine).map((x) => x.id),
          ...(apiWanted.rows ?? []).filter((x) => x._mine).map((x) => x.id),
        ]),
    ...seedOwned.map((x) => x.id),
  ]);

  const fits = (t: PlaceType, g: Gender, rent: number) =>
    (type === "All" || t === type) &&
    (forWho === "Anyone" || g === forWho || g === "Anyone") &&
    (budget === "any" || rent <= Number(budget));
  const baseOffers = sortWithBoost(
    allOffers.filter(
      (l) =>
        fits(l.type, l.for, l.rent) &&
        matches(q, l.title, l.area, l.near, ...l.amenities),
    ),
    (id) => demo.isBoosted("accommodation", id),
  );
  const offers = tab === "mine" ? baseOffers.filter((l) => myIds.has(l.id)) : baseOffers;
  const wanted = allWanted.filter(
    (w) =>
      fits(w.type, w.for, w.budget) &&
      matches(q, w.areas, w.university, w.note),
  );
  const offerPages = usePaged(offers, 6, `${tab}|${q}|${type}|${forWho}|${budget}`);
  const wantedPages = usePaged(wanted, 4, `${q}|${type}|${forWho}|${budget}`);

  const seenViewsRef = useRef<Set<string>>(new Set());
  const visibleBoostKey =
    tab === "offers"
      ? offerPages.page
          .map((l) => l.id)
          .filter((id) => demo.isBoosted("accommodation", id))
          .join(",")
      : "";
  useEffect(() => {
    if (!visibleBoostKey) return;
    const ids = visibleBoostKey.split(",").filter((id) => !seenViewsRef.current.has(id));
    if (!ids.length) return;
    ids.forEach((id) => seenViewsRef.current.add(id));
    demo.recordBoostViews("accommodation", ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleBoostKey]);

  return (
    <FeaturePage
      id="accommodation"
      title="Accommodation"
      description="Seats, rooms and flats near campus, and students looking for one. You choose which universities see your post."
      action={
        <Button
          label="Post"
          variant="primary"
          icon={<Plus className="size-4" />}
          onClick={() => setOpen(true)}
        />
      }
    >
      <VStack gap={4}>
        <TabList
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
          hasDivider
        >
          <Tab
            value="offers"
            label="Places available"
            icon={<BedDouble className="size-4" />}
            endContent={<Badge label={String(baseOffers.length)} />}
          />
          <Tab
            value="wanted"
            label="Looking for a place"
            icon={<Search className="size-4" />}
            endContent={<Badge label={String(wanted.length)} />}
          />
          <Tab
            value="mine"
            label="My listings"
            icon={<User className="size-4" />}
            endContent={<Badge label={String(allOffers.filter((l) => myIds.has(l.id)).length)} />}
          />
        </TabList>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_200px]">
          <SearchBox
            label="Search places"
            placeholder="Search by area, campus or amenity, e.g. Azimpur"
            value={q}
            onChange={setQ}
          />
          <Selector
            label="For"
            isLabelHidden
            options={FOR.map((v) => ({
              value: v,
              label: v === "Anyone" ? "Anyone can stay" : v,
            }))}
            value={forWho}
            onChange={(v) => setForWho(v ?? "Anyone")}
          />
          <Selector
            label={tab === "offers" ? "Rent" : "Budget"}
            isLabelHidden
            options={BUDGETS}
            value={budget}
            onChange={(v) => setBudget(v ?? "any")}
          />
        </div>
        <Chips options={TYPES} value={type} onChange={setType} />

        {tab !== "wanted" ? (
          offersLoading ? (
            <PageLoader variant="cards" label="Loading accommodation…" />
          ) : offers.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {offerPages.page.map((l) => (
                  <Card
                    key={l.id}
                    padding={5}
                    width="100%"
                    height="100%"
                    className={demo.isBoosted("accommodation", l.id) ? PROMOTED_CARD_CLASS : undefined}
                  >
                    <div className="flex h-full flex-col justify-between gap-3">
                    <VStack gap={3}>
                      <PlacePhoto listing={l} />
                      <HStack gap={1.5} wrap="wrap">
                        {demo.isBoosted("accommodation", l.id) && <PromotedBadge />}
                        <Badge label={l.type} variant="blue" />
                        {l.for !== "Anyone" && (
                          <Badge label={l.for} variant="purple" />
                        )}
                      </HStack>
                      <VStack gap={0.5}>
                        <span className="text-[17px] font-semibold leading-snug text-primary">
                          {l.title}
                        </span>
                        <span className="flex items-center gap-1 text-[13px] text-secondary">
                          <MapPin className="size-3.5" aria-hidden />
                          {l.area} · {l.distance} from {l.near}
                        </span>
                      </VStack>
                      <span className="text-[22px] font-semibold tracking-[-0.01em] text-primary">
                        {taka(l.rent)}
                        <span className="text-[13px] font-normal text-secondary">
                          {" "}
                          / month
                        </span>
                      </span>
                      <Text type="supporting" color="secondary">
                        {l.details}
                      </Text>
                      {l.amenities.length > 0 && (
                        <HStack gap={1.5} wrap="wrap">
                          {l.amenities.map((a) => (
                            <Badge key={a} label={a} />
                          ))}
                        </HStack>
                      )}
                    </VStack>
                      <HStack
                        hAlign="between"
                        vAlign="center"
                        gap={3}
                        wrap="wrap"
                      >
                        <HStack gap={2} vAlign="center">
                          <Avatar name={l.by} src={photoOf(l.by)} size="sm" />
                          <Meta>
                            {l.by} · {formatRelativeTime(l._createdAt, l.time)}
                          </Meta>
                        </HStack>
                        {myIds.has(l.id) ? (
                          <HStack gap={1.5} wrap="wrap">
                            {demo.getBoost("accommodation", l.id) ? (
                              <Button
                                label="Analytics"
                                size="sm"
                                variant="secondary"
                                icon={<BarChart3 className="size-3.5" />}
                                onClick={() => setAnalyticsBoost(demo.getBoost("accommodation", l.id))}
                              />
                            ) : (
                              <Button
                                label="Boost"
                                size="sm"
                                variant="secondary"
                                icon={<Sparkles className="size-3.5" />}
                                onClick={() =>
                                  setBoostTarget({
                                    section: "accommodation",
                                    itemId: l.id,
                                    title: l.title,
                                    subtitle: `${l.type} · ${l.area} · ${taka(l.rent)}/mo`,
                                  })
                                }
                              />
                            )}
                            <Button
                              label="Remove"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                if (l.id === SEED_ACCOM_ID) {
                                  demo.removeSeedListing(SEED_ACCOM_ID, "accommodation");
                                } else if (isDemo) {
                                  setMine((m) => ({
                                    ...m,
                                    offers: m.offers.filter((x) => x.id !== l.id),
                                  }));
                                } else {
                                  void apiListings.remove(l.id);
                                }
                              }}
                            />
                          </HStack>
                        ) : (
                          <HStack gap={1.5} wrap="wrap">
                          {l._owner && <ReportButton path={`/items/listings/${l.id}`} title={l.title} />}
                          <AskButton
                            label="Ask about it"
                            by={l.by}
                            owner={l._owner}
                            about={`Hi ${l.by.split(" ")[0]}, I'm interested in your listing "${l.title}" (${l.type} · ৳${l.rent.toLocaleString()}/month · ${l.area}, ${l.distance} from ${l.near}). Is it still available?`}
                            onAsk={() => {
                              if (demo.isBoosted("accommodation", l.id)) {
                                demo.recordBoostClick("accommodation", l.id);
                              }
                            }}
                          />
                          </HStack>
                        )}
                      </HStack>
                    </div>
                  </Card>
                ))}
              </div>
              {offerPages.pager}
            </>
          ) : (
            <Empty
              title="No places match"
              body="Widen the rent or type, or post that you're looking."
            />
          )
        ) : wantedLoading ? (
          <PageLoader variant="grid" label="Loading wanted posts…" />
        ) : wanted.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {wantedPages.page.map((w) => (
                <Card key={w.id} padding={5} width="100%">
                  <VStack gap={3}>
                    <HStack hAlign="between" vAlign="start" gap={3}>
                      <HStack gap={3} vAlign="center">
                        <Avatar name={w.by} src={photoOf(w.by)} size="md" />
                        <VStack gap={0}>
                          <Text type="body">{w.by}</Text>
                          <Meta>
                            {w.university} · {formatRelativeTime(w._createdAt, w.time)}
                          </Meta>
                        </VStack>
                      </HStack>
                      <HStack gap={1.5}>
                        {w.for !== "Anyone" && (
                          <Badge label={w.for} variant="purple" />
                        )}
                      </HStack>
                    </HStack>
                    <span className="text-[17px] font-semibold leading-snug text-primary">
                      Looking for a {w.type.toLowerCase()} in {w.areas}
                    </span>
                    <HStack gap={4} wrap="wrap">
                      <Text type="supporting">
                        Budget{" "}
                        <strong className="font-semibold">
                          up to {taka(w.budget)}
                        </strong>{" "}
                        / month
                      </Text>
                      <Text type="supporting">
                        Move in{" "}
                        <strong className="font-semibold">{w.moveIn}</strong>
                      </Text>
                    </HStack>
                    <Text type="supporting" color="secondary">
                      {w.note}
                    </Text>
                    <HStack hAlign="end">
                      {myIds.has(w.id) ? (
                        <Button
                          label="Remove"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (isDemo) {
                              setMine((m) => ({
                                ...m,
                                wanted: m.wanted.filter((x) => x.id !== w.id),
                              }));
                            } else {
                              void apiWanted.remove(w.id);
                            }
                          }}
                        />
                      ) : (
                        <HStack gap={1.5} wrap="wrap">
                        {w._owner && <ReportButton path={`/items/wanted/${w.id}`} title={`Looking for a ${w.type.toLowerCase()} in ${w.areas}`} />}
                        <AskButton
                          label="I have a place"
                          by={w.by}
                          owner={w._owner}
                          about={`Hi ${w.by.split(" ")[0]}, I saw your post looking for a ${w.type.toLowerCase()} in ${w.areas} (budget ৳${w.budget.toLocaleString()}/month, from ${w.moveIn}). I may have a place that suits you.`}
                        />
                        </HStack>
                      )}
                    </HStack>
                  </VStack>
                </Card>
              ))}
            </div>
            {wantedPages.pager}
          </>
        ) : (
          <Empty
            title="Nobody is looking for that yet"
            body="If you have a place, post it so they can find you."
          />
        )}
      </VStack>

      <PlaceDialog
        isOpen={open}
        onOpenChange={setOpen}
        by={profile.name}
        university={profile.university}
        onPost={(post) => {
          if (isDemo) {
            const _createdAt = new Date().toISOString();
            setMine((m) =>
              post.kind === "offer"
                ? { ...m, offers: [{ ...post.listing, _createdAt } as Listing, ...m.offers] }
                : { ...m, wanted: [{ ...post.wanted, _createdAt } as Wanted, ...m.wanted] },
            );
          } else if (post.kind === "offer") {
            void apiListings.create(post.listing);
          } else {
            void apiWanted.create(post.wanted);
          }
          setTab(post.kind === "offer" ? "offers" : "wanted");
        }}
      />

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
    </FeaturePage>
  );
}

async function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read photo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const maxW = 1000;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function PlaceDialog({
  isOpen,
  onOpenChange,
  onPost,
  by,
  university,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onPost: (
    p: { kind: "offer"; listing: Listing } | { kind: "wanted"; wanted: Wanted },
  ) => void;
  by: string;
  university: string;
}) {
  const showToast = useToast();
  const empty = {
    kind: "offer",
    type: "",
    title: "",
    area: "",
    rent: "",
    for: "Anyone",
    distance: "",
    amenities: "",
    moveIn: "",
    details: "",
  };
  const [f, setF] = useState(empty);
  const [photos, setPhotos] = useState<{ file: File; preview: string }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const offering = f.kind === "offer";

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (!picked.length) {
      setErrors((e) => ({ ...e, photos: "Please choose PNG, JPEG, or WebP images." }));
      return;
    }
    const room = Math.max(0, 5 - photos.length);
    if (room === 0) {
      showToast({ body: "You can upload up to 5 photos per listing." });
      return;
    }
    try {
      const nextEntries = await Promise.all(
        picked.slice(0, room).map(async (file) => ({
          file,
          preview: await compressPhoto(file),
        })),
      );
      setPhotos((prev) => [...prev, ...nextEntries].slice(0, 5));
      setErrors((e) => ({ ...e, photos: "" }));
    } catch {
      setErrors((e) => ({ ...e, photos: "Could not process one of the selected photos." }));
    }
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    const rent = Number(f.rent.replace(/[^\d]/g, ""));
    if (!f.type) e.type = "Choose a type.";
    if (offering && !f.title.trim()) e.title = "Give it a short title.";
    if (!f.area.trim())
      e.area = offering ? "Where is it?" : "Which areas suit you?";
    if (!rent)
      e.rent = offering
        ? "Enter the monthly rent."
        : "Enter your monthly budget.";
    if (offering && photos.length === 0)
      e.photos = "Add at least 1 photo of the accommodation.";
    setErrors(e);
    if (Object.keys(e).length) return false;
    let uploadedImages: string[] = photos.map((p) => p.preview);
    if (offering && !isDemo) {
      try {
        uploadedImages = await Promise.all(photos.map((p) => uploadItemImage(p.file)));
      } catch (err) {
        showToast({ body: (err as Error).message });
        return false;
      }
    }
    const id = `mine-${Date.now().toString(36)}`;
    const type = f.type as PlaceType;
    const g = f.for as Gender;
    if (offering)
      onPost({
        kind: "offer",
        listing: {
          id,
          type,
          title: f.title.trim(),
          area: f.area.trim(),
          rent,
          for: g,
          near: university,
          distance: f.distance.trim() || "Near campus",
          amenities: f.amenities
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
          by,
          time: "Just now",
          details: f.details.trim() || "Message me for more details and a visit.",
          image: uploadedImages[0],
          images: uploadedImages,
        },
      });
    else
      onPost({
        kind: "wanted",
        wanted: {
          id,
          type,
          areas: f.area.trim(),
          budget: rent,
          for: g,
          moveIn: f.moveIn.trim() || "Flexible",
          by,
          university,
          time: "Just now",
          note: f.details.trim() || "Message me if you have something.",
        },
      });
    setF(empty);
    setPhotos([]);
    showToast({
      body: "Posted. You'll get a message when someone's interested.",
    });
    return true;
  };

  return (
    <PostDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={offering ? "Offer a place" : "Look for a place"}
      subtitle="Your phone number and exact address stay private until you share them."
      submitLabel="Post"
      onSubmit={submit}
    >
      <SegmentedControl
        label="What are you posting"
        value={f.kind}
        onChange={set("kind")}
        layout="fill"
      >
        <SegmentedControlItem value="offer" label="I have a place" />
        <SegmentedControlItem value="wanted" label="I'm looking" />
      </SegmentedControl>
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector
          label="Type"
          placeholder="Choose"
          options={[...PLACE_TYPES]}
          value={f.type || undefined}
          onChange={set("type")}
          status={errorOf(errors.type)}
        />
        <Selector
          label="Who can stay"
          options={FOR}
          value={f.for}
          onChange={set("for")}
        />
        {offering && (
          <div className="sm:col-span-2">
            <TextInput
              label="Title"
              placeholder="e.g. Seat in a shared flat"
              value={f.title}
              onChange={set("title")}
              status={errorOf(errors.title)}
            />
          </div>
        )}
        <TextInput
          label={offering ? "Area" : "Areas"}
          placeholder={offering ? "e.g. Palashi" : "e.g. Azimpur or Lalbagh"}
          value={f.area}
          onChange={set("area")}
          status={errorOf(errors.area)}
        />
        <TextInput
          label={offering ? "Rent per month (৳)" : "Budget per month (৳)"}
          placeholder="e.g. 4500"
          value={f.rent}
          onChange={set("rent")}
          status={errorOf(errors.rent)}
        />
        {offering ? (
          <>
            <TextInput
              label="Distance to campus"
              isOptional
              placeholder="e.g. 5 min walk"
              value={f.distance}
              onChange={set("distance")}
            />
            <TextInput
              label="Amenities"
              isOptional
              placeholder="Wi-Fi, meals, lift"
              value={f.amenities}
              onChange={set("amenities")}
            />
          </>
        ) : (
          <TextInput
            label="Move in"
            isOptional
            placeholder="e.g. From 1 January"
            value={f.moveIn}
            onChange={set("moveIn")}
          />
        )}
      </div>
      {offering && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-primary">
              Photos <span className="text-red-500">*</span>
            </span>
            <span className="text-[11.5px] text-secondary">
              {photos.length}/5 added (at least 1 required)
            </span>
          </div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              void addFiles(e.dataTransfer.files);
            }}
            className={`rounded-2xl border border-dashed p-3 transition-colors ${
              errors.photos
                ? "border-red-500/70 bg-red-500/[0.04]"
                : dragOver
                  ? "border-blue-500 bg-blue-500/[0.08]"
                  : "border-blue-500/30 bg-blue-500/[0.04]"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              hidden
              onChange={(e) => {
                void addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            {photos.length === 0 ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-1.5 py-3 text-center"
              >
                <span className="grid size-9 place-items-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
                  <ImagePlus className="size-4.5" aria-hidden />
                </span>
                <span className="text-[13px] font-medium text-primary">
                  Click or drag &amp; drop photos here
                </span>
                <span className="text-[11.5px] text-secondary">
                  Add up to 5 photos (PNG, JPEG, WebP)
                </span>
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {photos.map((item, i) => (
                  <div
                    key={i}
                    className="relative size-16 overflow-hidden rounded-xl border border-border"
                  >
                    <img
                      src={item.preview}
                      alt={`Upload ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      aria-label={`Remove photo ${i + 1}`}
                      className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
                {photos.length < 5 && (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="grid size-16 place-items-center rounded-xl border border-dashed border-blue-500/40 bg-blue-500/[0.06] text-blue-600 transition-colors hover:bg-blue-500/12 dark:text-blue-400"
                    aria-label="Add more photos"
                  >
                    <Plus className="size-5" />
                  </button>
                )}
              </div>
            )}
          </div>
          {errors.photos && (
            <span className="text-[12px] text-red-500">{errors.photos}</span>
          )}
        </div>
      )}
      <TextArea
        label={offering ? "Details" : "About you"}
        isOptional
        placeholder={
          offering
            ? "Rules, bills, who lives there…"
            : "Year, habits, what you need…"
        }
        value={f.details}
        onChange={set("details")}
        rows={2}
      />
    </PostDialog>
  );
}
