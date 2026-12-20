"use client";

import { useState } from "react";
import { Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { FeaturePage } from "@/components/dashboard/feature-ui";
import { useStored } from "@/components/dashboard/local-store";
import { useMonetizationDemo } from "@/components/dashboard/monetization-store";
import { saveMe, useMe, type Me } from "@/components/dashboard/use-me";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";

type Method = "bkash" | "nagad" | "rocket";

const METHODS: { id: Method; label: string; color: string; ring: string; prefix: string }[] = [
  {
    id: "bkash",
    label: "bKash",
    color: "bg-[#E2136E] text-white",
    ring: "border-[#E2136E] bg-[#E2136E]/12 text-[#E2136E] dark:text-pink-300",
    prefix: "01XXXXXXXXX",
  },
  {
    id: "nagad",
    label: "Nagad",
    color: "bg-[#F6921E] text-white",
    ring: "border-[#F6921E] bg-[#F6921E]/12 text-[#d97706] dark:text-amber-300",
    prefix: "01XXXXXXXXX",
  },
  {
    id: "rocket",
    label: "Rocket",
    color: "bg-[#8C3494] text-white",
    ring: "border-[#8C3494] bg-[#8C3494]/12 text-[#8C3494] dark:text-purple-300",
    prefix: "01XXXXXXXXXX",
  },
];

export function PlansPage() {
  const showToast = useToast();
  const me = useMe();
  const demo = useMonetizationDemo();
  const [activePlan, setActivePlan] = useStored<"basic" | "pro">("student-plan-v1", "basic");
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<Method>("bkash");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");

  const isPro = activePlan === "pro";

  const confirmMockPayment = () => {
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 11) {
      setErr("Enter a valid mobile banking number (11+ digits).");
      return;
    }
    if (pin.replace(/\D/g, "").length < 4) {
      setErr("Enter your 4–5 digit mock PIN to confirm.");
      return;
    }
    setErr("");
    setActivePlan("pro");
    demo.setSupporterBadgeVisible(true);
    if (!isDemo && me) {
      void api<Me>("/me", { method: "PATCH", body: { profile: { supporterBadge: true } } })
        .then((updated) => saveMe(updated))
        .catch(() => {});
    }
    setPayOpen(false);
    setPhone("");
    setPin("");
    const chosen = METHODS.find((m) => m.id === method)?.label ?? "Mobile Banking";
    showToast({ body: `Student Pro activated via ${chosen} (demo payment).` });
  };

  const selectedMethod = METHODS.find((m) => m.id === method)!;

  return (
    <FeaturePage
      id="plans"
      title="Student Plans"
      description="Compare Student Basic and Student Pro. Upgrade with mock bKash, Nagad, or Rocket checkout."
    >
      <div className="grid items-stretch gap-5 md:grid-cols-2">
        {/* Student Basic */}
        <Card padding={6} width="100%" className="flex h-full flex-col justify-between gap-6">
          <VStack gap={5}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-primary">Student Basic</h2>
              <Badge label={isPro ? "Included" : "Current plan"} variant={isPro ? "blue" : "green"} />
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[38px] font-semibold leading-none tracking-tight text-primary">
                  ৳0
                </span>
                <span className="text-[14px] text-secondary">forever</span>
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-secondary">
                Everything you need for daily campus life, classes, and connecting with peers.
              </p>
            </div>

            <ul className="flex flex-col gap-2.5 border-t border-border/60 pt-4 text-[14px] text-primary">
              {[
                "Verified campus Feed, Spaces & Messages",
                "Personal & Shared Notes with photo uploads",
                "All study tools (PDF Splitter, Recorder & more)",
                "Commute groups, Accommodation & Marketplace",
                "Standard Dishari AI daily credits & Job Board",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-blue-500" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </VStack>

          {isPro ? (
            <Button
              label="Switch back to Basic"
              variant="secondary"
              onClick={() => {
                setActivePlan("basic");
                showToast({ body: "Switched back to Student Basic." });
              }}
            />
          ) : (
            <Button label="Current plan" variant="secondary" isDisabled />
          )}
        </Card>

        {/* Student Pro */}
        <div className="flex h-full flex-col justify-between gap-6 rounded-[1.5rem] border border-blue-500/40 bg-gradient-to-br from-blue-600/14 via-blue-500/[0.07] to-sky-400/10 p-6 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_18px_44px_-22px_rgba(37,99,235,0.45)] dark:border-blue-400/35 dark:from-blue-500/22 dark:via-blue-600/10 dark:to-slate-900/60">
          <VStack gap={5}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-primary">Student Pro</h2>
              <Badge label={isPro ? "Active" : "Recommended"} variant="blue" />
            </div>

            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[38px] font-semibold leading-none tracking-tight tabular-nums text-primary">
                  ৳199
                </span>
                <span className="text-[14px] text-secondary">/ month</span>
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-secondary">
                Extended AI credits, larger storage, and an ad-free UniVerse experience.
              </p>
            </div>

            <ul className="flex flex-col gap-2.5 border-t border-border/60 pt-4 text-[14px] text-primary">
              {[
                "Everything in Student Basic",
                "Extended Dishari AI credits & priority answers",
                "Ad-free Feed & distraction-free workspace",
                "Expanded note attachments & cloud storage",
                "Supporter badge & early access to new tools",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </VStack>

          <VStack gap={2}>
            {isPro ? (
              <div className="flex items-center justify-center gap-2 rounded-full bg-emerald-500/15 py-2.5 text-[14px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4" aria-hidden />
                <span>Student Pro is active</span>
              </div>
            ) : (
              <>
                <Button
                  label="Upgrade to Student Pro — ৳199/mo"
                  variant="primary"
                  onClick={() => {
                    setErr("");
                    setPayOpen(true);
                  }}
                />
                <div className="flex items-center justify-center gap-2 pt-1 text-[11.5px] font-semibold">
                  <span className="rounded-full bg-[#E2136E]/15 px-2.5 py-0.5 text-[#E2136E] dark:text-pink-300">bKash</span>
                  <span className="rounded-full bg-[#F6921E]/15 px-2.5 py-0.5 text-[#d97706] dark:text-amber-300">Nagad</span>
                  <span className="rounded-full bg-[#8C3494]/15 px-2.5 py-0.5 text-[#8C3494] dark:text-purple-300">Rocket</span>
                </div>
              </>
            )}
          </VStack>
        </div>
      </div>

      <Dialog isOpen={payOpen} onOpenChange={setPayOpen} width={440}>
        <DialogHeader
          title="Upgrade to Student Pro"
          subtitle="Mock mobile banking checkout (no real money is charged)."
          onOpenChange={setPayOpen}
        />
        <VStack gap={4} className="pt-4">
          <div className="flex items-center justify-between rounded-xl border border-border bg-black/[0.02] px-4 py-3 dark:bg-white/[0.03]">
            <span className="text-[14px] font-medium text-secondary">Total due</span>
            <span className="text-[20px] font-semibold tabular-nums text-primary">৳199 / mo</span>
          </div>

          <VStack gap={1.5}>
            <span className="text-[12.5px] font-semibold text-primary">Select payment method</span>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={method === m.id}
                  onClick={() => {
                    setMethod(m.id);
                    setErr("");
                  }}
                  className={`rounded-xl border px-3 py-2.5 text-[13px] font-semibold transition-all ${
                    method === m.id
                      ? m.ring
                      : "border-border text-secondary hover:bg-wash hover:text-primary"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </VStack>

          <TextInput
            label={`${selectedMethod.label} Account Number`}
            placeholder={selectedMethod.prefix}
            inputMode="tel"
            value={phone}
            onChange={(v) => {
              setPhone(v.replace(/[^\d]/g, "").slice(0, 12));
              setErr("");
            }}
            isRequired
          />

          <TextInput
            label={`${selectedMethod.label} PIN (Mock)`}
            type="password"
            inputMode="numeric"
            placeholder="••••"
            value={pin}
            onChange={(v) => {
              setPin(v.replace(/\D/g, "").slice(0, 5));
              setErr("");
            }}
            isRequired
          />

          {err && <Text type="supporting" color="primary" className="text-red-500">{err}</Text>}

          <div className="flex items-center gap-2 rounded-xl bg-blue-500/[0.07] px-3 py-2 text-[12px] text-secondary">
            <ShieldCheck className="size-4 shrink-0 text-blue-500" aria-hidden />
            <span>Demo checkout only — no real transaction is processed.</span>
          </div>

          <HStack hAlign="end" gap={2}>
            <Button label="Cancel" variant="ghost" onClick={() => setPayOpen(false)} />
            <Button
              label={`Pay ৳199 with ${selectedMethod.label}`}
              variant="primary"
              onClick={confirmMockPayment}
            />
          </HStack>
        </VStack>
      </Dialog>
    </FeaturePage>
  );
}
