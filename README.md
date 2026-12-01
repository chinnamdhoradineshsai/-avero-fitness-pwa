# AVERO

**By RaynTech** — *Move Better. Grow Stronger.*

AVERO is a premium, privacy-first fitness and activity management web application built with semantic HTML5, modular CSS3, Vanilla ES6+ JavaScript, local-first storage, and optional Supabase + Google OAuth cloud synchronization.

---

## Project Structure

```text
AVERO/
├── index.html                  # Main application shell
├── manifest.webmanifest        # PWA manifest
├── sw.js                       # Service worker lifecycle foundation
├── package.json                # Node scripts (`npm start`, `npm test`)
├── server.js                   # Optional hardened static Node.js server
├── render.yaml                 # Render Static Site deployment blueprint + security headers
├── README.md                   # Project overview & quickstart
├── .gitignore                  # Excludes local credential overrides
│
├── assets/
│   ├── icons/                  # Brand & PWA vector icons
│   └── images/                 # Built-in fitness photography, 9 studio 3D plates (assets/images/3d/), 12 exercise preview JPGs (assets/images/previews/; mapped across 26 exercises, 79 honest placeholders), and 32 real food photographs (assets/images/food/)
│
├── css/
│   ├── reset.css               # Base CSS reset & reduced-motion support
│   ├── variables.css           # Charcoal (#171917/#222522) & Neon Lime (#B7F23B/#D2FF65) design tokens
│   ├── global.css              # Base typography & accessibility helpers
│   ├── layout.css              # Shell, sidebar, workspace, containers, 12-col grids
│   ├── components.css          # Reusable UI components
│   ├── completion-popup.css    # Celebration popup styling
│   ├── completion-settings.css # Completion experience settings styling
│   ├── animations.css          # Subtle view & toast entrance transitions
│   ├── features/               # Feature CSS (edit-plan, exercise-3d, exercise-demonstrations, exercise-flip-cards, exercise-library, notifications, nutrition, scroll-animations, themes, backgrounds, custom-checkbox, personalization)
│   ├── responsive.css          # Mobile-first responsive & 12-col desktop breakpoints
│   └── redesign.css            # Studio editorial layout, hero display typography, ticker & photo frames
│
├── js/
│   ├── app.js                  # Entry point, auth/cloud init, router & reminder startup
│   ├── router.js               # Hash-based client-side router
│   ├── config/
│   │   ├── app.config.js       # Brand metadata, routes, privacy/safety copy
│   │   └── supabase.config.js  # Public Supabase project URL & anon key placeholders
│   ├── auth/
│   │   ├── auth.service.js     # Google OAuth & session persistence via Supabase SDK
│   │   └── auth.ui.js          # Reusable Google Sign-In button & account card
│   ├── components/             # Reusable UI modules (navbar, landing-view, card, exercise-3d-model, exercise-flip-card, exercise-card, exercise-demonstration, exercise-guide-modal, experience-review-modal, completion-popup, custom-checkbox, modal, forms, progress, statusBanner, emptyState, toast)
│   ├── pwa/                    # PWA installation, connectivity, sync queue & SW registration
│   └── pages/                  # Views (home, workouts, edit-plan, stretching, session, activity, nutrition, progress, history, library, exercise-library, exercise-details, builder, journal, recovery, backup, appearance, completion-settings, profile, settings, onboarding)
│   ├── services/               # Core logic (storage, profile, character-selection, workout, plan-editor, experience-review, exercise-visual, exercise-library, stretching, scroll-animation, notification, reminder, background, personalization, walking, nutrition, analytics, achievement, backup, theme, font, sound, completion, image-storage, calendar, library, routine, journal, performance, recovery, device-integration, dashboard, cloud-sync)
│   ├── data/                   # Offline exercise catalog (105 exercises), exercise-videos registry, details, nutrition guide & weekly workout plans
│   └── utils/                  # Focused helpers (dom, date, validation, helpers, illustrations, food-illustrations)
│
├── database/
│   ├── README.md               # Migration execution order
│   ├── schema.sql              # Consolidated database schema reference
│   ├── migrations/             # Numbered 001–034 table & column scripts
│   ├── functions/              # Triggers (updated_at_trigger.sql)
│   └── policies/               # Row Level Security (rls_policies.sql)
│
├── tests/
│   └── run-audit.mjs           # Reproducible automated verification suite (`npm test`)
│
├── privacy/
│   ├── privacy-policy.html     # Standalone Privacy & Safety policy page
│   └── terms-of-service.html   # Standalone Terms of Service page
│
└── docs/
    ├── PROJECT_STRUCTURE.md    # Architecture & folder responsibilities
    ├── DATABASE_GUIDE.md       # Database tables & RLS guide
    ├── SUPABASE_SETUP.md       # Step-by-step Supabase & Google OAuth guide
    ├── DEPLOYMENT.md           # HTTPS hosting, security headers & PWA deployment guide
    ├── TESTING_REPORT.md       # Stage 9 QA, security & verification report
    ├── STAGE_10_IMPLEMENTATION_REPORT.md # Stage 10 expansion report
    ├── STAGE_11_IMPLEMENTATION_REPORT.md # Stage 11 guidance & gym mode report
    ├── STAGE_13_IMPLEMENTATION_REPORT.md # Stage 13 walking & nutrition report
    ├── STAGE_14_UI_UX_REPORT.md          # Stage 14 visual polish report
    ├── ADAPTIVE_AND_PERSONALIZATION_REPORT.md # Adaptive plans, library & personalization report
    ├── EXERCISE_LIBRARY_3D_REPORT.md     # 3D demonstrations, flip cards, 77-exercise library & detail view report
    ├── CORRECTIONS_AND_3D_VERIFICATION_REPORT.md # 3D flip animations, humanoid models, scroll reveal & daily notifications report
    ├── PRODUCTION_READINESS_REPORT.md    # Stage 12 QA, security & optimization report
    ├── PUBLIC_LAUNCH_CHECKLIST.md        # Pre-launch operational checklist
    └── TROUBLESHOOTING.md      # Common issues & debugging steps
```

---

## How to Start the Application

Because AVERO uses native ES6 modules and a Service Worker, serve the repository over HTTP/HTTPS (do not open `index.html` directly with `file://`):

```bash
npx serve .
```

Or with Python:

```bash
python -m http.server 8080
```

Then open the printed `http://localhost:...` address in your browser.

---

## Supabase & Database Setup

- **Authentication & Credentials:** Follow [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md) to create a Supabase project, configure Google OAuth, and update `js/config/supabase.config.js` with your public URL and anon key.
- **SQL Migrations:** All PostgreSQL tables, triggers, and RLS policies are split into numbered files inside [`database/`](database/README.md). Execute `001` through `034` in order, followed by `database/functions/updated_at_trigger.sql` and `database/policies/rls_policies.sql`, in Supabase's **SQL Editor** (see [`database/README.md`](database/README.md) for the full numbered list of `24` tables).
- **Automated Verification (`npm test`):** Run `node tests/run-audit.mjs` (zero third-party test runner required) to validate syntax, ES6 exports, SW coverage, 105-exercise metadata/3D keyframes, SQL `001–034` RLS policies, and production server headers.

---

## Troubleshooting

See [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md) for step-by-step guidance on module errors, Supabase setup, Google OAuth redirects, notification permissions, and local storage recovery.

---

## Development Stages

- **Stage 1:** Project Foundation & Architecture *(Completed)*
- **Stage 2:** Complete UI/UX and Design System *(Completed)*
- **Stage 3:** First-Time Onboarding and User Profile *(Completed)*
- **Stage 4:** Supabase Authentication and Workout Engine *(Completed)*
- **Stage 5:** Personalized Fitness Plan, Walking, Reminders & Clean Project Reorganization *(Completed)*
- **Stage 6:** Progress Analytics, Workout History, Monthly Calendar, Achievements, Backup & Privacy *(Completed)*
- **Stage 7:** Progressive Web App, Offline Support, Pending Sync Queue & Deployment Readiness *(Completed)*
- **Stage 8:** Personalization, Themes, Fonts, Completion Sounds & Private Local Images *(Completed)*
- **Stage 9:** Final Testing, Security & Quality Assurance *(Completed)*
- **Task Completion Celebration System:** Customisable Celebration Popups, Rotating Messages & 7 Original Per-Event Sounds *(Completed)*
- **Stage 10:** Smart Weekly Calendar, Exercise Library, Smart Rest Timer, Yearly Progress Insights, Achievements, Music Shortcuts, Energy Check-In, Custom Workout Builder, Workout Journal & Customizable Dashboard *(Completed)*
- **Stage 11:** Detailed Form Guidance, Rule-Based Exercise Replacement, Performance Tracking, Dedicated Gym Mode, Optional Fitness Device Integration & Recovery/Mobility Centre *(Completed)*
- **Stage 13:** Smart Walking & Step Tracker, Custom Duration Plans (updated cleanly to safe 15m–2h presets), Strict Allergy-Safe AVERO Nutrition, Food Journal & Hydration *(Completed)*
- **Stage 14:** Premium Responsive UI/UX Elevation, Accessibility, Touch Targets & Visual Craft *(Verified)*
- **Stage 12 & Final Quality Audit:** Weekly Split Expansion (105 exercises), Daily Stretching System, Confirmed Progression Reviews, Render/Supabase Readiness & Audit *(See [`docs/FINAL_AUDIT_REPORT.md`](docs/FINAL_AUDIT_REPORT.md))*

## Implementation Reports

- [Final Quality Audit Report](docs/FINAL_AUDIT_REPORT.md)
- [Manual Browser & Supabase Testing Checklist](docs/MANUAL_TESTING_CHECKLIST.md)
- [Project Structure & Architecture](docs/PROJECT_STRUCTURE.md)
- [Database Guide](docs/DATABASE_GUIDE.md)
- [Deployment & Render Guide](docs/DEPLOYMENT.md)
- [Stage 10 Implementation Report](docs/STAGE_10_IMPLEMENTATION_REPORT.md)
- [Stage 11 Implementation Report](docs/STAGE_11_IMPLEMENTATION_REPORT.md)
- [Stage 13 Implementation Report](docs/STAGE_13_IMPLEMENTATION_REPORT.md)
- [Stage 14 UI/UX Report](docs/STAGE_14_UI_UX_REPORT.md)
- [Production Readiness Report](docs/PRODUCTION_READINESS_REPORT.md)
- [Public Launch Checklist](docs/PUBLIC_LAUNCH_CHECKLIST.md)
