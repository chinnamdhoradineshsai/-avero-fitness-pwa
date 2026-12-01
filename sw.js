/**
 * AVERO — Production Service Worker
 * By RaynTech
 *
 * Caching strategy:
 * - Cache-first for versioned same-origin static assets (CSS, JS, icons, offline data)
 * - Network-first with cached shell fallback for navigation requests
 * - Strictly excludes Supabase authenticated APIs, Google OAuth, YouTube streams,
 *   and non-GET requests from all Service Worker caches.
 */

const CACHE_VERSION = "v27";
const STATIC_CACHE = `avero-static-${CACHE_VERSION}`;
const RUNTIME_CACHE = `avero-runtime-${CACHE_VERSION}`;

const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./privacy/privacy-policy.html",
  "./privacy/terms-of-service.html",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/icons/icon-192.svg",
  "./assets/icons/icon-512.svg",
  "./assets/images/equipment-focus.jpg",
  "./assets/images/hero-strength.jpg",
  "./assets/images/training-consistency.jpg",
  "./assets/images/walking-outdoor.jpg",
  "./css/reset.css",
  "./css/variables.css",
  "./css/global.css",
  "./css/layout.css",
  "./css/components.css",
  "./css/completion-popup.css",
  "./css/completion-settings.css",
  "./css/animations.css",
  "./css/features/backgrounds.css",
  "./css/features/custom-checkbox.css",
  "./css/features/edit-plan.css",
  "./css/features/exercise-3d.css",
  "./css/features/exercise-demonstrations.css",
  "./css/features/exercise-flip-cards.css",
  "./css/features/exercise-library.css",
  "./css/features/notifications.css",
  "./css/features/nutrition.css",
  "./css/features/personalization.css",
  "./css/features/scroll-animations.css",
  "./css/features/themes.css",
  "./css/responsive.css",
  "./css/redesign.css",
  "./js/app.js",
  "./js/router.js",
  "./js/config/app.config.js",
  "./js/config/supabase.config.js",
  "./js/auth/auth.service.js",
  "./js/auth/auth.ui.js",
  "./js/components/card.js",
  "./js/components/completion-popup.js",
  "./js/components/custom-checkbox.js",
  "./js/components/device-integration-card.js",
  "./js/components/emptyState.js",
  "./js/components/energy-checkin.js",
  "./js/components/exercise-3d-model.js",
  "./js/components/exercise-card.js",
  "./js/components/exercise-demonstration.js",
  "./js/components/exercise-flip-card.js",
  "./js/components/exercise-guide-modal.js",
  "./js/components/exercise-webgl-stage.js",
  "./js/components/experience-review-modal.js",
  "./js/components/forms.js",
  "./js/components/journal-modal.js",
  "./js/components/landing-view.js",
  "./js/components/modal.js",
  "./js/components/music-shortcuts.js",
  "./js/components/navbar.js",
  "./js/components/performance-modal.js",
  "./js/components/progress.js",
  "./js/components/rest-timer-widget.js",
  "./js/components/smart-calendar.js",
  "./js/components/statusBanner.js",
  "./js/components/toast.js",
  "./js/data/exercise-details.js",
  "./js/data/exercise-previews.js",
  "./js/data/exercise-videos.js",
  "./js/data/exercises.js",
  "./js/data/nutrition.js",
  "./js/data/recovery-routines.js",
  "./js/data/workout-plans.js",
  "./js/pages/activity.js",
  "./js/pages/appearance.js",
  "./js/pages/backup.js",
  "./js/pages/builder.js",
  "./js/pages/completion-settings.js",
  "./js/pages/edit-plan.js",
  "./js/pages/exercise-details.js",
  "./js/pages/exercise-library.js",
  "./js/pages/history.js",
  "./js/pages/home.js",
  "./js/pages/journal.js",
  "./js/pages/library.js",
  "./js/pages/nutrition.js",
  "./js/pages/onboarding.js",
  "./js/pages/profile.js",
  "./js/pages/progress.js",
  "./js/pages/recovery.js",
  "./js/pages/session.js",
  "./js/pages/settings.js",
  "./js/pages/stretching.js",
  "./js/pages/workouts.js",
  "./js/pwa/connectivity.service.js",
  "./js/pwa/install.service.js",
  "./js/pwa/sw-register.service.js",
  "./js/pwa/sync-queue.service.js",
  "./js/services/achievement.service.js",
  "./js/services/analytics.service.js",
  "./js/services/background.service.js",
  "./js/services/backup.service.js",
  "./js/services/calendar.service.js",
  "./js/services/character-selection.service.js",
  "./js/services/checkin.service.js",
  "./js/services/cloud-sync.service.js",
  "./js/services/completion.service.js",
  "./js/services/dashboard.service.js",
  "./js/services/device-integration.service.js",
  "./js/services/exercise-3d-animations.service.js",
  "./js/services/exercise-library.service.js",
  "./js/services/exercise-visual.service.js",
  "./js/services/experience-review.service.js",
  "./js/services/font.service.js",
  "./js/services/image-storage.service.js",
  "./js/services/journal.service.js",
  "./js/services/library.service.js",
  "./js/services/music.service.js",
  "./js/services/notification.service.js",
  "./js/services/nutrition.service.js",
  "./js/services/performance.service.js",
  "./js/services/personalization.service.js",
  "./js/services/plan-editor.service.js",
  "./js/services/profile.service.js",
  "./js/services/recovery.service.js",
  "./js/services/reminder.service.js",
  "./js/services/rest-timer.service.js",
  "./js/services/routine.service.js",
  "./js/services/scroll-animation.service.js",
  "./js/services/sound.service.js",
  "./js/services/storage.service.js",
  "./js/services/stretching.service.js",
  "./js/services/theme.service.js",
  "./js/services/walking.service.js",
  "./js/services/workout.service.js",
  "./js/utils/date.js",
  "./js/utils/dom.js",
  "./js/utils/food-illustrations.js",
  "./js/utils/helpers.js",
  "./js/utils/illustrations.js",
  "./js/utils/validation.js",
  "./js/vendor/three/BufferGeometryUtils.js",
  "./js/vendor/three/DRACOLoader.js",
  "./js/vendor/three/GLTFLoader.js",
  "./js/vendor/three/OrbitControls.js",
  "./js/vendor/three/SkeletonUtils.js",
  "./js/vendor/three/meshopt_decoder.module.js",
  "./js/vendor/three/three.core.min.js",
  "./js/vendor/three/three.module.min.js",
  "./js/vendor/three/draco/draco_decoder.js",
  "./js/vendor/three/draco/draco_wasm_wrapper.js"
];

/**
 * Determine whether a request URL belongs strictly to same-origin static files
 * and is safe to cache (never auth, Supabase, Google, or YouTube).
 */
function isSafeSameOriginRequest(request) {
  if (request.method !== "GET") return false;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return false;
  }

  // Never cache OAuth callback hashes/tokens, PKCE codes, or API routes if any exist
  if (
    url.pathname.includes("/auth/") ||
    url.pathname.includes("/rest/") ||
    url.searchParams.has("code") ||
    url.searchParams.has("token_hash") ||
    url.searchParams.has("error")
  ) {
    return false;
  }

  return true;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch((error) => {
        console.error("[AVERO:sw.install] Failed to pre-cache static shell:", error);
      })
  );
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([STATIC_CACHE, RUNTIME_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((name) => !allowedCaches.has(name))
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (!isSafeSameOriginRequest(request)) {
    return;
  }

  // Network-first for HTML page navigations with offline shell fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const copy = networkResponse.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch((error) => console.warn("[AVERO:sw.navCachePut]", error));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedPage = await caches.match(request);
          if (cachedPage) return cachedPage;
          const fallbackShell = await caches.match("./index.html");
          if (fallbackShell) return fallbackShell;
          return new Response("Offline — AVERO shell unavailable.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        })
    );
    return;
  }

  // Network-first for HTML, CSS, JS, and manifest so updates apply without stale version skew
  const url = new URL(request.url);
  if (
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".webmanifest")
  ) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
            const copy = networkResponse.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch((error) => console.warn("[AVERO:sw.runtimeCachePut]", error));
          }
          return networkResponse;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return new Response("Offline — Resource unavailable.", {
            status: 503,
            headers: { "Content-Type": "text/plain" }
          });
        })
    );
    return;
  }

  // Cache-first for static image/icon media assets
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
            const copy = networkResponse.clone();
            caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(request, copy))
              .catch((error) => console.warn("[AVERO:sw.navCachePut]", error));
          }
          return networkResponse;
        })
        .catch(
          () =>
            new Response("Offline — Resource unavailable.", {
              status: 503,
              headers: { "Content-Type": "text/plain" }
            })
        );
    })
  );
});
