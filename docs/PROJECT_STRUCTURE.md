# AVERO Project Structure & Architecture

AVERO follows a strict separation of concerns across HTML, CSS, JavaScript ES Modules, SQL migrations, and Markdown documentation.

## Folder Breakdown

```text
AVERO/
├── index.html                  # Application shell (HTML markup only)
├── manifest.webmanifest        # PWA installability metadata
├── sw.js                       # Service worker lifecycle foundation
├── package.json                # Node scripts (`npm start`, `npm test`)
├── server.js                   # Optional hardened Node.js static server
├── render.yaml                 # Render Static Site deployment blueprint + security headers
├── README.md                   # Entry documentation & quickstart
├── .gitignore                  # Excludes local credential overrides
│
├── assets/
│   ├── icons/                  # Vector SVG + PNG (192, 512, maskable-512) PWA icons
│   └── images/                 # Built-in fitness photography, 9 3D studio renders (assets/images/3d/), 12 exercise preview JPGs (assets/images/previews/), and 32 verified food photos (assets/images/food/) (separate from user IndexedDB photos)
│
├── css/
│   ├── reset.css               # Base browser reset & reduced-motion support
│   ├── variables.css           # Charcoal & Neon-Lime design tokens (colors, spacing, radii, typography)
│   ├── global.css              # Base typography, code style, skip link, [hidden]
│   ├── layout.css              # App shell, workspace, containers, 12-col grids, policy shell
│   ├── components.css          # Reusable UI primitives (cards, modals, calendar, tabs, achievements)
│   ├── completion-popup.css    # Celebration popup styles & readability overlays
│   ├── completion-settings.css # Completion experience personalization layout
│   ├── animations.css          # Subtle view & toast entrance transitions
│   ├── features/               # Feature-level CSS (edit-plan, exercise-3d, exercise-demonstrations, exercise-flip-cards, exercise-library, notifications, nutrition, scroll-animations, themes, backgrounds, custom-checkbox, personalization)
│   ├── responsive.css          # Mobile-first & 12-col desktop breakpoints (640px, 768px, 1024px, 1280px)
│   └── redesign.css            # Studio editorial layout, display headings, lime ticker & photo frames
│
├── js/
│   ├── app.js                  # Entry point, auth/cloud bootstrap, router & reminders
│   ├── router.js               # Hash-based client router
│   ├── config/
│   │   ├── app.config.js       # Brand metadata, route table, privacy/safety copy
│   │   └── supabase.config.js  # Public Supabase URL & anon key placeholders
│   ├── auth/
│   │   ├── auth.service.js     # Google OAuth & Supabase session management
│   │   └── auth.ui.js          # Reusable Google Sign-In button & account card
│   ├── components/             # Pure reusable UI builders (cards, exercise-3d-model, exercise-flip-card, exercise-card, exercise-demonstration, custom-checkbox, experience-review-modal, exercise-guide-modal, landing-view, completion-popup, modals, forms, progress, statusBanner, toasts)
│   ├── pwa/
│   │   ├── sw-register.service.js  # Service worker registration & safe update activation
│   │   ├── install.service.js      # beforeinstallprompt capture & manual install steps
│   │   ├── connectivity.service.js # Browser online/offline + network request failure tracking
│   │   └── sync-queue.service.js   # Deduplicated offline pending-sync queue
│   ├── pages/
│   │   ├── home.js             # Personalized dashboard & Dual Daily Goals
│   │   ├── workouts.js         # Weekly 7-day non-consecutive split & duration selector (15m–2h)
│   │   ├── edit-plan.js        # Permanent Edit Plan workspace (add, remove, replace, reorder, restore, equipment)
│   │   ├── stretching.js       # Daily Mon–Sun stretching routines & categorized mobility hub
│   │   ├── session.js          # Active exercise runner, Warm-Up/Main/Cool-Down/Stretch tracking & rest timer
│   │   ├── activity.js         # Smart walking dashboard, steps & milestone tracker
│   │   ├── nutrition.js        # Allergy-safe food guidance, journal & hydration
│   │   ├── progress.js         # Experience & Plan Progress dashboard, analytics, calendar & achievements
│   │   ├── history.js          # Filterable workout history & detailed session view
│   │   ├── library.js          # Re-exports exercise-library.js (105-exercise flip-card directory)
│   │   ├── exercise-library.js # Searchable 105-exercise flip-card library & movement filters
│   │   ├── exercise-details.js # Dedicated #exercise-details/<id> view (3D + YouTube + Add to Plan)
│   │   ├── backup.js           # JSON export/import, conflict review & data deletion
│   │   ├── profile.js          # Profile editor & Supabase sync status
│   │   ├── settings.js         # Plan duration, availability, walking & reminder settings
│   │   ├── appearance.js       # 6 themes, 8-token palette editor, dark/light backgrounds, fonts & checkboxes
│   │   ├── completion-settings.js # Completion popup presets, per-event popup triggers, accent & sounds
│   │   └── onboarding.js       # First-time setup wizard (experience background + starting level)
│   ├── services/
│   │   ├── storage.service.js      # Isolated localStorage wrapper
│   │   ├── profile.service.js      # Profile schema normalization & preferences
│   │   ├── character-selection.service.js # Automatic gender -> 3D character mapping & shared anatomical rig profiles
│   │   ├── workout.service.js      # Exercise filtering, schedule builder & timer state
│   │   ├── plan-editor.service.js  # Editable 7-day plan, snapshot restore & Supabase sync
│   │   ├── experience-review.service.js # Monthly & halfway review scheduling + readiness advisor
│   │   ├── exercise-library.service.js  # Categorized search & tutorial registry helpers
│   │   ├── exercise-visual.service.js   # Studio 3D render mapping, support objects & 4-phase motion data
│   │   ├── scroll-animation.service.js  # IntersectionObserver 3D section/card scroll flip animations
│   │   ├── notification.service.js      # 6-channel timezone-aware daily reminders & SW notifications
│   │   ├── background.service.js   # Dark/Light gallery, blur/overlay/opacity & route-scoped backgrounds
│   │   ├── personalization.service.js   # Coordinated visual customization & resets
│   │   ├── walking.service.js      # Step logging, goal setting & weekly summaries
│   │   ├── reminder.service.js     # Open-app reminder scheduler & Notification API wrapper
│   │   ├── analytics.service.js    # Weekly/monthly analytics & monthly calendar data
│   │   ├── achievement.service.js  # Real-activity milestone evaluation & sync
│   │   ├── backup.service.js       # Versioned JSON export, schema validation & restore
│   │   ├── theme.service.js        # Dark/light/system modes, 8-token palettes & custom themes
│   │   ├── font.service.js         # Local font stacks & accessible text sizing
│   │   ├── sound.service.js        # Web Audio API completion chimes & deduplication
│   │   ├── completion.service.js   # Completion messages, popup styles & per-event triggers
│   │   ├── image-storage.service.js# IndexedDB private image validation, compression & storage
│   │   ├── stretching.service.js   # Mon–Sun daily stretching routines & separate stretch logs
│   │   └── cloud-sync.service.js   # Supabase RLS-scoped queries & deletion
│   ├── data/
│   │   ├── exercises.js        # Offline exercise catalog (105 exercises across Beginner/Intermediate/Experienced)
│   │   ├── exercise-details.js # Movement categories, muscles, safer variations & stretch roles
│   │   ├── exercise-videos.js  # Separate curated YouTube tutorial registry (zero fabricated links)
│   │   └── workout-plans.js    # 7-day non-consecutive weekly split, plan horizons & 15m–2h pacing breakdowns
│   └── utils/                  # Pure helpers (dom, date, validation, helpers)
│
├── database/
│   ├── README.md               # SQL migration execution order
│   ├── schema.sql              # Consolidated table & security reference
│   ├── migrations/             # Numbered 001–034 table & column migrations
│   ├── functions/              # Database trigger functions
│   └── policies/               # Row Level Security (RLS) policies
│
├── tests/
│   └── run-audit.mjs           # Reproducible automated verification suite (`npm test`)
│
├── privacy/
│   ├── privacy-policy.html     # Complete Privacy Policy & Safety Guidance
│   └── terms-of-service.html   # Terms of Service & Non-Medical Activity Guidance
│
└── docs/
    ├── FINAL_AUDIT_REPORT.md       # Complete codebase QA, security, asset & deployment audit
    ├── MANUAL_TESTING_CHECKLIST.md # Live Supabase, Google OAuth & device verification checklist
    ├── PROJECT_STRUCTURE.md    # This architecture guide
    ├── DATABASE_GUIDE.md       # Database tables, RLS & server-side deletion requirements
    ├── SUPABASE_SETUP.md       # Supabase & Google OAuth setup instructions
    ├── DEPLOYMENT.md           # HTTPS hosting, security headers, scope & OAuth checklist
    ├── TESTING_REPORT.md       # Stage 9 QA, security & verification report
    ├── STAGE_10_IMPLEMENTATION_REPORT.md # Stage 10 report
    ├── STAGE_11_IMPLEMENTATION_REPORT.md # Stage 11 report
    ├── STAGE_13_IMPLEMENTATION_REPORT.md # Stage 13 Smart Walking & Nutrition report
    ├── STAGE_14_UI_UX_REPORT.md          # Stage 14 UI/UX elevation report
    ├── ADAPTIVE_AND_PERSONALIZATION_REPORT.md # Adaptive plan system & personalization report
    ├── EXERCISE_LIBRARY_3D_REPORT.md # 3D demonstrations, flip cards, 77-exercise library & detail view report
    ├── CORRECTIONS_AND_3D_VERIFICATION_REPORT.md # 3D flip animations, humanoid models, scroll reveal & daily notifications report
    ├── PRODUCTION_READINESS_REPORT.md    # Stage 12 audit & readiness report
    ├── PUBLIC_LAUNCH_CHECKLIST.md        # Pre-launch operational checklist
    └── TROUBLESHOOTING.md      # Common errors & debugging guide
```

## Architectural Rules

1. **Single Responsibility:** Analytics (`analytics.service.js`), calendar planning (`calendar.service.js`), routines (`routine.service.js`), performance tracking (`performance.service.js`), journal (`journal.service.js`), recovery (`recovery.service.js`), nutrition & hydration (`nutrition.service.js`), device capability checks (`device-integration.service.js`), achievements (`achievement.service.js`), backups (`backup.service.js`), and cloud queries (`cloud-sync.service.js`) are cleanly separated from DOM rendering in `js/pages/`.
2. **Centralized Persistence:** Only `storage.service.js` accesses `localStorage`; only `cloud-sync.service.js`, `auth.service.js`, and explicit table-scoped helpers access Supabase.
3. **No Silent Failures:** All service errors log safely via `logServiceError()` without exposing tokens or user PII, and sync or hardware availability limitations are surfaced honestly to the user.

## Stage 10, 11 & 13 Module Additions

- **`js/components/`**: `smart-calendar.js`, `exercise-guide-modal.js`, `rest-timer-widget.js`, `music-shortcuts.js`, `energy-checkin.js`, `journal-modal.js`, `performance-modal.js`, `device-integration-card.js`
- **`js/data/`**: `exercise-details.js`, `recovery-routines.js`, `nutrition.js`
- **`js/pages/`**: `library.js` (`#library`), `builder.js` (`#builder`), `journal.js` (`#journal`), `recovery.js` (`#recovery`), `nutrition.js` (`#nutrition`)
- **`js/services/`**: `calendar.service.js`, `library.service.js`, `rest-timer.service.js`, `music.service.js`, `checkin.service.js`, `routine.service.js`, `journal.service.js`, `dashboard.service.js`, `performance.service.js`, `device-integration.service.js`, `recovery.service.js`, `nutrition.service.js`
- **`js/utils/`**: `illustrations.js` (inline offline SVG movement illustrations), `food-illustrations.js` (inline offline SVG meal visuals)
- **`database/migrations/`**: `001_create_user_profiles.sql` through `034_add_extended_ui_and_account_prefs.sql`
