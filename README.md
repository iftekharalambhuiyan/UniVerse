<div align="center">

<img src="./logo.png" alt="UniVerse BD Logo" width="84" />

# UniVerse BD

**One Nation · Every Campus · One Network**

*An all-in-one verified platform for university students in Bangladesh — with campus spaces, notes, housing, commute groups, job board, marketplace, and AI built in.*

<p>
  <img src="https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 16.5" />
  <img src="https://img.shields.io/badge/React-19.3-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19.3" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 17" />
  <img src="https://img.shields.io/badge/MapLibre_GL-6.21-396CB2?style=for-the-badge&logo=maplibre&logoColor=white" alt="MapLibre GL" />
</p>

[Product Tour](#-product-tour) · [Features](#-features) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [Project Structure](#-project-structure) · [System Architecture](./system_architecure.pdf)

</div>

---

## Why UniVerse BD?

University life in Bangladesh is scattered: announcements get lost in Facebook groups, plans live in Messenger threads, buy-and-sell posts invite scams, and the rules students need are buried in long university PDFs. **UniVerse BD** brings it all into **one platform** where every account is a **verified student**, confirmed through their university email. Students sign up from **183+ public, private and international universities** across Bangladesh and share one network for classes, campus life, jobs and answers about their own university.

---

## 📸 Product Tour

The app ships in **light and dark** liquid-glass themes. Screenshots below are the dark theme.

<table>
<tr>
<td width="50%" valign="top">
<h3>Landing page</h3>
<img src="./docs/screenshots/landing.jpg" alt="Landing page" width="100%" />
<sub>Interactive map of every campus, university search, and the verified-student walkthrough.</sub>
</td>
<td width="50%" valign="top">
<h3>Student dashboard</h3>
<img src="./docs/screenshots/dashboard.jpg" alt="Student dashboard" width="100%" />
<sub>Live clock and term, quick stats, spaces, deadlines, ride groups and marketplace in one glance.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Campus feed</h3>
<img src="./docs/screenshots/feed.jpg" alt="Campus feed" width="100%" />
<sub>Posts, reactions, comments and photos from verified students.</sub>
</td>
<td width="50%" valign="top">
<h3>Spaces</h3>
<img src="./docs/screenshots/spaces.jpg" alt="Spaces" width="100%" />
<sub>Official university, department and club spaces next to student-created ones.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>My Notes</h3>
<img src="./docs/screenshots/notes.jpg" alt="My Notes" width="100%" />
<sub>Workspaces, folders, notes and PDFs, shareable with connections.</sub>
</td>
<td width="50%" valign="top">
<h3>My Routine</h3>
<img src="./docs/screenshots/routine.jpg" alt="My Routine" width="100%" />
<sub>Weekly class timetable that shows which friends are in class or free.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Deadlines</h3>
<img src="./docs/screenshots/deadlines.jpg" alt="Deadlines" width="100%" />
<sub>Academic, fee and coursework due dates with filters and completion tracking.</sub>
</td>
<td width="50%" valign="top">
<h3>Dishari AI</h3>
<img src="./docs/screenshots/dishari.jpg" alt="Dishari AI" width="100%" />
<sub>Answers from official handbooks and notices, each with the page it came from.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Accommodation</h3>
<img src="./docs/screenshots/accommodation.jpg" alt="Accommodation" width="100%" />
<sub>Seats, rooms, flats and sublets filtered by campus, rent and who can stay.</sub>
</td>
<td width="50%" valign="top">
<h3>Commute groups</h3>
<img src="./docs/screenshots/commute.jpg" alt="Commute groups" width="100%" />
<sub>Shared rides by route and schedule, with gender-preference groups.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Marketplace</h3>
<img src="./docs/screenshots/marketplace.jpg" alt="Marketplace" width="100%" />
<sub>Buy and sell books, calculators and gear with verified students.</sub>
</td>
<td width="50%" valign="top">
<h3>Lost & Found</h3>
<img src="./docs/screenshots/lost-found.jpg" alt="Lost & Found" width="100%" />
<sub>Campus-scoped lost and found board with claim verification.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Find Peers</h3>
<img src="./docs/screenshots/peers.jpg" alt="Find Peers" width="100%" />
<sub>Discover teammates by skill, university and department.</sub>
</td>
<td width="50%" valign="top">
<h3>Job Board</h3>
<img src="./docs/screenshots/jobs.jpg" alt="Job Board" width="100%" />
<sub>Full-time, part-time and remote roles with direct applications.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Student tools</h3>
<img src="./docs/screenshots/tools.jpg" alt="Student tools" width="100%" />
<sub>Private, in-browser utilities for grades, PDFs, images, video and audio.</sub>
</td>
<td width="50%" valign="top">
<h3>Plans</h3>
<img src="./docs/screenshots/plans.jpg" alt="Plans" width="100%" />
<sub>Student Basic (free forever), Student Pro, Recruiter, and Advertiser tiers.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<h3>Settings</h3>
<img src="./docs/screenshots/settings.jpg" alt="Settings" width="100%" />
<sub>Profile, security, privacy, notifications and appearance.</sub>
</td>
<td width="50%"></td>
</tr>
</table>

---

## 🚀 Features

### 🏛️ Campus, Academics & AI
| Feature | Route | Description |
|---|---|---|
| **Interactive Campus Network** | `/` | Live MapLibre GL map of **183+ Bangladeshi universities**, logo wall, compact 3×4 Features showcase, Plans & Pricing, interactive Dishari demo, and updated FAQ. |
| **Student Dashboard** | `/dashboard` | Unified home with live clock, quick stats, incoming connection requests & notification badges, focus music player (vocal CC tracks + ambient synth), optional pets, and quick links. |
| **Campus Feed** | `/feed` | Posts, reactions, comments, polls, and image sharing across verified campus communities. |
| **Campus Spaces** | `/spaces` | Official university, department, and club spaces alongside student-created groups with notices, events, and shared resources. |
| **Messages & Group Chat** | `/chat` | Real-time DMs and group chats with live unread count badges in the sidebar and instant notification sync. |
| **Notes & Shared Notes** | `/notes`, `/shared-notes` | Personal course notes organizer with folders, PDFs, file uploads, and peer-to-peer note sharing. |
| **Class Routine** | `/routine` | Weekly class schedule builder showing upcoming classes and course timetables. |
| **Deadlines** | `/deadlines` | Academic calendar, tuition windows, and coursework due dates with custom calendar/time pickers, auto days-remaining, and a **Calendar View** toggle. |
| **Dishari AI Companion** | `/dishari` | Plain-language Q&A over official university handbooks and notices. |
| **Student Tools** | `/tools` | 21 private, in-browser utilities: CGPA calculator, target CGPA planner, attendance tracker, marks tracker, exam countdown, Pomodoro timer, Word2PDF, PDF merger & splitter, image resizer/compressor/converter, background remover, presentation recorder, video and audio trimmers, and more. |

### 🏠 Campus Life & Marketplace
| Feature | Route | Description |
|---|---|---|
| **Accommodation** | `/accommodation` | Mess seats, rooms, flats, hostels, and sublets scoped to 1–3 target universities, with mandatory photos and interactive photo carousels. |
| **Commute Groups** | `/commute` | Own-university shared rides with readable color maps, time pickers, gender preference groups, and creator join-request notifications. |
| **Marketplace** | `/marketplace` | Cross-university buy & sell for textbooks, calculators, electronics, and lab gear. |
| **Lost & Found** | `/lost-found` | Campus-scoped lost and found board with description-based claim verification. |

### 🤝 Networking, Careers & Portals
| Feature | Route | Description |
|---|---|---|
| **Find Peers & Connections** | `/peers`, `/connections` | Cross-campus teammate discovery with skill/interest dropdowns, university & department filters, and live request badges. |
| **Job Board** | `/jobs` | Full-time, part-time, and remote roles posted by employers where students can apply directly. |
| **Employer / Recruiter Portal** | `/recruit` | Dedicated dashboard for employers to sign up, post student jobs, and review applicants (via the Employer tab on Sign in / Sign up). |
| **Advertiser Portal** | `/advertise` | Dedicated dashboard for running budget-capped campus promotions (via the Advertiser tab on Sign in / Sign up). |
| **Admin Console** | `/admin` | Analytics, insights (students, marketplace, accommodation, commute, lost & found, tools), ID verifications, content moderation, job posts, spaces, and user management. |

### 🔐 Identity, Plans, Support & Settings
| Feature | Route | Description |
|---|---|---|
| **Verified Auth** | `/auth/sign-up`, `/auth/sign-in` | Unified Student, Employer, and Advertiser tabs with OTP email verification, private front & back student ID upload, alumni year option, and JWT session cookies (`jose`). |
| **Plans & Pricing** | `/plans` | **Student Basic** (free forever), **Student Pro** (extended AI credits, extra storage & perks with mock bKash/Nagad/Rocket checkout), **Recruiter**, and **Advertiser** plans. |
| **Support** | `/support` | Optional campus supporter contribution with toggleable Supporter badge on profile. |
| **Settings** | `/settings` | Tabbed preferences for profile (64-district hometown dropdown, Peer & Recruiter Profile Preview, front/back ID card upload), security, privacy, notifications, and appearance. |

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Framework** | Next.js `16.5.0` (App Router, Turbopack), React `19.3.1`, TypeScript `5` |
| **Design System & UI** | Astryx (`@astryxdesign/core`, `@astryxdesign/theme-neutral`), StyleX `0.19.2`, Tailwind CSS `4.3.5`, Radix UI, Lucide React, Recharts |
| **Motion & Maps** | Motion `15`, GSAP `3.15`, Lenis `1.3`, MapLibre GL `6.21`, OpenFreeMap Liberty tiles |
| **Backend & Database** | Next.js Route Handlers (`app/api/*`), PostgreSQL `17` (`pg`), `jose` (JWT), `sharp` (image processing), `nodemailer` (OTP emails) |
| **Hosting & Realtime** | Railway (Node `22`), lightweight visible-tab realtime polling (`/api/realtime?poll=1`) |

---

## 🤖 AI Use, Outside APIs & Open-Source Tools

In line with the competition rules, this section lists every AI tool, outside API and open-source tool used in this project.

### AI-generated media

| What | Tool | Label |
|---|---|---|
| Portraits of the demo student accounts (`public/people/<username>.jpg`) | Pollinations.ai (FLUX model) | These are AI-generated faces of people who do not exist. They are listed in [`public/people/CREDITS.md`](public/people/CREDITS.md). Real accounts never get one; they upload their own photo. |

No video or audio in the project is AI-generated. All other photos are real photographs (see below).

### AI used to build the project

| What | Tool |
|---|---|
| Writing and reviewing code, tests and documentation | Claude Code (Anthropic) |
| Demo data: sample posts, listings, lost & found items, chats and other seed content | Claude Code (Anthropic) |

### AI used inside the app

| Feature | Service |
|---|---|
| Dishari campus assistant (`app/api/dishari`) | OpenRouter API (open models such as Google Gemma and Z.ai GLM), Google Gemini API |
| Background Remover tool | `@imgly/background-removal` (open-source model that runs in the browser) |

### Outside APIs and services

| Service | Used for |
|---|---|
| Railway | Hosting |
| Supabase (PostgreSQL) | Database |
| Resend / SMTP via Nodemailer | Sign-up and password-reset emails |
| OpenFreeMap | Map tiles |
| OpenStreetMap Nominatim | Turning place names into map locations |
| OSRM (`router.project-osrm.org`) | Route directions on the map |

### Photos

| Source | Licence |
|---|---|
| Pexels (marketplace, lost & found, accommodation, feed photos, some portraits) | Pexels licence |
| Wikimedia Commons (campus photos) | Creative Commons, as listed on each file's Commons page |
| University and news websites (some campus photos and logos) | Used for identification only; rights stay with their owners |

### Open-source libraries

Next.js, React, TypeScript, Astryx design system, StyleX, Tailwind CSS, Radix UI, Lucide icons, Recharts, Motion, GSAP, Lenis, MapLibre GL, BoopFace, `pg`, `jose`, `sharp`, `pdf-lib`, `fflate`, `react-markdown`, `remark-gfm`, `clsx`, `tailwind-merge`, ESLint and `jiti`. Each is used under its own open-source licence (see `package.json`).

---

## ⚡ Quick Start

### Prerequisites

- **Node.js 20+** (LTS recommended)
- **Docker** (optional, for local PostgreSQL 17 database)

### 1. Clone & Install

```bash
git clone https://github.com/iftekharalambhuiyan/UniVerse.git
cd UniVerse
npm install
```

> `postinstall` automatically copies `maplibre-gl` worker assets into `public/maplibre/`.

### 2. Start PostgreSQL (Optional for API persistence)

```bash
docker compose up -d
```

This starts PostgreSQL 17 (`universe` / `universe`) on `127.0.0.1:5436`.

### 3. Run the Development Server

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server with Turbopack |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm test` | Run unit and integration tests |
| `npm run lint` | Run ESLint |

---

## 📁 Project Structure

```text
universe/
├── app/
│   ├── api/                      # Next.js Route Handlers (auth, feed, items, notes, spaces, chats, peers, routine)
│   ├── auth/                     # Sign-in & sign-up flows
│   ├── dashboard/                # Student home dashboard
│   ├── feed/                     # Campus feed
│   ├── spaces/                   # Campus spaces
│   ├── notes/ & shared-notes/    # Personal & shared course notes
│   ├── routine/                  # Weekly class routine
│   ├── deadlines/                # Academic & personal deadlines
│   ├── dishari/                  # Dishari AI Companion
│   ├── accommodation/            # Seats, rooms, flats, hostels & sublets
│   ├── commute/                  # Shared commute groups
│   ├── marketplace/              # Student marketplace
│   ├── lost-found/               # Lost & found board
│   ├── peers/, connections/, chat/ # Teammate discovery & messaging
│   ├── jobs/                     # Employer job board & applications
│   ├── recruit/                  # Employer / recruiter dashboard
│   ├── advertise/                # Advertiser dashboard
│   ├── admin/                    # Governance, analytics & moderation console
│   ├── tools/                    # Student tools (grades, PDFs, images, video, audio)
│   ├── plans/                    # Student Basic, Student Pro, Recruiter & Advertiser tiers
│   ├── support/                  # Campus supporter badge page
│   ├── settings/                 # Tabbed user & privacy settings
│   └── page.tsx                  # Landing page
├── components/
│   ├── auth/                     # Auth forms & department lists
│   ├── dashboard/                # AppFrame, feature pages, dialogs, hooks & stores
│   ├── landing/                  # CampusMap (MapLibre), LogoWall, FeatureGrid, CompanionDemo, FAQ
│   ├── motion/                   # IntroLoader, ScrollFx, MotionRoot, Masked
│   └── showcase/animateui/       # Animate UI & Radix primitives
├── lib/
│   ├── server/                   # PostgreSQL pool, auth, files, feed, items, notes, OTP, spaces, visibility
│   ├── api.ts                    # Typed client API helpers
│   └── auth.ts                   # Auth validation & constants
├── docs/screenshots/             # README product tour images
├── public/                       # University logos, campus photos, people, companies, MapLibre workers
├── src/                          # Astryx campus-blue theme tokens
├── docker-compose.yml            # Local PostgreSQL 17 service
└── system_architecure.pdf        # System architecture (diagrams, data model, scaling)
```

---

## 📐 System Design

For the system overview, request lifecycle, authentication, live updates, the Dishari RAG pipeline, data model, deployment and scaling roadmap, see **[system_architecure.pdf](./system_architecure.pdf)**.
