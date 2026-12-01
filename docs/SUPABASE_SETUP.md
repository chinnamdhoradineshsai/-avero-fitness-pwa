# Supabase & Google OAuth Setup Guide

Follow these steps to enable Google authentication and cloud data sync for AVERO.

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Once provisioned, open **Project Settings → API** and note your **Project URL** and **anon public key**.

## 2. Run Database Migrations

Execute the SQL scripts listed in [`docs/DATABASE_GUIDE.md`](DATABASE_GUIDE.md) inside the Supabase **SQL Editor**.

## 3. Configure Google OAuth Credentials

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Configure **APIs & Services → OAuth consent screen** (`AVERO`, `email`, `profile`, `openid`).
3. Create **Credentials → OAuth client ID** (Web application).
4. Add your Supabase callback URI under **Authorized redirect URIs**:
   `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`
5. Copy the **Client ID** and **Client Secret**.

## 4. Enable Google Provider in Supabase

1. In Supabase, open **Authentication → Providers → Google**.
2. Enable Google and paste your **Client ID** and **Client Secret**.
3. Save changes.

## 5. Configure Site URL & Redirect URLs

In Supabase **Authentication → URL Configuration**:

- Set **Site URL** to your production Render URL (e.g., `https://avero-fitness-pwa.onrender.com`) or `http://localhost:8080` for local testing.
- Add allowed **Redirect URLs**:
  - `https://avero-fitness-pwa.onrender.com/`
  - `https://avero-fitness-pwa.onrender.com/index.html`
  - `http://localhost:8080/`
  - `http://localhost:8080/index.html`

> **Storage Note:** AVERO does not require any Supabase Storage buckets. User-uploaded photos are stored privately per user ID in local browser IndexedDB.

## 6. Configure Public Credentials (`SUPABASE_URL` & `SUPABASE_ANON_KEY`)

Either:
- Set **`SUPABASE_URL`** and **`SUPABASE_ANON_KEY`** (publishable anon key only) as Environment Variables in Render (`npm run build` injects them into `dist/js/config/supabase.config.js`), **or**
- Replace the placeholder strings directly in `js/config/supabase.config.js`.

> **Security Reminder:** Never put a `service_role` key or OAuth `client_secret` inside frontend code or static build variables.

## 7. Verify Login & Logout

1. Serve the project over HTTP (`npm start`).
2. Click **Continue with Google** (or email/password sign-up) on the Welcome screen or in **Profile → Account & Cloud Sync**.
3. Complete sign-in, reload to verify session persistence, and test **Log Out**.

