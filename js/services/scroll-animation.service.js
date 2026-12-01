/**
 * AVERO — Scroll-Triggered 3D Flip Reveal Service
 * By RaynTech
 *
 * Uses IntersectionObserver to trigger smooth, staggered 3D flip reveal animations
 * on exercise cards AND page sections as users scroll, resetting off-screen elements
 * cleanly so scrolling back replays smoothly while honoring prefers-reduced-motion.
 */

let activeObserver = null;

function isReducedMotionPreferred() {
  const sysReduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const userOff =
    typeof document !== "undefined" &&
    document.body?.classList?.contains("avero-animations-off");
  return Boolean(sysReduced || userOff);
}

/**
 * Cleanly disconnect any previously attached scroll-flip observer.
 */
export function disconnectScrollFlipObserver() {
  if (activeObserver) {
    activeObserver.disconnect();
    activeObserver = null;
  }
}

function ensureObserver(resetOnExit) {
  if (activeObserver || typeof IntersectionObserver === "undefined") {
    return activeObserver;
  }

  activeObserver = new IntersectionObserver(
    (entries) => {
      let batchIndex = 0;
      for (const entry of entries) {
        const el = entry.target;
        if (entry.isIntersecting) {
          const delayMs = Math.min(batchIndex, 5) * 55;
          el.style?.setProperty("--scroll-stagger-delay", `${delayMs}ms`);
          el.classList.add("is-revealed");
          batchIndex += 1;
        } else if (resetOnExit) {
          el.style?.setProperty("--scroll-stagger-delay", "0ms");
          el.classList.remove("is-revealed");
        }
      }
    },
    {
      threshold: [0, 0.06],
      rootMargin: "20px 0px -12px 0px"
    }
  );

  return activeObserver;
}

/**
 * Observe exercise cards and page sections inside `rootEl` for smooth,
 * staggered 3D flip entrance and bidirectional scroll replay.
 * @param {HTMLElement} rootEl
 * @param {Object} [options]
 * @param {boolean} [options.resetOnExit=true]
 * @param {boolean} [options.append=false] Keep current observer alive when adding filtered grid cards
 */
export function observeScrollFlipReveals(
  rootEl,
  { resetOnExit = true, append = false } = {}
) {
  if (!append) {
    disconnectScrollFlipObserver();
  }
  if (!rootEl || typeof rootEl.querySelectorAll !== "function") return;

  const targets = new Set();

  // Collect interactive 3D flip cards directly
  for (const card of rootEl.querySelectorAll(".ex-flip-card")) {
    card.classList.add("scroll-flip-reveal", "scroll-flip-reveal--card");
    targets.add(card);
  }

  // Collect section containers & main cards across every page smoothly
  for (const block of rootEl.querySelectorAll(
    "section.studio-banner, section.card-grid, section.grid-12, article.card, .notice-banner, .empty-state, .landing-section"
  )) {
    if (block.closest(".ex-flip-card") || block.closest(".modal-backdrop")) continue;
    block.classList.add("scroll-flip-reveal", "scroll-flip-reveal--section");
    targets.add(block);
  }

  const elements = Array.from(targets);
  if (elements.length === 0) return;

  const reduced = isReducedMotionPreferred();
  if (reduced || typeof IntersectionObserver === "undefined") {
    for (const el of elements) {
      el.classList.add("is-revealed");
    }
    return;
  }

  const viewH = typeof window !== "undefined" ? window.innerHeight || 800 : 800;

  // Reveal initially visible above-the-fold items cleanly, keep lower items ready to flip in on scroll
  let initialIdx = 0;
  for (const el of elements) {
    const rect =
      typeof el.getBoundingClientRect === "function" ? el.getBoundingClientRect() : null;
    if (rect && rect.top < viewH * 0.96 && rect.bottom > 0) {
      const delayMs = Math.min(initialIdx, 6) * 50;
      el.style?.setProperty("--scroll-stagger-delay", `${delayMs}ms`);
      el.classList.add("is-revealed");
      initialIdx += 1;
    } else if (!rect) {
      el.classList.add("is-revealed");
    }
  }

  const obs = ensureObserver(resetOnExit);
  if (!obs) return;
  for (const el of elements) {
    obs.observe(el);
  }
}
