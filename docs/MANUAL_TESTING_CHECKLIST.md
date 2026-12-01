# AVERO — Manual Browser, Supabase & Device Testing Checklist

This checklist separates items **already verified automatically** in Node.js + Headless Google Chrome CDP (`npm test`) from checks that require **real Supabase credentials, live internet playback, or physical devices**. Never mark an item passed until executed on the real target environment.

---

## A. Requires Real Supabase Project & Google OAuth Credentials

*(Current code uses placeholder values in `js/config/supabase.config.js`. Populate your Project URL and Anon Key and run SQL migrations `001`–`034` + `updated_at_trigger.sql` + `rls_policies.sql` before executing.)*

- [ ] **SQL Migrations (`001–034`):** Run all 34 files inside `database/migrations/`, plus `database/functions/updated_at_trigger.sql` and `database/policies/rls_policies.sql`, cleanly in Supabase SQL Editor with zero errors.
- [ ] **RLS Cross-Account Isolation Test (Account A vs Account B):**
  - Sign in as **Account A** via Google OAuth (`Continue with Google` -> verify Google `prompt: "select_account"` chooser opens).
  - Complete onboarding (select `Female`), log a workout, record a daily stretch, log steps, save a YouTube tutorial link, customize Edit Plan.
  - Sign out via **Log Out / Switch Account** confirmation dialog -> verify app returns to Welcome screen and reload does NOT auto-restore Account A.
  - Sign in as **Account B** (`Male`) -> confirm Account B's profile, 3D Male character, empty/own workout history, and ZERO data leaked from Account A (and direct Supabase REST queries confirm RLS blocks Account A's `user_id`).
  - Log out Account B and sign back into Account A -> confirm Account A's `Female` 3D character, workout history, stretching logs, and saved plan restore cleanly from Supabase.
- [ ] **Offline Queue Replay & Reconnect Sync:** Go offline in Chrome DevTools (`Network -> Offline`), complete a workout or edit profile, verify status banner shows pending change count, log out with `"Sync & Log Out"` disabled/retried cleanly offline, restore network, confirm queued change uploads strictly to that authenticated `user_id`.
- [ ] **Server-Side Auth Account Deletion:** If offering hard account deletion of `auth.users`, verify your deployed **Supabase Edge Function** (holding server-only `SUPABASE_SERVICE_ROLE_KEY`) deletes `auth.users` after `#backup` clears the 21 RLS tables.

---

## B. Requires Live Internet / Real Desktop & Mobile Browsers

- [ ] **Live HTTPS Production Hosting (Render Static Site or Node Web Service):**
  - Confirm `GET /` loads `index.html`, `GET /sw.js` and `/manifest.webmanifest` return `200` with `Cache-Control: no-cache`, and `/database/schema.sql` / `/server.js` are NOT exposed (if using Node Web Service `server.js` or static host exclusions).
  - Inspect response headers in DevTools Network tab: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy`, `Referrer-Policy`.
- [ ] **Live YouTube Playback & User-Saved Links:** In **Exercise Details** and **Exercise Guide Modal**, paste a real YouTube tutorial URL, confirm embed plays via `youtube-nocookie.com`, and verify unverified exercises show `"Tutorial not available yet"` + official **Open on YouTube / Search on YouTube** fallback.
- [ ] **PWA Install & Offline Reload:** Open over HTTPS in Desktop Chrome and Android Chrome (`360px`–`412px`), install AVERO to Home Screen, then switch to Airplane Mode and verify offline launch + route navigation (`#home`, `#workouts`, `#library`, `#stretching`, `#nutrition`).
- [ ] **iOS Safari (`375px` width) & Touch Gestures:** Test bottom navigation horizontal scroll, 3D card flips on tap, 3D humanoid drag-to-orbit touch controls without unintentional page scroll, and `"Add to Home Screen"` flow.
- [ ] **Web Notifications & Audio Playback:** Enable notifications in **#settings -> Daily Notification Reminders**, test **Preview** button while tab is open, verify Web Audio chimes (ensure unmuted device audio), and confirm permission prompt behavior.

---

## C. Known Architectural Boundaries (Do Not Treat as Bugs)

- **Closed-Browser Background Push:** Browser Notification API reminders fire reliably while AVERO is open; closed-browser background push requires adding a Web Push / VAPID server.
- **Step Tracking Hardware:** Web browsers cannot access Apple HealthKit or Google Health Connect natively; automatic step sync requires a native wrapper container, while manual step entry and anti-double-counting logic work in every browser.
- **Legal Placeholders:** Replace `[INSERT CONTACT EMAIL]` and `[INSERT COMPANY POSTAL ADDRESS]` in `privacy/privacy-policy.html` and `privacy/terms-of-service.html` prior to public launch.
