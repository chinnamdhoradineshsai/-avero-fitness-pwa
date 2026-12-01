/**
 * AVERO — First-Time Onboarding Flow
 * By RaynTech
 */

import { createGoogleSignInButton } from "../auth/auth.ui.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { renderLandingExperience } from "../components/landing-view.js";
import { createProgressBar } from "../components/progress.js";
import { showToast } from "../components/toast.js";
import { APP_CONFIG } from "../config/app.config.js";
import { EXERCISE_LIBRARY } from "../data/exercises.js";
import {
  PLAN_DURATION_DISCLAIMER,
  PLAN_DURATIONS
} from "../data/workout-plans.js";
import {
  getAgeSafetyGuidance,
  getCharacterMetadata,
  mapGenderToCharacter
} from "../services/character-selection.service.js";
import { getExerciseDemonstrationSpec } from "../services/exercise-visual.service.js";
import {
  ACTIVITY_FOCUS_OPTIONS,
  ACTIVITY_PREFERENCE_OPTIONS,
  AGE_RANGE_OPTIONS,
  BASIC_EQUIPMENT_ITEMS,
  DURATION_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXPERIENCE_LEVELS,
  formatDurationLabel,
  GENDER_OPTIONS,
  MOBILITY_COMFORT_OPTIONS,
  ONBOARDING_WALKING_TARGETS,
  SAFETY_OPTIONS,
  saveUserProfile
} from "../services/profile.service.js";
import { setTrainingEnvironment } from "../services/workout.service.js";
import { observeScrollFlipReveals } from "../services/scroll-animation.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatNumber, logServiceError } from "../utils/helpers.js";
import { validateName } from "../utils/validation.js";

const TOTAL_STEPS = 6;

const EQUIPMENT_ICONS = {
  "No equipment": "M12 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 7h8l1 9h-2l-.7-5h-4.6L9 20H7l1-9z",
  "Basic equipment": "M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12",
  "Full gym equipment": "M4 7v10M20 7v10M7 5v14M17 5v14M7 12h10"
};

function createSmallIcon(key) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "option-card__icon");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("d", EQUIPMENT_ICONS[key] || EQUIPMENT_ICONS["No equipment"]);
  svg.append(path);
  return svg;
}

export function mountOnboarding(
  container,
  onComplete,
  { startStep = 0, prefillName = "", accountSwitchedNotice = false, onAuthenticated } = {}
) {
  let screenIndex =
    Number.isInteger(startStep) && startStep >= 0 && startStep <= TOTAL_STEPS
      ? startStep
      : 0;

  const draft = {
    name: typeof prefillName === "string" ? prefillName.trim().slice(0, 40) : "",
    ageRange: "Prefer not to say",
    gender: "Prefer not to say",
    preferredCharacter: "neutral",
    characterFollowsGender: true,
    previousExperience: "Beginner",
    experience: "Beginner",
    activityFocus: [],
    activityPreference: ACTIVITY_PREFERENCE_OPTIONS[0],
    mobilityComfort: MOBILITY_COMFORT_OPTIONS[0],
    planDuration: "6_months",
    preferredDuration: 30,
    includeWalking: true,
    dailyStepTarget: 6000,
    trainingEnvironment: "home",
    equipment: "No equipment",
    ownedBasicEquipment: [],
    safetyStatus: "No known concerns",
    safetyAcknowledged: false
  };

  function render() {
    clearElement(container);

    const cardChildren = [];

    if (screenIndex === 0) {
      container.append(
        renderLandingExperience({
          accountSwitchedNotice,
          onAuthenticated,
          onGetStarted: () => {
            screenIndex = 1;
            render();
            window.scrollTo({ top: 0, behavior: "auto" });
          }
        })
      );
      observeScrollFlipReveals(container);
      return;
    }

    cardChildren.push(
      createElement("div", {
        className: "onboarding-progress",
        children: [
          createElement("div", {
            className: "onboarding-progress__meta",
            children: [
              createElement("span", { text: `Step ${screenIndex} of ${TOTAL_STEPS}` }),
              createElement("span", { text: APP_CONFIG.name })
            ]
          }),
          createProgressBar({
            value: screenIndex,
            max: TOTAL_STEPS,
            ariaLabel: `Onboarding progress: Step ${screenIndex} of ${TOTAL_STEPS}`
          })
        ]
      })
    );

    if (screenIndex === 1) {
      cardChildren.push(renderPersonalProfileStep());
    } else if (screenIndex === 2) {
      cardChildren.push(renderExperienceStep());
    } else if (screenIndex === 3) {
      cardChildren.push(renderActivityAndPlanStep());
    } else if (screenIndex === 4) {
      cardChildren.push(renderEquipmentStep());
    } else if (screenIndex === 5) {
      cardChildren.push(renderSafetyStep());
    } else if (screenIndex === 6) {
      cardChildren.push(renderReviewStep());
    }

    const shell = createElement("main", {
      className: "onboarding-shell",
      attrs: { id: "onboarding-main", tabindex: "-1" },
      children: [
        createElement("section", {
          className: "onboarding-card",
          attrs: { "aria-label": "AVERO Onboarding" },
          children: cardChildren
        })
      ]
    });

    container.append(shell);
    observeScrollFlipReveals(container);
  }

  function renderPersonalProfileStep() {
    const nameField = createFormField({
      id: "onboarding-name",
      label: "Preferred name",
      type: "text",
      value: draft.name,
      placeholder: "e.g. Alex",
      hint: "Stored on this device (or synced privately if you sign in)."
    });

    const greetingPreview = createElement("p", {
      className: "card-meta",
      text: draft.name ? `Welcome, ${draft.name}.` : ""
    });

    nameField.input.addEventListener("input", () => {
      const cleaned = nameField.input.value.trim();
      greetingPreview.textContent = cleaned ? `Welcome, ${cleaned}.` : "";
    });

    const ageRangeField = createFormField({
      id: "onboarding-age-range",
      label: "Age range (Optional — skips full date of birth)",
      type: "select",
      value: draft.ageRange,
      options: AGE_RANGE_OPTIONS,
      hint: "Used only for general pacing and age-appropriate safety awareness—never assumes ability or calculates weights."
    });

    const ageSafetyBanner = createElement("div", { className: "notice-banner" });
    function syncAgeBanner() {
      clearElement(ageSafetyBanner);
      const guide = getAgeSafetyGuidance(draft.ageRange);
      if (!guide.showBanner) {
        ageSafetyBanner.hidden = true;
        return;
      }
      ageSafetyBanner.hidden = false;
      ageSafetyBanner.append(
        createElement("span", { className: "notice-title", text: guide.title }),
        createElement("p", { className: "notice-text", text: guide.message })
      );
    }
    ageRangeField.input.addEventListener("change", () => {
      draft.ageRange = ageRangeField.input.value;
      syncAgeBanner();
    });
    syncAgeBanner();

    const genderGrid = createElement("div", { className: "option-grid option-grid--three" });
    const genderButtons = [];
    const charPreviewBox = createElement("div", {
      className: "character-preview-card",
      attrs: { "data-onboarding-char-preview": "true" }
    });

    const sampleSquat =
      EXERCISE_LIBRARY.find((e) => e.id === "bodyweight-squat") || EXERCISE_LIBRARY[0];

    function syncCharacterPreview() {
      draft.preferredCharacter = mapGenderToCharacter(draft.gender);
      draft.characterFollowsGender = true;
      clearElement(charPreviewBox);
      const spec = getExerciseDemonstrationSpec(sampleSquat, {
        character: draft.preferredCharacter
      });
      const charMeta = getCharacterMetadata(draft.preferredCharacter);
      const thumb = createElement("canvas", {
        className: "ex-3d-thumb-canvas",
        attrs: {
          width: "152",
          height: "112",
          role: "img",
          "data-character": draft.preferredCharacter,
          "aria-label": `${spec.exerciseName} ${charMeta.label}`
        }
      });
      charPreviewBox.append(
        thumb,
        createElement("div", {
          className: "stack-sm",
          children: [
            createElement("span", {
              className: "badge",
              text: charMeta.label
            }),
            createElement("p", {
              className: "card-meta",
              text: `Selected automatically from your gender choice ("${draft.gender}"). Applied across every exercise demonstration (customisable anytime in Profile Settings).`
            })
          ]
        })
      );
      import("../components/exercise-3d-model.js").then(({ drawHumanoid3DThumbnailOnCanvas }) => {
        if (thumb.isConnected !== false) {
          drawHumanoid3DThumbnailOnCanvas(thumb, spec, {
            width: 152,
            height: 112,
            character: draft.preferredCharacter
          });
        }
      });
    }

    for (const genderOpt of GENDER_OPTIONS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "data-gender-option": genderOpt,
          "aria-pressed": String(draft.gender === genderOpt)
        },
        children: [
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: genderOpt }),
              createElement("span", {
                className: "option-card__desc",
                text:
                  genderOpt === "Male"
                    ? "Sets Male 3D model"
                    : genderOpt === "Female"
                      ? "Sets Female 3D model"
                      : "Sets Neutral 3D model"
              })
            ]
          })
        ]
      });

      btn.addEventListener("click", () => {
        draft.gender = genderOpt;
        for (const b of genderButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        syncCharacterPreview();
      });

      genderButtons.push(btn);
      genderGrid.append(btn);
    }
    syncCharacterPreview();

    const genderGroup = createElement("div", {
      className: "form-group",
      children: [
        createElement("span", {
          className: "form-label",
          text: "Gender (Optional — automatically chooses your 3D exercise character)"
        }),
        genderGrid,
        charPreviewBox
      ]
    });

    const backBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Back",
      attrs: { type: "button" }
    });
    backBtn.addEventListener("click", () => {
      draft.name = nameField.input.value.trim();
      screenIndex = 0;
      render();
    });

    const continueBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Continue",
      attrs: { type: "submit" }
    });

    const form = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        createElement("div", {
          children: [
            createElement("h1", { text: "What should we call you?" }),
            createElement("p", {
              className: "page-subtitle",
              text: "Share only comfortable details—no full birth date, height, weight, or body measurements required."
            })
          ]
        }),
        nameField.group,
        greetingPreview,
        genderGroup,
        ageRangeField.group,
        ageSafetyBanner,
        createElement("div", {
          className: "onboarding-actions",
          children: [
            backBtn,
            createElement("div", {
              className: "onboarding-actions__right",
              children: [continueBtn]
            })
          ]
        })
      ]
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const result = validateName(nameField.input.value);
      if (!result.valid) {
        setFieldError(nameField.input, nameField.errorEl, result.error);
        nameField.input.focus();
        return;
      }
      setFieldError(nameField.input, nameField.errorEl, "");
      draft.name = result.value;
      draft.ageRange = ageRangeField.input.value || "Prefer not to say";
      draft.preferredCharacter = mapGenderToCharacter(draft.gender);
      screenIndex = 2;
      render();
    });

    return form;
  }

  function renderExperienceStep() {
    const prevList = createElement("div", { className: "option-list" });
    const prevButtons = [];
    const PREV_EXPERIENCE_OPTIONS = [
      {
        id: "Beginner",
        title: "New or returning after a break",
        description: "Minimal recent structured workouts or restarting from scratch."
      },
      {
        id: "Intermediate",
        title: "Moderately active",
        description: "Familiar with common movements and basic home or gym routines."
      },
      {
        id: "Experienced",
        title: "Consistent training background",
        description: "Comfortable managing technique, pacing, and multi-movement workouts."
      }
    ];

    for (const option of PREV_EXPERIENCE_OPTIONS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draft.previousExperience === option.id)
        },
        children: [
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: option.title }),
              createElement("span", { className: "option-card__desc", text: option.description })
            ]
          })
        ]
      });

      btn.addEventListener("click", () => {
        draft.previousExperience = option.id;
        for (const b of prevButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
      });

      prevButtons.push(btn);
      prevList.append(btn);
    }

    const list = createElement("div", { className: "option-list" });
    const buttons = [];

    for (const option of EXPERIENCE_LEVELS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draft.experience === option.id)
        },
        children: [
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: option.title }),
              createElement("span", { className: "option-card__desc", text: option.description })
            ]
          })
        ]
      });

      btn.addEventListener("click", () => {
        draft.experience = option.id;
        for (const b of buttons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
      });

      buttons.push(btn);
      list.append(btn);
    }

    return buildStepFrame({
      title: "Your exercise experience",
      subtitle:
        "Tell us about your background and preferred starting pace. AVERO adapts to your comfort and never increases difficulty automatically.",
      content: [
        createElement("div", {
          className: "form-stack",
          children: [
            createElement("label", {
              className: "form-label",
              text: "1. Previous Exercise Experience"
            }),
            prevList,
            createElement("label", {
              className: "form-label",
              text: "2. Preferred Starting Level"
            }),
            list
          ]
        })
      ],
      onBack: () => {
        screenIndex = 1;
        render();
      },
      onSkip: () => {
        screenIndex = 3;
        render();
      },
      onContinue: () => {
        screenIndex = 3;
        render();
      }
    });
  }

  function renderActivityAndPlanStep() {
    const errorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });

    const grid = createElement("div", { className: "option-grid option-grid--two" });

    for (const focus of ACTIVITY_FOCUS_OPTIONS) {
      const isSelected = draft.activityFocus.includes(focus);
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(isSelected)
        },
        children: [
          createElement("span", { className: "option-card__title", text: focus })
        ]
      });

      btn.addEventListener("click", () => {
        const idx = draft.activityFocus.indexOf(focus);
        if (idx >= 0) {
          draft.activityFocus.splice(idx, 1);
          btn.setAttribute("aria-pressed", "false");
        } else {
          draft.activityFocus.push(focus);
          btn.setAttribute("aria-pressed", "true");
        }
        errorEl.textContent = "";
      });

      grid.append(btn);
    }

    // Plan Duration (6 months / 1 year)
    const planSelect = createFormField({
      id: "onboarding-plan-duration",
      label: "Activity Plan Duration",
      type: "select",
      value: draft.planDuration,
      options: PLAN_DURATIONS.map((p) => p.id),
      hint: PLAN_DURATION_DISCLAIMER
    });
    Array.from(planSelect.input.options).forEach((opt) => {
      const match = PLAN_DURATIONS.find((p) => p.id === opt.value);
      if (match) opt.textContent = match.label;
    });
    planSelect.input.addEventListener("change", () => {
      draft.planDuration = planSelect.input.value;
    });

    // Daily Exercise Availability (safe daily presets 15 min – 2 hours)
    const availabilitySelect = createFormField({
      id: "onboarding-availability",
      label: "How much time can you comfortably dedicate to exercise each day? (Up to 2 hours)",
      type: "select",
      value: String(draft.preferredDuration),
      options: DURATION_OPTIONS.map((d) => String(d))
    });
    Array.from(availabilitySelect.input.options).forEach((opt) => {
      opt.textContent = formatDurationLabel(Number(opt.value));
    });
    availabilitySelect.input.addEventListener("change", () => {
      draft.preferredDuration = Number(availabilitySelect.input.value);
    });

    // Mandatory Daily Walking Target Selection (3,000 / 6,000 / 10,000 steps)
    draft.includeWalking = true;
    const walkingTargetButtons = [];
    const walkingTargetGrid = createElement("div", { className: "option-grid option-grid--three" });

    for (const target of ONBOARDING_WALKING_TARGETS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(Number(draft.dailyStepTarget) === target.value)
        },
        children: [
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: target.title }),
              createElement("span", { className: "option-card__desc", text: target.description })
            ]
          })
        ]
      });

      btn.addEventListener("click", () => {
        draft.dailyStepTarget = target.value;
        for (const b of walkingTargetButtons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
      });

      walkingTargetButtons.push(btn);
      walkingTargetGrid.append(btn);
    }

    const walkingStepBlock = createElement("div", {
      className: "form-group",
      children: [
        createElement("span", {
          className: "form-label",
          text: "Daily Walking Goal (Required in Setup — How many steps per day?)"
        }),
        createElement("p", {
          className: "card-meta",
          text: "Walking is included alongside your workouts every day. Pick a comfortable daily step goal:"
        }),
        walkingTargetGrid
      ]
    });

    const activityPrefField = createFormField({
      id: "onboarding-activity-preference",
      label: "Activity Preference & Pacing Style",
      type: "select",
      value: draft.activityPreference,
      options: ACTIVITY_PREFERENCE_OPTIONS
    });
    activityPrefField.input.addEventListener("change", () => {
      draft.activityPreference = activityPrefField.input.value;
    });

    return buildStepFrame({
      title: "Focus, Duration & Daily Walking",
      subtitle: "Choose your goals, daily workout time up to 2 hours, activity style, and walking target.",
      content: [
        grid,
        errorEl,
        activityPrefField.group,
        planSelect.group,
        availabilitySelect.group,
        walkingStepBlock
      ],
      onBack: () => {
        screenIndex = 2;
        render();
      },
      onSkip: () => {
        if (draft.activityFocus.length === 0) {
          draft.activityFocus.push("Improve general fitness");
        }
        screenIndex = 4;
        render();
      },
      onContinue: () => {
        if (draft.activityFocus.length === 0) {
          errorEl.textContent = "Please select at least one activity focus (or tap Skip).";
          return;
        }
        screenIndex = 4;
        render();
      }
    });
  }

  function renderEquipmentStep() {
    const list = createElement("div", { className: "option-list" });
    const buttons = [];
    const basicItemsBox = createElement("div", { className: "form-group" });

    function syncBasicItemsBox() {
      clearElement(basicItemsBox);
      if (draft.equipment !== "Basic equipment") return;

      basicItemsBox.append(
        createElement("span", {
          className: "form-label",
          text: "Select only the basic equipment you actually own:"
        })
      );

      const grid = createElement("div", { className: "option-grid option-grid--two" });
      for (const item of BASIC_EQUIPMENT_ITEMS) {
        const isOwned = draft.ownedBasicEquipment.includes(item);
        const cb = createElement("input", {
          attrs: { type: "checkbox", id: `equip-${item}` }
        });
        cb.checked = isOwned;
        cb.addEventListener("change", () => {
          if (cb.checked) {
            if (!draft.ownedBasicEquipment.includes(item)) {
              draft.ownedBasicEquipment.push(item);
            }
          } else {
            draft.ownedBasicEquipment = draft.ownedBasicEquipment.filter(
              (x) => x !== item
            );
          }
        });

        grid.append(
          createElement("label", {
            className: "checkbox-row",
            attrs: { for: `equip-${item}` },
            children: [cb, createElement("span", { text: item })]
          })
        );
      }
      basicItemsBox.append(grid);
    }

    for (const option of EQUIPMENT_OPTIONS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draft.equipment === option.id)
        },
        children: [
          createSmallIcon(option.id),
          createElement("div", {
            className: "option-card__content",
            children: [
              createElement("span", { className: "option-card__title", text: option.label }),
              createElement("span", { className: "option-card__desc", text: option.description })
            ]
          })
        ]
      });

      btn.addEventListener("click", () => {
        draft.equipment = option.id;
        draft.trainingEnvironment =
          option.id === "Full gym equipment" ? "gym" : "home";
        for (const b of buttons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        syncModeButtons();
        syncBasicItemsBox();
      });

      buttons.push(btn);
      list.append(btn);
    }

    const modeButtons = [];
    const modeRow = createElement("div", { className: "tab-group" });
    function syncModeButtons() {
      for (const mBtn of modeButtons) {
        mBtn.setAttribute("aria-pressed", String(mBtn.dataset.mode === draft.trainingEnvironment));
      }
    }
    for (const modeOpt of [
      { id: "home", label: "Home Workout Mode" },
      { id: "gym", label: "Gym Workout Mode" }
    ]) {
      const mBtn = createElement("button", {
        className: "tab-btn",
        text: modeOpt.label,
        attrs: {
          type: "button",
          "data-mode": modeOpt.id,
          "aria-pressed": String(draft.trainingEnvironment === modeOpt.id)
        }
      });
      mBtn.addEventListener("click", () => {
        draft.trainingEnvironment = modeOpt.id;
        syncModeButtons();
      });
      modeButtons.push(mBtn);
      modeRow.append(mBtn);
    }

    const modeGroup = createElement("div", {
      className: "form-group",
      children: [
        createElement("span", { className: "form-label", text: "Preferred Training Mode" }),
        modeRow
      ]
    });

    syncBasicItemsBox();

    return buildStepFrame({
      title: "Mode & Equipment Access",
      subtitle: "Choose Home or Gym Mode and the equipment you actually have access to.",
      content: [modeGroup, list, basicItemsBox],
      onBack: () => {
        screenIndex = 3;
        render();
      },
      onSkip: () => {
        screenIndex = 5;
        render();
      },
      onContinue: () => {
        screenIndex = 5;
        render();
      }
    });
  }

  function renderSafetyStep() {
    const list = createElement("div", { className: "option-list" });
    const buttons = [];
    const cautionBox = createElement("div", { className: "notice-banner" });
    const errorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });

    function syncCautionBox() {
      clearElement(cautionBox);
      const needsCaution =
        draft.safetyStatus === "Yes, I have a concern" ||
        draft.safetyStatus === "Prefer not to say";

      if (needsCaution) {
        cautionBox.append(
          createElement("span", { className: "notice-title", text: "Important Safety Guidance" }),
          createElement("p", {
            className: "notice-text",
            text: "AVERO cannot assess injuries or medical conditions. Before starting a new exercise routine, speak with a qualified healthcare professional or trusted adult. Choose only activities that are comfortable and appropriate for you."
          })
        );
      } else {
        cautionBox.append(
          createElement("span", { className: "notice-title", text: "General Safety Reminder" }),
          createElement("p", {
            className: "notice-text",
            text: "Always stop exercising immediately if you feel sharp pain, dizziness, chest discomfort, or feel unwell."
          })
        );
      }
    }

    for (const option of SAFETY_OPTIONS) {
      const btn = createElement("button", {
        className: "option-card",
        attrs: {
          type: "button",
          "aria-pressed": String(draft.safetyStatus === option)
        },
        children: [
          createElement("span", { className: "option-card__title", text: option })
        ]
      });

      btn.addEventListener("click", () => {
        draft.safetyStatus = option;
        for (const b of buttons) {
          b.setAttribute("aria-pressed", String(b === btn));
        }
        syncCautionBox();
      });

      buttons.push(btn);
      list.append(btn);
    }

    syncCautionBox();

    const checkbox = createElement("input", {
      attrs: { type: "checkbox", id: "safety-ack-checkbox" }
    });
    checkbox.checked = draft.safetyAcknowledged;
    checkbox.addEventListener("change", () => {
      draft.safetyAcknowledged = checkbox.checked;
      errorEl.textContent = "";
    });

    const checkboxLabel = createElement("label", {
      className: "checkbox-row",
      attrs: { for: "safety-ack-checkbox" },
      children: [
        checkbox,
        createElement("span", {
          text: "I understand that AVERO is not medical advice and I will stop exercising if I feel pain, dizziness, or unwell."
        })
      ]
    });

    const mobilityComfortField = createFormField({
      id: "onboarding-mobility-comfort",
      label: "Mobility & Exercise Comfort",
      type: "select",
      value: draft.mobilityComfort,
      options: MOBILITY_COMFORT_OPTIONS,
      hint: "Helps highlight low-impact or supported variations without requiring body measurements."
    });
    mobilityComfortField.input.addEventListener("change", () => {
      draft.mobilityComfort = mobilityComfortField.input.value;
    });

    return buildStepFrame({
      title: "Mobility Comfort & Safety Check",
      subtitle:
        "Share your comfort preference and whether there is any current concern to keep in mind. Do not enter private medical details.",
      content: [mobilityComfortField.group, list, cautionBox, checkboxLabel, errorEl],
      onBack: () => {
        screenIndex = 4;
        render();
      },
      onContinue: () => {
        if (!draft.safetyAcknowledged) {
          errorEl.textContent = "Please confirm the safety acknowledgement to continue.";
          checkbox.focus();
          return;
        }
        screenIndex = 6;
        render();
      }
    });
  }

  function renderReviewStep() {
    const planLabel =
      PLAN_DURATIONS.find((p) => p.id === draft.planDuration)?.label || "6 Months";

    const charMeta = getCharacterMetadata(draft.preferredCharacter);
    const sections = [
      {
        label: "Preferred Name, Age Range & Gender",
        value: `${draft.name} · Age: ${draft.ageRange} · Gender: ${draft.gender} · 3D Model: ${charMeta.label}`,
        step: 1
      },
      {
        label: "Previous Background & Starting Level",
        value: `Background: ${draft.previousExperience} · Starting at: ${draft.experience}`,
        step: 2
      },
      {
        label: "Activity Focus, Duration & Walking",
        value: `${draft.activityFocus.join(", ")} · ${draft.activityPreference} · ${planLabel} · ${formatDurationLabel(draft.preferredDuration)}/day · ${formatNumber(draft.dailyStepTarget)} steps/day`,
        step: 3
      },
      {
        label: "Equipment Preference",
        value:
          draft.equipment === "Basic equipment" && draft.ownedBasicEquipment.length > 0
            ? `${draft.equipment} (${draft.ownedBasicEquipment.join(", ")})`
            : draft.equipment,
        step: 4
      },
      {
        label: "Mobility Comfort & Safety",
        value: `${draft.mobilityComfort} · ${draft.safetyStatus} (${draft.safetyAcknowledged ? "Acknowledged" : "Pending"})`,
        step: 5
      }
    ];

    const summaryRows = sections.map((sec) => {
      const editBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Edit",
        attrs: { type: "button", "aria-label": `Edit ${sec.label}` }
      });
      editBtn.addEventListener("click", () => {
        screenIndex = sec.step;
        render();
      });

      return createElement("div", {
        className: "review-row",
        children: [
          createElement("div", {
            className: "review-row__content",
            children: [
              createElement("span", { className: "card-meta", text: sec.label }),
              createElement("span", { className: "option-card__title", text: sec.value })
            ]
          }),
          editBtn
        ]
      });
    });

    const backBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Back",
      attrs: { type: "button" }
    });
    backBtn.addEventListener("click", () => {
      screenIndex = 5;
      render();
    });

    const completeBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Complete Setup",
      attrs: { type: "button" }
    });
    completeBtn.addEventListener("click", () => {
      saveUserProfile({
        name: draft.name,
        ageRange: draft.ageRange,
        gender: draft.gender,
        preferredCharacter: draft.preferredCharacter,
        characterFollowsGender: draft.characterFollowsGender,
        previousExperience: draft.previousExperience,
        experience: draft.experience,
        activityFocus: [...draft.activityFocus],
        activityPreference: draft.activityPreference,
        mobilityComfort: draft.mobilityComfort,
        planDuration: draft.planDuration,
        planStatus: "active",
        preferredDuration: draft.preferredDuration,
        includeWalking: true,
        dailyStepTarget: draft.dailyStepTarget,
        equipment: draft.equipment,
        ownedBasicEquipment: [...draft.ownedBasicEquipment],
        safetyStatus: draft.safetyStatus,
        safetyAcknowledged: draft.safetyAcknowledged,
        onboardingCompleted: true
      });
      setTrainingEnvironment(draft.trainingEnvironment).catch((error) => {
        logServiceError("onboarding.setTrainingEnvironment", error);
      });
      showToast(`Welcome to AVERO, ${draft.name}!`);
      onComplete();
    });

    return createElement("div", {
      className: "form-stack",
      children: [
        createElement("div", {
          children: [
            createElement("h1", { text: "Review your setup" }),
            createElement("p", {
              className: "page-subtitle",
              text: "Confirm your preferences below. Everything is stored locally on your device."
            })
          ]
        }),
        createElement("div", { children: summaryRows }),
        createElement("div", {
          className: "onboarding-actions",
          children: [
            backBtn,
            createElement("div", {
              className: "onboarding-actions__right",
              children: [completeBtn]
            })
          ]
        })
      ]
    });
  }

  function buildStepFrame({ title, subtitle, content, onBack, onSkip, onContinue }) {
    const backBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Back",
      attrs: { type: "button" }
    });
    backBtn.addEventListener("click", onBack);

    const rightButtons = [];
    if (typeof onSkip === "function") {
      const skipBtn = createElement("button", {
        className: "btn btn--ghost",
        text: "Skip",
        attrs: { type: "button" }
      });
      skipBtn.addEventListener("click", onSkip);
      rightButtons.push(skipBtn);
    }

    const continueBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Continue",
      attrs: { type: "button" }
    });
    continueBtn.addEventListener("click", onContinue);
    rightButtons.push(continueBtn);

    return createElement("div", {
      className: "form-stack",
      children: [
        createElement("div", {
          children: [
            createElement("h1", { text: title }),
            createElement("p", { className: "page-subtitle", text: subtitle })
          ]
        }),
        ...content,
        createElement("div", {
          className: "onboarding-actions",
          children: [
            backBtn,
            createElement("div", {
              className: "onboarding-actions__right",
              children: rightButtons
            })
          ]
        })
      ]
    });
  }

  render();
}
