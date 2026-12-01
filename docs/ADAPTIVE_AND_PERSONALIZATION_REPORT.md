# AVERO — Adaptive Workout System & Advanced Personalization Implementation Report

**Product:** AVERO by RaynTech  
**Tagline:** *Move Better. Grow Stronger.*

This document records the additions implemented for the Adaptive Workout Plans, Expanded Exercise Library, Stretching & Mobility Hub, and Advanced Personalization updates without rebuilding or removing any prior AVERO features.

---

## 1. Adaptive Weekly Plan System & Permanent Edit Plan Workspace

- **Permanent Navigation:** Added **Edit Plan** (`#edit-plan`) directly in `APP_CONFIG.routes`, the desktop sidebar, mobile bottom bar (`navbar.js` + scrollable `.bottom-nav__list`), and quick links on Home/Workouts.
- **Edit Plan Features (`js/pages/edit-plan.js`, `js/services/plan-editor.service.js`, `css/features/edit-plan.css`):**
  - Day-by-day weekly split tabs (`Monday`–`Sunday`) with Warm-Up Stretches, Main Workout Exercises, and Cool-Down Stretching slots.
  - Add, remove, replace (with intelligent equipment-safe alternatives saved to `saved_exercise_alternatives`), and reorder movements (`↑` / `↓`).
  - Toggle rest days, edit focus, update equipment tiers (`No equipment`, `Basic equipment`, `Full gym equipment`), toggle owned basic items, search/filter movements, preview the full updated week, save changes (`user_workout_plan`), and restore the previous plan snapshot (`previous_plan_snapshot`).
  - **History Protection:** Editing, saving, resetting defaults, or restoring snapshots never alters or erases completed `workout_history`.
- **Workout Engine Connection (`js/services/workout.service.js`):** Updated `buildWorkoutSession()` and `getWeeklyScheduleWithStatus()` to read saved customized plans when day focus matches while preserving Smart Calendar overrides and custom routines.

---

## 2. Adaptive Experience Levels & Non-Escalating Milestones

- **Onboarding (`js/pages/onboarding.js`, `js/services/profile.service.js`):** Step 2 now captures both `previousExperience` (background) and preferred starting `experience` (`Beginner`, `Intermediate`, `Experienced`).
- **Milestone Reviews (`js/services/experience-review.service.js`, `js/components/experience-review-modal.js`):**
  - **Monthly Review (~28+ days):** Surfaced gently on Home & Workouts for `Beginner` and `Intermediate` profiles (`monthlyReviewStatus === "pending"`). Explicitly skipped when `experience === "Experienced"`.
  - **Halfway Review (~90 days for 6-month plans, ~180 days for 1-year plans):** Surfaced with calm options (`Keep my current plan`, `Explore more exercise variations`, `Review my experience level`).
  - **Interactive Readiness Check:** 5 non-medical comfort/recovery/technique/schedule questions (`evaluateReadinessAnswers`) requiring explicit user confirmation; never raises difficulty automatically and supports stepping down anytime.

---

## 3. Expanded Exercise Database, Stretching Hub & Honest Video Registry

- **Exercises (`js/data/exercises.js`, `js/data/exercise-details.js`, `js/services/exercise-library.service.js`):** Expanded catalog to 75 exercises across `Upper Body`, `Lower Body`, `Core & Stability`, `Cardio & Movement`, and `Stretching & Mobility`, including `Wall Push-Ups`, `Knee Push-Ups`, `Chair Squats`, `Supported Split Lunge`, `Controlled Step-Ups`, `Side Leg Raises`, `Modified Plank`, `Standing Controlled Knee Raises`, `Supine Alternating Heel Taps`, `Single-Leg Balance Hold`, `Marching in Place`, `Rhythmic Step Touches`, `Free-Flow Dance Step Groove`, `Beginner Low-Impact Aerobic Flow`, and 13 categorized stretches (`warmup`, `between`, `cooldown`, `flexibility`).
- **Stretching & Mobility Centre (`js/pages/stretching.js`):** Added `#stretching` secondary route with 4 timing tabs, comfort/alternative tips, quick session launcher, and "+ Add to Day" integration with Edit Plan.
- **Separate Tutorial Registry (`js/data/exercise-videos.js`, `js/components/exercise-guide-modal.js`, `js/pages/session.js`):** Maintains tutorial metadata cleanly separate from workout logic; displays verified `youtube-nocookie.com` embeds when curated or user-saved, and displays `"Tutorial not available yet"` plus YouTube search fallback for unverified links without inventing fake video IDs.

---

## 4. Advanced Themes, Dark/Light Backgrounds, SVG Checkboxes & Completion Polish

- **Theme Studio (`#appearance`, `js/services/theme.service.js`, `css/features/themes.css`):** Preserves 6 default palettes (`AVERO Neon`, `Midnight`, `Pure Light`, `Forest`, `Royal`, `Ocean`), Light/Dark/System modes, and adds an 8-token Custom Colour Editor (`bgPrimary`, `bgSecondary`, `bgCard`, `textPrimary`, `textSecondary`, `accent`, `buttonBg`, `border`) plus saved custom theme presets.
- **Website Background System (`js/services/background.service.js`, `js/services/image-storage.service.js`, `css/features/backgrounds.css`):** Stores compressed Dark Mode and Light Mode custom background uploads independently in IndexedDB (`THEME_IMAGE_DARK`, `THEME_IMAGE_LIGHT`), includes curated studio photography and gradient presets, `cover`/`contain` fit, `center`/`top`/`bottom` alignment, blur, overlay darkness, opacity, and global vs per-page scope.
- **Interactive SVG Checkboxes (`js/components/custom-checkbox.js`, `css/features/custom-checkbox.css`):** Modern accessible `>= 44x44px` hit-target animated neon checkboxes (`Neon Rounded` or `Minimal`) integrated across sessions (`session.js`), plan editing (`edit-plan.js`), appearance, and completion settings, plus an explicit UI animations toggle (`personalization.service.js`).
- **Completion Controls (`js/services/completion.service.js`, `js/components/completion-popup.js`, `js/pages/completion-settings.js`):** Added per-activity popup enable/disable toggles (`exercise`, `workout`, `walking`, `daily_goal`), optional custom popup accent colour picker, and a top-right modal close (`×`) button.

---

## 5. Database Migrations (`023`–`030`), Security & Verification

- **SQL Scripts:** Added migrations `023`–`030`, triggers in `database/functions/updated_at_trigger.sql`, and RLS policies in `database/policies/rls_policies.sql`:
  - Shared catalog tables (`exercise_categories`, `exercise_catalog`, `exercise_videos`) enforce authenticated read-only `SELECT` without user write policies.
  - Private user tables (`user_workout_plans`, `workout_plan_items`, `experience_reviews`, `plan_review_history`, `saved_exercise_alternatives`) enforce strict `auth.uid() = user_id` and are registered in `deleteCloudUserData()`.
- **Offline Caching:** Added all new CSS and JS modules to `STATIC_ASSETS` in `sw.js` (`CACHE_VERSION = "v16"`).
