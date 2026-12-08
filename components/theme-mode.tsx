"use client";

// Light/dark for the whole site. The choice (System, Light or Dark) is the "theme" preference from Settings;
// the toggle flips between light and dark from whatever is showing now.
import { useLayoutEffect, useSyncExternalStore, type ComponentProps, type ReactNode } from "react";
import NextLink from "next/link";
import { LinkProvider } from "@astryxdesign/core/Link";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "@/src/astryx-themes";
import { useSettings } from "@/components/dashboard/settings-store";

const DARK = "(prefers-color-scheme: dark)";
const subscribeDevice = (onChange: () => void) => {
  const mq = matchMedia(DARK);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

function AppLink({
  to,
  prefetch = false,
  ...rest
}: ComponentProps<typeof NextLink> & { to?: string }) {
  void to;
  return <NextLink prefetch={prefetch} {...rest} />;
}

/** Root Theme in the mode the student chose */
export function ThemeRoot({ children }: { children: ReactNode }) {
  const [{ theme }] = useSettings();
  // While hydrating, the saved choice isn't readable yet (the store reports System), and Theme then clears the
  // light/dark mark the inline script put on <html>, which flashes the device's dark mode. Put it back before paint.
  // This effect runs after Theme's own (children first), so it has the last word.
  useLayoutEffect(() => {
    if (theme !== "system") return;
    try {
      const t = JSON.parse(localStorage.getItem("universe:settings") || "{}").theme;
      if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    } catch {}
  }, [theme]);
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={theme}>
      <LinkProvider component={AppLink}>{children}</LinkProvider>
    </Theme>
  );
}

/** Whether the page shows dark now, and a function to switch to the other mode */
export function useColorMode() {
  const [{ theme }, update] = useSettings();
  // The server can't know the device setting; it renders dark, the site's usual look
  const deviceDark = useSyncExternalStore(
    subscribeDevice,
    () => matchMedia(DARK).matches,
    () => true,
  );
  const isDark = theme === "system" ? deviceDark : theme === "dark";
  return {
    isDark,
    toggle: () => update({ theme: isDark ? "light" : "dark" }),
  };
}
