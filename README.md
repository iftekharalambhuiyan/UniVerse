# UniVerse BD

> **One Nation · Every Campus · One Network**
> An all-in-one platform for verified university students in Bangladesh, with AI built in.

UniVerse BD brings together verified campus identity, cross-campus teammate discovery, an AI campus companion, student marketplace, housing/roommate search, commute groups, and lost & found into a single student-only network.

---

## Key Features

- **Interactive Campus Network Landing (`/`)** — Live MapLibre GL Bangladesh campus map, university logo wall, interactive Dishari companion preview, verification walkthrough, and feature showcase.
- **Student Auth & Verification (`/auth/sign-up`, `/auth/sign-in`)** — University-aware sign-up flow with department selection and verified student identity model.
- **Dashboard (`/dashboard`)** — Unified campus hub with quick access across modules.
- **Dishari AI Companion (`/dishari`)** — Plain-language Q&A over official university documents with page-level citations.
- **Peers & Orbit (`/peers`)** — Cross-campus student discovery by university, skills, and interests with privacy-aware profiles.
- **Marketplace (`/marketplace`)** — Cross-university buy & sell for books, calculators, and student gear.
- **Accommodation (`/accommodation`)** — Mess seats, flat shares, and roommate listings scoped to 1–3 target universities.
- **Commute Groups (`/commute`)** — Own-university shared ride groups organized by route and schedule.
- **Lost & Found (`/lost-found`)** — Campus-scoped lost and found posts with claim verification.
- **Plans & Settings (`/plans`, `/settings`)** — Student/university plans, profile preferences, and theme mode (`light` / `dark`).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16.5](https://nextjs.org) (App Router), React 19.3, TypeScript 5 |
| Design System | [Astryx](https://astryx.dev) (`@astryxdesign/core`, `@astryxdesign/theme-neutral`) + StyleX (`@stylexjs/stylex`) |
| Styling & UI | Tailwind CSS 4.3, Radix UI, Lucide React |
| Motion & Scroll | Motion 15, GSAP, Lenis |
| Maps | MapLibre GL 6.21 |

---

## Getting Started

### Prerequisites

- Node.js 20+ (LTS recommended)
- npm (or pnpm / yarn / bun)

### Installation & Local Development

```bash
# 1. Install dependencies (also copies MapLibre worker assets via postinstall)
npm install

# 2. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run postinstall` | Copy `maplibre-gl` worker files into `public/maplibre/` |

---

## Project Structure

```text
universe/
├── app/                          # Next.js App Router pages & global styles
│   ├── page.tsx                  # Landing page
│   ├── auth/                     # Sign-in & sign-up routes
│   ├── dashboard/                # Main dashboard
│   ├── dishari/                  # Dishari AI Companion
│   ├── peers/                    # Cross-campus peers / Orbit
│   ├── marketplace/              # Student marketplace
│   ├── accommodation/            # Rooms & roommates
│   ├── commute/                  # Campus commute groups
│   ├── lost-found/               # Lost & found
│   ├── plans/                    # Plans & tiers
│   └── settings/                 # User & appearance settings
├── components/
│   ├── auth/                     # Auth forms & department data
│   ├── dashboard/                # App frame, feature views, local & demo stores
│   ├── landing/                  # MapLibre campus map, logo wall, FAQ, feature grid
│   ├── motion/                   # Intro loader, scroll effects, motion wrappers
│   ├── showcase/                 # Animate UI primitives & components
│   └── theme-mode.tsx            # Theme provider
├── lib/                          # Auth helpers & utilities
├── public/                       # Campus photos, university logos, MapLibre workers, GeoJSON
├── src/                          # Astryx campus-blue theme configuration
└── UniVerse_BD_System_Design.md  # Full system design & architecture specification
```

---

## Architecture & System Design

See [UniVerse_BD_System_Design.md](./UniVerse_BD_System_Design.md) for the complete architecture, database schema, API specification, RAG pipeline design, moderation model, and roadmap.
