"use client";

import { forwardRef, useState, type ReactNode } from "react";
import NextLink from "next/link";
import { ArrowLeft, LogOut, Menu, Moon, Sun, type LucideIcon } from "lucide-react";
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
import { LogoMark, Wordmark } from "@/components/landing/wordmark";
import { useColorMode } from "@/components/theme-mode";

const tint = (Icon: LucideIcon, color: string): LucideIcon => {
  const T = forwardRef<SVGSVGElement, React.ComponentProps<LucideIcon>>((props, ref) => (
    <Icon ref={ref} {...props} className={`${props.className ?? ""} ${color}`} />
  ));
  T.displayName = "PortalTintedIcon";
  return T as LucideIcon;
};

const SUN = tint(Sun, "text-amber-500");
const MOON = tint(Moon, "text-indigo-400");
const BACK = tint(ArrowLeft, "text-blue-500");

export type PortalNavItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
};

export function PortalShell({
  portalLabel,
  items,
  selected,
  onSelect,
  isStudentMode,
  onSignOut,
  children,
}: {
  portalLabel: string;
  items: PortalNavItem[];
  selected: string;
  onSelect: (id: string) => void;
  isStudentMode: boolean;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const { isDark, toggle } = useColorMode();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const sideNav = (
    <SideNav
      collapsible={{
        isCollapsed,
        onCollapsedChange: setIsCollapsed,
        hasButton: false,
      }}
      header={
        <div
          className={`flex w-full ${isCollapsed ? "flex-col items-center gap-2 pt-2 pb-1" : "items-center justify-between gap-1.5 px-2 pt-2 pb-1"}`}
        >
          {isCollapsed ? (
            <>
              <SideNavCollapseButton label="Expand sidebar">
                <Menu className="size-4" aria-hidden />
              </SideNavCollapseButton>
              <span className="grid size-8 place-items-center">
                <LogoMark className="size-8" />
              </span>
            </>
          ) : (
            <>
              {isStudentMode ? (
                <NextLink
                  href="/dashboard"
                  prefetch={false}
                  className="rounded-lg focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <Wordmark className="text-[20px]" />
                </NextLink>
              ) : (
                <Wordmark className="text-[20px]" />
              )}
              <SideNavCollapseButton label="Collapse sidebar">
                <Menu className="size-4" aria-hidden />
              </SideNavCollapseButton>
            </>
          )}
        </div>
      }
      footer={
        <div className="pb-6">
          <VStack gap={1}>
            <SideNavItem
              label={isDark ? "Light mode" : "Dark mode"}
              icon={isDark ? SUN : MOON}
              onClick={toggle}
            />
            {isStudentMode && (
              <SideNavItem
                label="Back to student app"
                icon={BACK}
                href="/dashboard"
              />
            )}
            <SideNavItem
              label="Sign out"
              icon={LogOut}
              onClick={onSignOut}
              className="!text-red-600 dark:!text-red-400 [&_*]:!text-red-600 dark:[&_*]:!text-red-400"
            />
          </VStack>
        </div>
      }
    >
      <SideNavSection title={portalLabel}>
        {items.map((item) => (
          <SideNavItem
            key={item.id}
            label={item.label}
            icon={item.icon}
            isSelected={selected === item.id}
            onClick={() => onSelect(item.id)}
            endContent={
              item.badge && item.badge > 0 ? (
                <Badge label={String(item.badge)} variant="blue" />
              ) : undefined
            }
          />
        ))}
      </SideNavSection>
    </SideNav>
  );

  return (
    <AppShell sideNav={sideNav} variant="wash" height="auto" className="universe-glass-shell">
      <ToastViewport />
      <div className="relative z-10 flex w-full flex-1 justify-center">
        <div className="flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </div>
    </AppShell>
  );
}
