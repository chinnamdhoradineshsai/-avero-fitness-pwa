# AVERO Troubleshooting Guide

Use this guide to locate and resolve common issues quickly.

## 1. Blank Screen or ES Module Import Error
- **Symptom:** The page shows only `<noscript>` or blank content and DevTools Console reports `Failed to load module script` or `CORS policy`.
- **Cause:** Opening `index.html` directly via `file://` instead of an HTTP server.
- **Where to check:** Run a local static server (`npx serve .` or `python -m http.server 8080`) and open `http://localhost:...`.

## 2. "Supabase credentials are not configured yet"
- **Symptom:** Clicking **Continue with Google** displays a setup toast and Profile shows `Setup Required`.
- **Where to check:** `js/config/supabase.config.js` still contains placeholder values (`YOUR_SUPABASE_PROJECT_URL`). Replace with your real public URL and anon key per `docs/SUPABASE_SETUP.md`.

## 3. Google Sign-In Fails with Redirect Mismatch
- **Symptom:** Google displays `Error 400: redirect_uri_mismatch`.
- **Where to check:**
  - Google Cloud Console **Authorized redirect URIs** must exactly match `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`.
  - Supabase **Authentication → URL Configuration** must include your app's exact `http://localhost:...` or HTTPS URL.

## 4. Profile or Preferences Do Not Sync to Supabase
- **Symptom:** Data saves locally, but DevTools Console logs `[AVERO:cloudSync.*]` errors.
- **Where to check:**
  - Confirm all 6 migrations (`001`–`006`) and `database/policies/rls_policies.sql` have been executed in Supabase SQL Editor.
  - Ensure you are signed in (`authService.getState().isAuthenticated === true`).

## 5. Corrupted Local Storage Data
- **Symptom:** Console logs `[AVERO:storage.get(...)]` JSON parse warnings.
- **Behavior:** `profile.service.js` automatically falls back to safe defaults (`normalizeProfileRecord`).
- **Fix:** Visit **Settings & Reminders → Reset Profile & Onboarding** or clear site storage for your localhost origin.

## 6. Browser Notifications Do Not Appear
- **Symptom:** In-app toast reminders appear when open, but OS notifications do not.
- **Where to check:**
  - Verify browser notification permission is `granted` (not `denied`) in **Settings & Reminders**.
  - Remember that without a backend push service, browser notifications cannot reliably trigger when the AVERO tab/app is closed.

## 7. No Exercises Shown for Basic Equipment
- **Symptom:** Few exercises appear when `Basic equipment` is selected.
- **Where to check:** Open **Profile → Edit Profile** and verify you checked the individual equipment items you own (`Dumbbells`, `Resistance Bands`, `Mat`, `Pull-up Bar`). Bodyweight (`No equipment`) exercises remain available regardless.

