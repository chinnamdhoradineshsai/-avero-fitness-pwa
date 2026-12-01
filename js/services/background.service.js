/**
 * AVERO — Custom Website Background Image & Photography Gallery Service
 * By RaynTech
 *
 * Manages separate Dark Mode and Light Mode backgrounds (custom IndexedDB
 * uploads + curated studio photography / gradient presets), image fit &
 * position, blur, readability overlay darkness, opacity, and global vs page scope.
 */

import { getStoredImage, IMAGE_SLOTS } from "./image-storage.service.js";
import { storageService } from "./storage.service.js";

export const BACKGROUND_SETTINGS_KEY = "background_settings";

export const BACKGROUND_GALLERY_ITEMS = Object.freeze([
  {
    id: "none",
    label: "Clean Solid Canvas",
    type: "none",
    value: "none",
    thumbUrl: ""
  },
  {
    id: "hero_strength",
    label: "AVERO Strength Studio",
    type: "image",
    value: "./assets/images/hero-strength.jpg",
    thumbUrl: "./assets/images/hero-strength.jpg"
  },
  {
    id: "training_consistency",
    label: "Consistent Motion",
    type: "image",
    value: "./assets/images/training-consistency.jpg",
    thumbUrl: "./assets/images/training-consistency.jpg"
  },
  {
    id: "walking_outdoor",
    label: "Outdoor Trail Stride",
    type: "image",
    value: "./assets/images/walking-outdoor.jpg",
    thumbUrl: "./assets/images/walking-outdoor.jpg"
  },
  {
    id: "equipment_focus",
    label: "Matte Free Weights",
    type: "image",
    value: "./assets/images/equipment-focus.jpg",
    thumbUrl: "./assets/images/equipment-focus.jpg"
  },
  {
    id: "aurora",
    label: "Neon Horizon Glow",
    type: "gradient",
    value:
      "radial-gradient(circle at 18% 18%, rgba(183, 242, 59, 0.14), transparent 52%), radial-gradient(circle at 82% 22%, rgba(16, 185, 129, 0.12), transparent 48%)",
    thumbUrl: ""
  }
]);

export const BACKGROUND_PAGE_OPTIONS = Object.freeze([
  { id: "home", label: "Home Dashboard" },
  { id: "workouts", label: "Workouts" },
  { id: "edit-plan", label: "Edit Plan" },
  { id: "activity", label: "Activity & Steps" },
  { id: "nutrition", label: "Nutrition" },
  { id: "progress", label: "Progress" },
  { id: "profile", label: "Profile" }
]);

export const DEFAULT_MODE_BG = Object.freeze({
  source: "none", // "none" | "gallery" | "custom"
  galleryId: "none",
  fit: "cover", // "cover" | "contain"
  position: "center", // "center" | "top" | "bottom"
  blurPx: 0, // 0..20
  overlayDarkness: 70, // 0..92
  opacity: 85 // 15..100
});

export const DEFAULT_BACKGROUND_SETTINGS = Object.freeze({
  schemaVersion: 1,
  dark: { ...DEFAULT_MODE_BG },
  light: { ...DEFAULT_MODE_BG, overlayDarkness: 78 },
  scope: "all", // "all" | "dashboard" | "profile" | "selected"
  selectedPages: ["home", "workouts", "progress"]
});

function normalizeModeConfig(raw, fallback) {
  if (!raw || typeof raw !== "object") return { ...fallback };
  const validSources = ["none", "gallery", "custom"];
  const validFits = ["cover", "contain"];
  const validPos = ["center", "top", "bottom"];

  const blurPx = Number(raw.blurPx);
  const overlayDarkness = Number(raw.overlayDarkness);
  const opacity = Number(raw.opacity);

  return {
    source: validSources.includes(raw.source) ? raw.source : fallback.source,
    galleryId: typeof raw.galleryId === "string" ? raw.galleryId : fallback.galleryId,
    fit: validFits.includes(raw.fit) ? raw.fit : fallback.fit,
    position: validPos.includes(raw.position) ? raw.position : fallback.position,
    blurPx: Number.isFinite(blurPx) ? Math.max(0, Math.min(20, Math.round(blurPx))) : fallback.blurPx,
    overlayDarkness: Number.isFinite(overlayDarkness)
      ? Math.max(0, Math.min(92, Math.round(overlayDarkness)))
      : fallback.overlayDarkness,
    opacity: Number.isFinite(opacity)
      ? Math.max(15, Math.min(100, Math.round(opacity)))
      : fallback.opacity
  };
}

export function normalizeBackgroundSettings(raw) {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_BACKGROUND_SETTINGS);
  }
  const allowedPages = new Set(BACKGROUND_PAGE_OPTIONS.map((p) => p.id));
  const validScopes = ["all", "dashboard", "profile", "selected"];
  return {
    schemaVersion: 1,
    dark: normalizeModeConfig(raw.dark, DEFAULT_BACKGROUND_SETTINGS.dark),
    light: normalizeModeConfig(raw.light, DEFAULT_BACKGROUND_SETTINGS.light),
    scope: validScopes.includes(raw.scope) ? raw.scope : "all",
    selectedPages: Array.isArray(raw.selectedPages)
      ? raw.selectedPages.filter((id) => allowedPages.has(id))
      : [...DEFAULT_BACKGROUND_SETTINGS.selectedPages]
  };
}

export function getBackgroundSettings() {
  const stored = storageService.get(BACKGROUND_SETTINGS_KEY, null);
  return normalizeBackgroundSettings(stored);
}

export function saveBackgroundSettings(nextSettings) {
  const normalized = normalizeBackgroundSettings(nextSettings);
  storageService.set(BACKGROUND_SETTINGS_KEY, normalized);
  return normalized;
}

export function resetBackgroundSettings() {
  const defaults = structuredClone(DEFAULT_BACKGROUND_SETTINGS);
  storageService.set(BACKGROUND_SETTINGS_KEY, defaults);
  return defaults;
}

function ensureBackgroundDomNodes() {
  if (typeof document === "undefined" || !document.body) return null;
  let layer = document.getElementById("avero-bg-layer");
  let overlay = document.getElementById("avero-bg-overlay");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "avero-bg-layer";
    layer.className = "avero-bg-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.prepend(layer);
  }
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "avero-bg-overlay";
    overlay.className = "avero-bg-overlay";
    overlay.setAttribute("aria-hidden", "true");
    layer.insertAdjacentElement("afterend", overlay);
  }
  return { layer, overlay };
}

/**
 * Resolve active background configuration for the current mode ("dark" | "light")
 * and active hash route ID.
 */
export function resolveActiveBackground({
  effectiveMode = "dark",
  routeId = "home",
  settings = getBackgroundSettings(),
  customDarkUrl = "",
  customLightUrl = "",
  profileBgUrl = "",
  sectionBgUrl = "",
  legacyThemeUrl = ""
} = {}) {
  const modeKey = effectiveMode === "light" ? "light" : "dark";
  const cfg = settings[modeKey] || DEFAULT_MODE_BG;

  // Dedicated Profile photo override takes priority when on Profile page
  if (routeId === "profile" && profileBgUrl) {
    return {
      active: true,
      cssImage: `url("${profileBgUrl}")`,
      cfg
    };
  }

  // Dedicated Section photo override when viewing selected workout/tool sections
  if (settings.scope === "selected" && Array.isArray(settings.selectedPages) && settings.selectedPages.includes(routeId) && sectionBgUrl) {
    return {
      active: true,
      cssImage: `url("${sectionBgUrl}")`,
      cfg
    };
  }

  const pageAllowed =
    settings.scope === "all" ||
    (settings.scope === "dashboard" && routeId === "home") ||
    (settings.scope === "profile" && routeId === "profile") ||
    (settings.scope === "selected" &&
      Array.isArray(settings.selectedPages) &&
      settings.selectedPages.includes(routeId));

  if (!pageAllowed) {
    return { active: false, cssImage: "none", cfg };
  }

  if (cfg.source === "custom") {
    const chosenUrl =
      modeKey === "light" ? customLightUrl || legacyThemeUrl : customDarkUrl || legacyThemeUrl;
    if (chosenUrl) {
      return {
        active: true,
        cssImage: `url("${chosenUrl}")`,
        cfg
      };
    }
  }

  if (cfg.source === "gallery") {
    const galleryItem = BACKGROUND_GALLERY_ITEMS.find((item) => item.id === cfg.galleryId);
    if (galleryItem && galleryItem.type !== "none") {
      return {
        active: true,
        cssImage:
          galleryItem.type === "image"
            ? `url("${galleryItem.value}")`
            : galleryItem.value,
        cfg
      };
    }
  }

  // Fallback for legacy slot if user already uploaded one previously
  if (legacyThemeUrl && cfg.source === "none") {
    return {
      active: true,
      cssImage: `url("${legacyThemeUrl}")`,
      cfg: { ...cfg, source: "custom" }
    };
  }

  return { active: false, cssImage: "none", cfg };
}

/**
 * Apply active background image, blur, position, overlay readability tint,
 * and opacity directly onto the fixed viewport layer.
 */
export function applyBackgroundToDom(params = {}) {
  if (typeof document === "undefined" || !document.body) return null;
  const nodes = ensureBackgroundDomNodes();
  if (!nodes) return null;

  const mode = params.effectiveMode === "light" ? "light" : "dark";
  const resolved = resolveActiveBackground(params);
  const { layer, overlay } = nodes;

  if (!resolved.active) {
    layer.style.backgroundImage = "none";
    layer.style.opacity = "0";
    layer.style.filter = "none";
    overlay.style.backgroundColor = "transparent";
    document.body.classList.remove("avero-has-bg");
    return resolved;
  }

  const { cfg } = resolved;
  layer.style.backgroundImage = resolved.cssImage;
  layer.style.backgroundSize = cfg.fit === "contain" ? "contain" : "cover";
  layer.style.backgroundPosition =
    cfg.position === "top"
      ? "center top"
      : cfg.position === "bottom"
        ? "center bottom"
        : "center center";
  layer.style.filter = cfg.blurPx > 0 ? `blur(${cfg.blurPx}px)` : "none";
  layer.style.opacity = String((cfg.opacity ?? 85) / 100);

  const tintAlpha = ((cfg.overlayDarkness ?? 70) / 100).toFixed(2);
  overlay.style.backgroundColor =
    mode === "light"
      ? `rgba(248, 250, 252, ${tintAlpha})`
      : `rgba(14, 16, 14, ${tintAlpha})`;

  document.body.classList.add("avero-has-bg");
  return resolved;
}

/**
 * Load Dark/Light background images from IndexedDB and apply cleanly for current route.
 */
export async function syncAndApplyActiveBackground({
  effectiveMode = "dark",
  routeId = "home",
  settings = getBackgroundSettings()
} = {}) {
  const [customDarkUrl, customLightUrl, profileBgUrl, sectionBgUrl, legacyThemeUrl] = await Promise.all([
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE_DARK),
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE_LIGHT),
    getStoredImage(IMAGE_SLOTS.PROFILE_BACKGROUND),
    getStoredImage(IMAGE_SLOTS.SECTION_BACKGROUND),
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE)
  ]);

  return applyBackgroundToDom({
    effectiveMode,
    routeId,
    settings,
    customDarkUrl,
    customLightUrl,
    profileBgUrl,
    sectionBgUrl,
    legacyThemeUrl
  });
}
