/**
 * AVERO — Profile & Preferences Page
 * By RaynTech
 */

import { renderAuthAccountCard } from "../auth/auth.ui.js";
import { createSectionHeading } from "../components/card.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { showToast } from "../components/toast.js";
import { APP_CONFIG } from "../config/app.config.js";
import { EXERCISE_LIBRARY } from "../data/exercises.js";
import { PLAN_DURATIONS } from "../data/workout-plans.js";
import {
  getActiveCharacterId,
  getAgeSafetyGuidance,
  getCharacterMetadata,
  mapGenderToCharacter
} from "../services/character-selection.service.js";
import { getExerciseDemonstrationSpec } from "../services/exercise-visual.service.js";
import {
  getStoredImage,
  IMAGE_SLOTS,
  processAndSaveImage,
  removeStoredImage
} from "../services/image-storage.service.js";
import {
  ACTIVITY_FOCUS_OPTIONS,
  ACTIVITY_PREFERENCE_OPTIONS,
  AGE_RANGE_OPTIONS,
  BASIC_EQUIPMENT_ITEMS,
  CHARACTER_MODEL_OPTIONS,
  DURATION_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  formatDurationLabel,
  GENDER_OPTIONS,
  getUserProfile,
  MOBILITY_COMFORT_OPTIONS,
  SAFETY_OPTIONS,
  saveUserProfile
} from "../services/profile.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatIsoDate } from "../utils/date.js";
import { formatNumber, getInitials } from "../utils/helpers.js";
import { validateName } from "../utils/validation.js";

/**
 * Render the Profile Page.
 * @param {Object} [callbacks]
 * @param {() => void} [callbacks.onHeaderSync]
 * @returns {HTMLElement}
 */
export function renderProfilePage({ onHeaderSync, onSignedOutLocal } = {}) {
  let savedProfile = getUserProfile();

  const header = createElement("section", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Local & Cloud Profile" }),
      createElement("h1", { text: "Profile & Preferences" }),
      createElement("p", {
        className: "page-subtitle",
        text: "Manage your name, training profile, equipment, and plan settings."
      })
    ]
  });

  const summaryCardContainer = createElement("div");

  function renderSummaryCard() {
    savedProfile = getUserProfile();
    clearElement(summaryCardContainer);

    const displayName = savedProfile.name || "AVERO Athlete";
    const planLabel =
      PLAN_DURATIONS.find((p) => p.id === savedProfile.planDuration)?.label ||
      "6 Months";
    const activeCharId = getActiveCharacterId();
    const charMeta = getCharacterMetadata(activeCharId);

    const avatar = createElement("div", {
      className: "avatar avatar--lg",
      text: getInitials(savedProfile.name),
      attrs: { "aria-hidden": "true" }
    });

    const removePhotoBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Remove Photo",
      attrs: { type: "button", hidden: true },
      bind: {
        click: async () => {
          await removeStoredImage(IMAGE_SLOTS.PROFILE_AVATAR);
          renderSummaryCard();
          if (typeof onHeaderSync === "function") onHeaderSync();
          showToast("Profile photo removed.");
        }
      }
    });

    getStoredImage(IMAGE_SLOTS.PROFILE_AVATAR).then((imgUrl) => {
      if (imgUrl && avatar.isConnected) {
        clearElement(avatar);
        avatar.append(createElement("img", { attrs: { src: imgUrl, alt: "" } }));
        removePhotoBtn.hidden = false;
      }
    });

    const photoInput = createElement("input", {
      attrs: {
        type: "file",
        accept: "image/png,image/jpeg,image/webp",
        hidden: true,
        id: "profile-avatar-upload-input"
      },
      bind: {
        change: async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const result = await processAndSaveImage(IMAGE_SLOTS.PROFILE_AVATAR, file);
          if (result.ok) {
            renderSummaryCard();
            if (typeof onHeaderSync === "function") onHeaderSync();
            showToast("Profile photo updated.");
          } else {
            showToast(result.error || "Could not save profile photo.");
          }
          photoInput.value = "";
        }
      }
    });

    const uploadPhotoBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Change Photo",
      attrs: { type: "button" },
      bind: { click: () => photoInput.click() }
    });

    const appearanceLink = createElement("a", {
      className: "btn btn--secondary btn--sm",
      text: "Customize Avatar & Theme",
      attrs: { href: "#appearance" }
    });

    const settingsLink = createElement("a", {
      className: "btn btn--secondary btn--sm",
      text: "Settings & Reminders",
      attrs: { href: "#settings" }
    });

    const card = createElement("article", {
      className: "card profile-card--themed",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              className: "profile-summary-row",
              children: [
                avatar,
                createElement("div", {
                  children: [
                    createElement("h2", { className: "card-title", text: displayName }),
                    createElement("p", {
                      className: "card-meta",
                      text: `${savedProfile.experience} · ${savedProfile.equipment} · ${charMeta.label}`
                    }),
                    createElement("div", {
                      className: "cluster mt-space-2",
                      children: [photoInput, uploadPhotoBtn, removePhotoBtn]
                    })
                  ]
                })
              ]
            }),
            createElement("div", {
              className: "cluster",
              children: [appearanceLink, settingsLink]
            })
          ]
        }),
        createElement("ul", {
          className: "info-list",
          children: [
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Consistency Plan" }),
                createElement("span", {
                  className: "info-value",
                  text: `${planLabel} (${savedProfile.planStatus}) · ${formatIsoDate(savedProfile.planStartDate)}`
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Daily Availability" }),
                createElement("span", {
                  className: "info-value",
                  text: formatDurationLabel(savedProfile.preferredDuration)
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Walking Plan" }),
                createElement("span", {
                  className: "info-value",
                  text: savedProfile.includeWalking
                    ? `Included (${formatNumber(savedProfile.dailyStepTarget)} step goal)`
                    : "Skipped"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Activity Focus" }),
                createElement("span", {
                  className: "info-value",
                  text: savedProfile.activityFocus.join(", ") || "Not specified"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Activity Preference" }),
                createElement("span", {
                  className: "info-value",
                  text: savedProfile.activityPreference || "Balanced strength & mobility"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Mobility & Comfort" }),
                createElement("span", {
                  className: "info-value",
                  text: savedProfile.mobilityComfort || "Comfortable with full movement"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Gender & 3D Exercise Character" }),
                createElement("span", {
                  className: "info-value",
                  attrs: { "data-profile-character-summary": activeCharId },
                  text: `${savedProfile.gender || "Prefer not to say"} → ${charMeta.label}${savedProfile.characterFollowsGender !== false ? " (Auto)" : " (Custom)"}`
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Age Range" }),
                createElement("span", {
                  className: "info-value",
                  text: savedProfile.ageRange || "Prefer not to say"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Safety Status" }),
                createElement("span", {
                  className: "info-value",
                  text: `${savedProfile.safetyStatus} (${savedProfile.safetyAcknowledged ? "Acknowledged" : "Pending"})`
                })
              ]
            })
          ]
        })
      ]
    });

    summaryCardContainer.append(card);
  }

  renderSummaryCard();

  const authCardContainer = createElement("div");
  renderAuthAccountCard(authCardContainer, { onSignedOutLocal });

  const formCardContainer = createElement("div");

  function renderEditForm() {
    savedProfile = getUserProfile();
    clearElement(formCardContainer);

    const draftFocus = new Set(savedProfile.activityFocus);
    const draftOwnedBasic = new Set(savedProfile.ownedBasicEquipment || []);
    let draftSafetyAck = savedProfile.safetyAcknowledged;

    const nameField = createFormField({
      id: "profile-name",
      label: "Preferred Name",
      type: "text",
      value: savedProfile.name,
      placeholder: "Enter your name",
      hint: "Used for your dashboard greeting and avatar initials."
    });

    const genderField = createFormField({
      id: "profile-gender",
      label: "Gender Preference",
      type: "select",
      value: savedProfile.gender || "Prefer not to say",
      options: GENDER_OPTIONS
    });

    const ageRangeField = createFormField({
      id: "profile-age-range",
      label: "Age Range (Optional)",
      type: "select",
      value: savedProfile.ageRange || "Prefer not to say",
      options: AGE_RANGE_OPTIONS
    });

    const currentActiveChar = getActiveCharacterId();
    const characterField = createFormField({
      id: "profile-character",
      label: "Preferred 3D Exercise Character",
      type: "select",
      value: currentActiveChar,
      options: CHARACTER_MODEL_OPTIONS.map((c) => c.id),
      hint: "Appears across every 3D exercise card, demonstration, step animation, and workout session without changing your workout history or plan."
    });
    Array.from(characterField.input.options).forEach((opt) => {
      const m = CHARACTER_MODEL_OPTIONS.find((c) => c.id === opt.value);
      if (m) opt.textContent = m.label;
    });

    const autoMatchCheckbox = createElement("input", {
      attrs: { type: "checkbox", id: "profile-character-auto" }
    });
    autoMatchCheckbox.checked = savedProfile.characterFollowsGender !== false;

    const autoMatchLabel = createElement("label", {
      className: "checkbox-row",
      attrs: { for: "profile-character-auto" },
      children: [
        autoMatchCheckbox,
        createElement("span", {
          text: "Automatically match 3D character to my gender (Male / Female / Neutral)"
        })
      ]
    });

    const charLivePreview = createElement("div", {
      className: "character-preview-card",
      attrs: { "data-profile-char-preview": currentActiveChar }
    });
    const previewSquat =
      EXERCISE_LIBRARY.find((e) => e.id === "bodyweight-squat") || EXERCISE_LIBRARY[0];

    function syncProfileCharPreview() {
      const charId = characterField.input.value || getActiveCharacterId();
      const spec = getExerciseDemonstrationSpec(previewSquat, { character: charId });
      const meta = getCharacterMetadata(charId);
      charLivePreview.setAttribute("data-profile-char-preview", charId);
      clearElement(charLivePreview);
      const thumb = createElement("canvas", {
        className: "ex-3d-thumb-canvas",
        attrs: {
          width: "152",
          height: "112",
          role: "img",
          "data-character": charId,
          "aria-label": `${spec.exerciseName} ${meta.label}`
        }
      });
      charLivePreview.append(
        thumb,
        createElement("div", {
          className: "stack-sm",
          children: [
            createElement("span", { className: "badge", text: meta.label }),
            createElement("p", { className: "card-meta", text: meta.description })
          ]
        })
      );
      import("../components/exercise-3d-model.js").then(({ drawHumanoid3DThumbnailOnCanvas }) => {
        drawHumanoid3DThumbnailOnCanvas(thumb, spec, {
          width: 152,
          height: 112,
          character: charId
        });
      });
    }

    genderField.input.addEventListener("change", () => {
      if (autoMatchCheckbox.checked) {
        characterField.input.value = mapGenderToCharacter(genderField.input.value);
        syncProfileCharPreview();
      }
    });

    characterField.input.addEventListener("change", () => {
      const matched = mapGenderToCharacter(genderField.input.value);
      if (characterField.input.value !== matched) {
        autoMatchCheckbox.checked = false;
      }
      syncProfileCharPreview();
    });

    autoMatchCheckbox.addEventListener("change", () => {
      if (autoMatchCheckbox.checked) {
        characterField.input.value = mapGenderToCharacter(genderField.input.value);
        syncProfileCharPreview();
      }
    });

    syncProfileCharPreview();

    const ageNoticeBox = createElement("div", { className: "notice-banner" });
    function syncAgeNoticeBox() {
      clearElement(ageNoticeBox);
      const guide = getAgeSafetyGuidance(ageRangeField.input.value);
      if (!guide.showBanner) {
        ageNoticeBox.hidden = true;
        return;
      }
      ageNoticeBox.hidden = false;
      ageNoticeBox.append(
        createElement("span", { className: "notice-title", text: guide.title }),
        createElement("p", { className: "notice-text", text: guide.message })
      );
    }
    ageRangeField.input.addEventListener("change", syncAgeNoticeBox);
    syncAgeNoticeBox();

    const experienceField = createFormField({
      id: "profile-experience",
      label: "Experience Level",
      type: "select",
      value: savedProfile.experience,
      options: EXPERIENCE_LEVELS.map((e) => e.id)
    });

    const equipmentField = createFormField({
      id: "profile-equipment",
      label: "Equipment Preference",
      type: "select",
      value: savedProfile.equipment,
      options: EQUIPMENT_OPTIONS.map((e) => e.id)
    });

    const durationField = createFormField({
      id: "profile-duration",
      label: "Daily Availability (15 min – 2 hours)",
      type: "select",
      value: String(savedProfile.preferredDuration || 30),
      options: DURATION_OPTIONS.map((d) => String(d))
    });
    Array.from(durationField.input.options).forEach((opt) => {
      opt.textContent = formatDurationLabel(Number(opt.value));
    });

    const basicEquipContainer = createElement("div", { className: "form-group" });
    function syncBasicEquipCheckboxes() {
      clearElement(basicEquipContainer);
      if (equipmentField.input.value !== "Basic equipment") return;
      basicEquipContainer.append(
        createElement("span", {
          className: "form-label",
          text: "Owned Basic Equipment"
        })
      );
      const grid = createElement("div", { className: "option-grid option-grid--two" });
      for (const item of BASIC_EQUIPMENT_ITEMS) {
        const cb = createElement("input", {
          attrs: { type: "checkbox", id: `profile-equip-${item}` }
        });
        cb.checked = draftOwnedBasic.has(item);
        cb.addEventListener("change", () => {
          if (cb.checked) draftOwnedBasic.add(item);
          else draftOwnedBasic.delete(item);
        });
        grid.append(
          createElement("label", {
            className: "checkbox-row",
            attrs: { for: `profile-equip-${item}` },
            children: [cb, createElement("span", { text: item })]
          })
        );
      }
      basicEquipContainer.append(grid);
    }
    equipmentField.input.addEventListener("change", syncBasicEquipCheckboxes);
    syncBasicEquipCheckboxes();

    const mobilityComfortField = createFormField({
      id: "profile-mobility-comfort",
      label: "Mobility & Exercise Comfort",
      type: "select",
      value: savedProfile.mobilityComfort,
      options: MOBILITY_COMFORT_OPTIONS
    });

    const activityPrefField = createFormField({
      id: "profile-activity-preference",
      label: "Activity Preference",
      type: "select",
      value: savedProfile.activityPreference,
      options: ACTIVITY_PREFERENCE_OPTIONS
    });

    const safetyField = createFormField({
      id: "profile-safety",
      label: "Safety Check",
      type: "select",
      value: savedProfile.safetyStatus,
      options: SAFETY_OPTIONS
    });

    const focusErrorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });

    const focusGrid = createElement("div", { className: "option-grid option-grid--two" });
    for (const focus of ACTIVITY_FOCUS_OPTIONS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draftFocus.has(focus))
        },
        children: [createElement("span", { className: "option-card__title", text: focus })]
      });

      btn.addEventListener("click", () => {
        if (draftFocus.has(focus)) {
          draftFocus.delete(focus);
          btn.setAttribute("aria-pressed", "false");
        } else {
          draftFocus.add(focus);
          btn.setAttribute("aria-pressed", "true");
        }
        focusErrorEl.textContent = "";
      });

      focusGrid.append(btn);
    }

    const safetyNoticeBox = createElement("div", { className: "notice-banner" });
    function updateSafetyNotice() {
      clearElement(safetyNoticeBox);
      const needsCaution =
        safetyField.input.value === "Yes, I have a concern" ||
        safetyField.input.value === "Prefer not to say";

      safetyNoticeBox.append(
        createElement("span", {
          className: "notice-title",
          text: needsCaution ? "Important Safety Guidance" : "Safety Reminder"
        }),
        createElement("p", {
          className: "notice-text",
          text: needsCaution
            ? "AVERO cannot assess injuries or medical conditions. Before starting a new exercise routine, speak with a qualified healthcare professional or trusted adult. Choose only activities that are comfortable and appropriate for you."
            : "Always stop exercising if you feel pain, dizziness, or unwell."
        })
      );
    }
    safetyField.input.addEventListener("change", updateSafetyNotice);
    updateSafetyNotice();

    const ackCheckbox = createElement("input", {
      attrs: { type: "checkbox", id: "profile-safety-ack" }
    });
    ackCheckbox.checked = draftSafetyAck;
    const ackErrorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });

    ackCheckbox.addEventListener("change", () => {
      draftSafetyAck = ackCheckbox.checked;
      ackErrorEl.textContent = "";
    });

    const ackLabel = createElement("label", {
      className: "checkbox-row",
      attrs: { for: "profile-safety-ack" },
      children: [
        ackCheckbox,
        createElement("span", {
          text: "I acknowledge AVERO is not medical advice and will stop if I feel pain, dizziness, or unwell."
        })
      ]
    });

    const saveBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Save Changes",
      attrs: { type: "submit" }
    });

    const cancelBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel Changes",
      attrs: { type: "button" }
    });

    cancelBtn.addEventListener("click", () => {
      renderEditForm();
      showToast("Unsaved profile changes discarded.");
    });

    const profileForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        nameField.group,
        createElement("div", {
          className: "personalisation-panel form-stack",
          children: [
            createElement("span", {
              className: "page-eyebrow",
              text: "Personalisation & 3D Character"
            }),
            createElement("div", {
              className: "form-row",
              children: [genderField.group, ageRangeField.group, characterField.group]
            }),
            autoMatchLabel,
            charLivePreview,
            ageNoticeBox
          ]
        }),
        createElement("div", {
          className: "form-row",
          children: [experienceField.group, equipmentField.group, durationField.group]
        }),
        basicEquipContainer,
        createElement("div", {
          className: "form-group",
          children: [
            createElement("span", { className: "form-label", text: "Activity Focus" }),
            focusGrid,
            focusErrorEl
          ]
        }),
        createElement("div", {
          className: "form-row",
          children: [mobilityComfortField.group, activityPrefField.group]
        }),
        safetyField.group,
        safetyNoticeBox,
        ackLabel,
        ackErrorEl,
        createElement("div", {
          className: "btn-group",
          children: [saveBtn, cancelBtn]
        })
      ]
    });

    profileForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nameCheck = validateName(nameField.input.value);
      if (!nameCheck.valid) {
        setFieldError(nameField.input, nameField.errorEl, nameCheck.error);
        nameField.input.focus();
        return;
      }
      setFieldError(nameField.input, nameField.errorEl, "");

      if (draftFocus.size === 0) {
        focusErrorEl.textContent = "Please select at least one activity focus.";
        return;
      }

      if (!draftSafetyAck) {
        ackErrorEl.textContent = "Please confirm the safety acknowledgement.";
        ackCheckbox.focus();
        return;
      }

      saveUserProfile({
        name: nameCheck.value,
        gender: genderField.input.value,
        ageRange: ageRangeField.input.value,
        preferredCharacter: characterField.input.value,
        characterFollowsGender: autoMatchCheckbox.checked,
        experience: experienceField.input.value,
        equipment: equipmentField.input.value,
        ownedBasicEquipment: Array.from(draftOwnedBasic),
        preferredDuration: Number(durationField.input.value),
        activityFocus: Array.from(draftFocus),
        mobilityComfort: mobilityComfortField.input.value,
        activityPreference: activityPrefField.input.value,
        safetyStatus: safetyField.input.value,
        safetyAcknowledged: true
      });

      renderSummaryCard();
      if (typeof onHeaderSync === "function") onHeaderSync();
      showToast("Profile and 3D character settings saved (plans and workout history preserved).");
    });

    formCardContainer.append(
      createElement("article", {
        className: "card",
        children: [
          createElement("h2", { className: "card-title", text: "Edit Profile" }),
          profileForm
        ]
      })
    );
  }

  renderEditForm();

  const privacyCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Privacy & Safety" }),
          createElement("span", { className: "badge", text: "Local-First" })
        ]
      }),
      createElement("p", { className: "metric-sub", text: APP_CONFIG.privacySummary }),
      createElement("p", { className: "metric-sub", text: APP_CONFIG.safetyNotice }),
      createElement("div", {
        className: "btn-group",
        children: [
          createElement("a", {
            className: "btn btn--secondary btn--sm",
            text: "Read Privacy & Safety Policy",
            attrs: { href: "./privacy/privacy-policy.html" }
          }),
          createElement("a", {
            className: "btn btn--secondary btn--sm",
            text: "Terms of Service",
            attrs: { href: "./privacy/terms-of-service.html" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Appearance & Themes",
            attrs: { href: "#appearance" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Completion Experience",
            attrs: { href: "#completion-settings" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Plan, Walking & Reminders",
            attrs: { href: "#settings" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Backup, Restore & Deletion",
            attrs: { href: "#backup" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Workout History",
            attrs: { href: "#history" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Website Overview",
            attrs: { href: "#welcome" }
          })
        ]
      })
    ]
  });

  return createElement("div", {
    children: [
      header,
      createElement("section", {
        className: "grid-12",
        children: [
          Object.assign(summaryCardContainer, { className: "col-span-7" }),
          Object.assign(authCardContainer, { className: "col-span-5" })
        ]
      }),
      createSectionHeading("Manage Profile"),
      createElement("section", {
        className: "grid-12",
        children: [
          Object.assign(formCardContainer, { className: "col-span-7" }),
          Object.assign(privacyCard, { className: `${privacyCard.className} col-span-5` })
        ]
      })
    ]
  });
}
