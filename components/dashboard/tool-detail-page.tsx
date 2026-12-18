"use client";

import NextLink from "next/link";
import { useEffect } from "react";
import { api } from "@/lib/api";
import { isDemo } from "@/lib/auth";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { VStack, HStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { AppFrame } from "@/components/dashboard/app-frame";
import { TOOL_ICONS } from "@/components/dashboard/tools-page";
import { CgpaCalculatorTool } from "@/components/dashboard/tools/cgpa-calculator";
import { TargetCgpaPlannerTool } from "@/components/dashboard/tools/target-cgpa-planner";
import { AttendanceTrackerTool } from "@/components/dashboard/tools/attendance-tracker";
import { PomodoroTimerTool } from "@/components/dashboard/tools/pomodoro-timer";
import { WordToPdfTool } from "@/components/dashboard/tools/word-to-pdf";
import { PdfSplitterTool } from "@/components/dashboard/tools/pdf-splitter";
import { PdfMergerTool } from "@/components/dashboard/tools/pdf-merger";
import { ImageResizerTool } from "@/components/dashboard/tools/image-resizer";
import { ImagesToPdfTool } from "@/components/dashboard/tools/images-to-pdf";
import { ImageConverterTool } from "@/components/dashboard/tools/image-converter";
import { BackgroundRemoverTool } from "@/components/dashboard/tools/background-remover";
import { PresentationRecorderTool } from "@/components/dashboard/tools/presentation-recorder";
import { TrimVideoTool } from "@/components/dashboard/tools/trim-video";
import { CropVideoTool } from "@/components/dashboard/tools/crop-video";
import { CompressVideoTool } from "@/components/dashboard/tools/compress-video";
import { ResizeVideoTool } from "@/components/dashboard/tools/resize-video";
import { VoiceRecorderTool } from "@/components/dashboard/tools/voice-recorder";
import { AudioTrimmerTool } from "@/components/dashboard/tools/audio-trimmer";
import { MarksTrackerTool } from "@/components/dashboard/tools/marks-tracker";
import { ExamCountdownTool } from "@/components/dashboard/tools/exam-countdown";
import { ImageCompressorTool } from "@/components/dashboard/tools/image-compressor";
import { TOOL_BY_SLUG, type ToolSlug } from "@/lib/data/tools";

function renderToolWorkspace(slug: ToolSlug) {
  switch (slug) {
    case "cgpa-calculator":
      return <CgpaCalculatorTool />;
    case "target-cgpa-planner":
      return <TargetCgpaPlannerTool />;
    case "attendance-tracker":
      return <AttendanceTrackerTool />;
    case "pomodoro-timer":
      return <PomodoroTimerTool />;
    case "word-to-pdf":
      return <WordToPdfTool />;
    case "pdf-splitter":
      return <PdfSplitterTool />;
    case "pdf-merger":
      return <PdfMergerTool />;
    case "image-resizer":
      return <ImageResizerTool />;
    case "images-to-pdf":
      return <ImagesToPdfTool />;
    case "image-converter":
      return <ImageConverterTool />;
    case "background-remover":
      return <BackgroundRemoverTool />;
    case "presentation-recorder":
      return <PresentationRecorderTool />;
    case "trim-video":
      return <TrimVideoTool />;
    case "crop-video":
      return <CropVideoTool />;
    case "compress-video":
      return <CompressVideoTool />;
    case "resize-video":
      return <ResizeVideoTool />;
    case "voice-recorder":
      return <VoiceRecorderTool />;
    case "audio-trimmer":
      return <AudioTrimmerTool />;
    case "marks-tracker":
      return <MarksTrackerTool />;
    case "exam-countdown":
      return <ExamCountdownTool />;
    case "image-compressor":
      return <ImageCompressorTool />;
  }
}

export function ToolDetailPage({ slug }: { slug: string }) {
  const tool = TOOL_BY_SLUG[slug];
  // count the open for the admin Tools Insights; best effort, never blocks the tool
  useEffect(() => {
    if (tool && !isDemo) api("/usage", { method: "POST", body: { tool: slug } }).catch(() => {});
  }, [tool, slug]);
  if (!tool) return null;

  const Icon = TOOL_ICONS[tool.slug];

  return (
    <AppFrame selected="tools">
      <div className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div>
          <NextLink
            href="/tools"
            className="inline-flex items-center gap-1.5 rounded-md text-[14px] font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to Tools
          </NextLink>
        </div>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <HStack gap={4} vAlign="center">
            <span
              aria-hidden
              className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tool.accentClass}`}
            >
              <Icon className="size-6" />
            </span>
            <VStack gap={1}>
              <HStack gap={2} vAlign="center" wrap="wrap">
                <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-primary sm:text-[30px]">
                  {tool.name}
                </h1>
                <Badge label={tool.category} variant="blue" />
              </HStack>
              <Text type="body" color="secondary">
                {tool.description}
              </Text>
            </VStack>
          </HStack>
        </header>

        {renderToolWorkspace(tool.slug)}
      </div>
    </AppFrame>
  );
}
