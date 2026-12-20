import type { CSSProperties, ReactNode } from "react";
import {
  CircleHelp,
  FileText,
  School,
  type LucideIcon,
} from "lucide-react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { PillLink } from "@/components/landing/pill-link";
import { SiteNav } from "@/components/landing/site-nav";
import { CampusMap } from "@/components/landing/campus-map";
import { LogoWall } from "@/components/landing/logo-wall";
import { MotionRoot } from "@/components/motion/motion-root";
import { IntroLoader } from "@/components/motion/intro-loader";
import { Masked } from "@/components/motion/masked";
import { ScrollFx } from "@/components/motion/scroll-fx";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { FeaturePill } from "@/components/landing/feature-pill";
import { ScrollDownCta } from "@/components/landing/scroll-down-cta";
import { VerifySteps } from "@/components/landing/verify-steps";
import { WhyTable } from "@/components/landing/why-table";
import { CompanionDemo } from "@/components/landing/companion-demo";
import { DishariBot } from "@/components/dashboard/dishari-bot";
import { Faq } from "@/components/landing/faq";
import { PlansSection } from "@/components/landing/plans-section";

const SIGN_UP = "/auth/sign-up";

// Order in the hero's one entrance (see .reveal in globals.css)
const step = (i: number) => ({ "--i": i }) as CSSProperties;

const dishariTraits: [LucideIcon, string, string][] = [
  [
    FileText,
    "Cites the page",
    "Every answer points to the document and page it came from.",
  ],
  [
    School,
    "Your university only",
    "It reads your university's own handbooks, notices and fee schedules.",
  ],
  [
    CircleHelp,
    "Says when it isn't sure",
    "If the documents don't cover it, Dishari tells you instead of guessing.",
  ],
];

const footerLinks = [
  {
    title: "Study",
    links: [
      ["Spaces", "/spaces"],
      ["Deadlines", "/deadlines"],
      ["Find Peers", "/peers"],
      ["Dishari AI", "/dishari"],
    ],
  },
  {
    title: "Around campus",
    links: [
      ["Commute", "/commute"],
      ["Accommodation", "/accommodation"],
      ["Marketplace", "/marketplace"],
      ["Lost & Found", "/lost-found"],
    ],
  },
  {
    title: "Get started",
    links: [
      ["Job Board", "/jobs"],
      ["Recruiters", "/recruit"],
      ["Advertise", "/advertise"],
      ["Sign in", "/auth/sign-in"],
    ],
  },
] as const;

/** Full-width section; the inner container caps the measure so gutters grow at 1920 */
function Section({
  children,
  className = "",
  band = false,
}: {
  children: ReactNode;
  className?: string;
  band?: boolean;
}) {
  return (
    <section
      data-grow={band || undefined}
      className={
        band
          ? "landing-glass-band mx-3 rounded-[2rem] sm:mx-8 lg:mx-20 xl:mx-32"
          : undefined
      }
    >
      <div
        className={`mx-auto w-full max-w-[1200px] px-6 sm:px-10 lg:px-16 ${className}`}
      >
        {children}
      </div>
    </section>
  );
}

function SectionHead({
  id,
  title,
  intro,
  onInk = false,
  center = false,
  beside,
}: {
  id: string;
  title: string;
  intro?: string;
  onInk?: boolean;
  center?: boolean;
  beside?: ReactNode;
}) {
  return (
    <div
      data-reveal
      className={`flex max-w-[38rem] flex-col gap-5 ${center ? "mx-auto items-center text-center" : ""}`}
    >
      <div className={`flex items-center gap-3 ${center ? "justify-center" : ""}`}>
        <Heading
          level={2}
          type="display-3"
          id={id}
          className={onInk ? "text-ink-accent" : "text-accent"}
        >
          <Masked text={title} />
        </Heading>
        {beside}
      </div>
      {intro && (
        <Text
          type="large"
          color="secondary"
          textWrap="pretty"
          className={onInk ? "text-on-ink-muted" : undefined}
        >
          {intro}
        </Text>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <div className="landing-glass-shell min-h-dvh">
      <IntroLoader />
      <MotionRoot />
      <ScrollFx />
      <SiteNav />
      <main>
        {/* Hero: no frame, the orbit is the picture */}
        <section id="home" className="overflow-hidden">
          <div className="mx-auto grid min-h-[calc(100svh-4.5rem)] w-full max-w-[1200px] items-center gap-12 px-6 pb-10 sm:px-6 sm:pb-16 pt-14 sm:pt-10 lg:grid-cols-2 lg:gap-12 lg:px-16 lg:py-12">
            <div className="flex flex-col gap-10">
              <div className="flex flex-col gap-10 sm:gap-7 max-sm:items-center max-sm:text-center">
                <Heading
                  className="hero-title text-[clamp(2.5rem,4.1vw,4.5rem)] leading-[1.14] sm:leading-[1.04]"
                  level={1}
                  type="display-1"
                >
                  <Masked
                    text="One Verified Network For Every Campus"
                    accent={["Every", "Campus"]}
                    delay={250}
                    stagger={90}
                  />
                </Heading>
                <p
                  className="reveal flex max-w-[46ch] flex-col items-start gap-3 max-sm:items-center text-pretty text-base leading-[1.6] font-normal text-secondary sm:text-[17px]"
                  style={step(9)}
                >
                  <FeaturePill />
                </p>
              </div>
              <div className="reveal max-sm:hidden" style={step(10)}>
                <ScrollDownCta />
              </div>
            </div>
            <div
              className="mx-auto w-full max-w-[34rem] lg:max-w-[40rem]"
            >
              <CampusMap />
            </div>
          </div>
        </section>

        {/* Every campus: static logo wall */}
        <section className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 px-6 pb-14 sm:pb-24 sm:px-10 lg:px-16">
          <p className="text-sm font-medium text-secondary">
            For students at every university in Bangladesh
          </p>
          <LogoWall />
        </section>

        {/* Features: navy band, two drifting rows */}
        <section
          data-grow
          className="features-glass mx-3 overflow-hidden rounded-[2rem] border border-[var(--lg-border)] [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)] py-16 sm:mx-8 lg:mx-20 xl:mx-32 sm:py-28 lg:py-36"
        >
          <FeatureGrid
            heading={
              <SectionHead
                onInk
                center
                id="features"
                title="Features"
                intro="Study, commute, connect, and get things done—every campus essential in one verified place."
              />
            }
          />
        </section>

        {/* Verification: steps */}
        <Section className="flex flex-col gap-10 py-16 sm:gap-16 sm:py-28 lg:py-40">
          <SectionHead
            id="how-it-works"
            title="Only real students get in"
            intro="Campus Facebook groups can't tell who's a student. We check before anyone posts, and it takes about a minute."
          />
          <VerifySteps />
        </Section>

        {/* Dishari AI: tinted panel, intro and traits beside a chat window */}
        <Section
          band
          className="grid items-center gap-10 py-14 sm:gap-14 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20 lg:py-28"
        >
          <div className="flex flex-col gap-10">
            <SectionHead
              id="dishari"
              title="Dishari AI"
              beside={<DishariBot size={58} />}
              intro="Your university's rulebook, answered in plain words. Dishari, Bangla for the one who shows the way, reads the official documents and shows you the page."
            />
            <ul data-reveal="rise" className="flex flex-col">
              {dishariTraits.map(([Icon, title, body], i) => (
                <li
                  key={title}
                  style={{ "--i": i } as CSSProperties}
                  className="flex gap-4 border-t border-border py-5 last:border-b"
                >
                  <Icon
                    className="mt-0.5 size-5 shrink-0 text-accent"
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  <span className="flex flex-col gap-1">
                    <span className="font-semibold text-primary">{title}</span>
                    <span className="text-pretty text-secondary">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <CompanionDemo />
        </Section>

        {/* Why UniVerse: open section resting directly on the page background */}
        <section className="mt-28 lg:mt-40">
          <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-10 px-6 py-8 sm:px-10 lg:px-16">
            {/* Title by hand: Masked takes plain text, and "Verse" needs its own colour */}
            <div data-reveal className="flex justify-center">
              <Heading
                level={2}
                type="display-2"
                id="why"
                className="text-center text-on-ink"
              >
                <Masked text="Why" />{" "}
                <span className="line">
                  <span style={{ "--l": 0, "--d": "70ms" } as CSSProperties}>
                    Uni<span className="text-ink-accent">Verse</span>?
                  </span>
                </span>
              </Heading>
            </div>
            {/* The comparison as a table: muted "without" column, tinted "with" column */}
            <WhyTable />
          </div>
        </section>

        {/* Plans & Pricing: outer liquid-glass band with generous spacing */}
        <section
          data-grow
          className="mx-3 my-28 overflow-hidden rounded-[2rem] border border-[var(--lg-border)] [background:var(--lg-surface)] [backdrop-filter:var(--lg-blur)] [box-shadow:var(--lg-specular),var(--lg-shadow)] sm:mx-8 lg:mx-20 lg:my-40 xl:mx-32"
        >
          <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-12 px-6 py-16 sm:px-10 lg:px-12 lg:py-24">
            <SectionHead
              center
              id="pricing"
              title="Plans & Pricing"
              intro="Start free with Student Basic, unlock more AI & storage with Student Pro, or reach campuses as a Recruiter or Advertiser."
            />
            <PlansSection />
          </div>
        </section>

        {/* FAQ: index */}
        <Section className="grid gap-10 pb-32 pt-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20 lg:pb-44">
          <SectionHead
            id="faq"
            title="Questions"
            intro="What students ask before they sign up."
          />
          <Faq />
        </Section>
      </main>

      {/* Footer: one panel. Brand and the join action, three link columns, the oversized sign-off, then the fine print */}
      <footer
        data-grow
        className="mx-3 mb-3 mt-3 overflow-hidden footer-black-glass rounded-[2rem] sm:mx-8 lg:mx-20 xl:mx-32"
      >
        <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-14 px-6 pt-16 sm:px-10 lg:px-16 lg:pt-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
            <div className="flex flex-col items-start gap-6">
              <p className="max-w-[34ch] text-pretty leading-relaxed text-secondary">
                Real students, real campuses. Sign up with your university
                email and everything on UniVerse opens up, free.
              </p>
              <PillLink href={SIGN_UP}>Create your account</PillLink>
            </div>
            <nav
              aria-label="Footer"
              className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3"
            >
              {footerLinks.map((col) => (
                <div key={col.title} className="flex flex-col gap-4">
                  <p className="text-sm font-medium text-secondary">
                    {col.title}
                  </p>
                  <ul className="flex flex-col gap-3">
                    {col.links.map(([label, href]) => (
                      <li key={label}>
                        <a
                          href={href}
                          className="text-[15px] font-medium text-primary transition-colors duration-200 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-border pt-6 text-sm text-secondary sm:flex-row">
            <p>© 2026 UniVerse BD</p>
            <p>
              Map data ©{" "}
              <a
                href="https://www.openstreetmap.org/copyright"
                className="underline-offset-4 hover:text-primary hover:underline"
              >
                OpenStreetMap
              </a>{" "}
              contributors
            </p>
          </div>
        </div>

        {/* Sign-off: the name, oversized and cut off by the panel's bottom edge; letters fill in as you reach the end. Decoration only */}
        <p
          aria-hidden
          data-scrub
          className="-mb-[0.1em] mt-10 select-none text-center text-[clamp(4.5rem,18vw,16rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-primary"
        >
          {Array.from("UniVerse").map((ch, i) => (
            <span
              key={i}
              className={`scrub-word ${i >= 3 ? "text-accent-bg" : ""}`}
            >
              {ch}
            </span>
          ))}
        </p>
      </footer>
    </div>
  );
}
