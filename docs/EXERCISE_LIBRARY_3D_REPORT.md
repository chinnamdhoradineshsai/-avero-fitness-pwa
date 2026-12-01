# AVERO — Advanced Exercise Library, 3D Demonstrations & UI Enhancement Report

**Product:** AVERO by RaynTech (*Move Better. Grow Stronger.*)  
**Upgrade Scope:** Enhanced Personalization (without body measurement gates), 77-Exercise Library, Stylized 3D Studio Character Demonstrations, Interactive Flip Cards, Exercise Detail View (`#exercise-details/<id>`), and Preserved YouTube Tutorials.

---

## 1. Improved Onboarding & Personalization

- **New Non-Measurement Preferences (`js/services/profile.service.js`, `database/migrations/031_add_mobility_activity_prefs.sql`):**
  - Added `mobilityComfort` (`mobility_comfort` on `public.user_profiles`) and `activityPreference` (`activity_preference` on `public.user_profiles`) via `MOBILITY_COMFORT_OPTIONS` and `ACTIVITY_PREFERENCE_OPTIONS`.
  - Users can select and update these preferences in **Onboarding** (`js/pages/onboarding.js`), **Profile** (`js/pages/profile.js`), and **Settings** (`js/pages/settings.js`).
  - Zero height, weight, BMI, or weight-loss goal fields are collected or used to compute workout difficulty, repetitions, or pacing.
- **Session & Plan Scheduling Respect (`js/services/workout.service.js`, `js/services/plan-editor.service.js`, `js/pages/edit-plan.js`, `js/pages/home.js`, `js/pages/workouts.js`):**
  - `buildWorkoutSession()` considers `mobilityComfort` when ordering gentle/low-impact movements while keeping existing workout logic and historical `workout_history` intact.
  - Supabase synchronization (`js/services/cloud-sync.service.js`) loads and best-effort updates `mobility_comfort` and `activity_preference` alongside existing profile fields.

---

## 2. Expanded 77-Exercise Library (`js/data/exercises.js`, `js/data/exercise-details.js`)

- Expanded catalog to **77 exercises** (including newly added `tandem-balance` and `standing-weight-shift`) organized cleanly across all **5 functional movement groups**:
  - **Upper Body** (wall/incline/knee/standard push-ups, shoulder taps, arm circles, wall angels, band rows, biceps curls, triceps extensions, shoulder mobility)
  - **Lower Body** (chair squats, bodyweight squats, supported & reverse lunges, glute bridges, calf raises, step-ups, side leg raises, supported balance variations)
  - **Core & Stability** (bird dogs, dead bugs, modified & forearm planks, heel taps, standing knee raises, tandem balance, standing weight shifts)
  - **Cardio & Movement** (marching in place, brisk walk, step touches, low-impact jumping jacks, beginner aerobic flow, dance movement)
  - **Stretching & Mobility** (neck mobility, shoulder rolls, chest & arm stretches, cat-cow, child's pose, seated spinal rotation, hip mobility, hamstring, quad, calf, ankle circles, gentle full-body stretch)
- `enrichExerciseRecord()` (`js/data/exercise-details.js`) attaches safe movement groups, muscle targets, common mistakes, safety cues, easier variations, and default `restSeconds` / `restGuidance` fallbacks across all 77 exercises.

---

## 3. Stylized 3D Demonstrations (`js/services/exercise-visual.service.js`, `js/components/exercise-demonstration.js`)

- **9 Compressed 3D Studio Character Renders (`assets/images/3d/*.jpg`):**
  - `cardio-march-3d.jpg`, `glute-bridge-3d.jpg`, `hamstring-stretch-3d.jpg`, `lunge-3d.jpg`, `overhead-press-3d.jpg`, `plank-core-3d.jpg`, `pushup-3d.jpg`, `row-pull-3d.jpg`, `squat-3d.jpg`.
  - Styled consistently with dark matte studio charcoal, crisp white/neon-lime activewear accents, matte skin/hair shading, and crisp sneakers.
  - Strictly mapped in `STUDIO_3D_RENDERS` (`getMatchedStudio3DRender()`) **only** to biomechanically matching exercises so unrelated movements never show mismatched renders.
- **Interactive 4-Step 3D Canvas Sequence Engine (`createExerciseDemonstration()`):**
  - Covers all **77 exercises** via `getExerciseDemonstrationSpec()` with smooth 3D keyframe interpolation across `1. Starting Position`, `2. Controlled Movement`, `3. Peak / Lowest Comfortable Position`, and `4. Return to Start`.
  - Includes camera angle controls (`3/4 View`, `Side View`, `Front View`), drag-to-orbit rotation, Play/Pause, step scrubber buttons, `IntersectionObserver` viewport pausing, responsive mobile layout (`css/features/exercise-demonstrations.css`), and strict `prefers-reduced-motion` / `body.avero-animations-off` support.

---

## 4. Flip Cards, Filters & Dedicated Detail Page

- **Interactive Flip Cards (`js/components/exercise-card.js`, `css/features/exercise-flip-cards.css`):**
  - Uniform-height responsive cards displaying front overview (`3D Render` thumbnail when matched or fallback inline SVG, name, category/experience badges, equipment, short cue, non-bubbling `View Demonstration`, `Watch Tutorial` / `Tutorial`, `+ Plan` buttons) and back quick-instructions (`1–4` numbered cues, equipment, rest guidance, `View Details`, `Watch Tutorial` / `Tutorial`, `Front ↺`).
  - Tap/click or keyboard `Enter`/`Space` flips cleanly; interactive controls call `stopPropagation()` so actions never mis-flip cards.
- **Honest YouTube Integration (`js/data/exercise-videos.js`):**
  - `CURATED_EXERCISE_VIDEOS` avoids all fabricated/guessed watch IDs (`0` pre-bundled direct video IDs; **all 77 exercises** include deterministic `youtubeSearchUrl` search links).
  - Unverified exercises show `"Tutorial not available yet"`, offer a user-saved tutorial URL form (`saveExerciseVideoPreference()` / `getSavedExerciseVideoUrl()`), embed safely via `youtube-nocookie.com` when a verified or user-saved URL is present, and always keep an `Open on YouTube` fallback (zero API key required).
- **Exercise Detail Route (`js/pages/exercise-details.js`, `#exercise-details/<exerciseId>`):**
  - Full-page view pairing `createExerciseDemonstration()` with YouTube tutorial playback/fallback, muscles targeted, common mistakes, safety reminders, easier alternatives, equipment-safe swaps, and `openAddToPlanModal()` to add exercises directly into any day (`Warm-Up`, `Main`, `Cool-Down`) without modifying `workout_history`.
- **Service Worker (`sw.js`):**
  - Bumped to `CACHE_VERSION = "v17"` including all newly added CSS/JS modules in `STATIC_ASSETS`, while leaving `assets/images/3d/*.jpg` lazy-loaded on demand into runtime cache.
