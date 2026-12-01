# AVERO Deployment & Hosting Guide

AVERO is a static HTML5, CSS3, and ES6+ JavaScript Progressive Web App (PWA) with a zero-dependency build script (`npm run build`) that outputs a clean `dist/` publish bundle.

---

## 1. Publishing Requirements

- **HTTPS Required:** Service Workers (`sw.js`), PWA installation prompts, and browser notifications require HTTPS in production (`localhost` and `127.0.0.1` are permitted for local development).
- **Files to Publish:** `npm run build` (`tools/build-static.mjs`) copies only public browser-runtime files (`index.html`, `manifest.webmanifest`, `sw.js`, `assets/`, `css/`, `js/`, `privacy/`) into `dist/` and strictly excludes `database/`, `docs/`, `tests/`, `tools/`, `server.js`, `package.json`, `render.yaml`, `.git/`, and `.env*`. Never deploy private keys or `.env` files.

---

## 2. Environment & Public Configuration

Before deploying, provide your public Supabase values using **either** method:

1. **Render Environment Variables (Recommended):** Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in the Render dashboard. During `npm run build`, `tools/build-static.mjs` injects them cleanly into `dist/js/config/supabase.config.js` while rejecting any `service_role` or `client_secret` keys.
2. **Direct Public Config File:** Update `js/config/supabase.config.js`:

```js
export const SUPABASE_CONFIG = Object.freeze({
  url: "https://<YOUR-PROJECT-REF>.supabase.co",
  anonKey: "<YOUR-SUPABASE-PUBLISHABLE-ANON-KEY>"
});
```

> **Security Rule:** Only the **Project URL** and **anon/publishable key** belong in frontend code. Never place `service_role` keys or Google OAuth client secrets in `sw.js`, `js/config/`, Render static site build variables, or any public asset.

---

## 3. Hosting Architecture Decision: Render Static Site vs. Node.js Web Service

AVERO is a client-side HTML5, CSS3, and ES6+ Progressive Web App communicating directly with Supabase Auth + PostgreSQL (RLS) over HTTPS. It does **not** run backend SSR or private REST endpoints, and **must never store `SUPABASE_SERVICE_ROLE_KEY` on web hosting tiers**.

| Hosting Option | Fit for AVERO | Included Configuration | Notes |
| :--- | :--- | :--- | :--- |
| **Render Static Site** *(Recommended)* | **Best fit** — fastest CDN delivery, zero cold starts, zero server attack surface | [`render.yaml`](../render.yaml) (`runtime: static`, `buildCommand: npm run build`, `staticPublishPath: dist`) | Publishes only clean `dist/` files, applies security headers (`CSP`, `HSTS`, `nosniff`, `SAMEORIGIN`), configures SPA rewrite `/* -> /index.html`, and sets `Cache-Control: no-cache` on `/`, `/index.html`, `/sw.js`, & `/manifest.webmanifest`. |
| **Node.js Web Service** *(Supported alternative)* | Optional if team policy requires a Node container | [`package.json`](../package.json) + [`server.js`](../server.js) (`npm start`) | Zero third-party dependencies; honors `process.env.PORT`, blocks `/database`, `/docs`, `/tests`, `/tools`, `/dist`, `/server.js`, exposes `/healthz`, and sets matching security & PWA cache headers. Never pass `service_role` env vars. |
| **Cloudflare Pages / Netlify / Vercel / GitHub Pages** | Fully supported static hosts | Build command `npm run build`, publish directory `dist` | Add response headers below at your edge config. |

### Database Prerequisites Before Going Live

Before deploying the frontend, apply all SQL scripts in [`database/README.md`](../database/README.md) in exact order inside Supabase **SQL Editor**:
- `database/migrations/001_create_user_profiles.sql` through `035_create_daily_exercise_completions.sql`
- `database/functions/updated_at_trigger.sql`
- `database/policies/rls_policies.sql`

*(No Supabase Storage bucket setup is required; user-uploaded images are stored locally per authenticated user inside browser IndexedDB.)*

### Service Worker Scope & Routing

- AVERO uses hash-based routes (`#home`, `#workouts`, `#activity`, `#progress`, `#profile`, `#session`, `#history`, `#backup`, `#settings`) and relative asset paths (`./`).
- [`render.yaml`](../render.yaml) includes a Render Static Site `rewrite` rule (`/* -> /index.html`) for unknown extensionless paths while existing files (such as `privacy/privacy-policy.html`, `sw.js`, `.glb`, `.wasm`, CSS, and JS) continue to resolve directly.
- Keep `sw.js` at the root of the deployed `dist/` directory so its `./` scope covers `index.html`, `privacy/`, and all assets.
- Configure your host so `/`, `/index.html`, `sw.js`, and `manifest.webmanifest` are served with `Cache-Control: no-cache` so browsers detect new app versions promptly.

---

## 4. Required Security Headers (Hosting Layer)

Configure the following HTTP response headers at your hosting provider (e.g., `_headers` on Netlify/Cloudflare Pages or `vercel.json`):

```text
/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co; frame-src https://www.youtube-nocookie.com https://www.youtube.com; manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'self'
```

*(Note: `'wasm-unsafe-eval'` enables Three.js DRACO WebAssembly mesh decoding for 3D character demonstrations, `blob:` supports GLB/image object URLs, and `style-src 'unsafe-inline'` accommodates dynamic progress bar/chart width styles.)*

---

## 5. Custom Domain, Render URL, Supabase Site URL & Google OAuth

Once your Render or custom HTTPS domain is live (e.g., `https://avero-fitness-pwa.onrender.com` or `https://avero.yourdomain.com`):

1. **Supabase → Authentication → URL Configuration:**
   - Set **Site URL** to `https://avero-fitness-pwa.onrender.com` (or your custom domain).
   - Add **all** redirect targets under **Redirect URLs**:
     - `https://avero-fitness-pwa.onrender.com/`
     - `https://avero-fitness-pwa.onrender.com/index.html`
     - `http://localhost:8080/` and `http://localhost:8080/index.html` (for local testing)
2. **Google Cloud Console → OAuth 2.0 Client:**
   - Confirm **Authorized redirect URIs** contains `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`.
   - Include `https://avero-fitness-pwa.onrender.com` (and any custom domain) in **Authorized JavaScript origins** if configured.

---

## 6. Installing AVERO on Mobile Devices

### Android Chrome
1. Open AVERO in Chrome.
2. Open the browser menu (three dots).
3. Select **Install app** or **Add to Home Screen**, depending on browser support.
4. Confirm installation.

### iPhone Safari
1. Open AVERO in Safari.
2. Tap the **Share** button.
3. Scroll down and select **Add to Home Screen**.
4. Tap **Add** to confirm.

---

## 7. Local Development

Run `npm start` (`node server.js`) or `npx serve .` over HTTP. Never test Service Workers or ES6 modules via `file://`.

