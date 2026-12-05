# UniVerse BD: System Design and Build Spec

> **One Nation · Every Campus · One Network**
> An all-in-one platform for verified university students in Bangladesh, with AI built in.
> AetherMind 2026 · Round 1 judging: 9 December 2026 · Author: Tarek Alam Bhuiyan

---

## Table of Contents

1. [Product Summary](#1-product-summary)
2. [Scope: MVP vs Later](#2-scope-mvp-vs-later)
3. [Users, Roles and Trust Levels](#3-users-roles-and-trust-levels)
4. [High Level Architecture](#4-high-level-architecture)
5. [Tech Stack](#5-tech-stack)
6. [UI System: Astryx + Component Libraries](#6-ui-system-astryx--component-libraries)
7. [Database Schema](#7-database-schema)
8. [API Design](#8-api-design)
9. [Feature Flows](#9-feature-flows)
10. [AI Campus Companion (RAG Pipeline)](#10-ai-campus-companion-rag-pipeline)
11. [AI Trust Features (Flags, Lost and Found)](#11-ai-trust-features)
12. [Security, Privacy and Moderation](#12-security-privacy-and-moderation)
13. [Repository Structure](#13-repository-structure)
14. [Environment Variables](#14-environment-variables)
15. [Deployment and DevOps](#15-deployment-and-devops)
16. [10 Day Build Plan](#16-10-day-build-plan)
17. [Testing and Demo Checklist](#17-testing-and-demo-checklist)
18. [Metrics and SDG Indicators](#18-metrics-and-sdg-indicators)
19. [Risks and Open Questions](#19-risks-and-open-questions)

---

## 1. Product Summary

Students in Bangladesh run campus life through unverified Facebook groups, Messenger chats and university PDFs that are hard to find. The root problem is the same each time: **nothing knows who is a real student, and official answers are unstructured.**

UniVerse BD gives every student **one verified account** and **one app** with these features:

| Feature | What it does | Who can see it | AI role |
|---|---|---|---|
| **Verified Student Identity** | University email OTP, ID card fallback, visible trust levels | Everyone | Flags spam and scam patterns |
| **Campus Spaces** | University, department and batch spaces with posts and resources | Members of that space | None |
| **Profiles and Connections** | Every student has a profile. Each detail is Public, Connections only, or Only me. Students send Connect requests; accepting reveals Connections-only details and opens chat | Public part: all verified students. Connections-only part: accepted connections | None |
| **Orbit** ("Find teammates across campuses") | Cross-campus people search by skill; connect from the person's profile | All verified students, every university | None (plain filters and text search) |
| **AI Campus Companion** | Plain-language Q&A over official university documents with page citations | All verified students | RAG with citations, declines when unsure |
| **Marketplace** | Buy and sell used books, calculators and gear | **All verified students, every university** | Suspicious and duplicate listing flags |
| **Rooms and Roommates** | Mess seats, flat shares, sublets, roommate wanted | **Students of the universities the lister picked** (1 to 3) | Suspicious and duplicate listing flags |
| **Commute Groups** | Shared rides home by route and time | **Own university only** | None |
| **Lost and Found** | Lost and found posts with a claim question | **Own university only** | Lost and found matching |

**University scoping rules:**

- **Rooms and Roommates:** when listing a place, the lister must say **which university it is for**, picking 1 to 3 universities (their own is pre-selected). Students of those universities see the listing; nobody else does. A flat in Palashi can be listed for DU and BUET (the two campuses are next to each other), so nearby campuses are handled by the lister's choice, not by distance.
- **Commute Groups and Lost and Found:** tied to the poster's own verified university. A student only sees, searches, opens or requests items from their own university.
- **Marketplace:** open across all universities.

**MVP safety rules (non-negotiable)**

- Only verified students can post.
- Contact opens only after the lister or receiver accepts.
- Campus-scoped features never show an item to a student outside its universities, even by direct link.
- No money moves through the app.
- Every moderator action is logged.
- Only the Companion calls the LLM, so everything else keeps working if the AI provider is down.

---

## 2. Scope: MVP vs Later

| Area | Hackathon MVP (10 days) | Pilot | Expansion / Ecosystem |
|---|---|---|---|
| Identity | Email OTP, ID upload + manual review, trust levels | Campus ambassador verification | Institution console, SSO with universities |
| Spaces | University, department, batch spaces; posts, comments, reactions; resource tags | Events | Bangla interface |
| Profiles and Connections | Full profile, per-field visibility, Connect / accept / decline / remove, "View as" preview | Endorse skills, mutual connections | Student portfolios, verified achievements |
| Orbit | Opt-in people search (university, skill, interest), requests, chat after accept | Opportunities board | Student portfolios |
| Companion | The 5 demo universities indexed (at least 2 if some PDFs are missing), cite + decline | More universities | University plans (notices, insights) |
| Marketplace | Cross-university listings, photos, reserve, mark sold, auto-close at 30 days | Seller ratings, meet-up spots | In-app payments, recruitment listings |
| Rooms and Roommates | Lister picks 1 to 3 target universities, filters (area, rent, move-in), private address after accept | Moderators can correct wrong university tags | Verified landlord listings |
| Commute Groups | Own-university groups, join requests, same-gender option, start/complete trip | Live location sharing | Campus shuttle partners |
| Lost and Found | Own-university posts, claim question, AI match suggestions | Campus lost-and-found desk partnership | |
| Moderation | Report, block, mod queue, audit log, AI flags | Ambassador moderators | Support directory |

**Phase gates:** Demo runs end to end → 60% activation, 20% cross-campus → first paying partner renews.

### 2.1 Demo universities (hackathon build only)

The demo is seeded with **exactly 5 universities**. Adding more later is a data task (insert a row, add domains, run ingestion), so nothing in the code is tied to these five.

| Short name | University | Type | City | Slug | Student email domain | Companion |
|---|---|---|---|---|---|---|
| **DU** | University of Dhaka | Public | Dhaka | `du` | To confirm | Indexed |
| **BUET** | Bangladesh University of Engineering and Technology | Public | Dhaka | `buet` | To confirm | Indexed |
| **BRACU** | BRAC University | Private | Dhaka | `bracu` | `g.bracu.ac.bd` | Indexed |
| **SUST** | Shahjalal University of Science and Technology | Public | Sylhet | `sust` | To confirm | Indexed |
| **NSU** | North South University | Private | Dhaka (Bashundhara) | `nsu` | `northsouth.edu` (confirm) | Indexed |

Notes:

- **Email domains:** confirm each student email domain with a real student from that university before Day 2, and add every domain they use (some universities use separate domains for students and staff). Any university or department without student email uses the ID card path.
- **Why these five work well for the demo:**
  - DU and BUET are next to each other, which shows a room tagged for two universities.
  - Two private (BRACU, NSU) and three public (DU, BUET, SUST) universities show the platform is not only for one kind of university.
  - BRACU and NSU students often share housing areas in Badda and Bashundhara, which gives a second multi-university room example.
  - SUST is in Sylhet, which shows that Rooms, Commute and Lost and Found stay local while the Marketplace and Orbit connect students across cities.
- The university picker on sign-up, the Companion and the Rooms "Which university is this place for?" field only list these five during the demo.
- This replaces the earlier plan of starting with 3 Dhaka private universities. Revisit the launch plan (Section 03 of the concept) after the hackathon.

---

## 3. Users, Roles and Trust Levels

### Roles

| Role | Permissions |
|---|---|
| `student` | Read all public spaces. Post, list, request, ask Companion **only if verified** |
| `moderator` | Review reports and the ID queue, hide/remove content, warn/suspend users, pin announcements |
| `admin` | Manage universities, domains, document ingestion, roles |

### Trust levels (shown on every profile)

| Level | How it is reached | Badge |
|---|---|---|
| `unverified` | Account created, not yet verified | Slate |
| `pending` | ID card uploaded, waiting for review | Amber |
| `verified` | Email OTP to an approved university domain, or ID approved | Blue check |

```mermaid
stateDiagram-v2
    [*] --> unverified: sign up
    unverified --> verified: OTP on university domain
    unverified --> pending: upload ID card
    pending --> verified: moderator approves
    pending --> unverified: moderator rejects
    verified --> suspended: moderator action
    suspended --> verified: appeal accepted
```

### Profiles and visibility

Every student has a profile. Each detail has one of three visibility levels, set by the student:

| Level | Who sees it | Icon in the editor |
|---|---|---|
| **Public** | Any verified student on UniVerse BD, at any university | Globe |
| **Connections** | Only students the person has accepted a Connect request from (or sent one that was accepted) | People |
| **Only me** | Nobody else. Kept for the student's own use or for safety features | Lock |

Unverified and signed-out visitors cannot open profiles at all.

| Profile field | Default | Can the student change it? | Notes |
|---|---|---|---|
| Full name, avatar, trust badge, university | Public | No (always public) | Needed so students know who they are dealing with |
| Handle (`@rafi_bracu`) | Public | No | Profile URL |
| Headline ("CSE '24 · Flutter dev · looking for a hackathon team") | Public | Yes | One line under the name |
| Cover image | Public | Yes | |
| Department, batch | Public | Yes | |
| Bio | Public | Yes | Up to 500 characters |
| Skills | Public | Yes | Used by Orbit search when Public |
| Interests, looking for (hackathon, research, study group, startup) | Public | Yes | |
| Links (GitHub, LinkedIn, portfolio, Behance) | Public | Yes, per link | |
| Projects and achievements | Public | Yes, per item | Title, role, year, link |
| Languages | Public | Yes | Bangla, English, etc. |
| Hometown (district) | Connections | Yes | |
| Current area / residence hall | Connections | Yes | Never Public by default for safety |
| Phone, WhatsApp | Connections | Yes (Connections or Only me) | Can never be Public |
| Personal email | Connections | Yes (Connections or Only me) | University email is never shown to anyone |
| Facebook / Instagram | Connections | Yes | |
| Gender | Only me | No | Used only for same-gender commute groups and room preference filters. Never shown |
| Student ID number (ID path) | Only me | No | Moderators see it during ID review only |

Rules:

- Visibility is enforced on the server. The API builds each profile response for the viewer and leaves out every field they may not see, so hidden data never reaches the browser.
- Hidden Connections-only fields show as a locked row ("Phone · Connect to see") so students know there is more after connecting, without revealing the value.
- A **"View as"** switch in the editor shows the profile as a stranger, as a connection, and as the owner.
- **Discoverable in Orbit** is a separate toggle. Turning it off hides the person from Orbit search, but their profile can still be opened from their posts, items or a shared link by verified students.
- **Who can send me Connect requests:** everyone (default), only my university, or nobody.
- Blocking someone removes any connection, hides both profiles from each other, and stops requests both ways.

---

## 4. High Level Architecture

One web app, one API, one database. Buildable on free tiers.

```mermaid
flowchart LR
    subgraph Client
        WEB[Next.js Web App<br/>Astryx + Tailwind<br/>Vercel]
    end

    subgraph API[FastAPI Server]
        AUTH[Auth and Verify<br/>Email OTP, ID queue]
        SPACES[Campus Spaces<br/>Posts, Comments]
        PROFILE[Profiles and Connections<br/>field visibility, connect]
        ORBIT[Orbit<br/>People search]
        MARKET[Marketplace<br/>all universities]
        ROOMS[Rooms and Roommates<br/>universities picked by lister]
        COMMUTE[Commute Groups<br/>own university]
        LF[Lost and Found<br/>own university]
        SHARED[Shared: photos,<br/>contact requests, scope check]
        MOD[Moderation<br/>Reports, Audit log]
        COMP[Campus Companion<br/>Retrieve, Cite, Decline]
        FLAGS[AI Flags<br/>rules + embeddings]
    end

    subgraph Data[Supabase]
        PG[(PostgreSQL)]
        VEC[(pgvector<br/>doc chunks, listing embeddings)]
        STORE[(Storage<br/>ID scans, photos, PDFs)]
        RT[Realtime<br/>chat, notifications]
    end

    subgraph AI
        GROQ[Groq LLM API]
        EMB[Embedding model<br/>bge-small / multilingual-e5]
    end

    subgraph Ingestion
        SRC[Official PDFs and<br/>university web pages]
        JOB[Ingestion job<br/>parse, chunk, embed, date-stamp]
    end

    WEB -->|REST + JWT| API
    WEB <-->|subscribe| RT
    AUTH --> PG
    SPACES --> PG
    ORBIT --> PG
    PROFILE --> PG
    PROFILE --> STORE
    MARKET --> SHARED
    ROOMS --> SHARED
    COMMUTE --> SHARED
    LF --> SHARED
    SHARED --> PG
    SHARED --> STORE
    MOD --> PG
    AUTH --> STORE
    COMP --> VEC
    COMP --> GROQ
    COMP --> EMB
    FLAGS --> VEC
    FLAGS --> EMB
    SRC --> JOB --> EMB
    JOB --> VEC
    JOB --> STORE
    MAIL[Email provider<br/>Resend / Brevo] 
    AUTH --> MAIL
```

### Design principles

1. **Modular monolith.** One FastAPI app split into routers/services per domain. Easy to build in 10 days, easy to split later.
2. **AI isolation.** Only `companion` calls the LLM. `flags` and lost and found matching use local embeddings + rules, so posting and listings never block on an external LLM.
3. **Separate features, shared building blocks.** Marketplace, Rooms and Roommates, Commute Groups and Lost and Found each have their own table, router, pages and fields. They share three small pieces: `item_photos`, `contact_requests` and one `scope` helper that applies the university rule.
4. **Scope is checked by the server.** For Commute and Lost and Found, `university_id` is copied from the poster's verified university and never taken from the request body. For Rooms, the lister's chosen universities are validated (1 to 3, must exist and be active) and stored in `room_listing_universities`. Every read goes through `scope.visible(viewer, query)`, which only returns items tagged with the viewer's university.
5. **Adding a university is a data task.** New university = insert row, add email domains, run ingestion. No code changes.
6. **Postgres for everything** in the MVP: relational data, vectors (pgvector), full text search (tsvector), and lightweight job queue (a `jobs` table polled by a worker).

---

## 5. Tech Stack

All versions below are the **latest stable releases as of 5 December 2026**. Section 5.1 lists the exact version lines and the few places where "latest" had to give way to "works on the free tier".

| Layer | Choice | Why |
|---|---|---|
| Runtime (web) | **Node.js 26 LTS** | Current Active LTS line |
| Frontend framework | **Next.js 16.4 (App Router, Turbopack) + React 19.3 + TypeScript 6.0** | Astryx requires React 19+. Cache Components, View Transitions for animated page changes |
| Design system | **Astryx (Meta, StyleX-based, beta)** | 190+ accessible, themeable components, dark mode, templates, CLI/MCP scaffolding |
| Utility styling | **Tailwind CSS 4.3** | Needed by most of the showcase libraries (Magic UI, Animate UI, Cult UI, etc.) |
| Motion | **Motion** (latest) + React 19.3 `<ViewTransition>` | Motion for component animations, ViewTransition for route changes |
| Data fetching | **TanStack Query v5** (5.108.x) | Caching, optimistic updates for reactions/requests |
| Forms + validation | **React Hook Form + Zod 4** | Shared schemas mirror Pydantic models |
| Client state | **Zustand** (small) | Auth session, selected university, UI toggles |
| Backend | **FastAPI 0.163 on Python 3.15 + Pydantic v2** | You already have the RAG pipeline in Python |
| ORM / migrations | **SQLAlchemy 2.1 (async) + Alembic** | Typed models, versioned migrations. 2.1 needs Python 3.11+ |
| Database | **PostgreSQL 17 on Supabase + pgvector** (see 5.1 for why not 19) | Relational + vector + FTS in one place, free tier |
| File storage | **Supabase Storage** | Private bucket for ID scans, public bucket for listing photos |
| Realtime | **Supabase Realtime** (or FastAPI WebSockets) | Chat and notifications |
| Auth | **Custom email OTP in FastAPI + JWT** (access 15 min, refresh 7 days, httpOnly cookies) | Full control over university domain rules |
| Email | **Resend** or **Brevo** free tier | OTP delivery |
| LLM | **Groq** (`openai/gpt-oss-120b` for answers, `openai/gpt-oss-20b` for query rewrite) | Fast, free tier. The Llama 3.x models used in older guides are shut down |
| Embeddings | **`intfloat/multilingual-e5-small`** (384d, handles Bangla) or **`BAAI/bge-small-en-v1.5`** (384d) via `fastembed` or `sentence-transformers` | Free, runs on CPU |
| Reranker (optional) | `BAAI/bge-reranker-base` | Better citation precision |
| PDF parsing | **PyMuPDF** (page-aware) + **trafilatura** for web pages | Keeps page numbers for citations |
| Background jobs | `jobs` table + worker process (or **APScheduler**) | Ingestion, auto-expire items, AI flags, lost and found matching |
| Rate limiting | **slowapi** | OTP and Companion abuse protection |
| Hosting | **Vercel** (web), **Render / Railway / Fly.io** (API + worker), **Supabase** (DB) | Free tiers |
| Monitoring | **Sentry** (both apps), Supabase logs | Free tier |
| CI | **GitHub Actions** | Lint, type check, test, deploy |

### 5.1 Version matrix (checked 5 December 2026)

| Package | Version line | Notes |
|---|---|---|
| Node.js | **26.x LTS** | Active LTS since October 2026 |
| Next.js | **16.4.x** | Install the newest 16.4 patch, since security releases land monthly. Cache Components are the recommended default from 16.4 |
| React / React DOM | **19.3.x** | `<ViewTransition>` and Fragment Refs are stable |
| TypeScript | **6.0.x** | Chosen over 7.0 on purpose: 7.0 (native Go compiler) ships without a compiler API, and tools that import the compiler (such as `typescript-eslint`) may not work with it yet. Move to 7.x once 7.1 restores the API. Pin with `"typescript": "~6.0"` so `@latest` does not pull 7 |
| Tailwind CSS | **4.3.x** | CSS-first config (`@theme`), no `tailwind.config.js` needed |
| Zod | **4.x** | |
| TanStack Query | **5.108.x** | |
| Astryx | latest beta | Pin the exact version after install, since beta APIs can change |
| Motion, React Hook Form, Zustand | latest | Pin after install |
| Python | **3.15.0** | Fallback **3.14.9** if a wheel (torch, onnxruntime, PyMuPDF) is not yet published for 3.15 |
| FastAPI | **0.163.x** | Pin to a minor range, for example `fastapi[standard]>=0.163,<0.164` |
| SQLAlchemy | **2.1.x** | Now the default `pip install` version |
| Pydantic, Alembic, asyncpg, uvicorn | latest | Pin after install with `uv lock` |
| PostgreSQL | **17.x on Supabase** | See below |
| pgvector | **0.8.7** locally | Supabase manages its own pgvector version. 0.8.2 and 0.8.7 both fixed security bugs, so never go below 0.8.7 when self-hosting |
| Groq models | `openai/gpt-oss-120b`, `openai/gpt-oss-20b` | Run `GET https://api.groq.com/openai/v1/models` before building, since Groq retires models often |

**Why the database is not on PostgreSQL 19**

PostgreSQL 19 is the newest stable release (19 November 2026), but Supabase's hosted platform does not offer it yet; its newest version for projects is Postgres 17. That leaves two options:

| Option | Pros | Cons |
|---|---|---|
| **Supabase, Postgres 17 (recommended)** | Free tier, Storage + Realtime + pgvector built in, no ops work in a 10-day build | Not the newest Postgres major |
| Self-host Postgres 19 + pgvector (Docker on Fly.io / Railway) | Newest Postgres, native `uuidv7()` | You lose Supabase Storage/Realtime, must run backups yourself, and pgvector support for 19 needs checking before you commit |

The schema in Section 7 uses only features that work on 17, so moving to 18 or 19 later is a normal upgrade with no schema changes. Your local Docker database uses the same major version as production (`pgvector/pgvector:pg17`), so local and production behave the same.

**Next.js 16 changes that affect this project**

- `middleware.ts` is now `proxy.ts`. Put the auth redirect (signed-out users to `/auth/sign-up`, unverified users away from posting pages) there.
- Turn on `cacheComponents: true` in `next.config.ts`. Mark public pages (landing, university list) as cached; keep feed, Companion, Marketplace, Rooms, Commute and Lost and Found pages dynamic.
- `params` and `searchParams` are async in page components.

---

## 6. UI System: Astryx + Component Libraries

### 6.1 How the two styling systems live together

Astryx is built on **StyleX**, while most showcase libraries are built for **Tailwind + Motion** (shadcn-style copy-paste). Rule of thumb:

| Use | For |
|---|---|
| **Astryx** | The product itself: app shell, navigation, forms, inputs, tables, dialogs, menus, tabs, avatars, badges, settings, auth pages. Anything functional and accessibility-critical |
| **Showcase libraries (Tailwind)** | The marketing landing page, empty states, onboarding moments, celebratory micro-interactions, loaders |

Practical setup:

1. Scaffold with the Astryx CLI (or MCP inside your agent) and pick a template close to a dashboard/feed layout.
2. Add Tailwind 4.3 alongside. Keep Tailwind's preflight from fighting Astryx by scoping showcase components inside a wrapper (for example `<section className="tw-scope">`) or disabling preflight and relying on Astryx's reset.
3. Map **one set of design tokens** to both. Define brand colors once in `styles/tokens.css`, feed them into the Astryx theme, and reference the same variables in Tailwind's `@theme` block (Tailwind 4 has no JS config).
4. Keep copied components in `components/showcase/<library>/` so licensing and origin stay traceable.
5. Most showcase components ship with their own colors (often purple/pink gradients). Swap those for the blue tokens below when you paste them in.

### 6.2 Blue theme

**Theme idea: "Campus Blue".** A confident royal blue for actions, deep navy for text and dark mode, and a sky/cyan accent for highlights and gradients. Blue reads as trustworthy, which suits a verified-student product. Red is kept only for danger and reports, so it never competes with the brand.

#### Brand scale (primary blue)

| Step | Hex | Use |
|---|---|---|
| `blue-50` | `#EFF5FF` | Page background tint, selected rows |
| `blue-100` | `#DCE8FF` | Hover backgrounds, chips |
| `blue-200` | `#B9D1FF` | Borders on active cards |
| `blue-300` | `#8AB2FF` | Dark mode links |
| `blue-400` | `#5A8DFA` | Dark mode primary |
| `blue-500` | `#3A6FF0` | Focus rings, icons |
| **`blue-600`** | **`#2456E0`** | **Primary buttons, links, active tab (main brand color)** |
| `blue-700` | `#1B44BD` | Primary hover / pressed |
| `blue-800` | `#183A96` | Headers on light backgrounds |
| `blue-900` | `#162F72` | Sidebar (light mode alternative) |
| `blue-950` | `#0E1C45` | Hero background, dark sections |

#### Accent and neutrals

| Token | Hex | Use |
|---|---|---|
| `--accent` (sky/cyan) | `#0EA5E9` | Gradient end, notification dot, decorative highlights. **Not for text** (contrast 2.8:1 on white) |
| `--accent-strong` | `#0369A1` | Accent-colored text and the live commute status label (5.9:1 on white) |
| `--accent-soft` | `#E0F4FE` | Accent backgrounds |
| `--ink` | `#0B1530` | Main text on light |
| `--ink-muted` | `#4A5878` | Secondary text |
| `--border` | `#DDE4F2` | Card and input borders |
| `--surface` | `#FFFFFF` | Cards |
| `--surface-page` | `#F6F8FD` | App background |
| `--surface-dark` | `#0A1124` | Dark mode background |
| `--surface-dark-raised` | `#111B36` | Dark mode cards |

#### Semantic colors

| Token | Hex | Use |
|---|---|---|
| `--trust-verified` | `#2456E0` (brand blue) with a white check | Verified badge. Blue check fits the theme and is a familiar "verified" signal |
| `--trust-pending` | `#B45309` (amber) | Pending badge |
| `--trust-unverified` | `#64748B` (slate) | Unverified badge |
| `--label-official` | `#0B7A75` (teal) | Official info and Companion citation chips. Kept off blue so "official" stays distinct from "brand" |
| `--label-student` | `#4A5878` (neutral) | Student posts |
| `--label-ai` | `#6D4AE0` (indigo-violet) | AI answers. Sits next to blue without clashing |
| `--success` | `#15803D` | Listing sold, request accepted |
| `--danger` | `#DC2626` | Report button, remove, errors |

#### Gradients and effects (for showcase components)

| Name | Value | Where |
|---|---|---|
| Hero gradient | `linear-gradient(135deg, #0E1C45 0%, #1B44BD 55%, #0EA5E9 100%)` | Landing hero (Watermelon UI), Magic UI animated background tint |
| Button glow | `0 8px 24px -6px rgb(36 86 224 / 0.45)` | Primary CTA hover |
| Glass card | `rgb(255 255 255 / 0.08)` + `backdrop-blur(12px)` + `1px solid rgb(185 209 255 / 0.18)` | Cards on the dark hero |
| Focus ring | `0 0 0 3px rgb(58 111 240 / 0.35)` | All focusable elements |

#### Other tokens

| Token | Value |
|---|---|
| Font | Inter (UI) + Hind Siliguri (future Bangla) |
| Radius | 12px cards, 10px inputs, 999px pills and badges |
| Shadow | `0 1px 2px rgb(11 21 48 / 0.06), 0 4px 16px rgb(11 21 48 / 0.06)` |

#### Code

```css
/* apps/web/styles/tokens.css: single source of truth */
:root {
  --blue-50:#EFF5FF; --blue-100:#DCE8FF; --blue-200:#B9D1FF; --blue-300:#8AB2FF;
  --blue-400:#5A8DFA; --blue-500:#3A6FF0; --blue-600:#2456E0; --blue-700:#1B44BD;
  --blue-800:#183A96; --blue-900:#162F72; --blue-950:#0E1C45;

  --primary: var(--blue-600);
  --primary-hover: var(--blue-700);
  --accent: #0EA5E9;
  --accent-strong: #0369A1;
  --ink: #0B1530;
  --ink-muted: #4A5878;
  --border: #DDE4F2;
  --surface: #FFFFFF;
  --surface-page: #F6F8FD;

  --trust-verified: var(--blue-600);
  --trust-pending: #B45309;
  --trust-unverified: #64748B;
  --label-official: #0B7A75;
  --label-ai: #6D4AE0;
  --danger: #DC2626;
  --success: #15803D;
}

[data-theme="dark"] {
  --primary: var(--blue-400);
  --primary-hover: var(--blue-300);
  --ink: #E6ECFA;
  --ink-muted: #9AA8C7;
  --border: #22305A;
  --surface: #111B36;
  --surface-page: #0A1124;
}
```

```css
/* apps/web/styles/globals.css: Tailwind 4 reads the same variables */
@import "tailwindcss";
@import "./tokens.css";

@theme inline {
  --color-primary: var(--primary);
  --color-primary-hover: var(--primary-hover);
  --color-accent: var(--accent);
  --color-ink: var(--ink);
  --color-ink-muted: var(--ink-muted);
  --color-border: var(--border);
  --color-surface: var(--surface);
  --color-page: var(--surface-page);
  --color-danger: var(--danger);
  --font-sans: "Inter", "Hind Siliguri", system-ui, sans-serif;
}
```

In the Astryx theme file (`theme/astryx-theme.ts`), set the primary/accent/neutral/semantic slots to these same CSS variables so StyleX components and Tailwind components always match. Check the theme slot names against the Astryx docs for the version you install, since it is still in beta.

**Contrast check (WCAG AA needs 4.5:1 for normal text):**

| Pair | Ratio | Result |
|---|---|---|
| White on `blue-600` `#2456E0` | 6.0:1 | Pass |
| White on `blue-700` `#1B44BD` | 8.1:1 | Pass |
| `blue-600` text on page `#F6F8FD` | 5.7:1 | Pass |
| `blue-400` `#5A8DFA` on dark `#0A1124` | 5.9:1 | Pass |
| White on official teal `#0B7A75` | 5.2:1 | Pass |
| White on AI violet `#6D4AE0` | 5.7:1 | Pass |
| White on pending amber `#B45309` | 5.0:1 | Pass |
| White on unverified slate `#64748B` | 4.8:1 | Pass |
| White on danger `#DC2626` | 4.8:1 | Pass |
| Sky `#0EA5E9` on white | 2.8:1 | Fail, so decorative use only |

Run an accessibility pass on Day 9 as well, since pasted showcase components may bring their own colors.

### 6.3 Component sourcing map

| Screen / Element | Source | Notes |
|---|---|---|
| App shell, sidebar, top bar, bottom nav (mobile) | **Astryx** | Use template as base |
| Forms (sign up, OTP, onboarding, listing create, Connect request, profile editor) | **Astryx** | Inputs, selects, file upload, validation states |
| OTP input | **Astryx** input group or segmented input | |
| Main navigation (Spaces / Orbit / Companion / Marketplace / Rooms / Commute / Lost and Found) | **Astryx** sidebar (desktop), bottom nav with a "More" sheet (mobile) | 7 features is too many for one tab bar on mobile |
| Sub-tabs inside a feature (Lost / Found, Offering / Looking) | **Animate UI** tabs | Animated indicator |
| Feed cards, item cards (marketplace, room, commute, lost and found) | **Astryx** card + **Uiverse** card hover effects | One card component per feature |
| Scope banner ("Showing places listed for BRACU students", "Only visible to BRACU students") | **Astryx** banner/callout | Shown on Rooms, Commute, Lost and Found |
| "Which university is this place for?" picker | **Astryx** multi-select / combobox with chips | Required on `/rooms/new`; own university pre-selected; max 3 |
| University chips on room cards ("For: DU, BUET") | **Astryx** badge | So viewers know who else can see the listing |
| Trust badge | **Astryx** badge | Color by trust token |
| Profile page (cover, avatar, headline, sections, Connect button) | **Astryx** card, avatar, tabs; **Magic UI** subtle gradient on the cover | Locked rows for hidden fields |
| Field visibility selector (Public / Connections / Only me) | **Astryx** segmented control or select with icons | Next to every editable field |
| "View as" preview switch | **Animate UI** tabs | Stranger / Connection / Me |
| Connect button states (Connect, Pending, Connected, Message) | **Astryx** button; **Animate UI** animated button for the state change | |
| Buttons (primary CTAs) | **Astryx**; hero CTA from **Animate UI** or **Uiverse** | |
| Toggles (discoverability, same-gender group) | **Uiverse** toggle or Astryx switch | Keep accessible labels |
| Loaders (Companion thinking) | **Uiverse** loader | |
| Accordions (FAQ, filters) | **Animate UI** accordion | |
| Landing hero | **Watermelon UI** hero + **Magic UI** animated background | |
| University logo strip | **Magic UI** logo marquee | DU, BUET, BRACU, SUST, NSU (get permission for logos, or use name text only) |
| Stats ("4.82M students", "10,000 target") | **Magic UI** number ticker | |
| Pricing (for employers/universities) | **Watermelon UI** pricing | |
| Footer | **Watermelon UI** footer | |
| Feature showcase scroll | **Vengeance UI** scroll/motion | Landing only |
| Novel interactions (Companion citation reveal, people card hover) | **Cult UI** / **Skiper UI** | Use sparingly, 1 to 2 places |
| Polished detail components (dialogs, command palette style search) | **Uilora** | When Astryx lacks a variant |
| Empty states, onboarding, 404 | **ForgeUI Illustrations** | |
| Visual inspiration for cinematic landing | **Layers** examples | Reference only |

### 6.4 Page map

```
/                         Landing (marketing)
/auth/sign-up             Email + university picker
/auth/verify              OTP entry
/auth/id-upload           ID card fallback
/onboarding               Profile: department, batch, skills, interests, looking for, discoverability
/home                     Personalised feed (my spaces)
/spaces/[slug]            University / department / batch space
/spaces/[slug]/post/[id]  Post detail + comments
/orbit                    Orbit: find teammates across campuses (people search with filters)
/companion                Pick university, ask, cited answers
/marketplace              All universities: filter by university, category, condition, price
/marketplace/new          Sell an item
/marketplace/[id]         Item detail, request contact, report
/rooms                    Places listed for the viewer's university: filter by kind, area, rent, move-in, gender preference
/rooms/new                Post a room or roommate wanted; pick which university (1 to 3) it is for
/rooms/[id]               Room detail (address hidden until accept), request contact, report
/commute                  Own university only: filter by destination, time, days, same-gender
/commute/new              Start a commute group
/commute/[id]             Group detail, join request, trip status, rate, report
/lost-found               Own university only: tabs Lost / Found, filter by category and date
/lost-found/new           Post a lost or found item
/lost-found/[id]          Item detail, suggested matches, claim, report
/messages                 Chats opened after acceptance
/notifications            Notifications
/u/[handle]               Profile: shows only what the viewer may see; Connect / Pending / Message button
/me/profile               Edit profile, set visibility per field, "View as" preview
/connections              My connections (search, filter by university), remove connection
/connections/requests     Incoming and sent Connect requests
/settings                 Privacy, blocks, account
/mod                      Moderator queue (reports, ID reviews, AI flags)
/admin                    Universities, domains, document ingestion
```

---

## 7. Database Schema

PostgreSQL 17 (Supabase) with `pgvector`, `pg_trgm`, `citext` and `pgcrypto` (`gen_random_uuid()`). Nothing here needs Postgres 18+, so a later upgrade needs no schema changes.

### 7.1 ER overview

```mermaid
erDiagram
    UNIVERSITIES ||--o{ UNIVERSITY_DOMAINS : has
    UNIVERSITIES ||--o{ DEPARTMENTS : has
    UNIVERSITIES ||--o{ USERS : enrols
    UNIVERSITIES ||--o{ SPACES : owns
    UNIVERSITIES ||--o{ DOCUMENTS : publishes
    DOCUMENTS ||--o{ DOC_CHUNKS : split_into
    USERS ||--|| PROFILES : has
    USERS ||--o{ USER_SKILLS : has
    SKILLS ||--o{ USER_SKILLS : tagged
    USERS ||--o{ VERIFICATIONS : submits
    SPACES ||--o{ SPACE_MEMBERS : has
    USERS ||--o{ SPACE_MEMBERS : joins
    SPACES ||--o{ POSTS : contains
    POSTS ||--o{ COMMENTS : has
    POSTS ||--o{ REACTIONS : has
    USERS ||--o{ CONNECTIONS : requests
    USERS ||--o{ CONNECTIONS : receives
    USERS ||--o{ PROFILE_LINKS : has
    USERS ||--o{ PROFILE_PROJECTS : has
    USERS ||--o{ MARKETPLACE_ITEMS : sells
    USERS ||--o{ ROOM_LISTINGS : posts
    USERS ||--o{ COMMUTE_GROUPS : creates
    USERS ||--o{ LOST_FOUND_ITEMS : posts
    ROOM_LISTINGS ||--|{ ROOM_LISTING_UNIVERSITIES : for
    UNIVERSITIES ||--o{ ROOM_LISTING_UNIVERSITIES : sees
    UNIVERSITIES ||--o{ COMMUTE_GROUPS : scopes
    UNIVERSITIES ||--o{ LOST_FOUND_ITEMS : scopes
    COMMUTE_GROUPS ||--o{ COMMUTE_MEMBERS : has
    COMMUTE_GROUPS ||--o{ COMMUTE_TRIPS : runs
    LOST_FOUND_ITEMS ||--o{ LOST_FOUND_MATCHES : matched
    MARKETPLACE_ITEMS ||--o{ ITEM_PHOTOS : has
    ROOM_LISTINGS ||--o{ ITEM_PHOTOS : has
    LOST_FOUND_ITEMS ||--o{ ITEM_PHOTOS : has
    MARKETPLACE_ITEMS ||--o{ CONTACT_REQUESTS : receives
    ROOM_LISTINGS ||--o{ CONTACT_REQUESTS : receives
    LOST_FOUND_ITEMS ||--o{ CONTACT_REQUESTS : receives
    CONVERSATIONS ||--o{ MESSAGES : has
    USERS ||--o{ REPORTS : files
    USERS ||--o{ MOD_ACTIONS : performs
    USERS ||--o{ COMPANION_QUERIES : asks
```

### 7.2 DDL

```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Enums
CREATE TYPE trust_level      AS ENUM ('unverified', 'pending', 'verified', 'suspended');
CREATE TYPE user_role        AS ENUM ('student', 'moderator', 'admin');
CREATE TYPE gender_type      AS ENUM ('female', 'male', 'other', 'prefer_not');
CREATE TYPE space_type       AS ENUM ('university', 'department', 'batch');
CREATE TYPE post_kind        AS ENUM ('discussion', 'resource', 'announcement', 'event'); -- announcement: moderator/admin only
CREATE TYPE item_status      AS ENUM ('active', 'reserved', 'closed', 'expired', 'hidden', 'removed');
CREATE TYPE item_type        AS ENUM ('marketplace_item', 'room_listing', 'lost_found_item');  -- for shared photos / contact requests
CREATE TYPE request_status   AS ENUM ('pending', 'accepted', 'declined', 'cancelled');
CREATE TYPE visibility       AS ENUM ('public', 'connections', 'only_me');
CREATE TYPE connect_policy   AS ENUM ('everyone', 'my_university', 'nobody');
CREATE TYPE verify_method    AS ENUM ('email_otp', 'id_card');
CREATE TYPE verify_status    AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE report_target    AS ENUM ('post', 'comment', 'profile', 'message',
                                      'marketplace_item', 'room_listing', 'commute_group', 'lost_found_item');
CREATE TYPE report_status    AS ENUM ('open', 'actioned', 'dismissed');
CREATE TYPE mod_action_type  AS ENUM ('hide', 'unhide', 'remove', 'warn', 'suspend', 'unsuspend',
                                      'approve_id', 'reject_id', 'dismiss_report', 'remove_room_university_tag');
CREATE TYPE source_type      AS ENUM ('pdf', 'web');

-- ===================== Universities =====================
CREATE TABLE universities (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name          text NOT NULL,
    short_name    text NOT NULL UNIQUE,          -- DU, BUET, BRACU, SUST, NSU
    city          text NOT NULL DEFAULT 'Dhaka',
    type          text NOT NULL CHECK (type IN ('private', 'public', 'national')),
    website       text,
    logo_url      text,
    is_active     boolean NOT NULL DEFAULT true,
    companion_enabled boolean NOT NULL DEFAULT false,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE university_domains (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
    domain         citext NOT NULL UNIQUE          -- g.bracu.ac.bd, northsouth.edu
);

CREATE TABLE departments (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id  uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
    code           text NOT NULL,                  -- CSE, EEE
    name           text NOT NULL,
    UNIQUE (university_id, code)
);

-- ===================== Users =====================
CREATE TABLE users (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email           citext NOT NULL UNIQUE,        -- university email or personal for ID path
    handle          citext NOT NULL UNIQUE,
    role            user_role NOT NULL DEFAULT 'student',
    trust           trust_level NOT NULL DEFAULT 'unverified',
    university_id   uuid REFERENCES universities(id),
    verified_at     timestamptz,
    last_seen_at    timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    deleted_at      timestamptz
);
CREATE INDEX ON users (university_id, trust);

CREATE TABLE profiles (
    user_id         uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    -- always public
    full_name       text NOT NULL,
    avatar_url      text,
    -- visibility set per field in field_visibility below
    headline        text CHECK (length(headline) <= 120),
    cover_url       text,
    department_id   uuid REFERENCES departments(id),
    batch           text,                          -- "Spring 2024"
    bio             text CHECK (length(bio) <= 500),
    interests       text[] NOT NULL DEFAULT '{}',
    looking_for     text[] NOT NULL DEFAULT '{}',  -- hackathon, research, study_group, startup
    languages       text[] NOT NULL DEFAULT '{}',
    hometown        text,                          -- district
    residence       text,                          -- current area or hall
    phone           text,
    whatsapp        text,
    personal_email  citext,
    socials         jsonb NOT NULL DEFAULT '{}',   -- {facebook, instagram}
    -- only me, never shown
    gender          gender_type,                   -- only used for same-gender commute and room filters
    -- settings
    field_visibility jsonb NOT NULL DEFAULT '{
        "headline":"public","cover_url":"public","department":"public","batch":"public",
        "bio":"public","skills":"public","interests":"public","looking_for":"public",
        "languages":"public","hometown":"connections","residence":"connections",
        "phone":"connections","whatsapp":"connections","personal_email":"connections",
        "socials":"connections"}',
    discoverable    boolean NOT NULL DEFAULT true, -- appears in Orbit people search
    connect_policy  connect_policy NOT NULL DEFAULT 'everyone',
    -- search only covers fields that are public by design
    search_tsv      tsvector GENERATED ALWAYS AS
                    (to_tsvector('simple', full_name || ' ' || coalesce(headline,''))) STORED,
    updated_at      timestamptz NOT NULL DEFAULT now()
);
-- phone, whatsapp and personal_email can never be set to 'public' (validated in the API)

CREATE TABLE profile_links (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind        text NOT NULL CHECK (kind IN ('github', 'linkedin', 'portfolio', 'behance', 'other')),
    url         text NOT NULL,
    visibility  visibility NOT NULL DEFAULT 'public',
    position    smallint NOT NULL DEFAULT 0
);

CREATE TABLE profile_projects (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       text NOT NULL,                     -- "Runner-up, BUET CSE Fest Hackathon"
    role        text,
    year        smallint,
    url         text,
    description text CHECK (length(description) <= 300),
    visibility  visibility NOT NULL DEFAULT 'public',
    position    smallint NOT NULL DEFAULT 0
);

CREATE TABLE skills (
    id    serial PRIMARY KEY,
    name  citext NOT NULL UNIQUE                   -- python, figma, pcb design
);

CREATE TABLE user_skills (
    user_id  uuid REFERENCES users(id) ON DELETE CASCADE,
    skill_id int  REFERENCES skills(id) ON DELETE CASCADE,
    level    smallint CHECK (level BETWEEN 1 AND 5),
    PRIMARY KEY (user_id, skill_id)
);

-- ===================== Auth / Verification =====================
CREATE TABLE otp_codes (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email        citext NOT NULL,
    code_hash    text NOT NULL,                    -- bcrypt/argon2 hash, never plain
    purpose      text NOT NULL CHECK (purpose IN ('signup', 'login', 'verify')),
    attempts     smallint NOT NULL DEFAULT 0,
    expires_at   timestamptz NOT NULL,
    consumed_at  timestamptz,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON otp_codes (email, created_at DESC);

CREATE TABLE refresh_tokens (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  text NOT NULL UNIQUE,
    expires_at  timestamptz NOT NULL,
    revoked_at  timestamptz,
    user_agent  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE verifications (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    method          verify_method NOT NULL,
    status          verify_status NOT NULL DEFAULT 'pending',
    university_id   uuid REFERENCES universities(id),
    id_card_path    text,                          -- private bucket path, deleted after review
    student_id_no   text,                          -- optional, masked in UI
    reviewer_id     uuid REFERENCES users(id),
    reviewer_note   text,
    reviewed_at     timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON verifications (status, created_at);

-- ===================== Spaces =====================
CREATE TABLE spaces (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    type            space_type NOT NULL,
    slug            citext NOT NULL UNIQUE,        -- bracu, bracu-cse, bracu-cse-spring-2024
    name            text NOT NULL,
    description     text,
    university_id   uuid REFERENCES universities(id),
    department_id   uuid REFERENCES departments(id),
    batch           text,
    created_by      uuid REFERENCES users(id),        -- null = created by seed/system
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE space_members (
    space_id   uuid REFERENCES spaces(id) ON DELETE CASCADE,
    user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
    joined_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (space_id, user_id)
);

CREATE TABLE posts (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    space_id      uuid NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
    author_id     uuid NOT NULL REFERENCES users(id),
    kind          post_kind NOT NULL DEFAULT 'discussion',
    title         text,
    body          text NOT NULL,
    course_code   text,                            -- CSE220, EEE101 (resource tag)
    attachments   jsonb NOT NULL DEFAULT '[]',
    event_at      timestamptz,
    is_pinned     boolean NOT NULL DEFAULT false,
    is_hidden     boolean NOT NULL DEFAULT false,
    flag_score    real NOT NULL DEFAULT 0,         -- AI spam/scam score 0..1
    search_tsv    tsvector GENERATED ALWAYS AS
                  (to_tsvector('simple', coalesce(title,'') || ' ' || body || ' ' || coalesce(course_code,''))) STORED,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    deleted_at    timestamptz
);
CREATE INDEX ON posts (space_id, created_at DESC) WHERE deleted_at IS NULL AND NOT is_hidden;
CREATE INDEX ON posts USING gin (search_tsv);
CREATE INDEX ON posts (course_code) WHERE course_code IS NOT NULL;

CREATE TABLE comments (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id     uuid NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id   uuid NOT NULL REFERENCES users(id),
    parent_id   uuid REFERENCES comments(id) ON DELETE CASCADE,
    body        text NOT NULL,
    is_hidden   boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    deleted_at  timestamptz
);
CREATE INDEX ON comments (post_id, created_at);

CREATE TABLE reactions (
    post_id    uuid REFERENCES posts(id) ON DELETE CASCADE,
    user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
    emoji      text NOT NULL DEFAULT 'like',
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (post_id, user_id)
);

-- ===================== Connections (used by profiles and Orbit) =====================
-- A student finds someone (Orbit search, a post, an item, a shared link),
-- opens their profile and sends a Connect request. Accepted = connected:
-- Connections-only profile fields become visible both ways and chat opens.
CREATE TABLE connections (
    id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    requester_id   uuid NOT NULL REFERENCES users(id),
    addressee_id   uuid NOT NULL REFERENCES users(id),
    purpose        text CHECK (purpose IN ('hackathon', 'research', 'study_group', 'startup', 'just_connect')),
    message        text CHECK (length(message) <= 300),  -- optional note
    status         request_status NOT NULL DEFAULT 'pending',
    responded_at   timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    CHECK (requester_id <> addressee_id)
);
-- one live row per pair, whichever direction it was sent in
CREATE UNIQUE INDEX connections_pair ON connections
    (LEAST(requester_id, addressee_id), GREATEST(requester_id, addressee_id))
    WHERE status IN ('pending', 'accepted');
CREATE INDEX ON connections (addressee_id, status);
CREATE INDEX ON connections (requester_id, status);
CREATE INDEX ON profile_links (user_id);
CREATE INDEX ON profile_projects (user_id);
CREATE INDEX ON user_skills (skill_id);
CREATE INDEX ON profiles USING gin (search_tsv);

-- ===================== Shared building blocks for item features =====================
-- Commute and Lost and Found: university_id is copied from the poster's
-- users.university_id by the API and never accepted from the client.
-- Rooms: the lister picks 1 to 3 target universities (room_listing_universities).

CREATE TABLE item_photos (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    item_type   item_type NOT NULL,
    item_id     uuid NOT NULL,
    path        text NOT NULL,
    position    smallint NOT NULL DEFAULT 0,
    phash       text                               -- perceptual hash for duplicate photo detection
);
CREATE INDEX ON item_photos (item_type, item_id);

CREATE TABLE contact_requests (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    item_type        item_type NOT NULL,
    item_id          uuid NOT NULL,
    requester_id     uuid NOT NULL REFERENCES users(id),
    owner_id         uuid NOT NULL REFERENCES users(id),
    message          text,
    claim_answer     text,                         -- lost and found only: answer to finder's question
    status           request_status NOT NULL DEFAULT 'pending',
    responded_at     timestamptz,
    created_at       timestamptz NOT NULL DEFAULT now(),
    UNIQUE (item_type, item_id, requester_id),
    CHECK (requester_id <> owner_id)
);
CREATE INDEX ON contact_requests (owner_id, status);

-- ===================== Marketplace (all universities) =====================
CREATE TABLE marketplace_items (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id       uuid NOT NULL REFERENCES users(id),
    university_id   uuid NOT NULL REFERENCES universities(id),  -- seller's university: shown + filterable, NOT a visibility limit
    title           text NOT NULL,
    description     text NOT NULL,
    category        text NOT NULL CHECK (category IN ('book', 'calculator', 'electronics', 'lab_gear', 'stationery', 'other')),
    condition       text NOT NULL CHECK (condition IN ('new', 'like_new', 'good', 'fair')),
    course_code     text,                          -- CSE220 textbook
    price_bdt       integer NOT NULL CHECK (price_bdt >= 0),
    negotiable      boolean NOT NULL DEFAULT false,
    meetup_area     text,                          -- "BRACU Merul Badda gate", "BUET Shahid Minar side", "SUST main gate"
    status          item_status NOT NULL DEFAULT 'active',
    flag_score      real NOT NULL DEFAULT 0,
    duplicate_of    uuid REFERENCES marketplace_items(id),
    embedding       vector(384),
    expires_at      timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
    closed_at       timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now(),
    search_tsv      tsvector GENERATED ALWAYS AS
                    (to_tsvector('simple', title || ' ' || description || ' ' || coalesce(course_code,''))) STORED
);
CREATE INDEX ON marketplace_items (status, created_at DESC);
CREATE INDEX ON marketplace_items (university_id, status);
CREATE INDEX ON marketplace_items (category, status);
CREATE INDEX ON marketplace_items USING gin (search_tsv);
CREATE INDEX ON marketplace_items (expires_at) WHERE status = 'active';

-- ===================== Rooms and Roommates (universities picked by the lister) =====================
CREATE TABLE room_listings (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        uuid NOT NULL REFERENCES users(id),
    kind            text NOT NULL CHECK (kind IN ('mess_seat', 'flat_share', 'sublet', 'roommate_wanted')),
    title           text NOT NULL,
    description     text NOT NULL,
    area            text NOT NULL,                 -- Badda, Palashi, Nilkhet, Akhalia (public)
    rent_bdt        integer CHECK (rent_bdt >= 0),
    move_in_date    date,
    gender_pref     text NOT NULL DEFAULT 'any' CHECK (gender_pref IN ('female', 'male', 'any')),
    amenities       text[] NOT NULL DEFAULT '{}',  -- wifi, meals, generator, lift, attached_bath
    roommate_profile jsonb NOT NULL DEFAULT '{}',  -- {habits[], sleep, smoking, study_hours}
    exact_address   text,                          -- PRIVATE: only returned after an accepted contact request
    status          item_status NOT NULL DEFAULT 'active',
    flag_score      real NOT NULL DEFAULT 0,
    duplicate_of    uuid REFERENCES room_listings(id),
    embedding       vector(384),
    expires_at      timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
    closed_at       timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON room_listings (status, created_at DESC);
CREATE INDEX ON room_listings (area, rent_bdt);

-- "Which university is this place for?" Required, 1 to 3 rows per listing.
-- This table IS the visibility rule: a student sees a room only if their
-- university_id has a row here.
CREATE TABLE room_listing_universities (
    room_id        uuid REFERENCES room_listings(id) ON DELETE CASCADE,
    university_id  uuid REFERENCES universities(id),
    PRIMARY KEY (room_id, university_id)
);
CREATE INDEX ON room_listing_universities (university_id, room_id);
-- 1 to 3 per room is checked in the API inside the same transaction as the insert
-- (a deferred constraint trigger can enforce it in the database later).

-- ===================== Commute Groups (own university only) =====================
CREATE TABLE commute_groups (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id       uuid NOT NULL REFERENCES users(id),
    university_id    uuid NOT NULL REFERENCES universities(id), -- visibility scope
    origin           text NOT NULL,                -- "BRACU Merul Badda campus"
    destination      text NOT NULL,                -- "Mirpur 10"
    route_points     text[] NOT NULL DEFAULT '{}', -- Rampura, Malibagh, Farmgate
    departure_time   time NOT NULL,
    days             text[] NOT NULL,              -- sun, mon, tue, wed, thu
    seats            smallint NOT NULL CHECK (seats BETWEEN 1 AND 10),
    mode             text NOT NULL CHECK (mode IN ('bus', 'rickshaw_share', 'cng', 'ride_share', 'walk')),
    same_gender_only boolean NOT NULL DEFAULT false,
    group_gender     gender_type,                  -- set from creator when same_gender_only; never shown as a field
    status           item_status NOT NULL DEFAULT 'active',
    expires_at       timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON commute_groups (university_id, status, departure_time);

CREATE TABLE commute_members (
    group_id    uuid REFERENCES commute_groups(id) ON DELETE CASCADE,
    user_id     uuid REFERENCES users(id) ON DELETE CASCADE,
    status      request_status NOT NULL DEFAULT 'pending',
    joined_at   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, user_id)
);

CREATE TABLE commute_trips (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id    uuid NOT NULL REFERENCES commute_groups(id) ON DELETE CASCADE,
    trip_date   date NOT NULL,
    status      text NOT NULL DEFAULT 'scheduled'
                CHECK (status IN ('scheduled', 'started', 'completed', 'cancelled')),
    started_at  timestamptz,
    ended_at    timestamptz,
    UNIQUE (group_id, trip_date)
);

-- ===================== Lost and Found (own university only) =====================
CREATE TABLE lost_found_items (
    id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    poster_id             uuid NOT NULL REFERENCES users(id),
    university_id         uuid NOT NULL REFERENCES universities(id), -- visibility scope
    kind                  text NOT NULL CHECK (kind IN ('lost', 'found')),
    title                 text NOT NULL,
    description           text NOT NULL,
    category              text NOT NULL CHECK (category IN ('id_card', 'wallet', 'phone', 'keys', 'bag', 'book', 'calculator', 'other')),
    color                 text,
    brand                 text,
    campus_spot           text,                    -- "Level 5 library", "UB 3 lift lobby"
    seen_at               timestamptz NOT NULL,    -- when it was lost / found
    verification_question text,                    -- found only, shown to claimers
    verification_answer   text,                    -- found only, PRIVATE: finder sees it, nobody else
    status                item_status NOT NULL DEFAULT 'active',
    flag_score            real NOT NULL DEFAULT 0,
    embedding             vector(384),
    expires_at            timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
    closed_at             timestamptz,
    created_at            timestamptz NOT NULL DEFAULT now(),
    CHECK (kind = 'found' OR (verification_question IS NULL AND verification_answer IS NULL))
);
CREATE INDEX ON lost_found_items (university_id, kind, status, seen_at DESC);

CREATE TABLE lost_found_matches (
    lost_id     uuid REFERENCES lost_found_items(id) ON DELETE CASCADE,
    found_id    uuid REFERENCES lost_found_items(id) ON DELETE CASCADE,
    score       real NOT NULL,
    dismissed   boolean NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (lost_id, found_id)
    -- matching job only pairs items with the same university_id
);

CREATE TABLE ratings (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    rater_id     uuid NOT NULL REFERENCES users(id),
    ratee_id     uuid NOT NULL REFERENCES users(id),
    context_type text NOT NULL CHECK (context_type IN ('commute_group', 'marketplace_item', 'room_listing')),
    context_id   uuid NOT NULL,
    stars        smallint NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment      text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (rater_id, ratee_id, context_id)
);

-- ===================== Messaging (opens only after accept) =====================
CREATE TABLE conversations (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_type   text NOT NULL CHECK (origin_type IN ('connection', 'contact_request', 'commute_group')),
    university_id uuid REFERENCES universities(id),  -- set for commute and lost-and-found chats; null otherwise
    origin_id     uuid NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    UNIQUE (origin_type, origin_id)
);

CREATE TABLE conversation_members (
    conversation_id uuid REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         uuid REFERENCES users(id) ON DELETE CASCADE,
    last_read_at    timestamptz,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE messages (
    id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id  uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id        uuid NOT NULL REFERENCES users(id),
    body             text NOT NULL,
    created_at       timestamptz NOT NULL DEFAULT now(),
    is_hidden        boolean NOT NULL DEFAULT false
);
CREATE INDEX ON messages (conversation_id, created_at);

-- ===================== Notifications =====================
CREATE TABLE notifications (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        text NOT NULL,                     -- connect_request, connect_accepted, contact_request, lf_match, mod_warning
    payload     jsonb NOT NULL DEFAULT '{}',
    read_at     timestamptz,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON notifications (user_id, read_at, created_at DESC);

-- ===================== Trust and Safety =====================
CREATE TABLE blocks (
    blocker_id  uuid REFERENCES users(id) ON DELETE CASCADE,
    blocked_id  uuid REFERENCES users(id) ON DELETE CASCADE,
    created_at  timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE reports (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id  uuid REFERENCES users(id),        -- null = AI flag
    target_type  report_target NOT NULL,
    target_id    uuid NOT NULL,
    reason       text NOT NULL CHECK (reason IN ('scam', 'spam', 'harassment', 'unsafe', 'fake_account',
                                                 'inappropriate', 'duplicate', 'misleading', 'other')),
    details      text,
    source       text NOT NULL DEFAULT 'user' CHECK (source IN ('user', 'ai')),
    ai_score     real,
    status       report_status NOT NULL DEFAULT 'open',
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON reports (status, created_at);
CREATE INDEX ON reports (target_type, target_id);

-- Append-only audit log: no UPDATE/DELETE grants for the app role
CREATE TABLE mod_actions (
    id            bigserial PRIMARY KEY,
    moderator_id  uuid NOT NULL REFERENCES users(id),
    action        mod_action_type NOT NULL,
    target_type   text NOT NULL,
    target_id     uuid NOT NULL,
    report_id     uuid REFERENCES reports(id),
    reason        text NOT NULL,
    metadata      jsonb NOT NULL DEFAULT '{}',
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_sanctions (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     uuid NOT NULL REFERENCES users(id),
    kind        text NOT NULL CHECK (kind IN ('warning', 'suspension')),
    until       timestamptz,
    action_id   bigint REFERENCES mod_actions(id),
    created_at  timestamptz NOT NULL DEFAULT now()
);

-- ===================== AI Campus Companion =====================
CREATE TABLE documents (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id   uuid NOT NULL REFERENCES universities(id) ON DELETE CASCADE,
    title           text NOT NULL,                 -- "BRACU Academic Rules and Regulations"
    source          source_type NOT NULL,
    source_url      text,
    storage_path    text,                          -- stored PDF copy
    published_date  date,                          -- date shown in citations
    fetched_at      timestamptz NOT NULL DEFAULT now(),
    checksum        text NOT NULL,                 -- re-ingest only when changed
    page_count      int,
    office_contact  text,                          -- "Office of the Registrar, registrar@..."
    is_active       boolean NOT NULL DEFAULT true,
    UNIQUE (university_id, checksum)
);

CREATE TABLE doc_chunks (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id     uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    university_id   uuid NOT NULL REFERENCES universities(id),  -- denormalised for filtered search
    chunk_index     int NOT NULL,
    page_start      int,
    page_end        int,
    heading_path    text,                          -- "Chapter 4 > Retake Policy"
    content         text NOT NULL,
    token_count     int,
    embedding       vector(384) NOT NULL,
    content_tsv     tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
);
CREATE INDEX ON doc_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX ON doc_chunks USING gin (content_tsv);
CREATE INDEX ON doc_chunks (university_id);

CREATE TABLE companion_queries (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         uuid REFERENCES users(id),
    university_id   uuid NOT NULL REFERENCES universities(id),
    question        text NOT NULL,
    normalized_q    text NOT NULL,                 -- lowercased, trimmed, for cache key
    q_embedding     vector(384),
    answer          text,
    citations       jsonb NOT NULL DEFAULT '[]',   -- [{document_id, title, page, date, url}]
    declined        boolean NOT NULL DEFAULT false,
    top_score       real,
    latency_ms      int,
    cache_hit       boolean NOT NULL DEFAULT false,
    feedback        smallint,                      -- -1, 0, 1
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON companion_queries (university_id, normalized_q);

-- Semantic answer cache
CREATE TABLE companion_cache (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    university_id   uuid NOT NULL REFERENCES universities(id),
    q_embedding     vector(384) NOT NULL,
    answer          text NOT NULL,
    citations       jsonb NOT NULL,
    corpus_version  int NOT NULL,                  -- invalidate when documents change
    hits            int NOT NULL DEFAULT 0,
    created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON companion_cache USING hnsw (q_embedding vector_cosine_ops);

-- ===================== Background jobs =====================
CREATE TABLE jobs (
    id          bigserial PRIMARY KEY,
    kind        text NOT NULL,                     -- ingest_document, embed_item, flag_content, expire_items, match_lost_found
    payload     jsonb NOT NULL DEFAULT '{}',
    status      text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed')),
    attempts    smallint NOT NULL DEFAULT 0,
    run_after   timestamptz NOT NULL DEFAULT now(),
    last_error  text,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON jobs (status, run_after);
```

### 7.3 Visibility rules per feature

| Feature | Who can list it | Who can see / search / open it | Who can request contact | Private until accepted |
|---|---|---|---|---|
| Marketplace | Any verified student | **Any verified student, any university** | Any verified student | Phone/chat |
| Rooms and Roommates | Any verified student, who must pick 1 to 3 target universities | **Verified students of the picked universities** | Students of the picked universities | `exact_address`, phone/chat |
| Commute Groups | Any verified student | **Verified students of the same university** (and of the same gender if `same_gender_only`) | Same university only | Member list, chat, live trip status |
| Lost and Found | Any verified student | **Verified students of the same university** | Same university only | `verification_answer` (finder only), chat |

How it is enforced:

```python
# apps/api/app/services/scope.py
OWN_UNIVERSITY_SCOPED = {CommuteGroup, LostFoundItem}

def visible(viewer: User, stmt, model):
    stmt = stmt.where(model.status.in_(("active", "reserved")))
    stmt = stmt.where(not_blocked(viewer, owner_col(model)))
    if model is RoomListing:
        stmt = stmt.where(exists().where(
            RoomListingUniversity.room_id == RoomListing.id,
            RoomListingUniversity.university_id == viewer.university_id))
    if model in OWN_UNIVERSITY_SCOPED:
        stmt = stmt.where(model.university_id == viewer.university_id)
    if model is CommuteGroup:
        stmt = stmt.where(or_(~CommuteGroup.same_gender_only,
                              CommuteGroup.group_gender == viewer.profile.gender))
    return stmt

def get_or_404(viewer, model, item_id):
    # A room not listed for the viewer's university returns 404, not 403, so its existence is not leaked
    ...
```

- Commute and Lost and Found: `university_id` is set from `current_user.university_id` on create. Client values are ignored.
- Rooms: `for_university_ids` is required on create and edit. The API checks there are 1 to 3, all exist and are active, and removes duplicates. The lister's own university is pre-selected in the form but can be removed (for example a BRACU graduate subletting a flat near DU and BUET).
- Moderators can remove a university tag that is clearly wrong; the change is logged in `mod_actions`.
- If a student's university changes (rare, moderator action), their open Commute and Lost and Found items are closed.
- **Defence in depth (optional):** mirror the same rule with Supabase Row Level Security on `room_listings` (via `room_listing_universities`), `commute_groups` and `lost_found_items`, using the user's `university_id` claim in the JWT.

### 7.4 Row level privacy rules (enforced in API service layer)

- `profiles.gender` is never returned in public responses. Used only for same-gender commute groups and room gender preference filters.
- `users.email` is never returned except to the user themselves.
- Profiles are serialized per viewer by `profile_view(profile, relation)`, where `relation` is `owner`, `connection` or `other`. Fields above the viewer's level are dropped from the JSON (not just hidden in the UI). Orbit results and cards use the same function with `other`.
- `room_listings.exact_address` and contact info are stripped unless a `contact_requests` row for that room is `accepted` for the viewer.
- `lost_found_items.verification_answer` is returned only to the poster.
- `verifications.id_card_path` is readable only by moderators via short-lived signed URLs; file deleted 7 days after decision.
- Blocked users never see each other's posts, items or profiles.

---

## 8. API Design

Base: `https://api.universebd.app/v1` · JSON · JWT in httpOnly cookie · Cursor pagination (`?cursor=&limit=`).

Dependencies on each route: `require_auth`, `require_verified`, `require_role(...)`.

### 8.1 Auth and Verification

| Method | Path | Guard | Description |
|---|---|---|---|
| POST | `/auth/otp/request` | public, rate limited | `{email}` → sends OTP if domain is known (or allows personal email for ID path) |
| POST | `/auth/otp/verify` | public | `{email, code}` → creates user if new, sets `trust=verified` if university domain, returns session |
| POST | `/auth/refresh` | cookie | Rotate tokens |
| POST | `/auth/logout` | auth | Revoke refresh token |
| POST | `/verify/id-card` | auth | Multipart: ID image + university + student ID → `trust=pending` |
| GET | `/me` | auth | Current user + profile + trust |
| GET | `/me/profile` | auth | Full own profile with visibility settings |
| PATCH | `/me/profile` | auth | Any profile field, `field_visibility`, `discoverable`, `connect_policy` |
| GET | `/me/profile/preview?as=other|connection` | auth | "View as" preview, built by the same serializer as real views |
| POST / PATCH / DELETE | `/me/profile/links`, `/me/profile/projects` | auth | Manage links and projects, each with its own visibility |
| GET | `/universities` | public | List with domains and Companion availability |

### 8.2 Spaces

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/spaces?type=&university=` | auth | Browse spaces |
| POST | `/spaces/{slug}/join` | verified | Join |
| GET | `/spaces/{slug}/posts?kind=&course_code=&q=` | auth | Feed with filters + FTS |
| POST | `/spaces/{slug}/posts` | verified + member | Create post |
| GET | `/posts/{id}` | auth | Post + comments |
| POST | `/posts/{id}/comments` | verified | Comment |
| PUT / DELETE | `/posts/{id}/reaction` | verified | React / unreact |
| GET | `/feed` | auth | Merged feed from joined spaces |
| GET | `/resources?course_code=CSE220` | auth | Cross-space resource search |

### 8.3 Profiles, Connections and Orbit

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/users/{handle}` | verified | Profile filtered for the viewer (owner / connection / other), plus `connection_status` (none, pending_sent, pending_received, connected) |
| POST | `/connections` | verified | `{to_user_id, purpose?, message?}`. Checks the receiver's `connect_policy`, blocks, and 20 requests per day |
| GET | `/connections?status=accepted&university=&q=` | auth | My connections |
| GET | `/connections/requests?box=inbox|sent` | auth | Pending requests |
| POST | `/connections/{id}/accept` | addressee | Accept → connected, conversation opens, both sides notified |
| POST | `/connections/{id}/decline` | addressee | Decline. To avoid awkwardness the sender keeps seeing "Pending" and cannot send this person another request for 30 days |
| POST | `/connections/{id}/cancel` | requester | Withdraw a pending request |
| DELETE | `/connections/with/{user_id}` | either side | Remove a connection; Connections-only fields hide again |
| GET | `/orbit/people?university=&department=&skill=&looking_for=&q=` | verified | Opt-in people search over Public fields only. Plain filters + text search, newest active first. No AI ranking |

### 8.4 Companion

| Method | Path | Guard | Description |
|---|---|---|---|
| POST | `/companion/ask` | verified, 20/hour | `{university_id, question}` → `{answer, citations[], declined, office_contact?, label:"ai"}` |
| GET | `/companion/documents/{id}?page=` | auth | Signed URL to the source PDF opened at the cited page |
| POST | `/companion/queries/{id}/feedback` | auth | Thumbs up/down |

### 8.5 Marketplace (all universities)

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/marketplace?university=&category=&condition=&min_price=&max_price=&course_code=&q=` | verified | Browse all universities; `university` is an optional filter |
| POST | `/marketplace` | verified | Sell an item → queues embedding, flag and duplicate check |
| GET | `/marketplace/{id}` | verified | Detail |
| PATCH | `/marketplace/{id}` | seller | Edit, mark reserved / sold |
| POST | `/marketplace/{id}/photos` | seller | Upload photo (max 6) |
| POST | `/marketplace/{id}/contact` | verified | Request contact |

### 8.6 Rooms and Roommates (universities picked by the lister)

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/rooms?kind=&area=&max_rent=&move_in=&gender_pref=&q=` | verified | Lists only rooms tagged for **the viewer's university**. No `university` parameter exists |
| POST | `/rooms` | verified | Post with required `for_university_ids` (1 to 3) |
| GET | `/rooms/{id}` | verified, university tagged | Detail incl. the tagged universities; `exact_address` only after accepted request. Not tagged for viewer → 404 |
| PATCH | `/rooms/{id}` | owner | Edit (including `for_university_ids`), mark filled |
| POST | `/rooms/{id}/photos` | owner | Upload photo |
| POST | `/rooms/{id}/contact` | verified, university tagged | Request contact |

### 8.7 Commute Groups (own university)

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/commute?destination=&time_from=&time_to=&day=&same_gender=` | verified | Viewer's university only, same-gender groups filtered by viewer's gender |
| POST | `/commute` | verified | Start a group |
| GET | `/commute/{id}` | verified, same university | Detail; members shown only to members |
| POST | `/commute/{id}/join` | verified, same university | Join request (gender rule enforced) |
| POST | `/commute/{id}/members/{user_id}/accept` | creator | Accept member → added to group chat |
| POST | `/commute/{id}/trips/{date}/status` | member | `started` / `completed` / `cancelled` |
| POST | `/ratings` | trip member | Rate a co-traveller |

### 8.8 Lost and Found (own university)

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/lost-found?kind=lost|found&category=&from=&q=` | verified | Viewer's university only |
| POST | `/lost-found` | verified | Post lost or found (found needs a verification question) |
| GET | `/lost-found/{id}` | verified, same university | Detail; answer only for poster |
| GET | `/lost-found/{id}/matches` | poster | Suggested matches (same university) |
| POST | `/lost-found/{id}/claim` | verified, same university | Claim a found item with `claim_answer` |
| PATCH | `/lost-found/{id}` | poster | Mark returned / closed |

### 8.9 Contact requests (shared by Marketplace, Rooms, Lost and Found)

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/contact-requests?box=inbox|sent` | auth | Requests on my items / requests I sent |
| POST | `/contact-requests/{id}/accept` | item owner | Accept → reveals private fields + opens conversation |
| POST | `/contact-requests/{id}/decline` | item owner | Decline |

### 8.10 Messages and Notifications

| Method | Path | Description |
|---|---|---|
| GET | `/conversations` | List |
| GET | `/conversations/{id}/messages` | History |
| POST | `/conversations/{id}/messages` | Send (only members) |
| GET | `/notifications` | List |
| POST | `/notifications/read` | Mark read |
| WS | `/ws` or Supabase Realtime channel `user:{id}` | Push |

### 8.11 Trust and Safety

| Method | Path | Guard | Description |
|---|---|---|---|
| POST | `/reports` | auth | `{target_type, target_id, reason, details}` |
| POST | `/blocks/{user_id}` / DELETE | auth | Block / unblock |
| GET | `/mod/queue?type=reports|ids|ai_flags` | moderator | Queue |
| POST | `/mod/actions` | moderator | `{action, target_type, target_id, reason, report_id?}` → writes `mod_actions` |
| GET | `/mod/audit-log` | moderator | Paginated audit log |
| POST | `/admin/universities` | admin | Add university + domains |
| POST | `/admin/documents` | admin | Upload PDF / URL → ingestion job |

### 8.12 Example Companion response

```json
{
  "id": "6c1f...",
  "label": "ai",
  "declined": false,
  "answer": "You can retake a course in which you got C+ or below. Only the higher grade counts toward your CGPA, and both attempts appear on the transcript.",
  "citations": [
    {
      "document_id": "a2e9...",
      "title": "BRACU Academic Rules and Regulations",
      "page": 14,
      "date": "2025-01-10",
      "url": "/companion/documents/a2e9...?page=14"
    }
  ],
  "office_contact": null,
  "cache_hit": false
}
```

Declined example:

```json
{
  "label": "ai",
  "declined": true,
  "answer": "I could not find this in BRACU's official documents I have indexed.",
  "citations": [],
  "office_contact": "Office of the Registrar, BRAC University"
}
```

---

## 9. Feature Flows

### 9.1 Sign up and verification

```mermaid
sequenceDiagram
    actor S as Student
    participant W as Web
    participant A as API
    participant DB as Postgres
    participant M as Email

    S->>W: Enter email (rafi@g.bracu.ac.bd)
    W->>A: POST /auth/otp/request
    A->>DB: lookup domain in university_domains
    A->>DB: store hashed OTP (10 min, 5 attempts)
    A->>M: send 6-digit code
    S->>W: Enter code
    W->>A: POST /auth/otp/verify
    A->>DB: create user, trust=verified, university=BRACU
    A->>DB: auto-join BRACU space
    A-->>W: session cookies
    W->>S: Onboarding (department, batch, skills)
    Note over S,A: No university email? Upload ID card, trust=pending, moderator reviews
```

### 9.2 View a profile and connect

```mermaid
sequenceDiagram
    actor R as Rafi (BRACU)
    actor N as Nabila (BUET)
    participant A as API
    R->>A: GET /users/nabila_buet
    A-->>R: Public fields only + locked rows ("Phone · Connect to see")
    R->>A: POST /connections {purpose: hackathon, message}
    A->>A: check connect_policy, blocks, daily limit
    A->>N: notification "Rafi wants to connect"
    N->>A: GET /users/rafi_bracu (sees Rafi's public profile)
    N->>A: POST /connections/{id}/accept
    A->>A: create conversation (origin = connection)
    A->>R: notification "Nabila accepted"
    R->>A: GET /users/nabila_buet
    A-->>R: Public + Connections fields (phone, WhatsApp, hometown)
```

### 9.3 Contact after accept (Marketplace, Rooms, Lost and Found)

```mermaid
sequenceDiagram
    actor B as Requester
    actor O as Owner
    participant A as API
    B->>A: POST /rooms/{id}/contact (message)
    A->>A: scope check (viewer's university tagged on the room)
    A->>O: notification "New request"
    O->>A: POST /contact-requests/{id}/accept
    A->>A: create conversation, reveal private fields to B
    A->>B: notification "Request accepted"
    B->>O: chat opens
```

### 9.4 Lost and found claim (own university)

1. Finder posts a `found` item with photo, campus spot and a **verification question** ("What is written on the back of the card?").
2. The matching job compares it with open `lost` items **from the same university** (same category, within 14 days) and writes `lost_found_matches` above a threshold. Owners of matching `lost` posts get a notification.
3. Owner claims the item and answers the question. **MVP:** the finder sees the answer and accepts or declines. **Later:** store the expected answer encrypted (pgcrypto with a server key) so the API can fuzzy match it and pre-score claims.
4. On accept, a conversation opens and the item closes.

### 9.5 Commute group (own university)

- A student creates a group (BRACU → Mirpur 10, 17:15, Sun to Thu, 3 seats, optional same-gender).
- Only BRACU students see it. Search: same university + destination text match + departure time within ±30 min.
- Members send a join request → creator accepts.
- On trip day, any member taps **Start trip** → `commute_trips.status=started`, visible to members. **Complete** ends it. Members rate each other and can report.

### 9.6 Item lifecycle (all four features)

```mermaid
stateDiagram-v2
    [*] --> active: create
    active --> reserved: owner reserves (marketplace only)
    reserved --> active: release
    active --> closed: sold / filled / returned / group ended
    reserved --> closed
    active --> expired: 30 days (worker)
    active --> hidden: mod or AI flag high
    hidden --> active: mod unhide
    hidden --> removed: mod remove
```

---

## 10. AI Campus Companion (RAG Pipeline)

### 10.1 Ingestion

```mermaid
flowchart LR
    U[Admin adds PDF or URL] --> J[jobs: ingest_document]
    J --> F[Fetch + checksum]
    F -->|unchanged| X[skip]
    F -->|new / changed| P[Parse<br/>PyMuPDF per page<br/>trafilatura for HTML]
    P --> C[Chunk<br/>heading aware<br/>400 to 600 tokens, 80 overlap<br/>keep page_start/page_end]
    C --> E[Embed<br/>bge-small / e5-small]
    E --> S[(doc_chunks)]
    S --> V[bump corpus_version<br/>invalidate cache]
```

Rules:

- Store `published_date` from the document (or `fetched_at` if unknown) so every citation shows a date.
- Keep `heading_path` so answers can say "Section 4.2 Retake Policy".
- Store `office_contact` per document for the decline message.
- Prefix embeddings correctly (`"passage: "` / `"query: "` for e5).

### 10.2 Query pipeline

```mermaid
flowchart TD
    Q[Question + university_id] --> N[Normalize]
    N --> CC{Semantic cache hit?<br/>cosine >= 0.95, same corpus_version}
    CC -->|yes| R1[Return cached answer]
    CC -->|no| RW[Optional query rewrite<br/>gpt-oss-20b]
    RW --> H[Hybrid retrieval<br/>vector top 20 + FTS top 20<br/>filtered by university_id]
    H --> RR[RRF merge + optional rerank<br/>keep top 5]
    RR --> G{Top score >= threshold?}
    G -->|no| D[Decline + office contact]
    G -->|yes| L[LLM answer<br/>gpt-oss-120b<br/>context = numbered chunks]
    L --> V[Validate<br/>every claim cites a chunk id<br/>cited ids exist in context]
    V -->|fail| D
    V -->|pass| O[Answer + citations<br/>title, page, date, link]
    O --> SC[Write cache + companion_queries]
```

### 10.3 Hybrid retrieval SQL

```sql
WITH vec AS (
  SELECT id, row_number() OVER (ORDER BY embedding <=> :q_emb) AS r
  FROM doc_chunks
  WHERE university_id = :uni
  ORDER BY embedding <=> :q_emb
  LIMIT 20
),
fts AS (
  SELECT id, row_number() OVER (ORDER BY ts_rank(content_tsv, q) DESC) AS r
  FROM doc_chunks, plainto_tsquery('english', :q_text) q
  WHERE university_id = :uni AND content_tsv @@ q
  LIMIT 20
)
SELECT c.*, COALESCE(1.0/(60+vec.r),0) + COALESCE(1.0/(60+fts.r),0) AS rrf
FROM doc_chunks c
LEFT JOIN vec ON vec.id = c.id
LEFT JOIN fts ON fts.id = c.id
WHERE vec.id IS NOT NULL OR fts.id IS NOT NULL
ORDER BY rrf DESC
LIMIT 5;
```

### 10.4 System prompt (answer step)

```text
You are UniVerse BD's Campus Companion for {university_name}.
Answer ONLY from the numbered SOURCES below. Each source has an id, document title, page and date.

Rules:
1. Every sentence of your answer must end with a citation like [S2].
2. If the sources do not clearly answer the question, reply exactly with: DECLINE
3. Do not use outside knowledge. Do not guess numbers, dates, fees or deadlines.
4. Be short: 2 to 5 sentences. Plain language. English unless the question is in Bangla.
5. If sources conflict, prefer the most recent date and say so.

SOURCES:
[S1] {title} · page {page} · {date}
{content}
...

QUESTION: {question}
```

Post-processing: parse `[S#]` markers into the `citations` array, drop answers with zero valid citations (convert to decline), and render citations as clickable chips that open the PDF at the page (`#page=14`).

### 10.5 Evaluation set (for the demo and SDG indicator)

- 40 to 60 questions per indexed university: 70% answerable, 30% intentionally not covered.
- Metrics: **correct citation rate** (target 90%+), **correct decline rate**, **answer accuracy** (manual), p50/p95 latency.
- Store as `eval/companion_{uni}.jsonl` and run with `pytest -m eval`.

---

## 11. AI Trust Features

Both run in the worker with local embeddings and rules. No LLM dependency. Orbit uses no AI at all (see 11.3).

### 11.1 Spam and scam flags (posts, Marketplace, Rooms)

| Signal | Example |
|---|---|
| Keyword/regex rules | "advance payment", "bkash first", "send money", phone numbers in body, external links to shorteners |
| Price anomaly | Marketplace price < 30% of the median for same category + condition; room rent < 40% of the median for that area |
| Velocity | > 5 items or > 10 posts in 1 hour from a new account |
| Near duplicate | cosine(embedding, other active item in the same feature) > 0.92 or same photo `phash` |
| Account age + trust | New and pending accounts weigh higher |

`flag_score` = weighted sum clipped to 0..1. Above **0.6** → AI report into mod queue. Above **0.85** → auto-hide pending review (logged as AI action).

### 11.2 Lost and found matching

```
score = 0.5 * cosine(lost_emb, found_emb)
      + 0.2 * (category match)
      + 0.15 * (color match)
      + 0.15 * time_proximity (seen_at within 7 days decays to 0)
candidates: same university_id, opposite kind, same category, seen_at within 14 days
threshold 0.55 → notify owner of the lost post
```

### 11.3 Orbit people search (no AI)

Plain, predictable filtering. Students see why someone appears (they match the filters), and nothing is ranked by a model.

```sql
-- Only fields the person has set to Public are used for filtering and returned.
SELECT u.id, u.handle, p.full_name, p.avatar_url, uni.short_name, p.headline,
       CASE WHEN p.field_visibility->>'department' = 'public' THEN d.code END  AS dept,
       CASE WHEN p.field_visibility->>'batch' = 'public' THEN p.batch END      AS batch,
       CASE WHEN p.field_visibility->>'skills' = 'public'
            THEN array_agg(DISTINCT s.name) END                                AS skills
FROM users u
JOIN profiles p        ON p.user_id = u.id
JOIN universities uni  ON uni.id = u.university_id
LEFT JOIN departments d ON d.id = p.department_id
LEFT JOIN user_skills us ON us.user_id = u.id
LEFT JOIN skills s       ON s.id = us.skill_id
WHERE u.trust = 'verified'
  AND p.discoverable
  AND u.id <> :me
  AND NOT EXISTS (SELECT 1 FROM blocks b
                  WHERE (b.blocker_id = :me AND b.blocked_id = u.id)
                     OR (b.blocker_id = u.id AND b.blocked_id = :me))
  AND (:university IS NULL OR u.university_id = :university)
  AND (:department IS NULL OR (p.department_id = :department AND p.field_visibility->>'department' = 'public'))
  AND (:looking_for IS NULL OR (:looking_for = ANY (p.looking_for) AND p.field_visibility->>'looking_for' = 'public'))
  AND (:skill IS NULL OR p.field_visibility->>'skills' = 'public' AND EXISTS (SELECT 1 FROM user_skills x JOIN skills y ON y.id = x.skill_id
                                 WHERE x.user_id = u.id AND y.name = :skill))
  AND (:q IS NULL OR p.search_tsv @@ plainto_tsquery('simple', :q))
GROUP BY u.id, p.user_id, uni.short_name, d.code
ORDER BY u.last_seen_at DESC NULLS LAST, u.id
LIMIT 20;   -- keyset pagination on (last_seen_at, id)
```

Each result card links to the full profile (`/u/{handle}`), where the Connect button lives. Connect requests are limited to 20 per day per user to stop spam.

---

## 12. Security, Privacy and Moderation

| Concern | Control |
|---|---|
| OTP abuse | 3 requests / 15 min per email, 10 / hour per IP, 5 attempts per code, 10 min expiry, codes hashed |
| Session | JWT access 15 min + rotating refresh token, httpOnly + Secure + SameSite=Lax cookies, CSRF token on mutating routes |
| Verification integrity | Domain allowlist per university. ID scans in private bucket, signed URLs (60 s), deleted 7 days after decision |
| Data minimisation | Gender only for same-gender commute/rooms and never shown. University email never shown. Phone, WhatsApp and personal email can be Connections or Only me, never Public. Exact address only after accept |
| Profile visibility | Per-field visibility enforced in one server-side serializer; "View as" uses the same code path, so the preview cannot lie; tests cover every field at every level |
| Authorization | Service-layer checks on every query (owner, member, accepted request, not blocked). Optionally mirror with Supabase RLS |
| University scoping | Rooms filtered by the lister's chosen universities; Commute and Lost and Found by the poster's university, set server-side. All through `scope.visible()`; out-of-scope access returns 404; covered by integration tests |
| Uploads | MIME sniffing, 5 MB limit, image re-encode (strips EXIF/GPS), max 6 photos per item |
| Input | Pydantic validation, HTML sanitised (bleach) on render, markdown subset only |
| Prompt injection | Companion only reads admin-ingested documents, never user posts. Output must cite. No tools for the LLM |
| Audit | `mod_actions` append-only (revoke UPDATE/DELETE from app DB role) |
| Money | No payments in MVP. Banner on marketplace: "Never pay in advance. Meet on campus." |
| Abuse response | Report button everywhere → queue → hide / remove / warn / suspend. Suspension blocks posting and requests |
| Secrets | Env vars only, never in repo. Separate keys for dev and prod |

---

## 13. Repository Structure

Monorepo with pnpm workspaces (web) + uv (Python).

```
universe-bd/
├── apps/
│   ├── web/                          # Next.js 16.4 + React 19.3 + Astryx + Tailwind 4.3
│   │   ├── app/
│   │   │   ├── (marketing)/page.tsx  # Landing: Watermelon hero, Magic UI marquee
│   │   │   ├── (auth)/sign-up/ verify/ id-upload/
│   │   │   ├── (app)/home/ u/ me/ connections/ spaces/ orbit/ companion/ marketplace/ rooms/ commute/ lost-found/
│   │   │   │         messages/ profile/ settings/
│   │   │   ├── (staff)/mod/ admin/
│   │   │   └── layout.tsx
│   │   ├── components/
│   │   │   ├── astryx/               # wrappers around Astryx primitives (Button, Card, TrustBadge)
│   │   │   ├── showcase/
│   │   │   │   ├── magicui/ animateui/ uiverse/ watermelon/
│   │   │   │   ├── cultui/ skiperui/ vengeanceui/ uilora/
│   │   │   ├── features/             # PostCard, ItemCard, RoomCard, CommuteCard, LostFoundCard,
│   │   │   │                         # ScopeBanner, CitationChip, PersonCard, ProfileHeader,
│   │   │   │                         # ProfileSection, LockedField, VisibilitySelect, ConnectButton, OtpForm
│   │   │   └── illustrations/        # ForgeUI SVGs
│   │   ├── lib/ api.ts  queries/  schemas/ (zod)  auth.ts
│   │   ├── styles/ tokens.css (blue theme)  globals.css (Tailwind @theme)
│   │   ├── proxy.ts                  # Next.js 16 replacement for middleware.ts: auth + verified redirects
│   │   ├── next.config.ts            # cacheComponents: true
│   │   └── theme/ astryx-theme.ts
│   ├── api/                          # FastAPI
│   │   ├── app/
│   │   │   ├── main.py
│   │   │   ├── core/ config.py security.py deps.py ratelimit.py
│   │   │   ├── db/ session.py base.py
│   │   │   ├── models/               # SQLAlchemy
│   │   │   ├── schemas/              # Pydantic, one module per feature
│   │   │   ├── routers/ auth.py verify.py spaces.py profiles.py connections.py orbit.py companion.py
│   │   │   │            marketplace.py rooms.py commute.py lost_found.py contact_requests.py
│   │   │   │            messages.py notifications.py reports.py mod.py admin.py
│   │   │   ├── services/ otp.py storage.py scope.py photos.py profile_view.py people_search.py flags.py lost_found_match.py
│   │   │   └── ai/ embeddings.py retrieval.py companion.py prompts.py
│   │   ├── alembic/
│   │   └── tests/
│   └── worker/                       # job runner (shares api package)
│       ├── run.py
│       └── jobs/ ingest_document.py embed_item.py flag_content.py expire_items.py match_lost_found.py
├── packages/
│   └── shared/                       # OpenAPI generated TS client
├── data/
│   ├── seeds/ universities.sql domains.sql spaces.sql demo_users.sql
│   └── docs/ du/ buet/ bracu/ sust/ nsu/  # source PDFs for ingestion
├── eval/ companion_du.jsonl  companion_buet.jsonl  companion_bracu.jsonl  companion_sust.jsonl  companion_nsu.jsonl
├── .github/workflows/ ci.yml
├── docker-compose.yml                # local postgres+pgvector, api, worker
└── README.md
```

Generate the TS client from FastAPI's OpenAPI (`openapi-typescript`) so frontend types never drift.

---

## 14. Environment Variables

**apps/api/.env**

```bash
DATABASE_URL=postgresql+asyncpg://...supabase.co:5432/postgres
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=...
STORAGE_BUCKET_PUBLIC=item-photos
STORAGE_BUCKET_PRIVATE=id-scans
JWT_SECRET=...
JWT_ACCESS_TTL_MIN=15
JWT_REFRESH_TTL_DAYS=7
OTP_TTL_MIN=10
EMAIL_PROVIDER=resend
RESEND_API_KEY=...
EMAIL_FROM="UniVerse BD <no-reply@universebd.app>"
GROQ_API_KEY=...
GROQ_ANSWER_MODEL=openai/gpt-oss-120b
GROQ_REWRITE_MODEL=openai/gpt-oss-20b
EMBEDDING_MODEL=intfloat/multilingual-e5-small
COMPANION_MIN_SCORE=0.45
COMPANION_CACHE_SIM=0.95
CORS_ORIGINS=https://universebd.app,http://localhost:3000
SENTRY_DSN=...
```

**apps/web/.env.local**

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000/v1
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...     # realtime only
NEXT_PUBLIC_SENTRY_DSN=...
```

Check Groq's model list before the build (`GET /openai/v1/models`), since Groq retires models often. Keep model IDs in env vars only, never hard-coded.

---

## 15. Deployment and DevOps

```mermaid
flowchart LR
    GH[GitHub repo] -->|push main| CI[GitHub Actions<br/>lint, typecheck, pytest, build]
    CI --> V[Vercel<br/>apps/web]
    CI --> R[Render / Railway<br/>apps/api + apps/worker]
    R --> SB[(Supabase<br/>Postgres + pgvector + Storage + Realtime)]
    R --> GQ[Groq API]
    R --> RS[Resend]
```

- **Local:** `docker compose up` (`pgvector/pgvector:pg17` image to match Supabase, api on :8000, worker), `pnpm dev` for web.
- **Migrations:** `alembic upgrade head` runs on API deploy.
- **Seeds:** the 5 demo universities (DU, BUET, BRACU, SUST, NSU), their domains, departments, default spaces, 20 to 25 demo users (4 to 5 per university) with skills, sample items in all four features for every university, plus one room tagged for DU and BUET and one tagged for BRACU and NSU.
- **Cold start note:** Free API hosts sleep. Ping `/health` before the demo, or use a keep-alive cron.
- **Embedding model in production:** load once at startup (about 130 MB RAM for small models). If the host is too small, use a hosted embedding API and keep the same dimension.

---

## 16. 10 Day Build Plan

| Day | Backend | Frontend (Astryx + showcase) | Done when |
|---|---|---|---|
| **1** | Repo, docker, Supabase project, Alembic, core tables (universities, users, profiles, otp, verifications). Lock all versions (`uv lock`, `pnpm-lock.yaml`) | Astryx scaffold, blue theme tokens wired into Astryx + Tailwind, app shell, landing skeleton | Local stack runs, every page shows the blue theme in light and dark |
| **2** | OTP request/verify, JWT, ID upload, `/me`, profile tables + `profile_view` serializer, seeds | Sign up, OTP, ID upload, onboarding (fills core profile fields), profile editor with visibility selectors | A BRACU email gets verified end to end; profile shows correctly as owner and as stranger |
| **3** | Spaces, posts, comments, reactions, FTS, resource tag | Feed, space page, post detail, Animate UI tabs | Post in BRACU CSE space |
| **4** | Connections (send, accept, decline, cancel, remove), Orbit people search, conversations | Profile page with Connect button and locked rows, "View as" preview, Orbit page, requests inbox, chat | Connect across universities; Connections-only fields appear after accept and disappear after remove |
| **5** | Shared pieces (`item_photos`, `contact_requests`, `scope.py`), Marketplace, Rooms and Roommates | Marketplace pages (all universities), Rooms pages with scope banner and "Which university is this place for?" picker, contact request inbox | SUST student sees a BRACU textbook; a BRACU student does **not** see a room listed for DU and BUET; a BUET student **does** |
| **6** | Commute Groups (join, gender rule, trips), Lost and Found (claim, matching job), auto-expire worker | Commute pages, Lost and Found pages with Lost / Found tabs | All four features work with correct scoping |
| **7** | Ingestion job, chunking, embeddings, DU, BUET, BRACU, SUST and NSU indexed | Companion page, university picker, Uiverse loader | Chunks in pgvector |
| **8** | Retrieval, prompt, citation validation, decline, cache, eval set | Citation chips, PDF viewer at page, AI/official/student labels | 90%+ citation rate on eval |
| **9** | Reports, blocks, mod queue, mod actions + audit log, AI flags | Report dialog, mod dashboard, privacy settings, empty states (ForgeUI) | Reported listing hidden and logged |
| **10** | Deploy, health checks, rate limits, Sentry | Landing polish (Magic UI marquee, number ticker, Watermelon pricing/footer), mobile QA | Demo script runs on production URL |

**Cut list if behind:** ratings, live trip status (keep start/complete only), query rewrite, reranker, realtime (fall back to polling), Vengeance/Skiper effects.

---

## 17. Testing and Demo Checklist

### Tests

- **Unit:** OTP hashing/expiry, domain matching, listing attribute validation, flag scoring, lost and found match scoring, citation parser.
- **API integration (pytest + httpx + test DB):** unverified user cannot post, contact hidden before accept, blocked user cannot see an item, mod action writes audit row.
- **Profile visibility tests (must pass before demo):** for every field and every level, check what owner, connection, other student, blocked user and unverified user receive in the JSON; phone/WhatsApp/personal email cannot be set to Public; removing a connection hides Connections-only fields again; "View as" output equals the real response for that relation.
- **Scoping tests (must pass before demo):**
  - Rooms: a room tagged for A and C is visible to A and C students, 404 for B; B cannot request contact; creating with 0 or 4 universities fails; editing tags changes who can see it immediately.
  - Commute and Lost and Found: a student from university B gets an empty list and a 404 on a university A item, cannot join or claim; a client-sent `university_id` is ignored on create.
  - Marketplace: items from university A **are** visible to university B.
- **Companion eval:** `pytest -m eval` reports citation rate, decline accuracy, latency.
- **E2E (Playwright):** the 8-step demo flow below on a mobile viewport.
- **Accessibility:** Astryx components plus a quick axe pass on every page; showcase animations respect `prefers-reduced-motion`.

### Demo flow (matches the pitch video with "Rafi")

1. Sign up with a BRACU email, enter OTP, profile shows **Verified**.
2. In Orbit, filter by BUET + Figma; open Nabila's profile (Public details, locked "Phone · Connect to see"); send a Connect request; switch to Nabila and accept; back as Rafi, her phone and WhatsApp now show and chat is open. Show the "View as" preview on Rafi's own profile.
3. Ask the Companion about retakes; click the citation; PDF opens on the cited page.
4. Ask an uncovered question; it declines and names the office.
5. In Marketplace, filter by SUST and reserve a used textbook from a SUST seller (cross-university, cross-city).
6. Post a flat in Palashi and tag it for DU and BUET. Switch to a BUET student: it appears. Switch to a BRACU student: it does not. As the BUET student, request contact; the address appears after the owner accepts.
7. In Lost and Found, see the suggested match for a lost ID card and claim it by answering the finder's question.
8. Report a suspicious marketplace item; switch to moderator; hide it; show the audit log entry.

---

## 18. Metrics and SDG Indicators

| Metric | Source (SQL) |
|---|---|
| Verified students | `count(*) FROM users WHERE trust='verified'` |
| Weekly actives | distinct users with post/listing/request/query in last 7 days |
| Cross-campus connections | accepted `connections` where the two universities differ |
| Profile completeness | share of verified users with headline, skills and at least one link |
| Activation (gate 60%) | verified users with at least 1 meaningful action in first 7 days |
| **SDG 4.3 access:** Companion correct citation rate (90%+), share of first-year users | `eval` results, `profiles.batch` |
| **SDG 4.3 affordability:** marketplace items sold and rooms filled per month, Tk saved vs new price | `marketplace_items`, `room_listings` closed |
| Cross-campus trades | marketplace contact requests accepted where buyer and seller universities differ |
| **SDG 4.3 equal access by sex:** active users, rooms and commute groups by sex, safety reports per 1,000 items | aggregated only, never per user |
| **SDG 4.4 skills:** connections made for hackathon / research / startup purposes, cross-campus teams formed | `connections.purpose` |

Build a simple `/admin/metrics` page (Astryx table + Magic UI number ticker) for the judges.

---

## 19. Risks and Open Questions

| Risk | Mitigation |
|---|---|
| Broad scope in 10 days | Four separate item features, but shared photos, contact requests, scope helper and messaging. Commute trip status and ratings are first on the cut list |
| Astryx (StyleX, beta) vs Tailwind showcase components clash | Astryx for app UI, Tailwind components scoped to landing and isolated wrappers, single token source |
| Cold start | Launch per campus. Orbit and Marketplace work across universities from day one; campus-scoped features fill up as each campus joins |
| Lister tags a room for a university far from the place, to reach more students | Max 3 tags, area shown on every card, report reason `misleading`, moderators can remove a tag (logged) |
| Scams and fake accounts | Verified-only posting, contact after accept, AI flags, one-tap report |
| Wrong AI answers | Official documents only, mandatory citations, decline threshold, document dates |
| Free tier limits (Groq rate limits, host sleep) | Semantic cache, retry with backoff, keep-alive ping before demo |
| Universities without student email | ID card + manual review; later, campus ambassador vouching |

**Open questions**

- Are the official policy PDFs for DU, BUET, BRACU, SUST and NSU in hand (academic rules, fees, retake, grading)?
- What are the student email domains for DU, BUET and SUST, and is `northsouth.edu` right for NSU students?
- What proof is accepted where a university has no student email?
- Run the student survey (100+ across 4+ universities) and 10 interviews before 9 December; replace assumed prices with real ones.
- Permission to use university names and logos on the landing page.
