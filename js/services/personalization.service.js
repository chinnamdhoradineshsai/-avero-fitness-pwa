/**
 * AVERO — Unified Personalization Coordinator Service
 * By RaynTech
 *
 * Coordinates Theme/Palette, Fonts/Text Size, Dark/Light Custom Backgrounds,
 * Checkbox Style, Reduced Motion / UI Animations, and Reset flows cleanly.
 */

import { syncAndApplyActiveBackground, resetBackgroundSettings } from "./background.service.js";
import { applyFontToDom, initFontSystem, resetFontToDefault } from "./font.service.js";
import {
  clearAllStoredImages,
  getStoredImage,
  IMAGE_SLOTS
} from "./image-storage.service.js";
import { DEFAULT_PROFILE_DATA, getUserProfile, saveUserProfile } from "./profile.service.js";
import {
  applyThemeToDom,
  initThemeSystem,
  resetThemeToDefault,
  resolveEffectiveAppearance
} from "./theme.service.js";

/**
 * Re-apply all active visual preferences (theme, font, checkbox style, animations,
 * and route-scoped Dark/Light background image) on boot or route transition.
 */
export async function applyAllPersonalization(routeId = "home") {
  const profile = getUserProfile();
  applyFontToDom(profile);
  await initThemeSystem(() => getStoredImage(IMAGE_SLOTS.THEME_IMAGE));
  const effectiveMode = resolveEffectiveAppearance(profile.appearanceMode);
  await syncAndApplyActiveBackground({
    effectiveMode,
    routeId
  });
}

/**
 * Sync non-color DOM preference classes (checkbox visual style + reduced motion).
 */
export function applyInteractionPreferencesToDom(profile = getUserProfile()) {
  if (typeof document === "undefined" || !document.body) return;
  document.body.classList.toggle(
    "avero-minimal-checkboxes",
    profile.checkboxStyle === "minimal"
  );
  document.body.classList.toggle(
    "avero-animations-off",
    profile.animationsEnabled === false
  );
}

/**
 * Reset theme, typography, backgrounds, checkbox style, animations, and images safely.
 */
export async function resetAllPersonalization() {
  resetThemeToDefault();
  resetFontToDefault();
  resetBackgroundSettings();
  saveUserProfile({
    buttonStyle: { ...DEFAULT_PROFILE_DATA.preferences.buttonStyle },
    avatarStyle: { ...DEFAULT_PROFILE_DATA.preferences.avatarStyle },
    typographyPrefs: { ...DEFAULT_PROFILE_DATA.preferences.typographyPrefs },
    checkboxStyle: DEFAULT_PROFILE_DATA.preferences.checkboxStyle,
    animationsEnabled: DEFAULT_PROFILE_DATA.preferences.animationsEnabled,
    popupAccentColor: "",
    popupEnabledEvents: { ...DEFAULT_PROFILE_DATA.preferences.popupEnabledEvents }
  });
  await clearAllStoredImages();
  await initFontSystem();
  await applyAllPersonalization("home");
}
