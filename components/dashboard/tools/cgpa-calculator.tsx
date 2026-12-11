"use client";

import { Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { useStored } from "@/components/dashboard/local-store";

type ScaleId = "UGC Standard (4.00)" | "BRACU / NSU (4.00)";

type GradeEntry = { grade: string; points: number };

const SCALES: Record<ScaleId, GradeEntry[]> = {
  "UGC Standard (4.00)": [
    { grade: "A+", points: 4.0 },
    { grade: "A", points: 3.75 },
    { grade: "A-", points: 3.5 },
    { grade: "B+", points: 3.25 },
    { grade: "B", points: 3.0 },
    { grade: "B-", points: 2.75 },
    { grade: "C+", points: 2.5 },
    { grade: "C", points: 2.25 },
    { grade: "D", points: 2.0 },
    { grade: "F", points: 0.0 },
  ],
  "BRACU / NSU (4.00)": [
    { grade: "A", points: 4.0 },
    { grade: "A-", points: 3.7 },
    { grade: "B+", points: 3.3 },
    { grade: "B", points: 3.0 },
    { grade: "B-", points: 2.7 },
    { grade: "C+", points: 2.3 },
    { grade: "C", points: 2.0 },
    { grade: "C-", points: 1.7 },
    { grade: "D+", points: 1.3 },
    { grade: "D", points: 1.0 },
    { grade: "F", points: 0.0 },
  ],
};

type CourseRow = {
  id: string;
  code: string;
  credits: string;
  grade: string;
};

type SavedCgpa = {
  scale: ScaleId;
  prevCgpa: string;
  prevCredits: string;
  courses: CourseRow[];
};

const DEFAULT_STATE: SavedCgpa = {
  scale: "UGC Standard (4.00)",
  prevCgpa: "",
  prevCredits: "",
  courses: [
    { id: "c-1", code: "CSE 220", credits: "3", grade: "A+" },
    { id: "c-2", code: "MAT 215", credits: "3", grade: "A" },
    { id: "c-3", code: "CSE 221 Lab", credits: "1.5", grade: "A-" },
  ],
};

function labelForScale(scale: ScaleId, grade: string): GradeEntry {
  const entries = SCALES[scale];
  return entries.find((e) => e.grade === grade) ?? entries[0];
}

export function CgpaCalculatorTool() {
  const [state, setState] = useStored<SavedCgpa>("tools-cgpa-v1", DEFAULT_STATE);
  const scaleEntries = SCALES[state.scale] ?? SCALES["UGC Standard (4.00)"];
  const gradeOptions = scaleEntries.map((g) => `${g.grade} (${g.points.toFixed(2)})`);

  const setScale = (nextScale: ScaleId) => {
    const nextEntries = SCALES[nextScale];
    setState((prev) => ({
      ...prev,
      scale: nextScale,
      courses: prev.courses.map((c) => {
        const keep = nextEntries.some((e) => e.grade === c.grade);
        return keep ? c : { ...c, grade: nextEntries[0].grade };
      }),
    }));
  };

  const updateCourse = (id: string, patch: Partial<CourseRow>) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCourse = () => {
    setState((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          id: `c-${Date.now()}`,
          code: `Course ${prev.courses.length + 1}`,
          credits: "3",
          grade: scaleEntries[0].grade,
        },
      ],
    }));
  };

  const removeCourse = (id: string) => {
    setState((prev) => ({
      ...prev,
      courses: prev.courses.filter((c) => c.id !== id),
    }));
  };

  let termCredits = 0;
  let termPoints = 0;
  for (const c of state.courses) {
    const cr = Number.parseFloat(c.credits);
    if (!Number.isFinite(cr) || cr <= 0) continue;
    const gp = labelForScale(state.scale, c.grade).points;
    termCredits += cr;
    termPoints += cr * gp;
  }

  const termGpa = termCredits > 0 ? termPoints / termCredits : 0;
  const prevCreditsNum = Math.max(0, Number.parseFloat(state.prevCredits) || 0);
  const prevCgpaNum = Math.min(4, Math.max(0, Number.parseFloat(state.prevCgpa) || 0));
  const totalCredits = termCredits + prevCreditsNum;
  const totalPoints = termPoints + prevCreditsNum * prevCgpaNum;
  const cumulativeCgpa = totalCredits > 0 ? totalPoints / totalCredits : 0;

  const standing =
    cumulativeCgpa >= 3.75
      ? { label: "Dean's List", variant: "green" as const }
      : cumulativeCgpa >= 3.0
        ? { label: "Good Standing", variant: "blue" as const }
        : cumulativeCgpa >= 2.0
          ? { label: "Satisfactory", variant: "yellow" as const }
          : { label: "Needs Attention", variant: "red" as const };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:items-start">
      <Card padding={5} width="100%">
        <VStack gap={5}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Selector
              label="Grading scale"
              options={["UGC Standard (4.00)", "BRACU / NSU (4.00)"]}
              value={state.scale}
              onChange={(v) => setScale((v as ScaleId) || "UGC Standard (4.00)")}
            />
            <TextInput
              label="Previous CGPA (optional)"
              inputMode="decimal"
              placeholder="e.g. 3.65"
              value={state.prevCgpa}
              onChange={(v) => setState((prev) => ({ ...prev, prevCgpa: v }))}
            />
            <TextInput
              label="Completed credits (optional)"
              inputMode="decimal"
              placeholder="e.g. 60"
              value={state.prevCredits}
              onChange={(v) => setState((prev) => ({ ...prev, prevCredits: v }))}
            />
          </div>

          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
              <h2 className="text-[17px] font-semibold text-primary">Courses this semester</h2>
              <HStack gap={2}>
                <Button
                  label="Sample"
                  size="sm"
                  variant="ghost"
                  icon={<Sparkles className="size-3.5" aria-hidden />}
                  onClick={() => setState(DEFAULT_STATE)}
                />
                <Button
                  label="Clear"
                  size="sm"
                  variant="ghost"
                  icon={<RotateCcw className="size-3.5" aria-hidden />}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      prevCgpa: "",
                      prevCredits: "",
                      courses: [{ id: `c-${Date.now()}`, code: "", credits: "3", grade: scaleEntries[0].grade }],
                    }))
                  }
                />
                <Button
                  label="Add course"
                  size="sm"
                  variant="primary"
                  icon={<Plus className="size-3.5" aria-hidden />}
                  onClick={addCourse}
                />
              </HStack>
            </HStack>

            <VStack gap={2}>
              {state.courses.map((course, idx) => {
                const entry = labelForScale(state.scale, course.grade);
                const selectedOpt = `${entry.grade} (${entry.points.toFixed(2)})`;
                return (
                  <div
                    key={course.id}
                    className="grid items-end gap-2.5 rounded-xl border border-border/80 tool-glass p-3 sm:grid-cols-[minmax(0,1.4fr)_110px_1fr_auto]"
                  >
                    <TextInput
                      label={`Course ${idx + 1}`}
                      placeholder="e.g. CSE 330"
                      value={course.code}
                      onChange={(v) => updateCourse(course.id, { code: v })}
                    />
                    <TextInput
                      label="Credits"
                      inputMode="decimal"
                      placeholder="3"
                      value={course.credits}
                      onChange={(v) => updateCourse(course.id, { credits: v })}
                    />
                    <Selector
                      label="Grade"
                      options={gradeOptions}
                      value={selectedOpt}
                      onChange={(opt) => {
                        const grade = (opt ?? "").split(" ")[0];
                        if (grade) updateCourse(course.id, { grade });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => removeCourse(course.id)}
                      disabled={state.courses.length <= 1}
                      aria-label={`Remove ${course.code || `course ${idx + 1}`}`}
                      className="grid size-9 place-items-center rounded-lg text-secondary transition-colors hover:bg-muted hover:text-primary disabled:opacity-40"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                );
              })}
            </VStack>
          </VStack>
        </VStack>
      </Card>

      <Card padding={5} width="100%">
        <VStack gap={4}>
          <HStack hAlign="between" vAlign="center">
            <h2 className="text-[17px] font-semibold text-primary">Result summary</h2>
            {totalCredits > 0 && <Badge label={standing.label} variant={standing.variant} />}
          </HStack>

          <div className="rounded-xl bg-accent-bg/10 p-4">
            <Text type="supporting" color="secondary">
              Cumulative CGPA
            </Text>
            <div className="mt-1 text-[36px] font-semibold leading-none tracking-tight text-accent">
              {cumulativeCgpa.toFixed(2)}
            </div>
            <div className="mt-2">
              <Text type="supporting" color="secondary">
                {totalCredits.toFixed(1)} total credits · {totalPoints.toFixed(2)} quality points
              </Text>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border/80 p-3">
              <Text type="supporting" color="secondary">
                Semester GPA
              </Text>
              <div className="mt-1 text-[22px] font-semibold text-primary">
                {termGpa.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-border/80 p-3">
              <Text type="supporting" color="secondary">
                Term credits
              </Text>
              <div className="mt-1 text-[22px] font-semibold text-primary">
                {termCredits.toFixed(1)}
              </div>
            </div>
          </div>

          <Text type="supporting" color="secondary">
            Saved automatically on this device so you can pick up right where you left off.
          </Text>
        </VStack>
      </Card>
    </div>
  );
}
