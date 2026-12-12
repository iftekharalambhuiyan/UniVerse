export const TOOL_CATEGORIES = [
  "Academic",
  "Documents & PDF",
  "Images & Media",
  "Video & Audio",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];

export type ToolSlug =
  | "cgpa-calculator"
  | "target-cgpa-planner"
  | "attendance-tracker"
  | "pomodoro-timer"
  | "word-to-pdf"
  | "pdf-splitter"
  | "pdf-merger"
  | "image-resizer"
  | "images-to-pdf"
  | "image-converter"
  | "background-remover"
  | "presentation-recorder"
  | "trim-video"
  | "crop-video"
  | "compress-video"
  | "resize-video"
  | "voice-recorder"
  | "audio-trimmer"
  | "marks-tracker"
  | "exam-countdown"
  | "image-compressor";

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
  // Academic (6)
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

  {
    slug: "marks-tracker",
    name: "Marks Tracker",
    description:
      "Log every quiz, assignment, lab, project and exam per course and see your running total and percentage.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-teal-500/12 text-teal-600 dark:text-teal-400",
    highlights: ["Quizzes, labs, projects", "Running % per course", "Multiple courses"],
  },
  {
    slug: "exam-countdown",
    name: "Exam Countdown",
    description:
      "Add your exam dates and see a live countdown in days, hours, minutes and seconds for each one.",
    category: "Academic",
    badge: "Saved locally",
    accentClass: "bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400",
    highlights: ["Multiple exams", "Live to the second", "Sorted by date"],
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
    slug: "pdf-splitter",
    name: "PDF Splitter",
    description:
      "Extract specific pages, ranges, up to a chosen page, or split every page into separate PDFs locally.",
    category: "Documents & PDF",
    badge: "Private",
    accentClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    highlights: ["Page ranges", "Till specific page", "Split all (.zip)"],
  },
  {
    slug: "pdf-merger",
    name: "PDF Merger",
    description:
      "Combine multiple PDF files in any order into a single clean document without uploading anything.",
    category: "Documents & PDF",
    badge: "Client-side",
    accentClass: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
    highlights: ["Reorder pages", "Multi-file merge", "Instant download"],
  },

  // Images & Media (6)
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
    accentClass: "bg-pink-500/12 text-pink-600 dark:text-pink-400",
    highlights: ["EXIF stripped", "Size comparison", "Zero uploads"],
  },
  {
    slug: "background-remover",
    name: "Image Background Remove",
    description:
      "Remove solid or outer backgrounds locally with edge feathering and export transparent PNGs.",
    category: "Images & Media",
    badge: "Client-side",
    accentClass: "bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-400",
    highlights: ["Click-to-sample", "Edge feathering", "Transparent PNG"],
  },
  {
    slug: "presentation-recorder",
    name: "Presentation Recorder",
    description:
      "Record your computer screen with your webcam placed cleanly in any corner, complete with mic audio.",
    category: "Images & Media",
    badge: "Screen + Cam",
    accentClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    highlights: ["Screen + corner cam", "4 corner positions", "WebM / MP4 download"],
  },

  {
    slug: "image-compressor",
    name: "Image Compressor",
    description:
      "Shrink a photo to a size limit such as 100 KB for portals and forms, with the best quality that still fits.",
    category: "Images & Media",
    badge: "Private",
    accentClass: "bg-lime-500/12 text-lime-600 dark:text-lime-400",
    highlights: ["Target size in KB", "Quality auto-picked", "No upload"],
  },

  // Video & Audio (6)
  {
    slug: "trim-video",
    name: "Trim Video",
    description:
      "Cut a clip out of a video by start and end timestamps and save it (re-encoded in real time).",
    category: "Video & Audio",
    badge: "Real time",
    accentClass: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
    highlights: ["Start & end time", "Live progress", "Client-side"],
  },
  {
    slug: "crop-video",
    name: "Crop Video",
    description:
      "Center-crop any video to 1:1, 9:16, 4:5, or 16:9 directly in your browser.",
    category: "Video & Audio",
    badge: "Real time",
    accentClass: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
    highlights: ["1:1 / 9:16 / 4:5 / 16:9", "Auto center", "Zero uploads"],
  },
  {
    slug: "compress-video",
    name: "Compress Video",
    description:
      "Shrink video file size by lowering max resolution and target bitrate in your browser.",
    category: "Video & Audio",
    badge: "Real time",
    accentClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    highlights: ["720p / 480p / 360p", "Bitrate presets", "Size savings badge"],
  },
  {
    slug: "resize-video",
    name: "Resize Video",
    description:
      "Scale a video down to any custom width and height with optional aspect ratio lock.",
    category: "Video & Audio",
    badge: "Real time",
    accentClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    highlights: ["Custom W × H", "Aspect lock", "Local encoding"],
  },
  {
    slug: "voice-recorder",
    name: "Voice Recorder",
    description:
      "Record audio from your microphone and save locally as WebM/M4A or lossless WAV.",
    category: "Video & Audio",
    badge: "Microphone",
    accentClass: "bg-red-500/12 text-red-600 dark:text-red-400",
    highlights: ["WebM / M4A / WAV", "Instant playback", "Private"],
  },
  {
    slug: "audio-trimmer",
    name: "Audio Trimmer",
    description:
      "Trim voice notes, lectures, or audio clips by start and end seconds and export as WAV.",
    category: "Video & Audio",
    badge: "Client-side",
    accentClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
    highlights: ["Exact timestamps", "Instant preview", "Lossless WAV"],
  },
];

export const TOOL_BY_SLUG: Record<string, ToolDefinition | undefined> = Object.fromEntries(
  TOOLS.map((tool) => [tool.slug, tool]),
);
