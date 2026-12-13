"use client";

import type { ComponentType } from "react";
import {
  Atom,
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
  Coffee,
  Cog,
  Component,
  Container,
  Cpu,
  Cuboid,
  Database,
  Feather,
  FileSpreadsheet,
  Film,
  Gamepad2,
  GitBranch,
  GitPullRequest,
  Globe,
  GraduationCap,
  HeartHandshake,
  Hexagon,
  Image,
  Joystick,
  Kanban,
  Landmark,
  Layers,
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
  Server,
  ShieldCheck,
  Sigma,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Terminal,
  TrendingUp,
  Trophy,
  Wind,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";

export type TagIcon = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

/** Crisp mini text badge for programming languages without a unique Lucide glyph */
function langMark(label: string): TagIcon {
  const Comp: TagIcon = ({ className, "aria-hidden": ariaHidden }) => (
    <svg viewBox="0 0 18 18" className={className} aria-hidden={ariaHidden}>
      <rect x="0.75" y="0.75" width="16.5" height="16.5" rx="4" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.2" />
      <text
        x="9"
        y="12.1"
        textAnchor="middle"
        fontSize={label.length > 2 ? "6.2" : "7.5"}
        fontWeight="700"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
        fill="currentColor"
      >
        {label}
      </text>
    </svg>
  );
  Comp.displayName = `LangMark(${label})`;
  return Comp;
}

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
  python: langMark("Py"),
  javascript: langMark("JS"),
  typescript: langMark("TS"),
  java: Coffee,
  "c++": langMark("C+"),
  c: langMark("C"),
  "c#": langMark("C#"),
  go: langMark("Go"),
  rust: Cog,
  sql: Database,
  "html & css": Globe,
  react: Atom,
  "next.js": Layers,
  "node.js": Hexagon,
  django: Server,
  flutter: Wind,
  android: Smartphone,
  git: GitBranch,
  linux: Terminal,
  docker: Container,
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

const INTEREST_ICONS: Record<string, TagIcon> = {
  hackathons: Trophy,
  "competitive programming": Braces,
  "open source": GitPullRequest,
  startups: Rocket,
  ai: Sparkles,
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
  return INTEREST_ICONS[label.trim().toLowerCase()] ?? Sparkles;
}
