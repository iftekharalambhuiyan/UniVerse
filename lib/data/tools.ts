export const TOOL_CATEGORIES = [
  "Academic",
  "Documents & PDF",
  "Images & Media",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export type ToolSlug =
  | "cgpa-calculator"
  | "target-cgpa-planner"
  | "attendance-tracker"
  | "pomodoro-timer"
  | "word-to-pdf"
  | "pdf-compressor"
  | "pdf-merger"
  | "image-resizer"
  | "images-to-pdf"
  | "image-converter";

export type ToolDefinition = {
  slug: ToolSlug;
  name: string;
  description: string;
  category: ToolCategory;
  badge: string;
  accentClass: string;
  highlights: string[];
};

export const TOOLS: ToolDefinition[] = [
  // Academic (3)
  {
    slug: "cgpa-calculator",
    name: "CGPA Calculator",
    description:
      "Compute semester GPA and cumulative CGPA using UGC or BRACU 4.00 grading scales.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    highlights: ["UGC & BRACU scales", "Previous CGPA carry-over", "Instant grade summary"],
  },
  {
    slug: "target-cgpa-planner",
    name: "Target CGPA Planner",
    description:
      "Find the exact semester GPA you need across your remaining credits to hit your graduation goal.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
    highlights: ["Feasibility check", "Max CGPA ceiling", "Semester pacing"],
  },
  {
    slug: "attendance-tracker",
    name: "Attendance Tracker",
    description:
      "Track attended vs. missed classes per course against your 75% or 80% exam eligibility rule.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-cyan-500/12 text-cyan-600 dark:text-cyan-400",
    highlights: ["Safe-skip buffer", "Recovery count", "Custom % threshold"],
  },
  {
    slug: "pomodoro-timer",
    name: "Pomodoro Timer",
    description:
      "Stay focused with timed 25/5/15 study blocks, audio chimes, and automatic break transitions.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    highlights: ["Custom durations", "Audio chime", "Session counter"],
  },

  // Documents & PDF (3)
  {
    slug: "word-to-pdf",
    name: "Word2PDF",
    description:
      "Convert .docx documents, Markdown, or pasted notes into clean A4/Letter PDF files in your browser.",
    category: "Documents & PDF",
    badge: "Client-side",
    accentClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
    highlights: [".docx & .txt import", "Direct PDF download", "Print / Unicode fallback"],
  },
  {
    slug: "pdf-compressor",
    name: "PDF Compressor",
    description:
      "Shrink PDF file sizes locally by compacting object streams and stripping redundant metadata.",
    category: "Documents & PDF",
    badge: "Private",
    accentClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    highlights: ["No server upload", "Text stays selectable", "Size reduction stats"],
  },
  {
    slug: "pdf-merger",
    name: "PDF Merger",
    description:
      "Combine multiple PDF files in any order into a single clean document without uploading anything.",
    category: "Documents & PDF",
    badge: "Client-side",
    accentClass: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
    highlights: ["Drag-free reorder", "Multi-file merge", "Instant download"],
  },

  // Images & Media (3)
  {
    slug: "image-resizer",
    name: "Image Resizer",
    description:
      "Resize dimensions, lock aspect ratios, and export WEBP, JPEG, or PNG images for campus portals.",
    category: "Images & Media",
    badge: "Instant",
    accentClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    highlights: ["Portal & ID presets", "WEBP / JPEG / PNG", "Quality slider"],
  },
  {
    slug: "images-to-pdf",
    name: "Images to PDF",
    description:
      "Bundle assignment photos, lab sheets, or scanned pages into one formatted A4 or Letter PDF.",
    category: "Images & Media",
    badge: "Client-side",
    accentClass: "bg-teal-500/12 text-teal-600 dark:text-teal-400",
    highlights: ["Multi-page ordering", "A4 / Letter fit", "PNG / JPEG / WEBP"],
  },
  {
    slug: "image-converter",
    name: "Image Converter",
    description:
      "Convert images between WEBP, JPEG, and PNG cleanly in your browser while stripping EXIF data.",
    category: "Images & Media",
    badge: "Private",
    accentClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    highlights: ["EXIF stripped", "Size comparison", "Zero uploads"],
  },
];

export const TOOL_BY_SLUG: Record<string, ToolDefinition | undefined> = Object.fromEntries(
  TOOLS.map((tool) => [tool.slug, tool]),
);
