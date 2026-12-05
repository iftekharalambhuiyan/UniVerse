"use client";

// The signed-in frame shared by the dashboard and settings: Astryx AppShell + SideNav, toasts,
// and the light/dark switch.
import type { ReactNode } from "react";
import {
  BedDouble,
  Briefcase,
  CalendarClock,
  Car,
  House,
  LogOut,
  Menu,
  Moon,
  Sun,
  Megaphone,
  Gem,
  PackageSearch,
  Settings,
  ShoppingBag,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavCollapseButton,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { VStack } from "@astryxdesign/core/Layout";
import { Badge } from "@astryxdesign/core/Badge";
import { ToastViewport } from "@astryxdesign/core/Toast";
import NextLink from "next/link";
import { Wordmark } from "@/components/landing/wordmark";
import { clearProfile, useProfile } from "@/components/dashboard/profile-store";
import { useColorMode } from "@/components/theme-mode";
import { useStored } from "@/components/dashboard/local-store";
import { initialPeers } from "@/components/dashboard/samples";

// "page" items open their own page; the rest are sections of the dashboard
const nav: {
  id: string;
  label: string;
  icon: LucideIcon;
  section: string;
  page?: string;
}[] = [
  { id: "home", label: "Home", icon: House, section: "You" },
  {
    id: "space",
    label: "Campus Space",
    icon: Megaphone,
    section: "You",
    page: "/spaces",
  },
  {
    id: "deadlines",
    label: "Deadlines",
    icon: CalendarClock,
    section: "You",
    page: "/deadlines",
  },
  {
    id: "commute",
    label: "Commute",
    icon: Car,
    section: "Campus life",
    page: "/commute",
  },
  {
    id: "accommodation",
    label: "Accommodation",
    icon: BedDouble,
    section: "Campus life",
    page: "/accommodation",
  },
  {
    id: "peers",
    label: "Find Peers",
    icon: Users,
    section: "Campus life",
    page: "/peers",
  },
  {
    id: "market",
    label: "Marketplace",
    icon: ShoppingBag,
    section: "Campus life",
    page: "/marketplace",
  },
  {
    id: "lost-found",
    label: "Lost & Found",
    icon: PackageSearch,
    section: "Campus life",
    page: "/lost-found",
  },
  {
    id: "jobs",
    label: "Job Board",
    icon: Briefcase,
    section: "Campus life",
    page: "/jobs",
  },
  {
    id: "dishari",
    label: "Dishari AI",
    icon: Sparkles,
    section: "Help",
    page: "/dishari",
  },
  {
    id: "plans",
    label: "Plans",
    icon: Gem,
    section: "Account",
    page: "/plans",
  },
];

export function AppFrame({
  selected,
  onSelect,
  onDashboard = false,
  children,
}: {
  selected: string;
  onSelect?: (id: string) => void;
  /** On the dashboard the nav scrolls to sections in place; elsewhere it opens the dashboard there */
  onDashboard?: boolean;
  children: ReactNode;
}) {
  const profile = useProfile();
  const { isDark, toggle } = useColorMode();
  const [peers] = useStored("peers", initialPeers);
  const [isCollapsed, setIsCollapsed] = useStored("sidenav-collapsed", false);

  const sideNav = (
    <SideNav
      collapsible={{
        isCollapsed,
        onCollapsedChange: setIsCollapsed,
        hasButton: false,
      }}
      header={
        <div
          className={`flex w-full ${isCollapsed ? "flex-col items-center gap-2 py-1" : "flex-col gap-0.5 px-2 py-1.5"}`}
        >
          {isCollapsed ? (
            <>
              <SideNavCollapseButton label="Expand sidebar">
                <Menu className="size-4" aria-hidden />
              </SideNavCollapseButton>
              <NextLink
                href="/"
                aria-label={`UniVerse BD home, ${profile.university}`}
                className="rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="grid size-8 place-items-center rounded-lg bg-accent-bg text-[15px] font-bold text-white">
                  U
                </span>
              </NextLink>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                {/* The brand wordmark ("Verse" in Campus Blue) rather than SideNavHeading, whose heading is plain text */}
                <NextLink
                  href="/"
                  aria-label={`UniVerse BD home, ${profile.university}`}
                  className="rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Wordmark className="text-[20px]" />
                </NextLink>
                <SideNavCollapseButton label="Collapse sidebar">
                  <Menu className="size-4" aria-hidden />
                </SideNavCollapseButton>
              </div>
              <span className="pl-[2.1rem] text-[13px] text-secondary">
                {profile.university}
              </span>
            </>
          )}
        </div>
      }
      footer={
        <VStack gap={1}>
          <SideNavItem
            label={isDark ? "Light mode" : "Dark mode"}
            icon={isDark ? Sun : Moon}
            onClick={toggle}
          />
          <SideNavItem
            label="Settings"
            icon={Settings}
            href="/settings"
            isSelected={selected === "settings"}
          />
          <SideNavItem
            label="Sign out"
            icon={LogOut}
            href="/auth/sign-in"
            onClick={clearProfile}
            className="!text-red-600 dark:!text-red-400 [&_*]:!text-red-600 dark:[&_*]:!text-red-400"
          />
        </VStack>
      }
    >
      {["You", "Campus life", "Help", "Account"].map((section) => (
        <SideNavSection key={section} title={section}>
          {nav
            .filter((n) => n.section === section)
            .map((n) => (
              <SideNavItem
                key={n.id}
                label={n.label}
                icon={n.icon}
                href={n.page ?? `${onDashboard ? "" : "/dashboard"}#${n.id}`}
                isSelected={selected === n.id}
                onClick={n.page ? undefined : () => onSelect?.(n.id)}
                endContent={
                  n.id === "peers" && peers.incoming.length > 0 ? (
                    <Badge
                      label={String(peers.incoming.length)}
                      variant="blue"
                    />
                  ) : undefined
                }
              />
            ))}
        </SideNavSection>
      ))}
    </SideNav>
  );

  return (
    <AppShell sideNav={sideNav} variant="wash">
      <ToastViewport />
      {children}
    </AppShell>
  );
}
