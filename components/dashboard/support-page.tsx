"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Heart, ShieldCheck } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage, errorOf, taka } from "@/components/dashboard/feature-ui";
import { DemoConfirmDialog, SupporterBadge } from "@/components/dashboard/monetization-ui";
import {
  useMonetizationDemo,
  type SupportFrequency,
} from "@/components/dashboard/monetization-store";
import { useProfile } from "@/components/dashboard/profile-store";
import { saveMe, useMe, type Me } from "@/components/dashboard/use-me";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

const PRESETS = [100, 250, 500] as const;

export function SupportPage() {
  const router = useRouter();
  const showToast = useToast();
  const profile = useProfile();
  const me = useMe();
  const demo = useMonetizationDemo();
  const { support } = demo.state;

  const serverBadge = !isDemo ? me?.profile?.supporterBadge : undefined;
  const effectiveContributed = support.contributed || Boolean(serverBadge);
  const effectiveBadge =
    typeof serverBadge === "boolean" ? serverBadge : support.showBadge;

  const [frequency, setFrequency] = useState<SupportFrequency>(support.frequency || "once");
  const [selectedPreset, setSelectedPreset] = useState<number | "custom">(
    PRESETS.includes(support.amount as 100 | 250 | 500) ? support.amount : "custom",
  );
  const [customAmount, setCustomAmount] = useState(
    PRESETS.includes(support.amount as 100 | 250 | 500) ? "" : String(support.amount),
  );
  const [badgeOverride, setBadgeOverride] = useState<boolean | null>(null);
  const [err, setErr] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const showBadge = badgeOverride ?? (effectiveContributed ? effectiveBadge : true);
  const resolvedAmount =
    selectedPreset === "custom" ? Number(customAmount) : selectedPreset;
  const isValidAmount = Number.isFinite(resolvedAmount) && Math.round(resolvedAmount) >= 1;

  const syncServerBadge = (nextVisible: boolean) => {
    if (isDemo) return;
    api<Me>("/me", {
      method: "PATCH",
      body: { profile: { supporterBadge: nextVisible } },
    })
      .then((updated) => saveMe(updated))
      .catch(() => {});
  };

  return (
    <FeaturePage
      id="support"
      title="Support"
      description="Free for students, always. Help cover hosting and keep study tools running."
    >
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
        <Card padding={6} width="100%">
          <VStack gap={5}>
            <VStack gap={1}>
              <h2 className="text-[19px] font-semibold text-primary">
                Contribute to UniVerse
              </h2>
            </VStack>

            <div>
              <SegmentedControl
                label="Frequency"
                value={frequency}
                onChange={(v) => setFrequency(v as SupportFrequency)}
              >
                <SegmentedControlItem value="once" label="Once" />
                <SegmentedControlItem value="monthly" label="Monthly" />
              </SegmentedControl>
            </div>

            <VStack gap={2}>
              <span className="text-[13px] font-medium text-primary">Amount</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PRESETS.map((amt) => {
                  const active = selectedPreset === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedPreset(amt);
                        setErr("");
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-[14px] font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                        active
                          ? "border-accent-bg bg-accent-bg text-on-accent"
                          : "border-border text-primary hover:border-accent-bg/45"
                      }`}
                    >
                      {taka(amt)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPreset("custom");
                    setErr("");
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                    selectedPreset === "custom"
                      ? "border-accent-bg bg-accent-bg text-on-accent"
                      : "border-border text-secondary hover:border-accent-bg/45 hover:text-primary"
                  }`}
                >
                  Custom
                </button>
              </div>

              {selectedPreset === "custom" && (
                <div className="pt-1">
                  <TextInput
                    label="Custom amount (৳)"
                    placeholder="Enter amount, e.g. 150"
                    value={customAmount}
                    onChange={(v) => {
                      setCustomAmount(v.replace(/[^\d.]/g, ""));
                      setErr("");
                    }}
                    status={errorOf(err)}
                    width="100%"
                  />
                </div>
              )}
            </VStack>

            <CheckboxInput
              label="Show Supporter badge on profile"
              description="Contribution amounts stay private."
              value={showBadge}
              onChange={setBadgeOverride}
            />

            <HStack gap={3} vAlign="center" wrap="wrap">
              <Button
                label={
                  isValidAmount
                    ? `Contribute ${taka(Math.round(resolvedAmount))}${frequency === "monthly" ? " / mo" : ""}`
                    : "Contribute"
                }
                variant="primary"
                icon={<Heart className="size-4" />}
                onClick={() => {
                  if (!isValidAmount) {
                    setErr("Enter an amount greater than ৳0.");
                    return;
                  }
                  setErr("");
                  setConfirmOpen(true);
                }}
              />
            </HStack>
          </VStack>
        </Card>

        <Card padding={6} width="100%">
          {effectiveContributed ? (
            <VStack gap={4}>
              <HStack gap={2} vAlign="center">
                <CheckCircle2 className="size-5 text-accent" aria-hidden />
                <h2 className="text-[18px] font-semibold text-primary">
                  Thank you for supporting UniVerse
                </h2>
              </HStack>
              <Text type="supporting" color="secondary">
                {support.activeMonthly
                  ? "Monthly support is active. Your amount stays private."
                  : "Contribution recorded. Your amount stays private."}
              </Text>

              <div className="rounded-xl border border-border/80 bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
                <VStack gap={2}>
                  <span className="text-[12px] font-medium text-secondary">
                    Profile preview
                  </span>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <span className="text-[15px] font-semibold text-primary">
                      {profile.name}
                    </span>
                    {effectiveBadge && <SupporterBadge compact />}
                  </HStack>
                </VStack>
              </div>

              <CheckboxInput
                label="Show Supporter badge"
                value={effectiveBadge}
                onChange={(checked) => {
                  setBadgeOverride(checked);
                  demo.setSupporterBadgeVisible(checked);
                  syncServerBadge(checked);
                }}
              />

              <HStack gap={2} wrap="wrap">
                {effectiveBadge && (
                  <Button
                    label="Withdraw badge"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setBadgeOverride(false);
                      demo.setSupporterBadgeVisible(false);
                      syncServerBadge(false);
                      showToast({ body: "Supporter badge withdrawn from your profile." });
                    }}
                  />
                )}
                {support.activeMonthly && (
                  <Button
                    label="Stop monthly support"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      demo.stopMonthlySupport();
                      showToast({ body: "Monthly support stopped." });
                    }}
                  />
                )}
                <Button
                  label="Open Profile Preview"
                  size="sm"
                  variant="ghost"
                  onClick={() => router.push("/settings")}
                />
              </HStack>
            </VStack>
          ) : (
            <VStack gap={4}>
              <HStack gap={2} vAlign="center">
                <ShieldCheck className="size-5 text-accent" aria-hidden />
                <h2 className="text-[18px] font-semibold text-primary">
                  Supporter badge
                </h2>
              </HStack>
              <Text type="supporting" color="secondary">
                Optionally display a Supporter badge on your profile preview. It is separate from student verification and never reveals your amount.
              </Text>
              <div className="rounded-xl border border-border/80 bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
                <VStack gap={1.5}>
                  <span className="text-[12px] font-medium text-secondary">Preview</span>
                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <span className="text-[15px] font-semibold text-primary">
                      {profile.name}
                    </span>
                    <SupporterBadge compact />
                  </HStack>
                </VStack>
              </div>
            </VStack>
          )}
        </Card>
      </div>

      <DemoConfirmDialog
        isOpen={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm contribution"
        subtitle={frequency === "monthly" ? "Monthly support" : "One-time support"}
        confirmLabel="Confirm"
        onConfirm={() => {
          if (!isValidAmount) return;
          demo.confirmSupport({
            frequency,
            amount: resolvedAmount,
            showBadge,
          });
          syncServerBadge(showBadge);
          setBadgeOverride(null);
          showToast({
            body: `Thank you! ${frequency === "monthly" ? "Monthly" : "One-time"} support recorded.`,
          });
        }}
      >
        <div className="rounded-xl border border-border bg-black/[0.02] p-3.5 dark:bg-white/[0.03]">
          <VStack gap={1.5}>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Frequency</span>
              <span className="font-medium text-primary">
                {frequency === "monthly" ? "Monthly" : "Once"}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="text-secondary">Supporter badge</span>
              <span className="font-medium text-primary">
                {showBadge ? "Shown on profile" : "Hidden"}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[14.5px]">
              <span className="font-medium text-primary">Amount</span>
              <span className="font-semibold tabular-nums text-primary">
                {isValidAmount ? taka(Math.round(resolvedAmount)) : "—"}
                {frequency === "monthly" ? " / mo" : ""}
              </span>
            </div>
          </VStack>
        </div>
      </DemoConfirmDialog>
    </FeaturePage>
  );
}
