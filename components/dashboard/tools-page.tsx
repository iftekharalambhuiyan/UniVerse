"use client";

import { useState } from "react";
import NextLink from "next/link";
import {
  ArrowRight,
  Calculator,
  CalendarCheck,
  ClipboardList,
  Crop,
  Eraser,
  Hourglass,
  Files,
  FileText,
  Image as ImageIcon,
  Images,
  Maximize2,
  Mic,
  Minimize2,
  MonitorUp,
  RefreshCw,
  Scissors,
  Shrink,
  Target,
  Timer,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Badge } from "@astryxdesign/core/Badge";
import { Chips, Empty, FeaturePage, SearchBox } from "@/components/dashboard/feature-ui";
import { TOOL_CATEGORIES, TOOLS, type ToolSlug } from "@/lib/data/tools";

export const TOOL_ICONS: Record<ToolSlug, LucideIcon> = {
  "cgpa-calculator": Calculator,
  "target-cgpa-planner": Target,
  "attendance-tracker": CalendarCheck,
  "pomodoro-timer": Timer,
  "word-to-pdf": FileText,
  "pdf-splitter": Scissors,
  "pdf-merger": Files,
  "image-resizer": ImageIcon,
  "images-to-pdf": Images,
  "image-converter": RefreshCw,
  "background-remover": Eraser,
  "presentation-recorder": MonitorUp,
  "trim-video": Video,
  "crop-video": Crop,
  "compress-video": Minimize2,
  "resize-video": Maximize2,
  "voice-recorder": Mic,
  "audio-trimmer": Scissors,
  "marks-tracker": ClipboardList,
  "exam-countdown": Hourglass,
  "image-compressor": Shrink,
};

const CATEGORY_OPTIONS = ["All", ...TOOL_CATEGORIES] as const;

export function ToolsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");

  const needle = query.trim().toLowerCase();
  const visibleTools = TOOLS.filter((tool) => {
    if (category !== "All" && tool.category !== category) return false;
    if (!needle) return true;
    return (
      tool.name.toLowerCase().includes(needle) ||
      tool.description.toLowerCase().includes(needle) ||
      tool.category.toLowerCase().includes(needle) ||
      tool.highlights.some((h) => h.toLowerCase().includes(needle))
    );
  });

  const groupedCategories = TOOL_CATEGORIES.map((cat) => ({
    category: cat,
    items: visibleTools.filter((t) => t.category === cat),
  })).filter((g) => g.items.length > 0);

  return (
    <FeaturePage
      id="tools"
      title="Tools"
      description="Fast, private utilities for grades, documents, PDFs, and images — processed right in your browser."
    >
      <VStack gap={5}>
        <SearchBox
          label="Search tools"
          placeholder="Search CGPA calculator, Word2PDF, PDF splitter, presentation recorder…"
          value={query}
          onChange={setQuery}
        />

        <Chips
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={setCategory}
        />

        {groupedCategories.length ? (
          <VStack gap={8}>
            {groupedCategories.map((group) => (
              <section key={group.category} className="flex flex-col gap-3">
                <HStack gap={2} vAlign="center">
                  <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-primary">
                    {group.category}
                  </h2>
                  <Badge label={String(group.items.length)} />
                </HStack>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((tool) => {
                    const Icon = TOOL_ICONS[tool.slug];
                    return (
                      <NextLink
                        key={tool.slug}
                        href={`/tools/${tool.slug}`}
                        prefetch={false}
                        className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Card
                          padding={5}
                          width="100%"
                          className="h-full transition-[border-color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:border-accent"
                        >
                          <VStack gap={4} className="h-full justify-between">
                            <VStack gap={3}>
                              <HStack hAlign="between" vAlign="start" gap={3}>
                                <span
                                  aria-hidden
                                  className={`grid size-11 place-items-center rounded-xl ${tool.accentClass}`}
                                >
                                  <Icon className="size-5" />
                                </span>
                                <Badge label={tool.badge} variant="blue" />
                              </HStack>

                              <VStack gap={1}>
                                <span className="text-[17px] font-semibold leading-snug text-primary group-hover:text-accent">
                                  {tool.name}
                                </span>
                                <Text type="supporting" color="secondary">
                                  {tool.description}
                                </Text>
                              </VStack>
                            </VStack>

                            <VStack gap={3}>
                              <HStack gap={1.5} wrap="wrap">
                                {tool.highlights.map((h) => (
                                  <Badge key={h} label={h} />
                                ))}
                              </HStack>
                              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent">
                                Open tool
                                <ArrowRight
                                  className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                                  aria-hidden
                                />
                              </span>
                            </VStack>
                          </VStack>
                        </Card>
                      </NextLink>
                    );
                  })}
                </div>
              </section>
            ))}
          </VStack>
        ) : (
          <Empty
            title="No matching tools"
            body="Try clearing your search or switching back to All categories."
          />
        )}
      </VStack>
    </FeaturePage>
  );
}
