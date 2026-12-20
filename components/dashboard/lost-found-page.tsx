"use client";

// Lost & Found: students post what they lost and list what they found. Claims go through a description
// check: the finder asks you to describe the item before handing it over.
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Backpack,
  BookOpen,
  CircleHelp,
  IdCard,
  KeyRound,
  Plus,
  Shirt,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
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
  uploadItemImage,
  usePaged,
} from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useItemKind } from "@/components/dashboard/use-items";
import { isDemo } from "@/lib/auth";
import { useProfile } from "@/components/dashboard/profile-store";
import { usernameOf } from "@/lib/people";
import { ReportButton } from "@/components/dashboard/report-button";
import {
  LF_CATEGORIES,
  lostFoundAll,
  type LfCategory,
  type LfPost,
} from "@/components/dashboard/samples";

const icons: Record<LfCategory, LucideIcon> = {
  "ID and cards": IdCard,
  Electronics: Smartphone,
  Keys: KeyRound,
  "Bags and wallets": Backpack,
  "Books and notes": BookOpen,
  Clothing: Shirt,
  Other: CircleHelp,
};
const ALL = ["All", ...LF_CATEGORIES] as const;

export function LostFoundPage() {
  const router = useRouter();
  const profile = useProfile();
  const showToast = useToast();
  const [tab, setTab] = useState<"lost" | "found">("lost");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<(typeof ALL)[number]>("All");
  const [mine, setMine] = useStored<LfPost[]>("lost-found-mine", []);
  const [replied, setReplied] = useStored<string[]>("lost-found-replied", []);
  const [resolved, setResolved] = useStored<string[]>(
    "lost-found-resolved",
    [],
  );
  const apiLf = useItemKind<LfPost & { resolved?: boolean }>("lost-found");
  const [open, setOpen] = useState(false);

  const all: (LfPost & { _owner?: string })[] = isDemo
    ? [...mine, ...lostFoundAll].filter((p) => !resolved.includes(p.id))
    : (apiLf.rows ?? []).filter((p) => !p.resolved);
  const loading = !isDemo && apiLf.rows === null;
  const myIds = new Set(
    isDemo
      ? mine.map((m) => m.id)
      : (apiLf.rows ?? []).filter((m) => m._mine).map((m) => m.id),
  );
  const repliedIds = new Set(
    isDemo
      ? replied
      : (apiLf.rows ?? []).filter((m) => m._responded.includes("reply")).map((m) => m.id),
  );
  const shown = all.filter(
    (p) =>
      p.kind === tab &&
      (cat === "All" || p.category === cat) &&
      (!q.trim() ||
        `${p.item} ${p.where} ${p.description} ${p.university}`
          .toLowerCase()
          .includes(q.trim().toLowerCase())),
  );
  const count = (k: LfPost["kind"]) => all.filter((p) => p.kind === k).length;
  const pages = usePaged(shown, 6, `${tab}|${q}|${cat}`);

  const reply = (p: LfPost & { _owner?: string }) => {
    if (isDemo) setReplied((r) => (r.includes(p.id) ? r : [...r, p.id]));
    else void apiLf.respond(p.id, "reply");
    const first = p.by.split(" ")[0];
    const about =
      p.kind === "found"
        ? `Hi ${first}, I think the "${p.item}" you found (${p.where}) might be mine.`
        : `Hi ${first}, I think I saw your "${p.item}" (${p.where}).`;
    router.push(
      `/chat?with=${encodeURIComponent(p._owner || usernameOf(p.by))}&about=${encodeURIComponent(about)}`,
    );
  };

  return (
    <FeaturePage
      id="lost-found"
      title="Lost & Found"
      description="Lost something on campus, or found something that isn't yours? Post it here."
      action={
        <Button
          label="Report an item"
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
            value="lost"
            label="Lost"
            endContent={<Badge label={String(count("lost"))} />}
          />
          <Tab
            value="found"
            label="Found"
            endContent={<Badge label={String(count("found"))} />}
          />
        </TabList>
        <SearchBox
          label="Search lost and found"
          placeholder={
            tab === "lost"
              ? "Search lost items, e.g. ID card or library"
              : "Search found items, e.g. keys or umbrella"
          }
          value={q}
          onChange={setQ}
        />
        <Chips options={ALL} value={cat} onChange={setCat} />
        {tab === "found" && (
          <Text type="supporting" color="secondary">
            Finders leave out identifying details on purpose. To claim
            something, you&apos;ll describe it first.
          </Text>
        )}

        {loading ? (
          <PageLoader variant="cards" label="Loading lost & found…" />
        ) : shown.length ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pages.page.map((p) => {
                const Icon = icons[p.category];
                return (
                  <Card key={p.id} padding={5} width="100%" height="100%">
                    <div className="flex h-full flex-col justify-between gap-3">
                    <VStack gap={3}>
                      {p.image ? (
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-white">
                          {/* whole item visible: product photos are on white, so letterboxing blends in */}
                          <img
                            src={p.image}
                            alt={p.item}
                            className="h-full w-full object-contain p-2"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <ImagePlaceholder className="aspect-[16/10] w-full" />
                      )}
                      <HStack gap={3} vAlign="start">
                        <span
                          className={`grid size-11 shrink-0 place-items-center rounded-xl ${p.kind === "lost" ? "bg-orange-500/12 text-orange-600 dark:text-orange-400" : "bg-green-500/12 text-green-600 dark:text-green-400"}`}
                        >
                          <Icon
                            className="size-5"
                            strokeWidth={1.75}
                            aria-hidden
                          />
                        </span>
                        <VStack gap={0.5}>
                          <span className="text-[16px] font-semibold leading-snug text-primary">
                            {p.item}
                          </span>
                          <Meta>
                            {p.category} · {p.when}
                          </Meta>
                        </VStack>
                      </HStack>
                      <Text type="supporting">
                        <Text type="supporting" weight="semibold">
                          {p.kind === "lost" ? "Lost location:" : "Found location:"}
                        </Text>{" "}
                        {p.where}, {p.university}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {p.description}
                      </Text>
                    </VStack>
                      <HStack
                        hAlign="between"
                        vAlign="center"
                        gap={2}
                        wrap="wrap"
                      >
                        <Meta>
                          {myIds.has(p.id) ? "Your post" : `Posted by ${p.by}`}
                        </Meta>
                        {myIds.has(p.id) ? (
                          <Button
                            label={
                              p.kind === "lost"
                                ? "I got it back"
                                : "Returned to owner"
                            }
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              if (isDemo) setResolved((r) => [...r, p.id]);
                              else void apiLf.patch(p.id, { resolved: true });
                              showToast({
                                body: "Marked as resolved and taken down.",
                              });
                            }}
                          />
                        ) : repliedIds.has(p.id) ? (
                          <Button
                            label="Message sent"
                            size="sm"
                            variant="secondary"
                            isDisabled
                          />
                        ) : (
                          <Button
                            label={
                              p.kind === "lost"
                                ? "I found this"
                                : "This is mine"
                            }
                            size="sm"
                            variant="primary"
                            onClick={() => reply(p)}
                          />
                        )}
                        {!myIds.has(p.id) && <ReportButton path={`/items/lost-found/${p.id}`} title={p.item} />}
                      </HStack>
                    </div>
                  </Card>
                );
              })}
            </div>
            {pages.pager}
          </>
        ) : (
          <Empty
            title={
              tab === "lost" ? "No lost items match" : "No found items match"
            }
            body="Try another word or category."
          />
        )}
      </VStack>

      <ReportDialog
        isOpen={open}
        onOpenChange={setOpen}
        initialKind={tab}
        by={profile.name}
        university={profile.university}
        onPost={(p) => {
          if (isDemo) {
            setMine((m) => [p, ...m]);
          } else {
            void apiLf.create(p);
          }
          setTab(p.kind);
          setCat("All");
        }}
      />
    </FeaturePage>
  );
}

function ReportDialog({
  isOpen,
  onOpenChange,
  onPost,
  initialKind,
  by,
  university,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onPost: (p: LfPost) => void;
  initialKind: LfPost["kind"];
  by: string;
  university: string;
}) {
  const showToast = useToast();
  const empty = {
    item: "",
    category: "",
    where: "",
    when: "",
    description: "",
  };
  const [kind, setKind] = useState<LfPost["kind"]>(initialKind);
  const [f, setF] = useState(empty);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof empty) => (v: string | null) => {
    setF((p) => ({ ...p, [k]: v ?? "" }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const lost = kind === "lost";

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!f.item.trim()) e.item = "What is it?";
    if (!f.category) e.category = "Choose a category.";
    if (!f.where.trim())
      e.where = lost ? "Where did you last have it?" : "Where did you find it?";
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
      kind,
      item: f.item.trim(),
      category: f.category as LfCategory,
      where: f.where.trim(),
      when: f.when.trim() || "Today",
      description:
        f.description.trim() ||
        (lost ? "Message me if you've seen it." : "Describe it to claim it."),
      by,
      university,
      ...(image ? { image } : {}),
    });
    setF(empty);
    setImageFile(null);
    showToast({
      body: lost
        ? "Posted. We hope it turns up soon."
        : "Posted. Thanks for handing it in.",
    });
    return true;
  };

  return (
    <PostDialog
      isOpen={isOpen}
      onOpenChange={(o) => {
        if (o) setKind(initialKind);
        onOpenChange(o);
      }}
      title="Report an item"
      subtitle={
        lost
          ? "Students at your university will see it."
          : "Leave out names, ID numbers and other identifying details."
      }
      submitLabel="Post"
      onSubmit={submit}
    >
      <SegmentedControl
        label="Lost or found"
        value={kind}
        onChange={(v) => setKind(v as LfPost["kind"])}
        layout="fill"
      >
        <SegmentedControlItem value="lost" label="I lost something" />
        <SegmentedControlItem value="found" label="I found something" />
      </SegmentedControl>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Item"
          placeholder={lost ? "e.g. Student ID card" : "e.g. Bunch of keys"}
          value={f.item}
          onChange={set("item")}
          status={errorOf(errors.item)}
        />
        <Selector
          label="Category"
          placeholder="Choose"
          options={[...LF_CATEGORIES]}
          value={f.category || undefined}
          onChange={set("category")}
          status={errorOf(errors.category)}
        />
        <TextInput
          label={lost ? "Last seen" : "Found at"}
          placeholder="e.g. Central library, 3rd floor"
          value={f.where}
          onChange={set("where")}
          status={errorOf(errors.where)}
        />
        <TextInput
          label="When"
          isOptional
          placeholder="e.g. Yesterday, about 4 pm"
          value={f.when}
          onChange={set("when")}
        />
      </div>
      <TextArea
        label="Description"
        isOptional
        placeholder={
          lost
            ? "Colour, marks, what's inside…"
            : "Keep it general so the owner can prove it's theirs"
        }
        value={f.description}
        onChange={set("description")}
        rows={2}
      />
      <ImageUploadField file={imageFile} onChange={setImageFile} />
    </PostDialog>
  );
}
