# UniVerse BD

**One Verified Network For Every Campus** — a student-only platform for university students across Bangladesh.

## Features

- **Campus Spaces** — Department and batch notices, class updates, and shared notes that stay within your campus.
- **Shared Rides (Commute)** — Find verified students on your route and share rides to campus, with optional same-gender groups.
- **Accommodation** — List or find seats, rooms, and flats near campus with university-level visibility controls.
- **Peer Connections** — Find teammates for hackathons, projects, and competitions by skill across any university.
- **Marketplace** — Buy and sell textbooks, calculators, and lab gear with verified students.
- **Dishari AI** — Document-grounded Q&A for university handbooks, notices, and fee schedules with page citations.
- **Lost & Found** — Campus-wide lost and found reporting for verified students.
- **Interactive Campus Map** — Explore verified Bangladeshi universities on an interactive MapLibre map with campus details and quick sign-up.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, `@astryxdesign/core`, `lucide-react`
- **Motion & Maps:** `motion`, `gsap`, `lenis`, `maplibre-gl`

## Project Structure

```text
.
├── apps/
│   └── web/                      # Next.js web application
│       ├── app/                  # App Router pages & layouts
│       ├── components/           # Landing, motion, and UI components
│       ├── lib/                  # Utilities
│       └── public/               # Static assets, campus photos & university logos
├── UniVerse_BD_System_Design.md  # System design & architecture documentation
├── logo.png                      # Project logo
└── README.md
```

## Getting Started

```bash
cd apps/web
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts (`apps/web`)

- `npm run dev` — Start the development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
