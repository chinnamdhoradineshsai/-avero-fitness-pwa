/**
 * AVERO — Appearance & Personalization Studio (7-Section System)
 * By RaynTech
 *
 * Organized collapsible studio with live preview & sticky Save/Cancel/Reset bar:
 * 1. Theme Presets (10 palettes + Save/Rename/Delete named custom themes)
 * 2. Custom Colors (20 HEX tokens + live WCAG contrast checker)
 * 3. Profile Appearance (photo upload + frame shape, border, bg, glow, card style)
 * 4. Typography (9 font families + heading/body/button sizes, weights, spacing)
 * 5. Button Styles (shape, size, appearance + live button hierarchy preview)
 * 6. Backgrounds (per Dark/Light mode, scope All/Dashboard/Profile/Selected, gallery + uploads + sliders)
 * 7. Display Preferences (Light/Dark/System, checkbox variants, animations, completion sounds)
 */

import { createSectionHeading } from "../components/card.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { createFormField } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import {
  applyBackgroundToDom,
  BACKGROUND_GALLERY_ITEMS,
  BACKGROUND_PAGE_OPTIONS,
  getBackgroundSettings,
  resetBackgroundSettings,
  saveBackgroundSettings
} from "../services/background.service.js";
import {
  applyFontToDom,
  DEFAULT_TYPOGRAPHY_PREFS,
  FONT_OPTIONS,
  getFontPreferences,
  HEADING_SIZE_OPTIONS,
  LETTER_SPACING_OPTIONS,
  LINE_SPACING_OPTIONS,
  resetFontToDefault,
  saveFontPreferences,
  TEXT_SIZE_OPTIONS,
  WEIGHT_OPTIONS
} from "../services/font.service.js";
import {
  clearAllStoredImages,
  getStoredImage,
  IMAGE_SLOTS,
  processAndSaveImage,
  removeStoredImage
} from "../services/image-storage.service.js";
import { applyInteractionPreferencesToDom } from "../services/personalization.service.js";
import { getUserProfile, saveUserProfile } from "../services/profile.service.js";
import { SOUND_PRESETS, soundService } from "../services/sound.service.js";
import {
  APPEARANCE_MODES,
  applyThemeToDom,
  auditThemeContrast,
  BACKGROUND_PRESETS,
  BUTTON_APPEARANCE_OPTIONS,
  BUTTON_SHAPE_OPTIONS,
  BUTTON_SIZE_OPTIONS,
  COLOR_THEMES,
  CUSTOM_COLOR_TOKEN_DEFS,
  DEFAULT_AVATAR_STYLE,
  DEFAULT_BUTTON_STYLE,
  deleteCustomThemePreset,
  getSavedCustomThemes,
  getThemePreferences,
  renameCustomThemePreset,
  resetThemeToDefault,
  resolveEffectivePaletteTokens,
  saveCustomThemePreset,
  saveThemePreferences,
  validateHexColor
} from "../services/theme.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { getInitials } from "../utils/helpers.js";

const SECTION_DEFS = [
  { id: "theme-presets", label: "1. Theme Presets" },
  { id: "custom-colors", label: "2. Custom Colors" },
  { id: "profile-appearance", label: "3. Profile Avatar" },
  { id: "typography", label: "4. Typography" },
  { id: "button-styles", label: "5. Button Styles" },
  { id: "backgrounds", label: "6. Backgrounds" },
  { id: "display-prefs", label: "7. Display & Sounds" }
];

function createSelectFromOptions(id, label, currentVal, optionsList, hint = "") {
  const field = createFormField({
    id,
    label,
    type: "select",
    value: currentVal,
    options: optionsList.map((o) => o.id),
    hint
  });
  Array.from(field.input.options).forEach((opt) => {
    const found = optionsList.find((o) => o.id === opt.value);
    if (found) opt.textContent = found.label;
  });
  return field;
}

/**
 * Render the 7-Section Appearance & Personalization Studio.
 * @param {Object} [callbacks]
 * @param {() => Promise<void>} [callbacks.onVisualUpdated]
 * @returns {HTMLElement}
 */
export function renderAppearancePage({ onVisualUpdated } = {}) {
  const root = createElement("div", { className: "form-stack" });

  let savedProfile = getUserProfile();
  let savedBg = getBackgroundSettings();
  let editingBgMode = "dark";
  let isDirty = false;
  const openSections = new Set(["theme-presets"]);

  const storedImages = {
    avatar: "",
    dashboardBg: "",
    profileBg: "",
    sectionBg: "",
    themeImg: "",
    themeImgDark: "",
    themeImgLight: ""
  };

  function buildDraftFromSaved() {
    savedProfile = getUserProfile();
    savedBg = getBackgroundSettings();
    const fontPrefs = getFontPreferences();
    return {
      appearanceMode: savedProfile.appearanceMode || "dark",
      colorTheme: savedProfile.colorTheme || "avero_lime",
      customAccent: savedProfile.customAccent || "",
      customThemeColors: { ...(savedProfile.customThemeColors || {}) },
      buttonStyle: { ...DEFAULT_BUTTON_STYLE, ...(savedProfile.buttonStyle || {}) },
      avatarStyle: { ...DEFAULT_AVATAR_STYLE, ...(savedProfile.avatarStyle || {}) },
      typographyPrefs: { ...DEFAULT_TYPOGRAPHY_PREFS, ...(fontPrefs.typographyPrefs || savedProfile.typographyPrefs || {}) },
      fontFamily: savedProfile.fontFamily || "system",
      textSize: savedProfile.textSize || "default",
      dashboardBgPreset: savedProfile.dashboardBgPreset || "none",
      backgroundEnabled: savedProfile.backgroundEnabled !== false,
      checkboxStyle: savedProfile.checkboxStyle || "neon_rounded",
      animationsEnabled: savedProfile.animationsEnabled !== false,
      soundPreset: savedProfile.soundPreset || "soft_chime",
      soundVolume: typeof savedProfile.soundVolume === "number" ? savedProfile.soundVolume : 70,
      soundMuted: Boolean(savedProfile.soundMuted)
    };
  }

  let draft = buildDraftFromSaved();
  let draftBg = structuredClone(savedBg);

  function applyDraftPreview() {
    applyThemeToDom(
      {
        appearanceMode: draft.appearanceMode,
        colorTheme: draft.colorTheme,
        customAccent: draft.customAccent,
        customThemeColors: draft.customThemeColors,
        buttonStyle: draft.buttonStyle,
        avatarStyle: draft.avatarStyle,
        checkboxStyle: draft.checkboxStyle,
        animationsEnabled: draft.animationsEnabled,
        dashboardBgPreset: draft.dashboardBgPreset,
        backgroundEnabled: draft.backgroundEnabled
      },
      storedImages.themeImg
    );
    applyFontToDom({
      fontFamily: draft.fontFamily,
      textSize: draft.textSize,
      typographyPrefs: draft.typographyPrefs
    });
    applyBackgroundToDom({
      routeId: "appearance",
      appearanceMode: draft.appearanceMode,
      settings: draftBg,
      dashboardBgUrl: storedImages.dashboardBg,
      profileBgUrl: storedImages.profileBg,
      sectionBgUrl: storedImages.sectionBg,
      customDarkUrl: storedImages.themeImgDark,
      customLightUrl: storedImages.themeImgLight,
      legacyThemeUrl: storedImages.themeImg
    });
    applyInteractionPreferencesToDom({
      checkboxStyle: draft.checkboxStyle,
      animationsEnabled: draft.animationsEnabled
    });
  }

  function revertToSaved() {
    draft = buildDraftFromSaved();
    draftBg = structuredClone(savedBg);
    isDirty = false;
    applyThemeToDom(getThemePreferences(), storedImages.themeImg);
    applyFontToDom(getFontPreferences());
    applyInteractionPreferencesToDom(savedProfile);
    applyBackgroundToDom({
      routeId: "appearance",
      appearanceMode: savedProfile.appearanceMode,
      settings: savedBg,
      dashboardBgUrl: storedImages.dashboardBg,
      profileBgUrl: storedImages.profileBg,
      sectionBgUrl: storedImages.sectionBg,
      customDarkUrl: storedImages.themeImgDark,
      customLightUrl: storedImages.themeImgLight,
      legacyThemeUrl: storedImages.themeImg
    });
  }

  function buildImageSlotCard({ slot, title, description, currentUrl, isAvatar = false }) {
    const previewBox = createElement("div", {
      className: isAvatar ? "avatar avatar--lg" : "image-preview-box"
    });

    function syncPreviewBox(url) {
      clearElement(previewBox);
      if (url) {
        previewBox.append(createElement("img", { attrs: { src: url, alt: `${title} preview` } }));
      } else if (isAvatar) {
        previewBox.textContent = getInitials(savedProfile.name);
      } else {
        previewBox.textContent = "None selected";
      }
    }
    syncPreviewBox(currentUrl);

    const fileInput = createElement("input", {
      className: "file-input",
      attrs: {
        type: "file",
        accept: "image/jpeg,image/png,image/webp",
        "aria-label": `Upload ${title}`
      }
    });
    const errorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });
    const removeBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Remove",
      attrs: { type: "button" }
    });
    removeBtn.disabled = !currentUrl;

    fileInput.addEventListener("change", async () => {
      errorEl.textContent = "";
      const file = fileInput.files?.[0];
      if (!file) return;
      const res = await processAndSaveImage(slot, file);
      fileInput.value = "";
      if (!res.ok) {
        errorEl.textContent = res.error;
        return;
      }
      if (slot === IMAGE_SLOTS.PROFILE_AVATAR) storedImages.avatar = res.dataUrl;
      if (slot === IMAGE_SLOTS.DASHBOARD_BACKGROUND) storedImages.dashboardBg = res.dataUrl;
      if (slot === IMAGE_SLOTS.PROFILE_BACKGROUND) storedImages.profileBg = res.dataUrl;
      if (slot === IMAGE_SLOTS.SECTION_BACKGROUND) storedImages.sectionBg = res.dataUrl;
      if (slot === IMAGE_SLOTS.THEME_IMAGE) storedImages.themeImg = res.dataUrl;
      if (slot === IMAGE_SLOTS.THEME_IMAGE_DARK) {
        storedImages.themeImgDark = res.dataUrl;
        draftBg.dark.source = "custom";
      }
      if (slot === IMAGE_SLOTS.THEME_IMAGE_LIGHT) {
        storedImages.themeImgLight = res.dataUrl;
        draftBg.light.source = "custom";
      }
      applyDraftPreview();
      syncPreviewBox(res.dataUrl);
      removeBtn.disabled = false;
      if (typeof onVisualUpdated === "function") await onVisualUpdated();
      render();
      showToast(`${title} saved privately on this device.`);
    });

    removeBtn.addEventListener("click", async () => {
      await removeStoredImage(slot);
      if (slot === IMAGE_SLOTS.PROFILE_AVATAR) storedImages.avatar = "";
      if (slot === IMAGE_SLOTS.DASHBOARD_BACKGROUND) storedImages.dashboardBg = "";
      if (slot === IMAGE_SLOTS.PROFILE_BACKGROUND) storedImages.profileBg = "";
      if (slot === IMAGE_SLOTS.SECTION_BACKGROUND) storedImages.sectionBg = "";
      if (slot === IMAGE_SLOTS.THEME_IMAGE) storedImages.themeImg = "";
      if (slot === IMAGE_SLOTS.THEME_IMAGE_DARK) {
        storedImages.themeImgDark = "";
        if (draftBg.dark.source === "custom") draftBg.dark.source = "none";
      }
      if (slot === IMAGE_SLOTS.THEME_IMAGE_LIGHT) {
        storedImages.themeImgLight = "";
        if (draftBg.light.source === "custom") draftBg.light.source = "none";
      }
      applyDraftPreview();
      syncPreviewBox("");
      removeBtn.disabled = true;
      if (typeof onVisualUpdated === "function") await onVisualUpdated();
      render();
      showToast(`${title} removed.`);
    });

    return createElement("article", {
      className: "card",
      children: [
        createElement("h3", { className: "card-title", text: title }),
        createElement("p", { className: "metric-sub", text: description }),
        previewBox,
        fileInput,
        errorEl,
        createElement("div", { className: "btn-group", children: [removeBtn] })
      ]
    });
  }

  function createAccordionPanel(id, title, subtitle, buildBodyContent) {
    const isOpen = openSections.has(id);
    const headerBtn = createElement("button", {
      className: "appearance-panel__header",
      attrs: {
        type: "button",
        id: `appearance-header-${id}`,
        "aria-expanded": String(isOpen),
        "aria-controls": `appearance-body-${id}`
      },
      children: [
        createElement("div", {
          children: [
            createElement("div", { text: title }),
            createElement("div", { className: "card-meta", text: subtitle })
          ]
        }),
        createElement("span", { className: "badge", text: isOpen ? "Hide" : "Customize" })
      ],
      bind: {
        click: () => {
          if (openSections.has(id)) openSections.delete(id);
          else openSections.add(id);
          render();
        }
      }
    });

    const children = [headerBtn];
    if (isOpen) {
      children.push(
        createElement("div", {
          className: "appearance-panel__body",
          attrs: { id: `appearance-body-${id}` },
          children: buildBodyContent()
        })
      );
    }

    return createElement("section", {
      className: "appearance-panel",
      attrs: { id: `sec-${id}` },
      children
    });
  }

  function renderSection1ThemePresets() {
    const grid = createElement("div", {
      className: "theme-preset-grid",
      children: COLOR_THEMES.map((theme) => {
        const isActive = draft.colorTheme === theme.id;
        return createElement("button", {
          className: isActive ? "theme-preset-card is-active" : "theme-preset-card",
          attrs: {
            type: "button",
            "data-theme-id": theme.id,
            "aria-pressed": String(isActive)
          },
          children: [
            createElement("div", {
              className: "cluster-between",
              children: [
                createElement("strong", { text: theme.label }),
                ...(isActive ? [createElement("span", { className: "badge badge--accent", text: "Active" })] : [])
              ]
            }),
            createElement("div", {
              className: "theme-swatch-row",
              children: [
                theme.preview?.[0] || theme.dark.accent,
                theme.preview?.[1] || theme.dark.bgPrimary,
                theme.dark.bgCard
              ].map((hex) => {
                const dot = createElement("span", { className: "theme-swatch-dot" });
                dot.style.backgroundColor = hex;
                return dot;
              })
            })
          ],
          bind: {
            click: () => {
              draft.colorTheme = theme.id;
              if (theme.id === "pure_light") draft.appearanceMode = "light";
              else if (theme.id === "avero_lime" || theme.id === "midnight_emerald") {
                draft.appearanceMode = draft.appearanceMode === "light" ? "light" : "dark";
              }
              isDirty = true;
              applyDraftPreview();
              render();
            }
          }
        });
      })
    });

    const themeNameInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "text",
        id: "custom-theme-name-input",
        placeholder: "Theme name (e.g. Emerald Focus)",
        maxlength: "40"
      }
    });

    const savePresetBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Save Current Custom Theme",
      attrs: { type: "button", id: "save-custom-theme-btn" },
      bind: {
        click: () => {
          const resolvedTokens = resolveEffectivePaletteTokens(draft);
          const colorsToSave = {};
          for (const def of CUSTOM_COLOR_TOKEN_DEFS) {
            colorsToSave[def.key] = draft.customThemeColors[def.key] || resolvedTokens[def.key];
          }
          const saved = saveCustomThemePreset({
            name: themeNameInput.value || "My Custom Theme",
            colors: colorsToSave
          });
          themeNameInput.value = "";
          showToast(`Saved custom theme "${saved.name}".`);
          render();
        }
      }
    });

    const savedThemes = getSavedCustomThemes();
    const savedList = createElement("div", {
      className: "chip-group",
      children: savedThemes.map((item) => {
        const applyChipBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: item.name,
          attrs: { type: "button" },
          bind: {
            click: () => {
              draft.colorTheme = "custom";
              draft.customThemeColors = { ...(item.colors || {}) };
              isDirty = true;
              applyDraftPreview();
              render();
              showToast(`Loaded "${item.name}". Click Apply & Save to commit.`);
            }
          }
        });

        const renameBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Rename",
          attrs: { type: "button", "aria-label": `Rename ${item.name}` },
          bind: {
            click: () => {
              const renameInput = createElement("input", {
                className: "form-control",
                attrs: { type: "text", value: item.name, maxlength: "40" }
              });
              const saveNameBtn = createElement("button", {
                className: "btn btn--primary btn--sm",
                text: "Save Name",
                attrs: { type: "button" }
              });
              const cancelBtn = createElement("button", {
                className: "btn btn--ghost btn--sm",
                text: "Cancel",
                attrs: { type: "button" }
              });
              const modal = openModal({
                title: "Rename Saved Theme",
                body: [renameInput],
                footerActions: [cancelBtn, saveNameBtn]
              });
              cancelBtn.addEventListener("click", () => modal.close());
              saveNameBtn.addEventListener("click", () => {
                renameCustomThemePreset(item.id, renameInput.value);
                modal.close();
                render();
                showToast("Theme renamed.");
              });
            }
          }
        });

        const delBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Delete",
          attrs: { type: "button", "aria-label": `Delete ${item.name}` },
          bind: {
            click: () => {
              deleteCustomThemePreset(item.id);
              render();
              showToast(`Deleted custom theme "${item.name}".`);
            }
          }
        });

        return createElement("div", {
          className: "saved-theme-chip",
          children: [applyChipBtn, renameBtn, delBtn]
        });
      })
    });

    return [
      grid,
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("strong", { text: "Saved Custom Themes" }),
          createElement("div", { className: "cluster", children: [themeNameInput, savePresetBtn] }),
          ...(savedThemes.length > 0
            ? [savedList]
            : [createElement("p", { className: "card-meta", text: "No custom themes saved yet." })])
        ]
      })
    ];
  }

  function renderSection2CustomColors() {
    const resolved = resolveEffectivePaletteTokens(draft);
    const audit = auditThemeContrast(draft);

    const auditBox = createElement("div", {
      className: audit.ok
        ? "contrast-audit-box contrast-audit-box--pass"
        : "contrast-audit-box contrast-audit-box--warn",
      attrs: { id: "theme-contrast-audit" },
      children: [
        createElement("strong", {
          text: audit.ok
            ? "Contrast Check Passed (WCAG Readable)"
            : "Readability Warning: Low Contrast Detected"
        }),
        ...(audit.ok
          ? [
            createElement("p", {
              className: "card-meta",
              text: `Card text ${audit.ratios.cardRatio}:1 · Button ${audit.ratios.btnRatio}:1 · Page text ${audit.ratios.pageRatio}:1`
            })
          ]
          : audit.warnings.map((w) => createElement("p", { className: "card-meta", text: `• ${w}` })))
      ]
    });

    const colorGrid = createElement("div", {
      className: "custom-color-grid",
      children: CUSTOM_COLOR_TOKEN_DEFS.map((def) => {
        const curHex = draft.customThemeColors[def.key] || resolved[def.key] || "#ffffff";
        const picker = createElement("input", {
          className: "custom-color-picker",
          attrs: {
            type: "color",
            value: /^#[0-9a-fA-F]{6}$/.test(curHex) ? curHex : "#b7f23b",
            "aria-label": `${def.label} picker`
          }
        });
        const hexInput = createElement("input", {
          className: "form-control",
          attrs: {
            type: "text",
            id: `custom-color-${def.key}`,
            value: curHex,
            maxlength: "7",
            "aria-label": `${def.label} hex code`
          }
        });

        const applyTokenHex = (nextRaw) => {
          const check = validateHexColor(nextRaw);
          if (!check.valid || !check.value) return;
          draft.colorTheme = "custom";
          draft.customThemeColors[def.key] = check.value;
          if (def.key === "accent") draft.customAccent = check.value;
          isDirty = true;
          picker.value = check.value;
          hexInput.value = check.value;
          applyDraftPreview();
          render();
        };

        picker.addEventListener("input", () => applyTokenHex(picker.value));
        hexInput.addEventListener("change", () => applyTokenHex(hexInput.value));

        return createElement("div", {
          className: "custom-color-item",
          children: [
            createElement("label", {
              className: "form-label",
              attrs: { for: `custom-color-${def.key}` },
              text: `${def.label} (${def.group})`
            }),
            createElement("div", {
              className: "custom-color-item__inputs",
              children: [picker, hexInput]
            })
          ]
        });
      })
    });

    const resetColorsBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Clear Custom Color Overrides",
      attrs: { type: "button" },
      bind: {
        click: () => {
          draft.customThemeColors = {};
          draft.customAccent = "";
          if (draft.colorTheme === "custom") draft.colorTheme = "avero_lime";
          isDirty = true;
          applyDraftPreview();
          render();
        }
      }
    });

    return [auditBox, colorGrid, resetColorsBtn];
  }

  function renderSection3ProfileAppearance() {
    const a = draft.avatarStyle;
    const previewAvatar = createElement("div", {
      className: "avatar avatar--lg",
      attrs: { "aria-hidden": "true" }
    });
    if (storedImages.avatar) {
      previewAvatar.append(createElement("img", { attrs: { src: storedImages.avatar, alt: "" } }));
    } else {
      previewAvatar.textContent = getInitials(savedProfile.name);
    }

    const previewStage = createElement("div", {
      className: "avatar-preview-stage profile-card--themed",
      children: [
        previewAvatar,
        createElement("div", {
          children: [
            createElement("strong", { text: savedProfile.name || "AVERO Athlete" }),
            createElement("p", {
              className: "card-meta",
              text: `Frame: ${a.shape} · Border: ${a.borderWidth} · Card: ${a.cardStyle}`
            })
          ]
        })
      ]
    });

    const shapeField = createSelectFromOptions("avatar-shape-select", "Avatar Frame Shape", a.shape, [
      { id: "circle", label: "Circle" },
      { id: "rounded_square", label: "Rounded Square" }
    ]);
    shapeField.input.addEventListener("change", () => {
      draft.avatarStyle.shape = shapeField.input.value;
      isDirty = true;
      applyDraftPreview();
      render();
    });

    const widthField = createSelectFromOptions("avatar-border-width", "Border Width", a.borderWidth, [
      { id: "none", label: "None (0px)" },
      { id: "thin", label: "Thin (1px)" },
      { id: "medium", label: "Medium (2px)" },
      { id: "thick", label: "Thick (4px)" }
    ]);
    widthField.input.addEventListener("change", () => {
      draft.avatarStyle.borderWidth = widthField.input.value;
      isDirty = true;
      applyDraftPreview();
      render();
    });

    const cardStyleField = createSelectFromOptions("avatar-card-style", "Profile Card Style", a.cardStyle, [
      { id: "default", label: "Clean Card Surface" },
      { id: "accent_border", label: "Accent Border Highlight" },
      { id: "soft_gradient", label: "Soft Accent Gradient" }
    ]);
    cardStyleField.input.addEventListener("change", () => {
      draft.avatarStyle.cardStyle = cardStyleField.input.value;
      isDirty = true;
      applyDraftPreview();
      render();
    });

    const borderColorInput = createElement("input", {
      className: "custom-color-picker",
      attrs: {
        type: "color",
        id: "avatar-border-color",
        value: /^#[0-9a-fA-F]{6}$/.test(a.borderColor) ? a.borderColor : "#b7f23b",
        "aria-label": "Avatar border color"
      }
    });
    borderColorInput.addEventListener("input", () => {
      draft.avatarStyle.borderColor = borderColorInput.value;
      isDirty = true;
      applyDraftPreview();
    });

    const bgColorInput = createElement("input", {
      className: "custom-color-picker",
      attrs: {
        type: "color",
        id: "avatar-bg-color",
        value: /^#[0-9a-fA-F]{6}$/.test(a.bgColor) ? a.bgColor : "#2b2f2b",
        "aria-label": "Avatar background color"
      }
    });
    bgColorInput.addEventListener("input", () => {
      draft.avatarStyle.bgColor = bgColorInput.value;
      isDirty = true;
      applyDraftPreview();
    });

    const glowCb = createCustomCheckbox({
      id: "avatar-glow-toggle",
      label: "Enable subtle accent glow on avatar frame",
      checked: a.glow !== false,
      variant: draft.checkboxStyle,
      onChange: (checked) => {
        draft.avatarStyle.glow = checked;
        isDirty = true;
        applyDraftPreview();
      }
    });

    return [
      previewStage,
      buildImageSlotCard({
        slot: IMAGE_SLOTS.PROFILE_AVATAR,
        title: "Profile Avatar Photo",
        description: "Shown cleanly in header, profile, and More drawer without changing photo colors.",
        currentUrl: storedImages.avatar,
        isAvatar: true
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [shapeField.group, widthField.group, cardStyleField.group]
      }),
      createElement("div", {
        className: "cluster",
        children: [
          createElement("label", { className: "form-label", attrs: { for: "avatar-border-color" }, text: "Frame Border Color" }),
          borderColorInput,
          createElement("label", { className: "form-label", attrs: { for: "avatar-bg-color" }, text: "Initials Background Color" }),
          bgColorInput,
          createElement("button", {
            className: "btn btn--ghost btn--sm",
            text: "Use Theme Colors",
            attrs: { type: "button" },
            bind: {
              click: () => {
                draft.avatarStyle.borderColor = "";
                draft.avatarStyle.bgColor = "";
                isDirty = true;
                applyDraftPreview();
                render();
              }
            }
          })
        ]
      }),
      glowCb.element
    ];
  }

  function renderSection4Typography() {
    const t = draft.typographyPrefs;
    const fontSelect = createSelectFromOptions(
      "appearance-font-family",
      "Font Family",
      draft.fontFamily,
      FONT_OPTIONS,
      "Uses local/system safe font stacks."
    );
    fontSelect.input.addEventListener("change", () => {
      draft.fontFamily = fontSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const textSizeSelect = createSelectFromOptions("appearance-text-size", "Body Text Size", draft.textSize, TEXT_SIZE_OPTIONS);
    textSizeSelect.input.addEventListener("change", () => {
      draft.textSize = textSizeSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const headingSizeSelect = createSelectFromOptions("appearance-heading-size", "Heading Size", t.headingSize, HEADING_SIZE_OPTIONS);
    headingSizeSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.headingSize = headingSizeSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const headingWeightSelect = createSelectFromOptions("appearance-heading-weight", "Heading Weight", t.headingWeight, WEIGHT_OPTIONS);
    headingWeightSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.headingWeight = headingWeightSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const bodyWeightSelect = createSelectFromOptions("appearance-body-weight", "Body Weight", t.bodyWeight, WEIGHT_OPTIONS);
    bodyWeightSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.bodyWeight = bodyWeightSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const btnWeightSelect = createSelectFromOptions("appearance-btn-weight", "Button Label Weight", t.buttonWeight, WEIGHT_OPTIONS);
    btnWeightSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.buttonWeight = btnWeightSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const lineSelect = createSelectFromOptions("appearance-line-spacing", "Line Spacing", t.lineSpacing, LINE_SPACING_OPTIONS);
    lineSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.lineSpacing = lineSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const letterSelect = createSelectFromOptions("appearance-letter-spacing", "Letter Spacing", t.letterSpacing, LETTER_SPACING_OPTIONS);
    letterSelect.input.addEventListener("change", () => {
      draft.typographyPrefs.letterSpacing = letterSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const liveSpecimen = createElement("div", {
      className: "typography-preview-box",
      children: [
        createElement("h3", { text: "Live Heading Specimen — Monday's Workout" }),
        createElement("p", {
          text: "Balanced typography keeps exercise cues, sets/reps, and nutrition breakdowns effortless to read on desktop and mobile."
        }),
        createElement("span", { className: "card-meta", text: "Micro label · 3 sets × 10 reps · Controlled tempo" })
      ]
    });

    return [
      liveSpecimen,
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          fontSelect.group,
          textSizeSelect.group,
          headingSizeSelect.group,
          headingWeightSelect.group,
          bodyWeightSelect.group,
          btnWeightSelect.group,
          lineSelect.group,
          letterSelect.group
        ]
      })
    ];
  }

  function renderSection5Buttons() {
    const b = draft.buttonStyle;
    const shapeSelect = createSelectFromOptions("btn-shape-select", "Button Shape", b.shape, BUTTON_SHAPE_OPTIONS);
    shapeSelect.input.addEventListener("change", () => {
      draft.buttonStyle.shape = shapeSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const sizeSelect = createSelectFromOptions("btn-size-select", "Button Size", b.size, BUTTON_SIZE_OPTIONS);
    sizeSelect.input.addEventListener("change", () => {
      draft.buttonStyle.size = sizeSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const appSelect = createSelectFromOptions("btn-appearance-select", "Button Style", b.appearance, BUTTON_APPEARANCE_OPTIONS);
    appSelect.input.addEventListener("change", () => {
      draft.buttonStyle.appearance = appSelect.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const tray = createElement("div", {
      className: "button-preview-tray",
      children: [
        createElement("button", { className: "btn btn--primary", text: "Primary Action", attrs: { type: "button" } }),
        createElement("button", { className: "btn btn--secondary", text: "Secondary", attrs: { type: "button" } }),
        createElement("button", { className: "btn btn--ghost", text: "Ghost Link", attrs: { type: "button" } }),
        createElement("button", { className: "btn btn--danger", text: "Danger", attrs: { type: "button" } })
      ]
    });

    return [
      tray,
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [shapeSelect.group, sizeSelect.group, appSelect.group]
      })
    ];
  }

  function renderSection6Backgrounds() {
    const activeCfg = draftBg[editingBgMode];
    const modeTabs = createElement("div", {
      className: "tab-group",
      children: [
        { id: "dark", label: "Dark Mode Background" },
        { id: "light", label: "Light Mode Background" }
      ].map((m) =>
        createElement("button", {
          className: "tab-btn",
          text: m.label,
          attrs: { type: "button", "aria-pressed": String(editingBgMode === m.id) },
          bind: {
            click: () => {
              editingBgMode = m.id;
              render();
            }
          }
        })
      )
    });

    const galleryGrid = createElement("div", {
      className: "bg-gallery-grid",
      children: BACKGROUND_GALLERY_ITEMS.map((item) => {
        const isSelected =
          (activeCfg.source === "none" && item.id === "none") ||
          (activeCfg.source === "gallery" && activeCfg.galleryId === item.id);
        const thumb = createElement("div", { className: "bg-gallery-card__thumb" });
        if (item.thumbUrl) thumb.append(createElement("img", { attrs: { src: item.thumbUrl, alt: item.label } }));
        else if (item.type === "gradient") {
          thumb.style.backgroundImage = item.value;
          thumb.textContent = "Gradient";
        } else {
          thumb.textContent = "Solid";
        }
        return createElement("button", {
          className: "bg-gallery-card",
          attrs: { type: "button", "aria-pressed": String(isSelected) },
          children: [thumb, createElement("span", { className: "bg-gallery-card__title", text: item.label })],
          bind: {
            click: () => {
              activeCfg.source = item.id === "none" ? "none" : "gallery";
              activeCfg.galleryId = item.id;
              isDirty = true;
              applyDraftPreview();
              render();
            }
          }
        });
      })
    });

    const makeRange = (id, labelPrefix, unit, min, max, val, onInputVal) => {
      const lbl = createElement("label", { className: "form-label", attrs: { for: id }, text: `${labelPrefix} (${val}${unit})` });
      const inp = createElement("input", {
        className: "range-control",
        attrs: { type: "range", id, min: String(min), max: String(max), value: String(val) }
      });
      inp.addEventListener("input", () => {
        const n = Number(inp.value);
        lbl.textContent = `${labelPrefix} (${n}${unit})`;
        onInputVal(n);
        isDirty = true;
        applyDraftPreview();
      });
      return createElement("div", { className: "form-group", children: [lbl, inp] });
    };

    const fitField = createFormField({
      id: "bg-fit-select",
      label: "Image Fit",
      type: "select",
      value: activeCfg.fit,
      options: ["cover", "contain"]
    });
    fitField.input.addEventListener("change", () => {
      activeCfg.fit = fitField.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const posField = createFormField({
      id: "bg-pos-select",
      label: "Image Position",
      type: "select",
      value: activeCfg.position,
      options: ["center", "top", "bottom"]
    });
    posField.input.addEventListener("change", () => {
      activeCfg.position = posField.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    const scopeTabs = createElement("div", {
      className: "tab-group",
      children: [
        { id: "all", label: "Entire App" },
        { id: "dashboard", label: "Dashboard Only" },
        { id: "profile", label: "Profile Only" },
        { id: "selected", label: "Selected Pages" }
      ].map((opt) =>
        createElement("button", {
          className: "tab-btn",
          text: opt.label,
          attrs: { type: "button", "aria-pressed": String(draftBg.scope === opt.id) },
          bind: {
            click: () => {
              draftBg.scope = opt.id;
              isDirty = true;
              applyDraftPreview();
              render();
            }
          }
        })
      )
    });

    const selectedPagesWrap = createElement("div", { className: "chip-group" });
    if (draftBg.scope === "selected") {
      for (const pageOpt of BACKGROUND_PAGE_OPTIONS) {
        const cb = createCustomCheckbox({
          id: `bg-page-${pageOpt.id}`,
          label: pageOpt.label,
          checked: draftBg.selectedPages.includes(pageOpt.id),
          variant: draft.checkboxStyle,
          onChange: (checked) => {
            const set = new Set(draftBg.selectedPages);
            if (checked) set.add(pageOpt.id);
            else set.delete(pageOpt.id);
            draftBg.selectedPages = [...set];
            isDirty = true;
            applyDraftPreview();
          }
        });
        selectedPagesWrap.append(cb.element);
      }
    }

    const bgPresetField = createSelectFromOptions("appearance-bg-preset", "Legacy Backdrop Gradient", draft.dashboardBgPreset, BACKGROUND_PRESETS);
    bgPresetField.input.addEventListener("change", () => {
      draft.dashboardBgPreset = bgPresetField.input.value;
      isDirty = true;
      applyDraftPreview();
    });

    return [
      modeTabs,
      galleryGrid,
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          buildImageSlotCard({
            slot: editingBgMode === "dark" ? IMAGE_SLOTS.THEME_IMAGE_DARK : IMAGE_SLOTS.THEME_IMAGE_LIGHT,
            title: editingBgMode === "dark" ? "Custom Dark Mode Background" : "Custom Light Mode Background",
            description: "Private device wallpaper upload for active theme mode.",
            currentUrl: editingBgMode === "dark" ? storedImages.themeImgDark : storedImages.themeImgLight
          }),
          buildImageSlotCard({
            slot: IMAGE_SLOTS.DASHBOARD_BACKGROUND,
            title: "Dashboard Dedicated Image",
            description: "Applies cleanly behind Dashboard (#home).",
            currentUrl: storedImages.dashboardBg
          }),
          buildImageSlotCard({
            slot: IMAGE_SLOTS.PROFILE_BACKGROUND,
            title: "Profile Page Background",
            description: "Optional backdrop shown behind Profile (#profile).",
            currentUrl: storedImages.profileBg
          }),
          buildImageSlotCard({
            slot: IMAGE_SLOTS.SECTION_BACKGROUND,
            title: "Selected Section Background",
            description: "Applies when Selected Pages scope is active.",
            currentUrl: storedImages.sectionBg
          })
        ]
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          fitField.group,
          posField.group,
          makeRange("bg-blur-range", "Blur", "px", 0, 20, activeCfg.blurPx, (n) => {
            activeCfg.blurPx = n;
          }),
          makeRange("bg-overlay-range", "Overlay Dimming", "%", 0, 92, activeCfg.overlayDarkness, (n) => {
            activeCfg.overlayDarkness = n;
          }),
          makeRange("bg-opacity-range", "Background Opacity", "%", 15, 100, activeCfg.opacity, (n) => {
            activeCfg.opacity = n;
          })
        ]
      }),
      createElement("strong", { text: "Where Background Applies" }),
      scopeTabs,
      ...(draftBg.scope === "selected" ? [selectedPagesWrap] : []),
      bgPresetField.group
    ];
  }

  function renderSection7DisplayPrefs() {
    const modeTabs = createElement("div", {
      className: "tab-group",
      children: APPEARANCE_MODES.map((m) =>
        createElement("button", {
          className: "tab-btn",
          text: m.label,
          attrs: { type: "button", "aria-pressed": String(draft.appearanceMode === m.id) },
          bind: {
            click: () => {
              draft.appearanceMode = m.id;
              isDirty = true;
              applyDraftPreview();
              render();
            }
          }
        })
      )
    });

    const checkboxTabs = createElement("div", {
      className: "tab-group",
      children: [
        { id: "neon_rounded", label: "Neon Rounded" },
        { id: "minimal_square", label: "Minimal Square" },
        { id: "emerald_pill", label: "Soft Pill" }
      ].map((opt) =>
        createElement("button", {
          className: "tab-btn",
          text: opt.label,
          attrs: { type: "button", "aria-pressed": String(draft.checkboxStyle === opt.id) },
          bind: {
            click: () => {
              draft.checkboxStyle = opt.id;
              isDirty = true;
              applyDraftPreview();
              render();
            }
          }
        })
      )
    });

    const animCb = createCustomCheckbox({
      id: "appearance-animations-toggle",
      label: "Enable smooth UI & celebration animations",
      checked: draft.animationsEnabled,
      variant: draft.checkboxStyle,
      onChange: (checked) => {
        draft.animationsEnabled = checked;
        isDirty = true;
        applyDraftPreview();
      }
    });

    const soundPresetField = createSelectFromOptions("appearance-sound-preset", "Completion Sound Style", draft.soundPreset, SOUND_PRESETS);
    soundPresetField.input.addEventListener("change", () => {
      draft.soundPreset = soundPresetField.input.value;
      isDirty = true;
    });

    const muteCb = createCustomCheckbox({
      id: "appearance-sound-muted",
      label: "Mute all completion sounds",
      checked: draft.soundMuted,
      variant: draft.checkboxStyle,
      onChange: (checked) => {
        draft.soundMuted = checked;
        isDirty = true;
      }
    });

    const volLbl = createElement("label", { className: "form-label", attrs: { for: "appearance-sound-volume" }, text: `Sound Volume (${draft.soundVolume}%)` });
    const volSlider = createElement("input", {
      className: "range-control",
      attrs: { type: "range", id: "appearance-sound-volume", min: "0", max: "100", value: String(draft.soundVolume) }
    });
    volSlider.addEventListener("input", () => {
      draft.soundVolume = Number(volSlider.value);
      volLbl.textContent = `Sound Volume (${draft.soundVolume}%)`;
      isDirty = true;
    });

    const soundPreviewBtns = [
      { type: "exercise", label: "Preview Exercise" },
      { type: "workout", label: "Preview Workout" },
      { type: "walking", label: "Preview Walking" }
    ].map((item) =>
      createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: item.label,
        attrs: { type: "button" },
        bind: {
          click: () => {
            if (draft.soundMuted) {
              showToast("Sounds are muted. Unmute to preview.");
              return;
            }
            soundService.previewSound(item.type, {
              presetId: draft.soundPreset,
              volume: draft.soundVolume,
              muted: false
            });
          }
        }
      })
    );

    return [
      createElement("div", { className: "form-group", children: [createElement("label", { className: "form-label", text: "Display Mode (Light / Dark / System)" }), modeTabs] }),
      createElement("div", { className: "form-group", children: [createElement("label", { className: "form-label", text: "Interactive Checkbox Style" }), checkboxTabs] }),
      animCb.element,
      soundPresetField.group,
      createElement("div", { className: "form-group", children: [volLbl, volSlider] }),
      muteCb.element,
      createElement("div", { className: "btn-group", children: soundPreviewBtns })
    ];
  }

  async function commitSaveAll() {
    saveThemePreferences(
      {
        appearanceMode: draft.appearanceMode,
        colorTheme: draft.colorTheme,
        customAccent: draft.customAccent,
        customThemeColors: draft.customThemeColors,
        buttonStyle: draft.buttonStyle,
        avatarStyle: draft.avatarStyle,
        checkboxStyle: draft.checkboxStyle,
        animationsEnabled: draft.animationsEnabled,
        dashboardBgPreset: draft.dashboardBgPreset,
        backgroundEnabled: draft.backgroundEnabled
      },
      storedImages.themeImg
    );
    saveFontPreferences({
      fontFamily: draft.fontFamily,
      textSize: draft.textSize,
      typographyPrefs: draft.typographyPrefs
    });
    savedBg = saveBackgroundSettings(draftBg);
    saveUserProfile({
      soundPreset: draft.soundPreset,
      soundVolume: draft.soundVolume,
      soundMuted: draft.soundMuted,
      backgroundSettings: savedBg
    });
    savedProfile = getUserProfile();
    isDirty = false;
    if (typeof onVisualUpdated === "function") await onVisualUpdated();
    render();
    showToast("All theme, typography, avatar & display customizations saved!");
  }

  async function resetAllDefaults() {
    resetThemeToDefault();
    resetFontToDefault();
    savedBg = resetBackgroundSettings();
    await clearAllStoredImages();
    Object.keys(storedImages).forEach((k) => {
      storedImages[k] = "";
    });
    saveUserProfile({
      soundPreset: "soft_chime",
      soundVolume: 70,
      soundMuted: false,
      checkboxStyle: "neon_rounded",
      animationsEnabled: true,
      backgroundSettings: savedBg
    });
    draft = buildDraftFromSaved();
    draftBg = structuredClone(savedBg);
    isDirty = false;
    applyDraftPreview();
    if (typeof onVisualUpdated === "function") await onVisualUpdated();
    render();
    showToast("Appearance reset to AVERO Studio defaults.");
  }

  function render() {
    clearElement(root);

    const header = createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "7-Section Studio" }),
        createElement("h1", { text: "Appearance & Theme Studio" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Customize presets, 20 individual HEX colors with WCAG contrast check, avatar frame, typography, buttons, backgrounds & sounds."
        })
      ]
    });

    const navStrip = createElement("nav", {
      className: "appearance-section-nav",
      attrs: { "aria-label": "Appearance sections" },
      children: SECTION_DEFS.map((sec) =>
        createElement("button", {
          className: openSections.has(sec.id) ? "btn btn--primary btn--sm" : "btn btn--secondary btn--sm",
          text: sec.label,
          attrs: { type: "button" },
          bind: {
            click: () => {
              openSections.add(sec.id);
              render();
              document.getElementById(`sec-${sec.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        })
      )
    });

    const stickyBar = createElement("div", {
      className: "appearance-sticky-bar",
      children: [
        createElement("span", {
          className: "card-meta",
          text: isDirty ? "Unsaved live preview active" : "Synced with your profile"
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            createElement("button", {
              className: "btn btn--ghost btn--sm",
              text: "Preview Live",
              attrs: { type: "button", id: "appearance-preview-btn" },
              bind: {
                click: () => {
                  applyDraftPreview();
                  showToast("Previewing changes live.");
                }
              }
            }),
            createElement("button", {
              className: "btn btn--secondary btn--sm",
              text: "Cancel",
              attrs: { type: "button", id: "appearance-cancel-btn" },
              bind: {
                click: () => {
                  revertToSaved();
                  render();
                  showToast("Reverted unsaved appearance changes.");
                }
              }
            }),
            createElement("button", {
              className: "btn btn--ghost btn--sm",
              text: "Reset Defaults",
              attrs: { type: "button", id: "appearance-reset-btn" },
              bind: { click: resetAllDefaults }
            }),
            createElement("button", {
              className: "btn btn--primary btn--sm",
              text: "Apply & Save",
              attrs: { type: "button", id: "appearance-apply-btn" },
              bind: { click: commitSaveAll }
            })
          ]
        })
      ]
    });

    root.append(
      header,
      navStrip,
      createSectionHeading("Personalization Panels"),
      createAccordionPanel("theme-presets", "1. Theme Presets & Saved Themes", "10 full color palettes + save, rename, delete named themes", renderSection1ThemePresets),
      createAccordionPanel("custom-colors", "2. Custom Colors & Contrast Checker", "20 customizable HEX color tokens + WCAG readability checker", renderSection2CustomColors),
      createAccordionPanel("profile-appearance", "3. Profile Appearance & Avatar Frame", "Profile photo + shape, border, glow & card surface without altering photo colors", renderSection3ProfileAppearance),
      createAccordionPanel("typography", "4. Typography", "9 font families + text size, heading size, weights, line & letter spacing", renderSection4Typography),
      createAccordionPanel("button-styles", "5. Button Styles", "Shape, size, solid/outline/soft styles + live button hierarchy", renderSection5Buttons),
      createAccordionPanel("backgrounds", "6. Website & Section Backgrounds", "Separate Light/Dark uploads, gallery, scope & blur/overlay sliders", renderSection6Backgrounds),
      createAccordionPanel("display-prefs", "7. Display Preferences & Completion Sounds", "Light/Dark/System mode, checkboxes, animations & local audio", renderSection7DisplayPrefs),
      stickyBar
    );
  }

  Promise.all([
    getStoredImage(IMAGE_SLOTS.PROFILE_AVATAR),
    getStoredImage(IMAGE_SLOTS.DASHBOARD_BACKGROUND),
    getStoredImage(IMAGE_SLOTS.PROFILE_BACKGROUND),
    getStoredImage(IMAGE_SLOTS.SECTION_BACKGROUND),
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE),
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE_DARK),
    getStoredImage(IMAGE_SLOTS.THEME_IMAGE_LIGHT)
  ]).then(([avatar, dashboardBg, profileBg, sectionBg, themeImg, themeImgDark, themeImgLight]) => {
    storedImages.avatar = avatar || "";
    storedImages.dashboardBg = dashboardBg || "";
    storedImages.profileBg = profileBg || "";
    storedImages.sectionBg = sectionBg || "";
    storedImages.themeImg = themeImg || "";
    storedImages.themeImgDark = themeImgDark || "";
    storedImages.themeImgLight = themeImgLight || "";
    render();
  });

  render();

  root._dispose = () => {
    if (isDirty) {
      revertToSaved();
    }
  };

  return root;
}
