"use client";

import { Target } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useStored } from "@/components/dashboard/local-store";

type TargetState = {
  currentCgpa: string;
  completedCredits: string;
  remainingCredits: string;
  targetCgpa: string;
  creditsPerSemester: string;
};

const DEFAULT_TARGET: TargetState = {
  currentCgpa: "3.45",
  completedCredits: "66",
  remainingCredits: "64",
  targetCgpa: "3.65",
  creditsPerSemester: "15",
};

export function TargetCgpaPlannerTool() {
  const [state, setState] = useStored<TargetState>("tools-target-cgpa-v1", DEFAULT_TARGET);

  const cur = Math.min(4, Math.max(0, Number.parseFloat(state.currentCgpa) || 0));
  const done = Math.max(0, Number.parseFloat(state.completedCredits) || 0);
  const rem = Math.max(0, Number.parseFloat(state.remainingCredits) || 0);
  const goal = Math.min(4, Math.max(0, Number.parseFloat(state.targetCgpa) || 0));
  const perSem = Math.max(1, Number.parseFloat(state.creditsPerSemester) || 15);

  const totalCredits = done + rem;
  const currentPoints = cur * done;
  const requiredTotalPoints = goal * totalCredits;
  const requiredRemainingPoints = requiredTotalPoints - currentPoints;
  const requiredGpa = rem > 0 ? requiredRemainingPoints / rem : 0;
  const maxPossibleCgpa = totalCredits > 0 ? (currentPoints + rem * 4) / totalCredits : 0;
  const semestersLeft = rem > 0 ? Math.ceil(rem / perSem) : 0;

  const statusBadge =
    rem <= 0
      ? { label: "Add remaining credits", variant: "blue" as const }
      : requiredGpa <= 0
        ? { label: "Goal already reached", variant: "green" as const }
        : requiredGpa <= 3.5
          ? { label: "Comfortable target", variant: "green" as const }
          : requiredGpa <= 3.85
            ? { label: "Challenging", variant: "yellow" as const }
            : requiredGpa <= 4.0
              ? { label: "Tight margin", variant: "yellow" as const }
              : { label: "Exceeds 4.00 cap", variant: "red" as const };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={4}>
          <h2 className="text-[17px] font-semibold text-primary">Your academic progress</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Current CGPA"
              inputMode="decimal"
              placeholder="e.g. 3.45"
              value={state.currentCgpa}
              onChange={(v) => setState((prev) => ({ ...prev, currentCgpa: v }))}
            />
            <TextInput
              label="Completed credits"
              inputMode="decimal"
              placeholder="e.g. 66"
              value={state.completedCredits}
              onChange={(v) => setState((prev) => ({ ...prev, completedCredits: v }))}
            />
            <TextInput
              label="Remaining credits"
              inputMode="decimal"
              placeholder="e.g. 64"
              value={state.remainingCredits}
              onChange={(v) => setState((prev) => ({ ...prev, remainingCredits: v }))}
            />
            <TextInput
              label="Target graduation CGPA"
              inputMode="decimal"
              placeholder="e.g. 3.65"
              value={state.targetCgpa}
              onChange={(v) => setState((prev) => ({ ...prev, targetCgpa: v }))}
            />
          </div>

          <TextInput
            label="Typical credits per semester"
            inputMode="decimal"
            placeholder="e.g. 15"
            value={state.creditsPerSemester}
            onChange={(v) => setState((prev) => ({ ...prev, creditsPerSemester: v }))}
          />
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Required pace</h2>
            <Badge label={statusBadge.label} variant={statusBadge.variant} />
          </HStack>

          <div className="rounded-xl bg-accent-bg/10 p-4">
            <Text type="supporting" color="secondary">
              Average GPA needed across remaining {rem.toFixed(0)} credits
            </Text>
            <div className="mt-1 text-[36px] font-semibold leading-none tracking-tight text-accent">
              {rem > 0 ? Math.max(0, requiredGpa).toFixed(2) : "—"}
            </div>
            <div className="mt-2">
              <Text type="supporting" color="secondary">
                Total degree credits: {totalCredits.toFixed(0)} · Est. {semestersLeft}{" "}
                {semestersLeft === 1 ? "semester" : "semesters"} left
              </Text>
            </div>
          </div>

          <div className="rounded-xl border border-border/80 p-3.5">
            <HStack gap={2} vAlign="center">
              <Target className="size-4 text-accent" aria-hidden />
              <Text type="supporting" color="secondary">
                Maximum possible CGPA with 4.00 in all remaining courses:{" "}
                <strong className="text-primary">{maxPossibleCgpa.toFixed(2)}</strong>
              </Text>
            </HStack>
          </div>
        </VStack>
      </Card>
    </div>
  );
}

