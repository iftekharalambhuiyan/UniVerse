export const TOOL_CATEGORIES = [
  "Academic",
  "Documents & PDF",
  "Images & Media",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export type ToolSlug =
  | "cgpa-calculator"
  | "word-to-pdf"
  | "pdf-compressor"
  | "image-resizer";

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
    slug: "image-resizer",
    name: "Image Resizer",
    description:
      "Resize dimensions, lock aspect ratios, and export WEBP, JPEG, or PNG images for campus portals.",
    category: "Images & Media",
    badge: "Instant",
    accentClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    highlights: ["Portal & ID presets", "WEBP / JPEG / PNG", "Quality slider"],
  },
];

export const TOOL_BY_SLUG: Record<string, ToolDefinition | undefined> = Object.fromEntries(
  TOOLS.map((tool) => [tool.slug, tool]),
);

