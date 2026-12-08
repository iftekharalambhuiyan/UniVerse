"use client";

import { useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useStored } from "@/components/dashboard/local-store";

type CourseAttendance = {
  id: string;
  code: string;
  attended: number;
  total: number;
};

type SavedAttendance = {
  threshold: string;
  courses: CourseAttendance[];
};

const DEFAULT_ATTENDANCE: SavedAttendance = {
  threshold: "75%",
  courses: [
    { id: "a-1", code: "CSE 331", attended: 19, total: 22 },
    { id: "a-2", code: "MAT 216", attended: 14, total: 20 },
  ],
};

function advise(attended: number, total: number, targetRatio: number) {
  if (total === 0) return { pct: 100, text: "No classes logged yet.", ok: true };
  const pct = (attended / total) * 100;
  if (attended / total >= targetRatio) {
    const canSkip = Math.floor(attended / targetRatio - total);
    return {
      pct,
      ok: true,
      text:
        canSkip > 0
          ? `Safe to miss up to ${canSkip} upcoming ${canSkip === 1 ? "class" : "classes"}.`
          : "Right on the threshold — attend the next class to keep buffer.",
    };
  }
  const need = Math.ceil((targetRatio * total - attended) / (1 - targetRatio));
  return {
    pct,
    ok: false,
    text: `Attend the next ${need} consecutive ${need === 1 ? "class" : "classes"} to reach ${Math.round(targetRatio * 100)}%.`,
  };
}

export function AttendanceTrackerTool() {
  const [state, setState] = useStored<SavedAttendance>("tools-attendance-v1", DEFAULT_ATTENDANCE);
  const [newCode, setNewCode] = useState("");
  const ratio = Number.parseInt(state.threshold, 10) / 100 || 0.75;

  const update = (id: string, deltaAttended: number, deltaTotal: number) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => {
        if (c.id !== id) return c;
        const nextTotal = Math.max(0, c.total + deltaTotal);
        const nextAttended = Math.min(nextTotal, Math.max(0, c.attended + deltaAttended));
        return { ...c, attended: nextAttended, total: nextTotal };
      }),
    }));
  };

  const addCourse = () => {
    const label = newCode.trim() || `Course ${state.courses.length + 1}`;
    setState((prev) => ({
      ...prev,
      courses: [...prev.courses, { id: `a-${Date.now()}`, code: label, attended: 0, total: 0 }],
    }));
    setNewCode("");
  };

  const removeCourse = (id: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== id),
    }));
  };

  return (
    <Card padding={5} width="100%">
      <VStack gap={5}>
        <div className="grid gap-3 sm:grid-cols-[200px_minmax(0,1fr)_auto] sm:items-end">
          <Selector
            label="Minimum required"
            options={["70%", "75%", "80%", "85%"]}
            value={state.threshold}
            onChange={(v) => setState((prev) => ({ ...prev, threshold: v ?? "75%" }))}
          />
          <TextInput
            label="Add course"
            placeholder="e.g. CSE 420"
            value={newCode}
            onChange={setNewCode}
          />
          <Button
            label="Add course"
            variant="primary"
            icon={<Plus className="size-4" aria-hidden />}
            onClick={addCourse}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {state.courses.map((c) => {
            const info = advise(c.attended, c.total, ratio);
            return (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border/80 bg-surface p-4"
              >
                <HStack hAlign="between" vAlign="center" gap={2}>
                  <VStack gap={0}>
                    <span className="text-[16px] font-semibold text-primary">{c.code}</span>
                    <Text type="supporting" color="secondary">
                      {c.attended} / {c.total} classes attended
                    </Text>
                  </VStack>
                  <HStack gap={2} vAlign="center">
                    <Badge
                      label={`${info.pct.toFixed(0)}%`}
                      variant={info.ok ? "green" : "red"}
                    />
                    <button
                      type="button"
                      onClick={() => removeCourse(c.id)}
                      aria-label={`Remove ${c.code}`}
                      className="grid size-8 place-items-center rounded-lg text-secondary hover:bg-muted hover:text-primary"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </HStack>
                </HStack>

                <Text type="supporting" color="secondary">
                  {info.text}
                </Text>

                <HStack gap={2} wrap="wrap">
                  <Button
                    label="Attended (+1)"
                    size="sm"
                    variant="secondary"
                    icon={<Check className="size-3.5" aria-hidden />}
                    onClick={() => update(c.id, 1, 1)}
                  />
                  <Button
                    label="Missed (+1)"
                    size="sm"
                    variant="ghost"
                    icon={<X className="size-3.5" aria-hidden />}
                    onClick={() => update(c.id, 0, 1)}
                  />
                </HStack>
              </div>
            );
          })}
        </div>
      </VStack>
    </Card>
  );
}

