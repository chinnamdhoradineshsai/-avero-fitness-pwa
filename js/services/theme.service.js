/**
 * AVERO — Theme, Palette, Button & Avatar Appearance Service
 * By RaynTech
 *
 * Central CSS custom-property engine supporting:
 *   - 10 curated theme presets (AVERO Neon default + 9 more)
 *   - 20 customizable individual HEX tokens with WCAG contrast warnings
 *   - Button customization (shape, size, appearance hierarchy)
 *   - Profile avatar frame styling (shape, border, bg, glow, profile card style)
 *   - Saved named custom themes (create, apply, rename, delete)
 */

import { getUserProfile, saveUserProfile } from "./profile.service.js";
import { storageService } from "./storage.service.js";

export const CUSTOM_THEMES_KEY = "saved_custom_themes";

export const CUSTOM_COLOR_TOKEN_DEFS = Object.freeze([
  { key: "primary", label: "Primary Color", group: "Brand & Accents" },
  { key: "secondary", label: "Secondary Color", group: "Brand & Accents" },
  { key: "accent", label: "Accent Color", group: "Brand & Accents" },
  { key: "bgPrimary", label: "Main Background", group: "Surfaces & Nav" },
  { key: "bgSecondary", label: "Secondary Background", group: "Surfaces & Nav" },
  { key: "bgCard", label: "Card Background", group: "Surfaces & Nav" },
  { key: "navBg", label: "Sidebar / Bottom Nav Bg", group: "Surfaces & Nav" },
  { key: "textPrimary", label: "Primary Text", group: "Typography & Borders" },
  { key: "textSecondary", label: "Secondary Text", group: "Typography & Borders" },
  { key: "textMuted", label: "Muted Text", group: "Typography & Borders" },
  { key: "headingColor", label: "Heading Color", group: "Typography & Borders" },
  { key: "buttonBg", label: "Primary Button Bg", group: "Buttons & States" },
  { key: "secondaryButtonBg", label: "Secondary Button Bg", group: "Buttons & States" },
  { key: "buttonText", label: "Button Text Color", group: "Buttons & States" },
  { key: "border", label: "Border Color", group: "Buttons & States" },
  { key: "inputBg", label: "Input Background", group: "Inputs & Feedback" },
  { key: "inputBorder", label: "Input Border", group: "Inputs & Feedback" },
  { key: "selectedBg", label: "Selected / Active Fill", group: "Inputs & Feedback" },
  { key: "statusOk", label: "Success Color", group: "Inputs & Feedback" },
  { key: "statusWarn", label: "Warning Color", group: "Inputs & Feedback" }
]);

export const APPEARANCE_MODES = Object.freeze([
  { id: "dark", label: "Dark Mode" },
  { id: "light", label: "Light Mode" },
  { id: "system", label: "System Preference" }
]);

export const COLOR_THEMES = Object.freeze([
  {
    id: "avero_lime",
    label: "AVERO Neon",
    defaultMode: "dark",
    accent: "#b7f23b",
    secondary: "#10b981",
    accentHover: "#d2ff65",
    dark: {
      bgPrimary: "#171917",
      bgSecondary: "#1c1f1c",
      bgCard: "#222522",
      bgElevated: "#2b2f2b",
      textPrimary: "#f5f5f0",
      textSecondary: "#a5aaa1",
      textMuted: "#7e847b"
    },
    light: {
      bgPrimary: "#f6f8f1",
      bgSecondary: "#edf2e4",
      bgCard: "#ffffff",
      bgElevated: "#e1e9d2"
    }
  },
  {
    id: "midnight_emerald",
    label: "Midnight",
    defaultMode: "dark",
    accent: "#38bdf8",
    secondary: "#10b981",
    dark: {
      bgPrimary: "#0b0f17",
      bgSecondary: "#121826",
      bgCard: "#171f2e",
      bgElevated: "#1e293b"
    },
    light: {
      bgPrimary: "#f8fafc",
      bgSecondary: "#f1f5f9",
      bgCard: "#ffffff",
      bgElevated: "#e2e8f0"
    }
  },
  {
    id: "pure_light",
    label: "Pure Light",
    defaultMode: "light",
    accent: "#059669",
    secondary: "#0ea5e9",
    dark: {
      bgPrimary: "#0f172a",
      bgSecondary: "#162033",
      bgCard: "#1e293b",
      bgElevated: "#293548"
    },
    light: {
      bgPrimary: "#ffffff",
      bgSecondary: "#f8fafc",
      bgCard: "#f1f5f9",
      bgElevated: "#e2e8f0"
    }
  },
  {
    id: "forest",
    label: "Forest",
    defaultMode: "dark",
    accent: "#22c55e",
    secondary: "#84cc16",
    dark: {
      bgPrimary: "#08120e",
      bgSecondary: "#0f1e18",
      bgCard: "#152820",
      bgElevated: "#1e372c"
    },
    light: {
      bgPrimary: "#f4fbf7",
      bgSecondary: "#e8f5ee",
      bgCard: "#ffffff",
      bgElevated: "#d9ede2"
    }
  },
  {
    id: "ocean_blue",
    label: "Ocean",
    defaultMode: "dark",
    accent: "#14b8a6",
    secondary: "#38bdf8",
    dark: {
      bgPrimary: "#07111e",
      bgSecondary: "#0d1b2e",
      bgCard: "#12243d",
      bgElevated: "#1a3254"
    },
    light: {
      bgPrimary: "#f3f9ff",
      bgSecondary: "#e6f2fe",
      bgCard: "#ffffff",
      bgElevated: "#d6e9fd"
    }
  },
  {
    id: "royal_purple",
    label: "Royal Purple",
    defaultMode: "dark",
    accent: "#a855f7",
    secondary: "#c084fc",
    dark: {
      bgPrimary: "#0e0b1a",
      bgSecondary: "#161229",
      bgCard: "#1d1735",
      bgElevated: "#282047"
    },
    light: {
      bgPrimary: "#faf7ff",
      bgSecondary: "#f3edff",
      bgCard: "#ffffff",
      bgElevated: "#e8dcff"
    }
  },
  {
    id: "sunset",
    label: "Sunset",
    defaultMode: "dark",
    accent: "#f97316",
    secondary: "#fb7185",
    dark: {
      bgPrimary: "#1a110d",
      bgSecondary: "#241712",
      bgCard: "#2d1d17",
      bgElevated: "#3c271f"
    },
    light: {
      bgPrimary: "#fffaf5",
      bgSecondary: "#fff1e6",
      bgCard: "#ffffff",
      bgElevated: "#ffe3cc"
    }
  },
  {
    id: "crimson",
    label: "Crimson",
    defaultMode: "dark",
    accent: "#f43f5e",
    secondary: "#fb7185",
    dark: {
      bgPrimary: "#180c10",
      bgSecondary: "#221117",
      bgCard: "#2b161e",
      bgElevated: "#3b1e29"
    },
    light: {
      bgPrimary: "#fff6f8",
      bgSecondary: "#ffe8ee",
      bgCard: "#ffffff",
      bgElevated: "#ffd4df"
    }
  },
  {
    id: "cyber_blue",
    label: "Cyber Blue",
    defaultMode: "dark",
    accent: "#00d4ff",
    secondary: "#3b82f6",
    dark: {
      bgPrimary: "#07090e",
      bgSecondary: "#0e121c",
      bgCard: "#131927",
      bgElevated: "#1b2438"
    },
    light: {
      bgPrimary: "#f2faff",
      bgSecondary: "#e2f3ff",
      bgCard: "#ffffff",
      bgElevated: "#cde8ff"
    }
  },
  {
    id: "custom",
    label: "Custom Theme",
    defaultMode: "dark",
    accent: "#b7f23b",
    secondary: "#10b981",
    dark: {
      bgPrimary: "#171917",
      bgSecondary: "#1c1f1c",
      bgCard: "#222522",
      bgElevated: "#2b2f2b"
    },
    light: {
      bgPrimary: "#ffffff",
      bgSecondary: "#f8fafc",
      bgCard: "#f1f5f9",
      bgElevated: "#e2e8f0"
    }
  }
]);

export const BUTTON_SHAPE_OPTIONS = Object.freeze([
  { id: "rounded", label: "Rounded", radius: "0.625rem" },
  { id: "soft", label: "Soft Rounded", radius: "0.95rem" },
  { id: "pill", label: "Pill-Shaped", radius: "9999px" },
  { id: "square", label: "Square-Cornered", radius: "0.2rem" }
]);

export const BUTTON_SIZE_OPTIONS = Object.freeze([
  { id: "compact", label: "Compact", minH: "38px", padY: "0.42rem", padX: "0.85rem" },
  { id: "default", label: "Default", minH: "44px", padY: "0.55rem", padX: "1.05rem" },
  { id: "large", label: "Large Touch", minH: "50px", padY: "0.7rem", padX: "1.25rem" }
]);

export const BUTTON_APPEARANCE_OPTIONS = Object.freeze([
  { id: "solid", label: "Solid Fill" },
  { id: "outline", label: "Clean Outline" },
  { id: "soft", label: "Tinted Soft" }
]);

export const DEFAULT_BUTTON_STYLE = Object.freeze({
  shape: "rounded",
  size: "default",
  appearance: "solid"
});

export const DEFAULT_AVATAR_STYLE = Object.freeze({
  shape: "circle", // "circle" | "rounded_square"
  borderWidth: "medium", // "thin" | "medium" | "thick"
  borderColor: "",
  bgColor: "",
  glow: true,
  cardStyle: "default" // "default" | "accent_tint" | "elevated"
});

export const BACKGROUND_PRESETS = Object.freeze([
  { id: "none", label: "None (Clean Solid)", cssValue: "none" },
  {
    id: "aurora",
    label: "Subtle Horizon Glow",
    cssValue:
      "radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.14), transparent 52%), radial-gradient(circle at 85% 20%, rgba(14, 165, 233, 0.12), transparent 48%)"
  },
  {
    id: "ridge",
    label: "Minimal Diagonal Sheen",
    cssValue:
      "linear-gradient(135deg, rgba(255, 255, 255, 0.03) 0%, transparent 45%, rgba(16, 185, 129, 0.08) 100%)"
  },
  {
    id: "grid",
    label: "Technical Grid",
    cssValue:
      "linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px)"
  }
]);

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

export function validateHexColor(rawHex) {
  const text = typeof rawHex === "string" ? rawHex.trim() : "";
  if (!text) return { valid: true, value: "" };
  if (!HEX_COLOR_REGEX.test(text)) {
    return { valid: false, value: "", error: "Use a 6-digit hex color like #10b981." };
  }
  return { valid: true, value: text.toLowerCase() };
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const chan = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

export function computeContrastRatio(hexA, hexB) {
  const aOk = validateHexColor(hexA);
  const bOk = validateHexColor(hexB);
  if (!aOk.valid || !aOk.value || !bOk.valid || !bOk.value) return 21;
  const l1 = relativeLuminance(aOk.value);
  const l2 = relativeLuminance(bOk.value);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((light + 0.05) / (dark + 0.05)).toFixed(2));
}

function getContrastTextForAccent(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? "#0b0f17" : "#ffffff";
}

function lightenHex(hex, amount = 28) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r + amount)}${toHex(g + amount)}${toHex(b + amount)}`;
}

export function resolveEffectiveAppearance(appearanceMode) {
  if (appearanceMode === "light") return "light";
  if (appearanceMode === "dark") return "dark";
  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches
  ) {
    return "light";
  }
  return "dark";
}

/**
 * Resolve every concrete HEX token for a given theme preference object cleanly.
 */
export function resolveEffectivePaletteTokens(prefs = {}) {
  const requestedThemeId =
    prefs.colorTheme === "midnight" ? "midnight_emerald" : prefs.colorTheme;
  const theme =
    COLOR_THEMES.find((t) => t.id === requestedThemeId) || COLOR_THEMES[0];
  const mode = resolveEffectiveAppearance(prefs.appearanceMode);
  const palette = mode === "light" ? theme.light : theme.dark;
  const customColors =
    prefs.customThemeColors && typeof prefs.customThemeColors === "object"
      ? prefs.customThemeColors
      : {};

  const pickHex = (candidate, fallback) => {
    const check = validateHexColor(candidate);
    return check.valid && check.value ? check.value : fallback;
  };

  const accent = pickHex(
    customColors.accent || customColors.primary || prefs.customAccent,
    theme.accent
  );
  const primary = pickHex(customColors.primary, accent);
  const secondary = pickHex(customColors.secondary, theme.secondary || accent);
  const bgPrimary = pickHex(customColors.bgPrimary, palette.bgPrimary);
  const bgSecondary = pickHex(customColors.bgSecondary, palette.bgSecondary);
  const bgCard = pickHex(customColors.bgCard, palette.bgCard);
  const bgElevated = palette.bgElevated;
  const navBg = pickHex(customColors.navBg, bgSecondary);

  const defaultTextPrimary = mode === "light" ? "#0f172a" : (palette.textPrimary || "#f1f5f9");
  const defaultTextSecondary = mode === "light" ? "#475569" : (palette.textSecondary || "#94a3b8");
  const defaultTextMuted = mode === "light" ? "#64748b" : (palette.textMuted || "#64748b");

  const textPrimary = pickHex(customColors.textPrimary, defaultTextPrimary);
  const textSecondary = pickHex(customColors.textSecondary, defaultTextSecondary);
  const textMuted = pickHex(customColors.textMuted, defaultTextMuted);
  const headingColor = pickHex(customColors.headingColor, textPrimary);

  const buttonBg = pickHex(customColors.buttonBg, primary);
  const buttonText = pickHex(customColors.buttonText, getContrastTextForAccent(buttonBg));
  const secondaryButtonBg = pickHex(customColors.secondaryButtonBg, bgElevated);

  const defaultBorderHex = mode === "light" ? "#cbd5e1" : "#333933";
  const border = pickHex(customColors.border, "");
  const inputBg = pickHex(customColors.inputBg, bgSecondary);
  const inputBorder = pickHex(customColors.inputBorder, border || defaultBorderHex);
  const statusOk = pickHex(customColors.statusOk, accent);
  const statusWarn = pickHex(customColors.statusWarn, "#f59e0b");

  return {
    theme,
    mode,
    palette,
    primary,
    secondary,
    accent,
    bgPrimary,
    bgSecondary,
    bgCard,
    bgElevated,
    navBg,
    textPrimary,
    textSecondary,
    textMuted,
    headingColor,
    buttonBg,
    buttonText,
    secondaryButtonBg,
    border,
    defaultBorderHex,
    inputBg,
    inputBorder,
    selectedBg: pickHex(customColors.selectedBg, ""),
    statusOk,
    statusWarn
  };
}

/**
 * Audit contrast across user-customized colors so unreadable combinations warn cleanly.
 */
export function auditThemeContrast(prefs = {}) {
  const t = resolveEffectivePaletteTokens(prefs);
  const warnings = [];
  const cardRatio = computeContrastRatio(t.textPrimary, t.bgCard);
  const pageRatio = computeContrastRatio(t.textPrimary, t.bgPrimary);
  const headingRatio = computeContrastRatio(t.headingColor, t.bgCard);
  const btnRatio = computeContrastRatio(t.buttonText, t.buttonBg);

  if (cardRatio < 4.5) {
    warnings.push(`Primary text on Card background has low contrast (${cardRatio}:1, aim for 4.5:1+).`);
  }
  if (pageRatio < 4.5) {
    warnings.push(`Primary text on Main background has low contrast (${pageRatio}:1, aim for 4.5:1+).`);
  }
  if (headingRatio < 3.0) {
    warnings.push(`Heading color on Card background is hard to read (${headingRatio}:1).`);
  }
  if (btnRatio < 4.5) {
    warnings.push(`Button text on Primary button background has low contrast (${btnRatio}:1).`);
  }
  return {
    ok: warnings.length === 0,
    warnings,
    ratios: { cardRatio, pageRatio, headingRatio, btnRatio }
  };
}

export function applyThemeToDom(prefs, themeImageUrl = "") {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const resolved = resolveEffectivePaletteTokens(prefs);
  const { theme, mode, palette, accent } = resolved;

  if (typeof root.setAttribute === "function") {
    root.setAttribute("data-theme", mode);
    root.setAttribute("data-color-theme", theme.id);
  }

  const customColors =
    prefs.customThemeColors && typeof prefs.customThemeColors === "object"
      ? prefs.customThemeColors
      : {};
  const accentCheck = validateHexColor(customColors.accent || customColors.primary || prefs.customAccent);
  const { r, g, b } = hexToRgb(accent);

  root.style.setProperty("--color-primary", resolved.primary);
  root.style.setProperty("--color-secondary", resolved.secondary);
  root.style.setProperty("--color-bg-primary", resolved.bgPrimary);
  root.style.setProperty("--color-bg-secondary", resolved.bgSecondary);
  root.style.setProperty("--color-bg-card", resolved.bgCard);
  root.style.setProperty("--color-bg-elevated", resolved.bgElevated);
  root.style.setProperty("--color-nav-bg", resolved.navBg);

  root.style.setProperty("--color-text-primary", resolved.textPrimary);
  root.style.setProperty("--color-text-secondary", resolved.textSecondary);
  root.style.setProperty("--color-text-muted", resolved.textMuted);
  root.style.setProperty("--color-heading", resolved.headingColor);

  if (mode === "light") {
    root.style.setProperty(
      "--color-border",
      resolved.border ? resolved.border : "rgba(15, 23, 42, 0.12)"
    );
    root.style.setProperty("--color-border-strong", "rgba(15, 23, 42, 0.24)");
    root.style.setProperty("--color-bg-hover", "rgba(15, 23, 42, 0.05)");
    root.style.setProperty("--color-backdrop", "rgba(15, 23, 42, 0.45)");
    root.style.setProperty("--color-hero-scrim", "rgba(248, 250, 252, 0.82)");
    root.style.setProperty("--shadow-sm", "0 1px 2px rgba(15, 23, 42, 0.06)");
    root.style.setProperty("--shadow-md", "0 6px 16px rgba(15, 23, 42, 0.08)");
    root.style.setProperty("--shadow-lg", "0 16px 32px rgba(15, 23, 42, 0.12)");
  } else {
    root.style.setProperty(
      "--color-border",
      resolved.border ? resolved.border : "rgba(245, 245, 240, 0.1)"
    );
    root.style.setProperty("--color-border-strong", "rgba(245, 245, 240, 0.22)");
    root.style.setProperty("--color-bg-hover", "rgba(245, 245, 240, 0.06)");
    root.style.setProperty("--color-backdrop", "rgba(12, 14, 12, 0.8)");
    root.style.setProperty("--color-hero-scrim", "rgba(18, 20, 18, 0.78)");
    root.style.setProperty("--shadow-sm", "0 2px 6px rgba(0, 0, 0, 0.28)");
    root.style.setProperty("--shadow-md", "0 10px 26px rgba(0, 0, 0, 0.42)");
    root.style.setProperty("--shadow-lg", "0 20px 44px rgba(0, 0, 0, 0.56)");
  }

  root.style.setProperty("--color-accent", accent);
  const accentLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  root.style.setProperty(
    "--color-accent-hover",
    !accentCheck.value && mode === "dark" && theme.accentHover
      ? theme.accentHover
      : lightenHex(accent, mode === "light" ? (accentLum > 0.5 ? -92 : -28) : 26)
  );
  root.style.setProperty("--color-accent-subtle", `rgba(${r}, ${g}, ${b}, 0.14)`);
  root.style.setProperty("--color-accent-contrast", getContrastTextForAccent(accent));
  root.style.setProperty("--color-selected-bg", resolved.selectedBg || `rgba(${r}, ${g}, ${b}, 0.16)`);

  root.style.setProperty("--color-input-bg", resolved.inputBg);
  root.style.setProperty("--color-input-border", resolved.inputBorder);
  root.style.setProperty("--color-status-ok", resolved.statusOk);
  root.style.setProperty("--color-status-warn", resolved.statusWarn);

  root.style.setProperty("--color-button-bg", resolved.buttonBg);
  root.style.setProperty("--color-button-text", resolved.buttonText);
  root.style.setProperty("--color-btn-secondary-bg", resolved.secondaryButtonBg);

  // Button shape, size & appearance style
  const btnCfg = { ...DEFAULT_BUTTON_STYLE, ...(prefs.buttonStyle || {}) };
  const shapeObj = BUTTON_SHAPE_OPTIONS.find((s) => s.id === btnCfg.shape) || BUTTON_SHAPE_OPTIONS[0];
  const sizeObj = BUTTON_SIZE_OPTIONS.find((s) => s.id === btnCfg.size) || BUTTON_SIZE_OPTIONS[1];
  root.style.setProperty("--btn-radius", shapeObj.radius);
  root.style.setProperty("--btn-min-h", sizeObj.minH);
  root.style.setProperty("--btn-pad-y", sizeObj.padY);
  root.style.setProperty("--btn-pad-x", sizeObj.padX);
  if (typeof root.setAttribute === "function") {
    root.setAttribute("data-btn-appearance", btnCfg.appearance || "solid");
  }

  // Profile Avatar frame tokens
  const avCfg = { ...DEFAULT_AVATAR_STYLE, ...(prefs.avatarStyle || {}) };
  const avRadius = avCfg.shape === "rounded_square" ? "0.95rem" : "9999px";
  const avBorderW = avCfg.borderWidth === "thick" ? "4px" : avCfg.borderWidth === "thin" ? "1.5px" : "2.5px";
  const avBorderCol = pickSafeHexOrVar(avCfg.borderColor, "var(--color-accent)");
  const avBgCol = pickSafeHexOrVar(avCfg.bgColor, "var(--color-accent-subtle)");
  const avGlow = avCfg.glow === false ? "none" : `0 0 18px rgba(${r}, ${g}, ${b}, 0.28)`;
  const profileCardBg =
    avCfg.cardStyle === "elevated"
      ? resolved.bgElevated
      : avCfg.cardStyle === "accent_tint"
        ? `linear-gradient(145deg, rgba(${r}, ${g}, ${b}, 0.14), ${resolved.bgCard})`
        : resolved.bgCard;

  root.style.setProperty("--avatar-radius", avRadius);
  root.style.setProperty("--avatar-border-width", avBorderW);
  root.style.setProperty("--avatar-border-color", avBorderCol);
  root.style.setProperty("--avatar-bg-color", avBgCol);
  root.style.setProperty("--avatar-glow", avGlow);
  root.style.setProperty("--profile-card-bg", profileCardBg);

  if (document.body) {
    document.body.classList.toggle(
      "avero-minimal-checkboxes",
      prefs.checkboxStyle === "minimal"
    );
    document.body.classList.toggle(
      "avero-animations-off",
      prefs.animationsEnabled === false
    );
  }

  if (themeImageUrl) {
    root.style.setProperty("--app-bg-image", `url("${themeImageUrl}")`);
  } else {
    const preset =
      BACKGROUND_PRESETS.find((p) => p.id === prefs.dashboardBgPreset) ||
      BACKGROUND_PRESETS[0];
    root.style.setProperty("--app-bg-image", preset.cssValue);
  }
}

function pickSafeHexOrVar(hexCandidate, fallbackCss) {
  const check = validateHexColor(hexCandidate);
  return check.valid && check.value ? check.value : fallbackCss;
}

export function getSavedCustomThemes() {
  const list = storageService.get(CUSTOM_THEMES_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomThemePreset({ id = null, name = "Custom Theme", colors = {} } = {}) {
  const cleanName = String(name || "").trim().slice(0, 40) || "My Custom Theme";
  const cleanedColors = {};
  for (const def of CUSTOM_COLOR_TOKEN_DEFS) {
    const check = validateHexColor(colors[def.key]);
    if (check.valid && check.value) cleanedColors[def.key] = check.value;
  }
  const list = getSavedCustomThemes();
  const entry = {
    id: id || `ct_${Date.now()}`,
    name: cleanName,
    colors: cleanedColors,
    updatedAt: new Date().toISOString()
  };
  const next = [entry, ...list.filter((item) => item.id !== entry.id)].slice(0, 12);
  storageService.set(CUSTOM_THEMES_KEY, next);
  return entry;
}

export function renameCustomThemePreset(id, nextName) {
  const clean = String(nextName || "").trim().slice(0, 40);
  if (!clean) return getSavedCustomThemes();
  const list = getSavedCustomThemes();
  const next = list.map((item) =>
    item.id === id ? { ...item, name: clean, updatedAt: new Date().toISOString() } : item
  );
  storageService.set(CUSTOM_THEMES_KEY, next);
  return next;
}

export function deleteCustomThemePreset(id) {
  const list = getSavedCustomThemes();
  const next = list.filter((item) => item.id !== id);
  storageService.set(CUSTOM_THEMES_KEY, next);
  return next;
}

export function getThemePreferences() {
  const p = getUserProfile();
  return {
    appearanceMode: p.appearanceMode,
    colorTheme: p.colorTheme,
    customAccent: p.customAccent,
    customThemeColors: p.customThemeColors || {},
    buttonStyle: p.buttonStyle || { ...DEFAULT_BUTTON_STYLE },
    avatarStyle: p.avatarStyle || { ...DEFAULT_AVATAR_STYLE },
    checkboxStyle: p.checkboxStyle || "neon_rounded",
    animationsEnabled: p.animationsEnabled !== false,
    dashboardBgPreset: p.dashboardBgPreset
  };
}

export function saveThemePreferences(updates, themeImageUrl = "") {
  const saved = saveUserProfile(updates);
  applyThemeToDom(getThemePreferences(), themeImageUrl);
  return saved;
}

export function resetThemeToDefault() {
  return saveThemePreferences({
    appearanceMode: "dark",
    colorTheme: "avero_lime",
    customAccent: "",
    customThemeColors: {},
    buttonStyle: { ...DEFAULT_BUTTON_STYLE },
    avatarStyle: { ...DEFAULT_AVATAR_STYLE },
    checkboxStyle: "neon_rounded",
    animationsEnabled: true,
    dashboardBgPreset: "none"
  });
}

let systemMediaListenerAttached = false;

export function initThemeSystem(getThemeImageUrl) {
  const applyCurrent = async () => {
    const imgUrl =
      typeof getThemeImageUrl === "function" ? await getThemeImageUrl() : "";
    applyThemeToDom(getThemePreferences(), imgUrl);
  };

  applyCurrent();

  if (
    !systemMediaListenerAttached &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    systemMediaListenerAttached = true;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", () => {
        if (getThemePreferences().appearanceMode === "system") {
          applyCurrent();
        }
      });
    }
  }
}
