"use client";

import type { ComponentType } from "react";
import {
  BarChart3,
  Binary,
  BookOpen,
  Bot,
  Box,
  Braces,
  Brain,
  Calculator,
  Camera,
  ChefHat,
  CircuitBoard,
  Component,
  Cpu,
  Cuboid,
  Database,
  Feather,
  FileSpreadsheet,
  Film,
  Gamepad2,
  GitPullRequest,
  Globe,
  GraduationCap,
  HeartHandshake,
  Image,
  Joystick,
  Kanban,
  Landmark,
  Lightbulb,
  Megaphone,
  MessagesSquare,
  Mic,
  Microchip,
  Microscope,
  Music,
  Network,
  Palette,
  PenTool,
  Plane,
  Rocket,
  Ruler,
  ShieldCheck,
  Sigma,
  TabletSmartphone,
  Terminal,
  TrendingUp,
  Trophy,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";

export type TagIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

/* -------- Crisp full-color programming language & framework brand icons -------- */

const PythonIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <path fill="#3776AB" d="M12 2c-2.8 0-4.8 1.2-4.8 3.6v2.1h4.9v.8H5.4C3.2 8.5 2 10 2 12.6c0 2.5 1.1 4 3.2 4h1.9v-2.4c0-2 1.7-3.6 3.7-3.6h4.9c1.5 0 2.7-1.2 2.7-2.7V5.6C18.4 3.2 16 2 12 2Zm-2.5 2.4a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z" />
    <path fill="#FFD43B" d="M12 22c2.8 0 4.8-1.2 4.8-3.6v-2.1h-4.9v-.8h6.7c2.2 0 3.4-1.5 3.4-4.1 0-2.5-1.1-4-3.2-4h-1.9v2.4c0 2-1.7 3.6-3.7 3.6H8.3c-1.5 0-2.7 1.2-2.7 2.7v2.3C5.6 20.8 8 22 12 22Zm2.5-2.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
  </svg>
);

const JavaScriptIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#F7DF1E" />
    <text x="13" y="18" textAnchor="middle" fontSize="11.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#111827">
      JS
    </text>
  </svg>
);

const TypeScriptIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#3178C6" />
    <text x="12.5" y="18" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#FFFFFF">
      TS
    </text>
  </svg>
);

const JavaIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden} fill="none">
    <path d="M9.5 8.5c0-1.5 2-1.8 2-3.5M13.5 8.5c0-1.2 1.5-1.5 1.5-3" stroke="#EA580C" strokeWidth="1.7" strokeLinecap="round" />
    <path d="M6 11h10v4a5 5 0 0 1-10 0v-4Z" fill="#007396" />
    <path d="M16 12h1.6a2 2 0 1 1 0 4H16" stroke="#007396" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M5 20.5h12" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const HexLangIcon = (label: string, fill: string): TagIcon => {
  const Comp: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
      <polygon points="12,1.8 21,6.9 21,17.1 12,22.2 3,17.1 3,6.9" fill={fill} />
      <text
        x="12"
        y="15.3"
        textAnchor="middle"
        fontSize={label.length > 2 ? "7.6" : "10.5"}
        fontWeight="800"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fill="#FFFFFF"
      >
        {label}
      </text>
    </svg>
  );
  Comp.displayName = `HexLang(${label})`;
  return Comp;
};

const CIcon = HexLangIcon("C", "#00599C");
const CppIcon = HexLangIcon("C++", "#004482");
const CSharpIcon = HexLangIcon("C#", "#512BD4");

const GoIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="1.5" y="4.5" width="21" height="15" rx="7.5" fill="#00ADD8" />
    <text x="12" y="15.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#FFFFFF">
      GO
    </text>
  </svg>
);

const RustIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <circle cx="12" cy="12" r="9.5" fill="#1F2937" stroke="#DEA584" strokeWidth="1.6" />
    <text x="12" y="16" textAnchor="middle" fontSize="11.5" fontWeight="800" fontFamily="Georgia, serif" fill="#FFFFFF">
      R
    </text>
  </svg>
);

const ReactIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden} fill="none">
    <circle cx="12" cy="12" r="2.2" fill="#06B6D4" />
    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#06B6D4" strokeWidth="1.6" />
    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#06B6D4" strokeWidth="1.6" transform="rotate(60 12 12)" />
    <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="#06B6D4" strokeWidth="1.6" transform="rotate(120 12 12)" />
  </svg>
);

const NextJsIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <circle cx="12" cy="12" r="10" fill="#111827" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1" />
    <path d="M8.3 16.2V7.8h1.5l6.8 9.2" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M15.7 7.8v5.8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const NodeJsIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <polygon points="12,1.8 21,6.9 21,17.1 12,22.2 3,17.1 3,6.9" fill="#339933" />
    <text x="12" y="15.3" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#FFFFFF">
      JS
    </text>
  </svg>
);

const DjangoIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#092E20" />
    <text x="12" y="16" textAnchor="middle" fontSize="10.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#FFFFFF">
      dj
    </text>
  </svg>
);

const FlutterIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <path d="M13.5 2L4 11.5l3 3L19.5 2h-6Z" fill="#54C5F8" />
    <path d="M13.5 11.5L9 16l4.5 6h6L15 16l4.5-4.5h-6Z" fill="#01579B" />
    <path d="M9 16l4.5-4.5 2.8 2.8L11.8 18.8 9 16Z" fill="#29B6F6" />
  </svg>
);

const AndroidIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <path d="M7.5 6.5 6 4M16.5 6.5 18 4" stroke="#3DDC84" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M4.5 15a7.5 7.5 0 0 1 15 0v1.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V15Z" fill="#3DDC84" />
    <circle cx="9.2" cy="12.5" r="1.2" fill="#FFFFFF" />
    <circle cx="14.8" cy="12.5" r="1.2" fill="#FFFFFF" />
  </svg>
);

const GitIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" transform="rotate(45 12 12)" fill="#F05032" />
    <circle cx="9.5" cy="9.5" r="1.5" fill="#FFFFFF" />
    <circle cx="14.5" cy="12" r="1.5" fill="#FFFFFF" />
    <circle cx="9.5" cy="15" r="1.5" fill="#FFFFFF" />
    <path d="M9.5 11v2.5M10.8 10.2l2.4 1.2" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const DockerIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <rect x="5" y="9" width="3" height="2.6" rx="0.4" fill="#2496ED" />
    <rect x="8.6" y="9" width="3" height="2.6" rx="0.4" fill="#2496ED" />
    <rect x="12.2" y="9" width="3" height="2.6" rx="0.4" fill="#2496ED" />
    <rect x="8.6" y="5.8" width="3" height="2.6" rx="0.4" fill="#2496ED" />
    <rect x="12.2" y="5.8" width="3" height="2.6" rx="0.4" fill="#2496ED" />
    <path d="M3 13h15.5c.8-1 2.2-1 2.8-.2-.5 2.5-2.6 6.2-8.8 6.2C6.8 19 3.6 16.4 3 13Z" fill="#2496ED" />
  </svg>
);

const HtmlCssIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden={ariaHidden}>
    <path d="M3 3h9l-1 14-5 3-2-1L3 3Z" fill="#E34F26" />
    <path d="M12 3h9l-1 16-2 1-6-3V3Z" fill="#1572B6" />
    <text x="12" y="14" textAnchor="middle" fontSize="6.5" fontWeight="800" fontFamily="ui-sans-serif, system-ui, sans-serif" fill="#FFFFFF">
      &lt;/&gt;
    </text>
  </svg>
);

const FootballIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden={ariaHidden}>
    <circle cx="12" cy="12" r="9.5" />
    <polygon points="12,7.5 16,10.4 14.5,15.2 9.5,15.2 8,10.4" fill="currentColor" fillOpacity="0.28" />
    <path d="M12 2.5V7.5M16 10.4L21 9M14.5 15.2L17.5 19.5M9.5 15.2L6.5 19.5M8 10.4L3 9" />
  </svg>
);

const CricketIcon: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden={ariaHidden}>
    <rect x="12.5" y="3" width="4.5" height="11.5" rx="1.4" transform="rotate(35 12.5 3)" />
    <path d="M7.8 14.8L4.2 19.8" />
    <circle cx="17.5" cy="17.5" r="2.8" fill="currentColor" fillOpacity="0.3" />
  </svg>
);

const SKILL_ICONS: Record<string, TagIcon> = {
  python: PythonIcon,
  javascript: JavaScriptIcon,
  typescript: TypeScriptIcon,
  java: JavaIcon,
  "c++": CppIcon,
  c: CIcon,
  "c#": CSharpIcon,
  go: GoIcon,
  rust: RustIcon,
  sql: Database,
  "html & css": HtmlCssIcon,
  react: ReactIcon,
  "next.js": NextJsIcon,
  "node.js": NodeJsIcon,
  django: DjangoIcon,
  flutter: FlutterIcon,
  android: AndroidIcon,
  git: GitIcon,
  linux: Terminal,
  docker: DockerIcon,
  "machine learning": Brain,
  "deep learning": Network,
  "data analysis": BarChart3,
  statistics: TrendingUp,
  matlab: Sigma,
  arduino: Cpu,
  "embedded systems": Microchip,
  "pcb design": CircuitBoard,
  "circuit design": Zap,
  verilog: Binary,
  autocad: Ruler,
  solidworks: Box,
  "3d printing": Cuboid,
  robotics: Bot,
  ros: Workflow,
  "ui/ux design": Palette,
  figma: Component,
  photoshop: Image,
  illustrator: PenTool,
  "video editing": Film,
  "content writing": Feather,
  "public speaking": Mic,
  excel: FileSpreadsheet,
  "project management": Kanban,
  "digital marketing": Megaphone,
  accounting: Calculator,
  "research writing": BookOpen,
  teaching: GraduationCap,
};

const SparklesIconFallback: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden={ariaHidden}>
    <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
  </svg>
);

const INTEREST_ICONS: Record<string, TagIcon> = {
  hackathons: Trophy,
  "competitive programming": Braces,
  "open source": GitPullRequest,
  startups: Rocket,
  ai: SparklesIconFallback,
  robotics: Bot,
  cybersecurity: ShieldCheck,
  "game development": Joystick,
  "web development": Globe,
  "mobile apps": TabletSmartphone,
  research: Microscope,
  photography: Camera,
  music: Music,
  football: FootballIcon,
  cricket: CricketIcon,
  gaming: Gamepad2,
  reading: BookOpen,
  debate: MessagesSquare,
  volunteering: HeartHandshake,
  travel: Plane,
  cooking: ChefHat,
  entrepreneurship: Lightbulb,
  finance: Landmark,
  design: Palette,
};

export function skillIcon(label: string): TagIcon {
  return SKILL_ICONS[label.trim().toLowerCase()] ?? Wrench;
}

export function interestIcon(label: string): TagIcon {
  return INTEREST_ICONS[label.trim().toLowerCase()] ?? SparklesIconFallback;
}
