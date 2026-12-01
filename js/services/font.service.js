/**
 * AVERO — Font & Extended Typography Preferences Service
 * By RaynTech
 *
 * Uses safe offline font stacks (System, Inter, Roboto, Poppins, Nunito, Lato,
 * Humanist Sans, Classic Serif, Technical Monospace) plus customizable heading scale,
 * heading/body/button weights, line spacing, and letter spacing applied globally.
 */

import { getUserProfile, saveUserProfile } from "./profile.service.js";

export const FONT_OPTIONS = Object.freeze([
  {
    id: "system",
    label: "System Default",
    stack:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
  },
  {
    id: "inter",
    label: "Inter / Modern Clean Sans",
    stack:
      '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  {
    id: "roboto",
    label: "Roboto / Neutral Android Sans",
    stack: '"Roboto", "Segoe UI", system-ui, Arial, sans-serif'
  },
  {
    id: "poppins",
    label: "Poppins / Geometric Display",
    stack: '"Poppins", "Segoe UI", "Trebuchet MS", system-ui, sans-serif'
  },
  {
    id: "nunito",
    label: "Nunito / Rounded Friendly Sans",
    stack: '"Nunito", "Segoe UI", "Trebuchet MS", Verdana, sans-serif'
  },
  {
    id: "lato",
    label: "Lato / Balanced Humanist",
    stack: '"Lato", "Segoe UI", "Helvetica Neue", Arial, sans-serif'
  },
  {
    id: "humanist",
    label: "Humanist Sans (Segoe / Verdana)",
    stack: '"Segoe UI", "Trebuchet MS", Verdana, Arial, sans-serif'
  },
  {
    id: "georgia",
    label: "Classic Serif (Georgia)",
    stack: 'Georgia, Cambria, "Times New Roman", Times, serif'
  },
  {
    id: "mono",
    label: "Technical Monospace",
    stack:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace'
  }
]);

export const TEXT_SIZE_OPTIONS = Object.freeze([
  { id: "small", label: "Small Text", rootPx: "14px" },
  { id: "default", label: "Default Text", rootPx: "16px" },
  { id: "large", label: "Large Text", rootPx: "18px" }
]);

export const HEADING_SIZE_OPTIONS = Object.freeze([
  { id: "compact", label: "Compact Headings", scale: "0.92" },
  { id: "default", label: "Standard Headings", scale: "1" },
  { id: "large", label: "Bold Large Headings", scale: "1.14" },
  { id: "display", label: "Studio Display", scale: "1.26" }
]);

export const LINE_SPACING_OPTIONS = Object.freeze([
  { id: "tight", label: "Compact (1.4)", value: "1.4" },
  { id: "default", label: "Default (1.55)", value: "1.55" },
  { id: "relaxed", label: "Relaxed (1.72)", value: "1.72" }
]);

export const LETTER_SPACING_OPTIONS = Object.freeze([
  { id: "tight", label: "Tight (-0.01em)", value: "-0.01em" },
  { id: "default", label: "Normal (0em)", value: "0em" },
  { id: "wide", label: "Open (+0.02em)", value: "0.02em" }
]);

export const WEIGHT_OPTIONS = Object.freeze([
  { id: "400", label: "Regular (400)" },
  { id: "500", label: "Medium (500)" },
  { id: "600", label: "Semibold (600)" },
  { id: "700", label: "Bold (700)" },
  { id: "800", label: "Extra Bold (800)" },
  { id: "900", label: "Black (900)" }
]);

export const DEFAULT_TYPOGRAPHY_PREFS = Object.freeze({
  headingSize: "default",
  headingWeight: "900",
  bodyWeight: "400",
  buttonWeight: "600",
  lineSpacing: "default",
  letterSpacing: "default"
});

export function applyFontToDom(prefs = {}) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  const fontObj =
    FONT_OPTIONS.find((f) => f.id === prefs.fontFamily) || FONT_OPTIONS[0];
  const sizeObj =
    TEXT_SIZE_OPTIONS.find((s) => s.id === prefs.textSize) ||
    TEXT_SIZE_OPTIONS[1];

  const typo = { ...DEFAULT_TYPOGRAPHY_PREFS, ...(prefs.typographyPrefs || {}) };
  const hSize =
    HEADING_SIZE_OPTIONS.find((h) => h.id === typo.headingSize) ||
    HEADING_SIZE_OPTIONS[1];
  const lHeight =
    LINE_SPACING_OPTIONS.find((l) => l.id === typo.lineSpacing) ||
    LINE_SPACING_OPTIONS[1];
  const lSpace =
    LETTER_SPACING_OPTIONS.find((s) => s.id === typo.letterSpacing) ||
    LETTER_SPACING_OPTIONS[1];

  root.style.setProperty("--font-sans", fontObj.stack);
  if (prefs.fontFamily && prefs.fontFamily !== "system") {
    root.style.setProperty("--font-display", fontObj.stack);
  } else {
    root.style.setProperty(
      "--font-display",
      '"Arial Narrow", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    );
  }
  root.style.setProperty("--root-font-size", sizeObj.rootPx);
  root.style.setProperty("--heading-scale", hSize.scale);
  root.style.setProperty("--heading-weight", String(typo.headingWeight || "900"));
  root.style.setProperty("--body-weight", String(typo.bodyWeight || "400"));
  root.style.setProperty("--btn-weight", String(typo.buttonWeight || "600"));
  root.style.setProperty("--body-line-height", lHeight.value);
  root.style.setProperty("--body-letter-spacing", lSpace.value);
}

export function getFontPreferences() {
  const p = getUserProfile();
  return {
    fontFamily: p.fontFamily,
    textSize: p.textSize,
    typographyPrefs: p.typographyPrefs || { ...DEFAULT_TYPOGRAPHY_PREFS }
  };
}

export function saveFontPreferences(updates) {
  const saved = saveUserProfile(updates);
  applyFontToDom(getFontPreferences());
  return saved;
}

export function resetFontToDefault() {
  return saveFontPreferences({
    fontFamily: "system",
    textSize: "default",
    typographyPrefs: { ...DEFAULT_TYPOGRAPHY_PREFS }
  });
}

export function initFontSystem() {
  applyFontToDom(getFontPreferences());
}
