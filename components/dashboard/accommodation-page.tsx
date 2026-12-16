"use client";

// Accommodation: seats, rooms, flats and hostels on offer, and students looking for a place by type and area.
import { useRouter } from "next/navigation";
import { photoOf, usernameOf } from "@/lib/people";
import { useState } from "react";
import { BedDouble, MapPin, Plus, Search } from "lucide-react";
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
  ImagePlaceholder,
  ImageUploadField,
  Meta,
  PageLoader,
  PostDialog,
  SearchBox,
  errorOf,
  taka,
  uploadItemImage,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useItemKind } from "@/components/dashboard/use-items";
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

function PlacePhoto({ listing }: { listing: Listing }) {
  if (!listing.image) return <ImagePlaceholder className="aspect-[16/10] w-full" />;
  return (
    <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-black/5 dark:bg-white/5">
      <img
        src={listing.image}
        alt={`${listing.type} — ${listing.title}`}
        className="h-full w-full object-cover"
        loading="lazy"
      />
    </div>
  );
}

/** Opens a chat with whoever posted it, with the first message already written about the post (you read it, add to it, send it) */
function AskButton({ label, by, owner, about }: { label: string; by: string; owner?: string; about: string }) {
  const router = useRouter();
  return (
    <Button
      label={label}
      size="sm"
      variant="primary"
      onClick={() =>
        router.push(
          `/chat?with=${encodeURIComponent(owner || usernameOf(by))}&about=${encodeURIComponent(about)}`,
        )
      }
    />
  );
}

export function AccommodationPage() {
  const profile = useProfile();
  const [tab, setTab] = useState<"offers" | "wanted">("offers");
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

  const allOffers: (Listing & { _owner?: string })[] = isDemo ? [...mine.offers, ...listingsAll] : (apiListings.rows ?? []);
  const allWanted: (Wanted & { _owner?: string })[] = isDemo ? [...mine.wanted, ...wantedAll] : (apiWanted.rows ?? []);
  const offersLoading = !isDemo && apiListings.rows === null;
  const wantedLoading = !isDemo && apiWanted.rows === null;
  const myIds = new Set(
    isDemo
      ? [...mine.offers, ...mine.wanted].map((x) => x.id)
      : [
          ...(apiListings.rows ?? []).filter((x) => x._mine).map((x) => x.id),
          ...(apiWanted.rows ?? []).filter((x) => x._mine).map((x) => x.id),
        ],
  );

  const fits = (t: PlaceType, g: Gender, rent: number) =>
    (type === "All" || t === type) &&
    (forWho === "Anyone" || g === forWho || g === "Anyone") &&
    (budget === "any" || rent <= Number(budget));
  const offers = allOffers.filter(
    (l) =>
      fits(l.type, l.for, l.rent) &&
      matches(q, l.title, l.area, l.near, ...l.amenities),
  );
  const wanted = allWanted.filter(
    (w) =>
      fits(w.type, w.for, w.budget) &&
      matches(q, w.areas, w.university, w.note),
  );
  const offerPages = usePaged(offers, 6, `${q}|${type}|${forWho}|${budget}`);
  const wantedPages = usePaged(wanted, 4, `${q}|${type}|${forWho}|${budget}`);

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
            endContent={<Badge label={String(offers.length)} />}
          />
          <Tab
            value="wanted"
            label="Looking for a place"
            icon={<Search className="size-4" />}
            endContent={<Badge label={String(wanted.length)} />}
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

        {tab === "offers" ? (
          offersLoading ? (
            <PageLoader variant="cards" label="Loading accommodation…" />
          ) : offers.length ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {offerPages.page.map((l) => (
                  <Card key={l.id} padding={5} width="100%">
                    <VStack gap={3}>
                      <PlacePhoto listing={l} />
                      <HStack gap={1.5} wrap="wrap">
                        <Badge label={l.type} variant="blue" />
                        {l.for !== "Anyone" && (
                          <Badge label={l.for} variant="purple" />
                        )}
                        {myIds.has(l.id) && (
                          <Badge label="Your post" variant="green" />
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
                      <HStack
                        hAlign="between"
                        vAlign="center"
                        gap={3}
                        wrap="wrap"
                      >
                        <HStack gap={2} vAlign="center">
                          <Avatar name={l.by} src={photoOf(l.by)} size="sm" />
                          <Meta>
                            {l.by} · {l.time}
                          </Meta>
                        </HStack>
                        {myIds.has(l.id) ? (
                          <Button
                            label="Remove"
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              if (isDemo) {
                                setMine((m) => ({
                                  ...m,
                                  offers: m.offers.filter((x) => x.id !== l.id),
                                }));
                              } else {
                                void apiListings.remove(l.id);
                              }
                            }}
                          />
                        ) : (
                          <AskButton
                            label="Ask about it"
                            by={l.by}
                            owner={l._owner}
                            about={`Hi ${l.by.split(" ")[0]}, I'm interested in your listing "${l.title}" (${l.type} · ৳${l.rent.toLocaleString()}/month · ${l.area}, ${l.distance} from ${l.near}). Is it still available?`}
                          />
                        )}
                      </HStack>
                    </VStack>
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
                            {w.university} · {w.time}
                          </Meta>
                        </VStack>
                      </HStack>
                      <HStack gap={1.5}>
                        {w.for !== "Anyone" && (
                          <Badge label={w.for} variant="purple" />
                        )}
                        {myIds.has(w.id) && (
                          <Badge label="Your post" variant="green" />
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
                        <AskButton
                          label="I have a place"
                          by={w.by}
                          owner={w._owner}
                          about={`Hi ${w.by.split(" ")[0]}, I saw your post looking for a ${w.type.toLowerCase()} in ${w.areas} (budget ৳${w.budget.toLocaleString()}/month, from ${w.moveIn}). I may have a place that suits you.`}
                        />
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
            setMine((m) =>
              post.kind === "offer"
                ? { ...m, offers: [post.listing, ...m.offers] }
                : { ...m, wanted: [post.wanted, ...m.wanted] },
            );
          } else if (post.kind === "offer") {
            void apiListings.create(post.listing);
          } else {
            void apiWanted.create(post.wanted);
          }
          setTab(post.kind === "offer" ? "offers" : "wanted");
        }}
      />
    </FeaturePage>
  );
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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const offering = f.kind === "offer";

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
    setErrors(e);
    if (Object.keys(e).length) return false;
    let image: string | undefined;
    if (offering && imageFile) {
      try {
        image = await uploadItemImage(imageFile);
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
          details: f.details.trim() || "Message me for photos and a visit.",
          ...(image ? { image } : {}),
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
    setImageFile(null);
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
      {offering && (
        <ImageUploadField file={imageFile} onChange={setImageFile} />
      )}
    </PostDialog>
  );
}
