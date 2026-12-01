/**
 * AVERO — Completion Experience Personalization Page (#completion-settings)
 * By RaynTech
 */

import { createSectionHeading } from "../components/card.js";
import { showCompletionPopup } from "../components/completion-popup.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { createFormField } from "../components/forms.js";
import { showToast } from "../components/toast.js";
import {
  COMPLETION_EVENTS,
  completionService,
  ENCOURAGEMENT_MESSAGES,
  POPUP_STYLES
} from "../services/completion.service.js";
import {
  getStoredImage,
  IMAGE_SLOTS,
  processAndSaveImage,
  removeStoredImage
} from "../services/image-storage.service.js";
import {
  normalizeSoundId,
  SOUND_PRESETS,
  soundService
} from "../services/sound.service.js";
import { clearElement, createElement } from "../utils/dom.js";

/**
 * Render Settings -> Personalization -> Completion Experience.
 * @returns {HTMLElement}
 */
export function renderCompletionSettingsPage() {
  const root = createElement("div", { className: "form-stack" });

  const loadDraft = () => {
    const prefs = completionService.getPreferences();
    return {
      ...prefs,
      popupEnabledEvents: { ...(prefs.popupEnabledEvents || {}) }
    };
  };

  let draft = loadDraft();
  let images = {
    customImg: "",
    bgImg: ""
  };

  async function loadImages() {
    const [customImg, bgImg] = await Promise.all([
      getStoredImage(IMAGE_SLOTS.POPUP_CUSTOM_IMAGE),
      getStoredImage(IMAGE_SLOTS.POPUP_BACKGROUND)
    ]);
    images = { customImg, bgImg };
  }

  function buildImageUploaderCard({ slot, title, description, currentUrl, onUpdate }) {
    const previewBox = createElement("div", { className: "image-preview-box" });
    const syncPreview = (url) => {
      clearElement(previewBox);
      if (url) {
        previewBox.append(
          createElement("img", { attrs: { src: url, alt: `${title} preview` } })
        );
      } else {
        previewBox.textContent = "No custom image";
      }
    };
    syncPreview(currentUrl);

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
      text: "Remove Image",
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
      onUpdate(res.dataUrl);
      syncPreview(res.dataUrl);
      removeBtn.disabled = false;
      showToast(`${title} saved locally in IndexedDB.`);
    });

    removeBtn.addEventListener("click", async () => {
      await removeStoredImage(slot);
      onUpdate("");
      syncPreview("");
      removeBtn.disabled = true;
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

  function render() {
    clearElement(root);

    const header = createElement("section", {
      className: "page-header",
      children: [
        createElement("span", {
          className: "page-eyebrow",
          text: "Settings · Personalization"
        }),
        createElement("h1", { text: "Completion Experience" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Customize celebration popups, per-event popup triggers, popup accent highlight colours, completion sounds, and private celebration imagery."
        }),
        createElement("div", {
          className: "btn-group",
          children: [
            createElement("a", {
              className: "btn btn--ghost btn--sm",
              text: "Back to Settings",
              attrs: { href: "#settings" }
            }),
            createElement("a", {
              className: "btn btn--ghost btn--sm",
              text: "Appearance & Themes",
              attrs: { href: "#appearance" }
            })
          ]
        })
      ]
    });

    // ---- 1. Popup Design, Accent Colour & Per-Event Popups ----
    const styleCards = POPUP_STYLES.map((style) => {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draft.popupStyle === style.id)
        },
        children: [
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: style.label }),
              createElement("span", { className: "option-card__desc", text: style.description })
            ]
          })
        ]
      });
      btn.addEventListener("click", () => {
        draft.popupStyle = style.id;
        render();
      });
      return btn;
    });

    const popupAccentPicker = createElement("input", {
      className: "color-input",
      attrs: {
        type: "color",
        id: "popup-accent-picker",
        value: draft.popupAccentColor || "#b7f23b",
        "aria-label": "Custom popup accent color"
      }
    });
    popupAccentPicker.addEventListener("input", () => {
      draft.popupAccentColor = popupAccentPicker.value.toLowerCase();
    });

    const resetPopupAccentBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Use Active Theme Accent",
      attrs: { type: "button" }
    });
    resetPopupAccentBtn.addEventListener("click", () => {
      draft.popupAccentColor = "";
      render();
    });

    const readabilityLabel = createElement("label", {
      className: "form-label",
      text: `Background Scrim Readability (${draft.popupReadability}%)`,
      attrs: { for: "popup-readability-slider" }
    });
    const readabilitySlider = createElement("input", {
      className: "range-control",
      attrs: {
        type: "range",
        id: "popup-readability-slider",
        min: "40",
        max: "90",
        value: String(draft.popupReadability)
      }
    });
    readabilitySlider.addEventListener("input", () => {
      draft.popupReadability = Number(readabilitySlider.value);
      readabilityLabel.textContent = `Background Scrim Readability (${draft.popupReadability}%)`;
    });

    const eventPopupToggles = COMPLETION_EVENTS.map((ev) => {
      const cb = createCustomCheckbox({
        id: `popup-enable-${ev.id}`,
        label: `Show popup: ${ev.label}`,
        checked: draft.popupEnabledEvents?.[ev.id] !== false,
        onChange: (checked) => {
          draft.popupEnabledEvents = {
            ...(draft.popupEnabledEvents || {}),
            [ev.id]: checked
          };
        }
      });
      return cb.element;
    });

    const popupStyleCard = createElement("article", {
      className: "card form-stack",
      children: [
        createElement("h2", { className: "card-title", text: "Popup Design & Triggers" }),
        createElement("div", { className: "option-list", children: styleCards }),
        createElement("div", {
          className: "form-group",
          children: [
            createElement("label", {
              className: "form-label",
              attrs: { for: "popup-accent-picker" },
              text: "Popup Highlight Colour (Optional)"
            }),
            createElement("div", {
              className: "color-picker-row",
              children: [popupAccentPicker, resetPopupAccentBtn]
            })
          ]
        }),
        createElement("div", {
          className: "form-group",
          children: [
            readabilityLabel,
            readabilitySlider,
            createElement("p", {
              className: "form-hint",
              text: "Higher values darken or lighten the overlay so popup text stays easy to read over images."
            })
          ]
        }),
        createElement("div", {
          className: "form-group",
          children: [
            createElement("label", {
              className: "form-label",
              text: "Enable Completion Popups By Activity Type"
            }),
            ...eventPopupToggles
          ]
        })
      ]
    });

    // ---- 2. Sound Library, Volume, Mute & Preview ----
    const muteCb = createCustomCheckbox({
      id: "completion-sound-muted",
      label: "Mute all completion sounds",
      checked: draft.soundMuted,
      onChange: (checked) => {
        draft.soundMuted = checked;
      }
    });

    const volLabel = createElement("label", {
      className: "form-label",
      text: `Completion Volume (${draft.soundVolume}%)`,
      attrs: { for: "completion-sound-volume" }
    });
    const volSlider = createElement("input", {
      className: "range-control",
      attrs: {
        type: "range",
        id: "completion-sound-volume",
        min: "0",
        max: "100",
        value: String(draft.soundVolume)
      }
    });
    volSlider.addEventListener("input", () => {
      draft.soundVolume = Number(volSlider.value);
      volLabel.textContent = `Completion Volume (${draft.soundVolume}%)`;
    });

    const currentSharedId = normalizeSoundId(draft.soundPreset);
    const presetRows = SOUND_PRESETS.map((preset) => {
      const isSelected = currentSharedId === preset.id;
      const selectBtn = createElement("button", {
        className: isSelected ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
        text: isSelected ? "Selected" : "Use",
        attrs: { type: "button" }
      });
      selectBtn.addEventListener("click", () => {
        draft.soundPreset = preset.id;
        render();
      });

      const previewBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Preview",
        attrs: { type: "button" }
      });
      previewBtn.disabled = preset.id === "silent";
      previewBtn.addEventListener("click", () => {
        if (draft.soundMuted) {
          showToast("Unmute sounds to hear previews.");
          return;
        }
        soundService.previewSoundPreset(preset.id, draft.soundVolume);
      });

      return createElement("div", {
        className: isSelected
          ? "sound-preset-row sound-preset-row--selected"
          : "sound-preset-row",
        children: [
          createElement("div", {
            className: "sound-preset-row__info",
            children: [
              createElement("span", { className: "option-card__title", text: preset.label }),
              createElement("span", { className: "option-card__desc", text: preset.description })
            ]
          }),
          createElement("div", {
            className: "btn-group",
            children: [previewBtn, selectBtn]
          })
        ]
      });
    });

    const soundLibraryCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Completion Sounds" }),
        createElement("div", {
          className: "form-group",
          children: [volLabel, volSlider]
        }),
        muteCb.element,
        createElement("div", { className: "sound-preset-list", children: presetRows })
      ]
    });

    // ---- 3. Separate Sounds Per Completion Event ----
    const sameSoundCb = createCustomCheckbox({
      id: "completion-same-sound",
      label: "Use my selected default sound for all completion events",
      checked: draft.soundSameForAll,
      onChange: (checked) => {
        draft.soundSameForAll = checked;
        render();
      }
    });

    const eventFieldMap = {
      exercise: "soundExercise",
      workout: "soundWorkout",
      walking: "soundWalking",
      daily_goal: "soundDailyGoal"
    };

    const eventRows = COMPLETION_EVENTS.map((ev) => {
      const propKey = eventFieldMap[ev.id];
      const field = createFormField({
        id: `event-sound-${ev.id}`,
        label: ev.label,
        type: "select",
        value: draft.soundSameForAll
          ? normalizeSoundId(draft.soundPreset)
          : normalizeSoundId(draft[propKey]),
        options: SOUND_PRESETS.map((p) => p.id)
      });
      Array.from(field.input.options).forEach((opt) => {
        const found = SOUND_PRESETS.find((p) => p.id === opt.value);
        if (found) opt.textContent = found.label;
      });
      field.input.disabled = draft.soundSameForAll;
      field.input.addEventListener("change", () => {
        draft[propKey] = field.input.value;
      });

      const testEventBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Test",
        attrs: { type: "button" }
      });
      testEventBtn.addEventListener("click", () => {
        if (draft.soundMuted) {
          showToast("Sounds are muted.");
          return;
        }
        const chosen = draft.soundSameForAll
          ? draft.soundPreset
          : draft[propKey];
        soundService.previewSoundPreset(chosen, draft.soundVolume);
      });

      return createElement("div", {
        className: "event-sound-row",
        children: [
          createElement("div", {
            className: "event-sound-row__controls",
            children: [field.group, testEventBtn]
          })
        ]
      });
    });

    const perEventCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Sounds by Completion Event" }),
        sameSoundCb.element,
        createElement("div", { children: eventRows })
      ]
    });

    // ---- 4. Custom Popup Images (Private IndexedDB) ----
    const customImgCard = buildImageUploaderCard({
      slot: IMAGE_SLOTS.POPUP_CUSTOM_IMAGE,
      title: "Custom Popup Image",
      description:
        "Displayed as the celebration emblem when 'Custom Image' style is selected (private in IndexedDB).",
      currentUrl: images.customImg,
      onUpdate: (url) => {
        images.customImg = url;
      }
    });

    const popupBgCard = buildImageUploaderCard({
      slot: IMAGE_SLOTS.POPUP_BACKGROUND,
      title: "Popup Background Image",
      description:
        "Optional backdrop behind celebration text. Stored locally in IndexedDB, never uploaded to Supabase.",
      currentUrl: images.bgImg,
      onUpdate: (url) => {
        images.bgImg = url;
      }
    });

    // ---- 5. Preview / Save / Reset Bar ----
    const previewPopupBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Preview Popup",
      attrs: { type: "button" }
    });
    previewPopupBtn.addEventListener("click", () => {
      if (!draft.soundMuted) {
        const previewSoundId = draft.soundSameForAll
          ? draft.soundPreset
          : draft.soundExercise;
        soundService.previewSoundPreset(previewSoundId, draft.soundVolume);
      }
      showCompletionPopup({
        headline: "EXERCISE COMPLETED!",
        taskLabel: "Sample Activity completed!",
        message: ENCOURAGEMENT_MESSAGES[0],
        nextPrompt: "Ready for your next activity?",
        overridePrefs: draft,
        overrideCustomImage: images.customImg,
        overrideBgImage: images.bgImg
      });
    });

    const saveBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Save Settings",
      attrs: { type: "button" }
    });
    saveBtn.addEventListener("click", () => {
      completionService.savePreferences(draft);
      showToast("Completion experience settings saved.");
    });

    const resetBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Reset Settings",
      attrs: { type: "button" }
    });
    resetBtn.addEventListener("click", async () => {
      completionService.resetPreferences();
      await removeStoredImage(IMAGE_SLOTS.POPUP_CUSTOM_IMAGE);
      await removeStoredImage(IMAGE_SLOTS.POPUP_BACKGROUND);
      images = { customImg: "", bgImg: "" };
      draft = loadDraft();
      showToast("Reset completion popup and sound settings to defaults.");
      render();
    });

    const actionBar = createElement("div", {
      className: "preview-action-bar",
      children: [
        createElement("span", {
          className: "card-meta",
          text: "Preview your popup before saving."
        }),
        createElement("div", {
          className: "btn-group",
          children: [resetBtn, previewPopupBtn, saveBtn]
        })
      ]
    });

    root.append(
      header,
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [popupStyleCard, soundLibraryCard]
      }),
      createSectionHeading("Per-Event Sounds & Private Images"),
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [perEventCard, customImgCard, popupBgCard]
      }),
      actionBar
    );
  }

  loadImages().then(render);
  return root;
}
