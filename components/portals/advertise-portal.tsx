"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Megaphone,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { departments, YEARS } from "@/components/auth/departments";
import { BarList, Donut, ListCard, ListRow, Panel } from "@/components/dashboard/admin-charts";
import { Stat, Stats } from "@/components/dashboard/admin-insights";
import { Empty, Meta, errorOf, taka } from "@/components/dashboard/feature-ui";
import { DemoConfirmDialog, SponsoredAdCard } from "@/components/dashboard/monetization-ui";
import { useProfile } from "@/components/dashboard/profile-store";
import { allUniversities } from "@/components/landing/universities";
import { Wordmark } from "@/components/landing/wordmark";
import { PortalShell, type PortalNavItem } from "@/components/portals/portal-shell";
import {
  AD_BASE_FEE,
  AD_CLICK_CAPS,
  AD_CPC,
  usePortalStore,
  type PortalAd,
} from "@/components/portals/portal-store";

type AdvertiseTab = "overview" | "post" | "ads";

const AD_CATEGORIES: { value: "Nearby café" | "Campus workshop"; label: string }[] = [
  { value: "Nearby café", label: "Nearby café" },
  { value: "Campus workshop", label: "Campus workshop" },
];

export function AdvertisePortal() {
  const router = useRouter();
  const showToast = useToast();
  const profile = useProfile();
  const portal = usePortalStore();
  const { advertiserAccount, ads } = portal.state;

  const [tab, setTab] = useState<AdvertiseTab>("overview");
  const [selectedAdId, setSelectedAdId] = useState<string | null>(null);

  // Auth form states
  const [authRole, setAuthRole] = useState<"student" | "advertiser">("student");
  const [adAuthMode, setAdAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [brandName, setBrandName] = useState("");
  const [brandCat, setBrandCat] = useState("Café / Food");
  const [website, setWebsite] = useState("");
  const [contactName, setContactName] = useState("");
  const [campusArea, setCampusArea] = useState("Palashi, Dhaka");
  const [authErr, setAuthErr] = useState("");

  // Post an ad form states
  const [sponsor, setSponsor] = useState("");
  const [category, setCategory] = useState<"Nearby café" | "Campus workshop">("Nearby café");
  const [headline, setHeadline] = useState("");
  const [details, setDetails] = useState("");
  const [ctaLabel, setCtaLabel] = useState("View offer");
  const [capPreset, setCapPreset] = useState<number | "custom">(250);
  const [customCap, setCustomCap] = useState("");
  const [targetUni, setTargetUni] = useState("All");
  const [targetDept, setTargetDept] = useState("All");
  const [targetYear, setTargetYear] = useState("All");
  const [targetInterests, setTargetInterests] = useState("");
  const [postErr, setPostErr] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const uniOptions = useMemo(
    () => [
      { value: "All", label: "All universities" },
      ...allUniversities.map((u) => ({ value: u.short, label: `${u.short} — ${u.name}` })),
    ],
    [],
  );

  const deptOptions = useMemo(
    () => [
      { value: "All", label: "All departments" },
      ...departments,
    ],
    [],
  );

  const yearOptions = useMemo(
    () => [
      { value: "All", label: "All years" },
      ...YEARS.map((y) => ({ value: y, label: y })),
    ],
    [],
  );

  const resolvedCap = capPreset === "custom" ? Number(customCap) : capPreset;
  const isValidCap = Number.isFinite(resolvedCap) && Math.round(resolvedCap) >= 10;
  const maxClickSpend = isValidCap ? Math.round(resolvedCap) * AD_CPC : 0;

  if (!advertiserAccount) {
    return (
      <div className="landing-glass-shell grid min-h-svh place-items-center p-4 sm:p-6">
        <Card padding={6} width="100%" className="max-w-[520px]">
          <VStack gap={5}>
            <VStack gap={1}>
              <Wordmark className="text-[22px]" />
              <h1 className="pt-1 text-[22px] font-semibold text-primary">
                Advertiser Portal
              </h1>
              <Text type="supporting" color="secondary">
                Sign in as a student or with an advertiser account.
              </Text>
            </VStack>

            <SegmentedControl
              label="Account type"
              value={authRole}
              onChange={(v) => {
                setAuthRole(v as "student" | "advertiser");
                setAuthErr("");
              }}
            >
              <SegmentedControlItem value="student" label="Student" />
              <SegmentedControlItem value="advertiser" label="Advertiser" />
            </SegmentedControl>

            {authRole === "student" ? (
              <VStack gap={4}>
                <div className="rounded-xl border border-border bg-black/[0.02] p-4 dark:bg-white/[0.03]">
                  <VStack gap={1}>
                    <span className="text-[15px] font-semibold text-primary">
                      {profile.name}
                    </span>
                    <Meta>
                      @{profile.username} · {profile.university}
                    </Meta>
                  </VStack>
                </div>
                <HStack gap={2} wrap="wrap">
                  <Button
                    label={`Continue as ${profile.name.split(" ")[0]}`}
                    variant="primary"
                    onClick={() => {
                      portal.setAdvertiserAccount({
                        mode: "student",
                        name: profile.name,
                        email: `${profile.username}@${profile.university.toLowerCase()}.ac.bd`,
                        organization: `${profile.university} Student Club`,
                        industryOrCategory: "Campus & Events",
                        website: "",
                        location: "Dhaka",
                      });
                    }}
                  />
                  <Button
                    label="Use another student account"
                    variant="ghost"
                    onClick={() => router.push("/auth/sign-in")}
                  />
                </HStack>
              </VStack>
            ) : (
              <VStack gap={4}>
                <HStack gap={2}>
                  <Button
                    label="Sign in"
                    size="sm"
                    variant={adAuthMode === "signin" ? "primary" : "secondary"}
                    onClick={() => {
                      setAdAuthMode("signin");
                      setAuthErr("");
                    }}
                  />
                  <Button
                    label="Sign up"
                    size="sm"
                    variant={adAuthMode === "signup" ? "primary" : "secondary"}
                    onClick={() => {
                      setAdAuthMode("signup");
                      setAuthErr("");
                    }}
                  />
                </HStack>

                {adAuthMode === "signin" ? (
                  <VStack gap={3}>
                    <TextInput
                      label="Business email"
                      type="email"
                      placeholder="hello@business.com"
                      value={email}
                      onChange={(v) => {
                        setEmail(v);
                        setAuthErr("");
                      }}
                      width="100%"
                    />
                    <TextInput
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(v) => {
                        setPassword(v);
                        setAuthErr("");
                      }}
                      status={errorOf(authErr)}
                      width="100%"
                    />
                    <Button
                      label="Sign in to Advertiser Portal"
                      variant="primary"
                      onClick={() => {
                        if (!email.trim() || !password.trim()) {
                          setAuthErr("Enter your email and password.");
                          return;
                        }
                        portal.setAdvertiserAccount({
                          mode: "advertiser",
                          name: email.split("@")[0],
                          email: email.trim(),
                          organization: brandName.trim() || "Campus Business",
                          industryOrCategory: "Local business",
                          website: "",
                          location: "Dhaka",
                        });
                      }}
                    />
                  </VStack>
                ) : (
                  <VStack gap={3}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Business or brand name"
                        placeholder="e.g. Chayer Adda Café"
                        value={brandName}
                        onChange={(v) => {
                          setBrandName(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                      <TextInput
                        label="Category"
                        placeholder="e.g. Café, EdTech, Event"
                        value={brandCat}
                        onChange={setBrandCat}
                        width="100%"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Contact person"
                        placeholder="Full name"
                        value={contactName}
                        onChange={(v) => {
                          setContactName(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                      <TextInput
                        label="Email"
                        type="email"
                        placeholder="owner@brand.com"
                        value={email}
                        onChange={(v) => {
                          setEmail(v);
                          setAuthErr("");
                        }}
                        width="100%"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <TextInput
                        label="Website or page"
                        placeholder="https://"
                        value={website}
                        onChange={setWebsite}
                        width="100%"
                      />
                      <TextInput
                        label="Campus area"
                        placeholder="e.g. Palashi, Dhaka"
                        value={campusArea}
                        onChange={setCampusArea}
                        width="100%"
                      />
                    </div>
                    <TextInput
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(v) => {
                        setPassword(v);
                        setAuthErr("");
                      }}
                      status={errorOf(authErr)}
                      width="100%"
                    />
                    <Button
                      label="Create advertiser account"
                      variant="primary"
                      onClick={() => {
                        if (!brandName.trim() || !contactName.trim() || !email.trim() || !password.trim()) {
                          setAuthErr("Complete brand name, contact person, email, and password.");
                          return;
                        }
                        portal.setAdvertiserAccount({
                          mode: "advertiser",
                          name: contactName.trim(),
                          email: email.trim(),
                          organization: brandName.trim(),
                          industryOrCategory: brandCat.trim() || "Local business",
                          website: website.trim(),
                          location: campusArea.trim() || "Dhaka",
                        });
                      }}
                    />
                  </VStack>
                )}
              </VStack>
            )}
          </VStack>
        </Card>
      </div>
    );
  }

  const activeAds = ads.filter((a) => a.status === "Active");
  const totalImpressions = ads.reduce((sum, a) => sum + a.impressions, 0);
  const totalClicks = ads.reduce((sum, a) => sum + a.clicks, 0);
  const totalSpend = ads.reduce((sum, a) => sum + a.baseFee + a.clicks * a.cpc, 0);

  const navItems: PortalNavItem[] = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "post", label: "Post an ad", icon: Plus },
    { id: "ads", label: "My ads", icon: Megaphone, badge: activeAds.length },
  ];

  const selectedAd: PortalAd | null = selectedAdId
    ? (ads.find((a) => a.id === selectedAdId) ?? null)
    : null;

  const sponsorValue = sponsor || advertiserAccount.organization;

  return (
    <PortalShell
      portalLabel="Advertiser"
      items={navItems}
      selected={tab}
      onSelect={(id) => {
        setTab(id as AdvertiseTab);
        setSelectedAdId(null);
      }}
      isStudentMode={advertiserAccount.mode === "student"}
      onSignOut={() => portal.setAdvertiserAccount(null)}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <VStack gap={1}>
          <h1 className="flex items-center gap-3 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[30px]">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-500/12 text-amber-600 dark:text-amber-400"
            >
              <Megaphone className="size-5" />
            </span>
            <span>
              {tab === "overview"
                ? selectedAd
                  ? selectedAd.sponsor
                  : "Advertiser Overview"
                : tab === "post"
                  ? "Post an ad"
                  : "My ads"}
            </span>
          </h1>
          <Meta>
            {advertiserAccount.organization} · {advertiserAccount.name}
          </Meta>
        </VStack>
        {tab === "overview" && !selectedAd && (
          <Button
            label="Post an ad"
            variant="primary"
            icon={<Plus className="size-4" />}
            onClick={() => setTab("post")}
          />
        )}
      </header>

      {tab === "overview" && !selectedAd && (
        <VStack gap={4}>
          <Stats>
            <Stat label="Active ads" value={activeAds.length} sub={`${ads.length} total`} />
            <Stat label="Impressions" value={totalImpressions.toLocaleString("en-IN")} />
            <Stat label="Clicks" value={totalClicks} />
            <Stat
              label="Total spend"
              value={taka(totalSpend)}
              sub="Base + postpay clicks"
            />
          </Stats>

          <Panel title="All ads">
            {ads.length === 0 ? (
              <Empty title="No ads yet" body="Create an ad to reach students on campus." />
            ) : (
              <ListCard>
                {ads.map((a) => {
                  const spend = a.baseFee + a.clicks * a.cpc;
                  const capReached = a.clicks >= a.maxClicks;
                  return (
                    <ListRow key={a.id}>
                      <VStack gap={0.5}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <button
                            type="button"
                            onClick={() => setSelectedAdId(a.id)}
                            className="text-left text-[15px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-accent"
                          >
                            {a.sponsor}
                          </button>
                          <Badge
                            label={capReached ? "Cap reached" : a.status}
                            variant={a.status === "Active" && !capReached ? "blue" : "neutral"}
                          />
                        </HStack>
                        <Meta>
                          {a.impressions} views · {a.clicks}/{a.maxClicks} clicks · {taka(spend)} spend
                        </Meta>
                      </VStack>
                      <HStack gap={2} wrap="wrap">
                        <Button
                          label="Analytics"
                          size="sm"
                          variant="secondary"
                          icon={<BarChart3 className="size-3.5" />}
                          onClick={() => setSelectedAdId(a.id)}
                        />
                        <Button
                          label={a.status === "Active" ? "Pause" : "Resume"}
                          size="sm"
                          variant="ghost"
                          onClick={() => portal.toggleAdStatus(a.id)}
                        />
                      </HStack>
                    </ListRow>
                  );
                })}
              </ListCard>
            )}
          </Panel>
        </VStack>
      )}

      {tab === "overview" && selectedAd && (
        <SingleAdAnalytics
          ad={selectedAd}
          onBack={() => setSelectedAdId(null)}
          onToggle={() => portal.toggleAdStatus(selectedAd.id)}
        />
      )}

      {tab === "post" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
          <Card padding={6} width="100%">
            <VStack gap={4}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput
                  label="Sponsor name"
                  value={sponsorValue}
                  onChange={setSponsor}
                  width="100%"
                />
                <Selector
                  label="Category"
                  options={AD_CATEGORIES}
                  value={category}
                  onChange={(v) => setCategory((v as typeof category) ?? "Nearby café")}
                  width="100%"
                />
              </div>

              <TextInput
                label="Headline"
                placeholder="e.g. 15% student discount on coffee & study booths"
                value={headline}
                onChange={(v) => {
                  setHeadline(v);
                  setPostErr("");
                }}
                status={errorOf(postErr && !headline.trim() ? postErr : undefined)}
                width="100%"
              />

              <TextArea
                label="Details"
                rows={2}
                placeholder="Location, timing, or offer details…"
                value={details}
                onChange={setDetails}
                width="100%"
              />

              <TextInput
                label="Button label"
                value={ctaLabel}
                onChange={setCtaLabel}
                width="100%"
              />

              <VStack gap={2}>
                <span className="text-[13px] font-medium text-primary">
                  Max click cap (Postpay · {taka(AD_CPC)}/click after {taka(AD_BASE_FEE)} base fee)
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {AD_CLICK_CAPS.map((cap) => {
                    const active = capPreset === cap;
                    return (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => {
                          setCapPreset(cap);
                          setPostErr("");
                        }}
                        className={`flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                          active
                            ? "border-accent-bg bg-accent-bg/10 text-primary"
                            : "border-border text-secondary hover:border-accent-bg/45 hover:text-primary"
                        }`}
                      >
                        <span className="text-[13.5px] font-semibold text-primary">
                          {cap} clicks
                        </span>
                        <span className="text-[12px] tabular-nums text-accent">
                          Max {taka(cap * AD_CPC)}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setCapPreset("custom");
                      setPostErr("");
                    }}
                    className={`rounded-xl border px-3 py-2 text-[13.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                      capPreset === "custom"
                        ? "border-accent-bg bg-accent-bg/10 text-primary"
                        : "border-border text-secondary hover:border-accent-bg/45 hover:text-primary"
                    }`}
                  >
                    Custom cap
                  </button>
                </div>

                {capPreset === "custom" && (
                  <TextInput
                    label="Custom max clicks (min 10)"
                    placeholder="e.g. 400"
                    value={customCap}
                    onChange={(v) => {
                      setCustomCap(v.replace(/[^\d]/g, ""));
                      setPostErr("");
                    }}
                    status={errorOf(postErr && !isValidCap ? postErr : undefined)}
                    width="100%"
                  />
                )}
              </VStack>

              <VStack gap={2}>
                <span className="text-[13px] font-medium text-primary">
                  Target audience
                </span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Selector
                    label="University"
                    hasSearch
                    options={uniOptions}
                    value={targetUni}
                    onChange={(v) => setTargetUni(v ?? "All")}
                    width="100%"
                  />
                  <Selector
                    label="Department"
                    hasSearch
                    options={deptOptions}
                    value={targetDept}
                    onChange={(v) => setTargetDept(v ?? "All")}
                    width="100%"
                  />
                  <Selector
                    label="Year of study"
                    options={yearOptions}
                    value={targetYear}
                    onChange={(v) => setTargetYear(v ?? "All")}
                    width="100%"
                  />
                  <TextInput
                    label="Interests (comma-separated)"
                    placeholder="e.g. Coffee, Design"
                    value={targetInterests}
                    onChange={setTargetInterests}
                    width="100%"
                  />
                </div>
              </VStack>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                <Meta>
                  Base fee: {taka(AD_BASE_FEE)} now · Postpay cap: {taka(maxClickSpend)}
                </Meta>
                <Button
                  label={`Publish · ${taka(AD_BASE_FEE)} base`}
                  variant="primary"
                  onClick={() => {
                    if (!headline.trim()) {
                      setPostErr("Enter an ad headline.");
                      return;
                    }
                    if (!isValidCap) {
                      setPostErr("Enter a click cap of at least 10.");
                      return;
                    }
                    setPostErr("");
                    setConfirmOpen(true);
                  }}
                />
              </div>
            </VStack>
          </Card>

          <VStack gap={3}>
            <span className="text-[13px] font-semibold uppercase tracking-wide text-secondary">
              Feed preview
            </span>
            <SponsoredAdCard
              preview
              ad={{
                sponsor: sponsorValue,
                category,
                headline: headline || "Your ad headline appears here",
                details,
                campus: targetUni === "All" ? "All campuses" : targetUni,
                ctaLabel: ctaLabel || "View offer",
                packageLabel: `Postpay · ${taka(AD_CPC)}/click`,
              }}
              onAction={() => showToast({ body: "Preview CTA clicked." })}
            />
          </VStack>
        </div>
      )}

      {tab === "ads" && (
        <VStack gap={4}>
          {ads.length === 0 ? (
            <Empty title="No ads posted yet" body="Create an ad from Post an ad." />
          ) : (
            <ListCard>
              {ads.map((a) => {
                const clickSpend = a.clicks * a.cpc;
                const capSpend = a.maxClicks * a.cpc;
                return (
                  <ListRow key={a.id}>
                    <VStack gap={0.5}>
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <span className="text-[15px] font-semibold text-primary">
                          {a.sponsor}
                        </span>
                        <Badge
                          label={a.clicks >= a.maxClicks ? "Cap reached" : a.status}
                          variant={a.status === "Active" && a.clicks < a.maxClicks ? "blue" : "neutral"}
                        />
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {a.headline}
                      </Text>
                      <Meta>
                        Base {taka(a.baseFee)} · Postpay {taka(clickSpend)} / {taka(capSpend)} cap ({a.clicks}/{a.maxClicks} clicks)
                      </Meta>
                    </VStack>
                    <HStack gap={2} wrap="wrap">
                      <Button
                        label="+100 cap"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          portal.updateAdClickCap(a.id, a.maxClicks + 100);
                          showToast({ body: `Click cap raised to ${a.maxClicks + 100}.` });
                        }}
                      />
                      <Button
                        label={a.status === "Active" ? "Pause" : "Resume"}
                        size="sm"
                        variant="secondary"
                        icon={a.status === "Active" ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                        onClick={() => portal.toggleAdStatus(a.id)}
                      />
                      <Button
                        label="Analytics"
                        size="sm"
                        variant="primary"
                        icon={<BarChart3 className="size-3.5" />}
                        onClick={() => {
                          setSelectedAdId(a.id);
                          setTab("overview");
                        }}
                      />
                    </HStack>
                  </ListRow>
                );
              })}
            </ListCard>
          )}
        </VStack>
      )}

      <DemoConfirmDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm advertisement"
        subtitle={sponsorValue}
        confirmLabel={`Pay ${taka(AD_BASE_FEE)} & publish`}
        onConfirm={() => {
          const created = portal.postPortalAd({
            sponsor: sponsorValue,
            category,
            headline,
            details,
            ctaLabel,
            maxClicks: Math.round(resolvedCap),
            audience: {
              university: targetUni,
              department: targetDept,
              year: targetYear,
              interests: targetInterests
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            },
          });
          setHeadline("");
          setDetails("");
          setSelectedAdId(created.id);
          setTab("overview");
          showToast({ body: `Ad published with a ${created.maxClicks}-click postpay cap.` });
        }}
      >
        <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
          <VStack gap={1.5}>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Base posting fee (due now)</span>
              <span className="font-semibold tabular-nums text-primary">{taka(AD_BASE_FEE)}</span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Postpay click rate</span>
              <span className="font-medium text-primary">
                {taka(AD_CPC)} / click (capped at {Math.round(resolvedCap)} clicks)
              </span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Audience</span>
              <span className="font-medium text-primary">
                {targetUni} · {targetYear}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
              <span className="font-medium text-primary">Max postpay spend</span>
              <span className="font-semibold tabular-nums text-primary">{taka(maxClickSpend)}</span>
            </div>
          </VStack>
        </div>
      </DemoConfirmDialog>
    </PortalShell>
  );
}

function SingleAdAnalytics({
  ad,
  onBack,
  onToggle,
}: {
  ad: PortalAd;
  onBack: () => void;
  onToggle: () => void;
}) {
  const ctr = ad.impressions > 0 ? `${((ad.clicks / ad.impressions) * 100).toFixed(1)}%` : "0.0%";
  const postpaySpend = ad.clicks * ad.cpc;
  const maxSpend = ad.maxClicks * ad.cpc;
  const remainingClicks = Math.max(0, ad.maxClicks - ad.clicks);

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Button
          label="All ads"
          size="sm"
          variant="ghost"
          icon={<ArrowLeft className="size-4" />}
          onClick={onBack}
        />
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Meta>
            Target: {ad.audience.university} · {ad.audience.department} · {ad.audience.year}
          </Meta>
          <Button
            label={ad.status === "Active" ? "Pause ad" : "Resume ad"}
            size="sm"
            variant="secondary"
            onClick={onToggle}
          />
        </HStack>
      </HStack>

      <Stats>
        <Stat label="Impressions" value={ad.impressions.toLocaleString("en-IN")} />
        <Stat label="Clicks" value={`${ad.clicks} / ${ad.maxClicks}`} sub={`${ctr} CTR`} />
        <Stat label="Postpay spend" value={taka(postpaySpend)} sub={`Cap ${taka(maxSpend)}`} />
        <Stat label="Total cost" value={taka(ad.baseFee + postpaySpend)} sub={`Includes ${taka(ad.baseFee)} base`} />
      </Stats>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Click cap usage">
          <Donut
            centre={`${ad.clicks}`}
            caption={`of ${ad.maxClicks}`}
            slices={[
              { label: "Clicks used", value: ad.clicks, color: "#2563eb" },
              { label: "Remaining cap", value: remainingClicks, color: "#94a3b8" },
            ]}
          />
        </Panel>
        <Panel title="Impressions by university">
          <BarList rows={ad.viewsByUni} />
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Impressions by department">
          <BarList rows={ad.viewsByDept} />
        </Panel>
        <Panel title="Impressions by year of study">
          <BarList rows={ad.viewsByYear} />
        </Panel>
      </div>
    </VStack>
  );
}
