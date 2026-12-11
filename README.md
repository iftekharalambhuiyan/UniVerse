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

[Product Tour](#-product-tour) · [Features](#-features) · [Tech Stack](#-tech-stack) · [Quick Start](#-quick-start) · [Project Structure](#-project-structure) · [System Design](./UniVerse_BD_System_Design.md)

</div>

---

## ✨ Why UniVerse BD?

Students in Bangladesh coordinate daily campus life across fragmented Facebook groups, Messenger threads, and hard-to-find university PDFs. **UniVerse BD** replaces that chaos with **one verified student identity** and **one unified network** across **49 public, private, and international universities**.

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
<sub>Free forever for students, with Recruiter and University tiers.</sub>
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
| **Interactive Campus Network** | `/` | Live MapLibre GL map of **49 Bangladeshi universities**, logo wall, and verification walkthrough. |
| **Student Dashboard** | `/dashboard` | Unified home with live clock, quick stats, incoming connection requests, and notifications. |
| **Campus Feed** | `/feed` | Posts, reactions, comments, and image sharing across verified campus communities. |
| **Campus Spaces** | `/spaces` | University, department, and batch notices, class updates, events, and shared resources. |
| **Notes & Shared Notes** | `/notes`, `/shared-notes` | Personal course notes organizer with file uploads and peer-to-peer note sharing. |
| **Class Routine** | `/routine` | Weekly class schedule builder and course timetable tracker. |
| **Deadlines** | `/deadlines` | Academic calendar, tuition windows, coursework due dates, and completion tracking. |
| **Dishari AI Companion** | `/dishari` | Plain-language Q&A over official university handbooks and notices with page citations. |
| **Student Tools** | `/tools` | 21 private, in-browser utilities: CGPA calculator, target CGPA planner, attendance tracker, marks tracker, exam countdown, Pomodoro timer, Word2PDF, PDF merger and compressor, image resizer, compressor and converter, background remover, video and audio trimmers, and more. |

### 🏠 Campus Life & Marketplace
| Feature | Route | Description |
|---|---|---|
| **Accommodation** | `/accommodation` | Mess seats, rooms, flats, hostels, and sublets scoped to 1–3 target universities. |
| **Commute Groups** | `/commute` | Own-university shared rides organized by route, schedule, and gender preference. |
| **Marketplace** | `/marketplace` | Cross-university buy & sell for textbooks, calculators, electronics, and lab gear. |
| **Lost & Found** | `/lost-found` | Campus-scoped lost and found board with description-based claim verification. |

### 🤝 Networking, Chat & Careers
| Feature | Route | Description |
|---|---|---|
| **Find Peers** | `/peers` | Cross-campus teammate discovery by university, department, and skills. |
| **Connections & Chat** | `/connections`, `/chat` | Manage connection requests and message verified peers directly. |
| **Job Board** | `/jobs` | Full-time, part-time, and remote roles posted by employers where students can apply directly. |

### 🔐 Identity, Plans & Settings
| Feature | Route | Description |
|---|---|---|
| **Verified Auth** | `/auth/sign-up`, `/auth/sign-in` | University email OTP / ID verification flow with JWT session cookies (`jose`). |
| **Plans** | `/plans` | Core safety & features are free forever; **Student Plus**, **Recruiter**, and **University** tiers. |
| **Settings** | `/settings` | Tabbed preferences for profile, password, privacy visibility, notifications, appearance, and account. |

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Framework** | Next.js `16.5.0` (App Router, Turbopack), React `19.3.1`, TypeScript `5` |
| **Design System & UI** | Astryx (`@astryxdesign/core`, `@astryxdesign/theme-neutral`), StyleX `0.19.2`, Tailwind CSS `4.3.5`, Radix UI, Lucide React |
| **Motion & Maps** | Motion `15`, GSAP `3.15`, Lenis `1.3`, MapLibre GL `6.21` |
| **Backend & Database** | Next.js Route Handlers (`app/api/*`), PostgreSQL `17` (`pg`), `jose` (JWT), `sharp` (image processing) |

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
│   ├── tools/                    # Student tools (grades, PDFs, images, video, audio)
│   ├── plans/                    # Free, Student Plus, Recruiter & University tiers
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
└── UniVerse_BD_System_Design.md  # Detailed system architecture & specification
```

---

## 📐 System Design

For the full product architecture, database schema, RAG pipeline design, university scoping rules, and moderation model, see **[UniVerse_BD_System_Design.md](./UniVerse_BD_System_Design.md)**.
