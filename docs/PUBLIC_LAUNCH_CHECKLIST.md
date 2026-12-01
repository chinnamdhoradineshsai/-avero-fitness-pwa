# AVERO by RaynTech — Public Launch Checklist

Complete every item in order before opening AVERO (`v1.0.0`) to external public users.

---

## 1. Supabase Project & Database Setup

- [ ] Create dedicated production **Supabase** project and store backups/keys safely outside this repository.
- [ ] Run **all SQL scripts in order** inside Supabase **SQL Editor**:
  - `database/migrations/001_create_user_profiles.sql` through `034_add_extended_ui_and_account_prefs.sql`
  - `database/functions/updated_at_trigger.sql`
  - `database/policies/rls_policies.sql`
- [ ] Verify RLS is **Enabled** on all `24` tables (`21` user-owned + `3` read-only shared catalogs) under `public.*` in Supabase Table Editor.
- [ ] Populate `js/config/supabase.config.js` with production **Project URL** and **Publishable/Anon Key** (`service_role` key must NEVER appear in frontend files or `render.yaml`).
- [ ] Deploy a server-side Supabase Edge Function (e.g., `delete-account`) using server-side `SUPABASE_SERVICE_ROLE_KEY` if full `auth.users` deletion is offered from `#backup`.

## 2. Google OAuth & Domain Configuration

- [ ] Enable **Google Provider** in Supabase → Authentication → Providers with Google Cloud OAuth Client ID and Client Secret (stored server-side inside Supabase only).
- [ ] Set **Authorized redirect URIs** in Google Cloud Console to `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`.
- [ ] Set Supabase **Site URL** and **Redirect URLs** to your live HTTPS origin (e.g., `https://avero.yourdomain.com/` and `https://avero.yourdomain.com/index.html`).
- [ ] Complete Google OAuth Consent Screen publishing/verification so public users do not hit "unverified app" warnings.

## 3. Legal, Privacy & Operator Disclosures

- [ ] Replace `[INSERT CONTACT EMAIL]` and `[INSERT COMPANY POSTAL ADDRESS]` in `privacy/privacy-policy.html` and `privacy/terms-of-service.html`.
- [ ] Conduct legal review of privacy, cookie/localStorage, allergy guidance, and non-medical fitness disclaimers for target launch regions.

## 4. HTTPS Hosting & HTTP Security Headers

- [ ] Publish root static files (`index.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `css/`, `js/`, `privacy/`) to HTTPS host (Cloudflare Pages, Netlify, Vercel, etc.).
- [ ] Configure hosting response headers per [`docs/DEPLOYMENT.md`](DEPLOYMENT.md):
  - `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, and strict `Content-Security-Policy`.
  - Serve `sw.js` and `manifest.webmanifest` with `Cache-Control: no-cache` so updates propagate reliably.

## 5. Pre-Launch Live Browser & Multi-Account QA (Manual Smoke Tests)

- [ ] Inspect desktop Chrome (`1280×800+`) and real mobile Android Chrome (`360px` width) + iOS Safari (`375px` width) across every route (`#home`, `#workouts`, `#session`, `#activity`, `#nutrition`, `#progress`, `#history`, `#library`, `#builder`, `#journal`, `#recovery`, `#appearance`, `#completion-settings`, `#profile`, `#settings`, `#backup`).
- [ ] Verify Lighthouse scores (Performance, Accessibility, Best Practices, PWA installability) on deployed HTTPS URL.
- [ ] Confirm offline reload behavior (load app once -> disable network -> navigate routes -> queue workout/step log -> reconnect -> verify queue flush).
- [ ] Sign in with **Account A**, create workouts/logs/food journal entries, sign out (or switch directly to **Account B**), and verify strict zero leakage locally and across Supabase RLS queries.
- [ ] Confirm `0` uncaught JS console errors and `0` failed network requests (`>= 400`).
