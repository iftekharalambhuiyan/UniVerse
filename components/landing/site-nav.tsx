"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { MotionConfig, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "@/components/landing/wordmark";
import { ThemeToggle } from "@/components/theme-toggle";
import { hasDemoSession } from "@/components/dashboard/profile-store";
import { isDemo } from "@/lib/auth";

const links = [
  ["Home", "#home"],
  ["Features", "#features"],
  ["How it works", "#how-it-works"],
  ["Dishari AI", "#dishari"],
  ["Why UniVerse", "#why"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
] as const;

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const join = `inline-flex h-10 items-center rounded-full bg-accent-bg px-5 text-sm font-semibold text-on-accent transition-[background-color,scale] duration-150 hover:bg-accent-bg/90 active:scale-[0.97] ${focus}`;

/**
 * Flat at the top of the page; once you scroll it tucks into a floating frosted pill.
 * A highlight slides to the section you are reading. Phones get a menu button and a dropdown panel.
 */
export function SiteNav() {
  const [active, setActive] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const signedIn = useSyncExternalStore(
    (cb) => {
      addEventListener("storage", cb);
      return () => removeEventListener("storage", cb);
    },
    () => (isDemo ? hasDemoSession() : Boolean(localStorage.getItem("universe:me"))),
    () => false,
  );

  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 24);
      let current: string | null = null;
      for (const [, href] of links) {
        const el = document.querySelector(href);
        if (el && el.getBoundingClientRect().top < innerHeight * 0.4)
          current = href;
      }
      setActive(current);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("keydown", onKey);
    };
  }, []);

  const floating = scrolled || open;

  return (
    <MotionConfig reducedMotion="user">
      <header className="sticky top-0 z-30 translate-y-3 px-3 pt-3 sm:px-6">
        <div
          className={`mx-auto transition-[max-width,background-color,box-shadow,border-color,border-radius] duration-500 ease-(--ease-out) ${
            floating
              ? "landing-nav-pill max-w-[1080px] rounded-[1.75rem]"
              : "max-w-[1200px] rounded-[1.75rem] border border-transparent bg-transparent"
          }`}
        >
          <nav
            aria-label="Main"
            className="grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 pl-5 pr-3 sm:pl-6"
          >
            <Link
              href="/"
              className={`w-fit rounded-md ${focus}`}
              onClick={() => setOpen(false)}
            >
              <Wordmark className="text-[21px]" animate />
            </Link>

            <ul className="hidden items-center gap-1 md:flex">
              {links.map(([label, href]) => (
                <li key={href} className="relative">
                  {active === href && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={{
                        type: "tween",
                        duration: 0.32,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0 rounded-full bg-accent-bg"
                    />
                  )}
                  <a
                    href={href}
                    aria-current={active === href ? "location" : undefined}
                    className={`relative block whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${active === href ? "text-on-accent" : "text-secondary hover:text-primary"} ${focus}`}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="col-start-3 flex items-center justify-end gap-1.5">
              <ThemeToggle />
              {signedIn ? (
                <Link href="/dashboard" className={`${join} whitespace-nowrap`}>
                  Dashboard
                </Link>
              ) : (
                <>
                  <a
                    href="/auth/sign-in"
                    className={`hidden shrink-0 whitespace-nowrap rounded-full border border-primary/70 px-4 py-2 text-sm font-medium text-primary transition-colors duration-200 hover:bg-muted sm:block ${focus}`}
                  >
                    Sign in
                  </a>
                  {/* Phones: Sign in is the button out here and Join moves into the menu; from sm up it is the other way round */}
                  <span className="max-sm:hidden">
                    <Link href="/auth/sign-up" className={join}>
                      Join
                    </Link>
                  </span>
                  <span className="sm:hidden">
                    <Link href="/auth/sign-in" className={`${join} whitespace-nowrap`}>
                      Sign in
                    </Link>
                  </span>
                </>
              )}
              <button
                type="button"
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                onClick={() => setOpen((o) => !o)}
                className={`grid size-10 place-items-center rounded-full text-primary transition-colors hover:bg-muted md:hidden ${focus}`}
              >
                {open ? (
                  <X className="size-5" strokeWidth={1.75} aria-hidden />
                ) : (
                  <Menu className="size-5" strokeWidth={1.75} aria-hidden />
                )}
              </button>
            </div>
          </nav>

          {open && (
            <div id="mobile-menu" className="px-3 pb-3 md:hidden">
              <ul className="flex flex-col border-t border-border pt-2">
                {[...links, ["Join", "/auth/sign-up"] as const].map(
                  ([label, href]) => (
                    <li key={href}>
                      <a
                        href={href}
                        onClick={() => setOpen(false)}
                        className={`block rounded-2xl px-4 py-3.5 text-lg font-medium text-primary transition-colors hover:bg-muted ${focus}`}
                      >
                        {label}
                      </a>
                    </li>
                  ),
                )}
              </ul>
            </div>
          )}
        </div>
      </header>
    </MotionConfig>
  );
}
