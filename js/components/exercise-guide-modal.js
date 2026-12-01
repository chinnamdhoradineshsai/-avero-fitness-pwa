/**
 * AVERO — Exercise Form Guidance & Alternatives Modal
 * By RaynTech
 *
 * Displays structured movement guidance, inline SVG illustration, breathing cues,
 * common form mistakes, safety notes, and equipment-safe alternatives.
 */

import { enrichExerciseRecord } from "../data/exercise-details.js";
import { getExerciseTutorialEntry } from "../data/exercise-videos.js";
import {
  getSavedExerciseVideoUrl,
  saveExerciseVideoPreference
} from "../services/cloud-sync.service.js";
import {
  isFavoriteExercise,
  toggleFavoriteExercise
} from "../services/library.service.js";
import { getReplacementOptions } from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { validateYouTubeUrl } from "../utils/validation.js";
import { createExerciseDemonstration } from "./exercise-demonstration.js";
import { createFormField, setFieldError } from "./forms.js";
import { openModal } from "./modal.js";
import { showToast } from "./toast.js";

/**
 * Open a rich offline-capable form guidance modal for any exercise.
 * @param {Object} rawExercise
 * @param {Object} profile
 * @param {Object} [options]
 * @param {Function} [options.onFavoriteToggled]
 */
export function openExerciseGuideModal(rawExercise, profile = {}, options = {}) {
  const exercise = enrichExerciseRecord(rawExercise);
  if (!exercise) return;

  const alternatives = getReplacementOptions(
    exercise,
    profile.equipment || "No equipment",
    profile.ownedBasicEquipment || [],
    []
  ).slice(0, 4);

  const favBtn = createElement("button", {
    className: "btn btn--ghost btn--sm favorite-btn",
    text: isFavoriteExercise(exercise.id) ? "★ Saved to Favourites" : "☆ Save Favourite",
    attrs: {
      type: "button",
      "aria-pressed": String(isFavoriteExercise(exercise.id))
    }
  });

  favBtn.addEventListener("click", async () => {
    const res = await toggleFavoriteExercise(exercise.id);
    favBtn.setAttribute("aria-pressed", String(res.isFavorite));
    favBtn.textContent = res.isFavorite ? "★ Saved to Favourites" : "☆ Save Favourite";
    showToast(res.isFavorite ? `Saved ${exercise.name} to favourites.` : `Removed ${exercise.name} from favourites.`);
    if (typeof options.onFavoriteToggled === "function") {
      options.onFavoriteToggled(res);
    }
  });

  const altNodes = alternatives.length > 0
    ? [
        createElement("div", {
          className: "form-stack",
          children: [
            createElement("strong", { text: "Equipment-Safe Alternatives" }),
            createElement("div", {
              className: "btn-group",
              children: alternatives.map((alt) => {
                const altBtn = createElement("button", {
                  className: "btn btn--secondary btn--sm",
                  text: alt.name,
                  attrs: { type: "button" }
                });
                altBtn.addEventListener("click", () => {
                  closeModalAndOpenAlt(alt);
                });
                return altBtn;
              })
            })
          ]
        })
      ]
    : [];

  let modalHandle = null;
  let activeDemo = null;
  function closeModalAndOpenAlt(nextAlt) {
    modalHandle?.close();
    openExerciseGuideModal(nextAlt, profile, options);
  }

  let activeModalTab = options.initialTab === "youtube" ? "youtube" : "3d";
  const modalTabsRow = createElement("div", {
    className: "tab-group",
    attrs: { role: "tablist", "aria-label": "Demonstration viewer tabs" }
  });
  const demoMount = createElement("div", { className: "form-stack" });
  const tutorialMount = createElement("div", { className: "form-stack" });

  function renderModalTabState() {
    clearElement(modalTabsRow);
    for (const tab of [
      { id: "3d", label: "3D Motion" },
      { id: "youtube", label: "YouTube Tutorial" }
    ]) {
      const btn = createElement("button", {
        className: activeModalTab === tab.id ? "tab-btn" : "tab-btn",
        text: tab.label,
        attrs: {
          type: "button",
          role: "tab",
          "data-guide-tab": tab.id,
          "aria-pressed": String(activeModalTab === tab.id),
          "aria-selected": String(activeModalTab === tab.id)
        }
      });
      btn.addEventListener("click", () => {
        activeModalTab = tab.id;
        renderModalTabState();
      });
      modalTabsRow.append(btn);
    }

    if (activeModalTab === "3d") {
      tutorialMount.hidden = true;
      demoMount.hidden = false;
      if (!activeDemo) {
        activeDemo = createExerciseDemonstration(exercise, { variant: "compact" });
        clearElement(demoMount);
        demoMount.append(activeDemo.element);
      }
    } else {
      if (activeDemo) {
        activeDemo.destroy();
        activeDemo = null;
        clearElement(demoMount);
      }
      demoMount.hidden = true;
      tutorialMount.hidden = false;
    }
  }

  const tutorialSection = createElement("div", { className: "form-stack" });

  function renderTutorialSection(showInlinePlayer = false) {
    clearElement(tutorialSection);
    const curated = getExerciseTutorialEntry(exercise.id, exercise.name);
    const userSaved = getSavedExerciseVideoUrl(exercise.id);
    const effectiveRaw = userSaved || curated.videoUrl || "";
    const parsed = effectiveRaw ? validateYouTubeUrl(effectiveRaw) : { valid: false };
    const hasVerifiedOrSaved = parsed.valid && (Boolean(userSaved) || curated.verified);

    const statusLine = hasVerifiedOrSaved
      ? userSaved
        ? "Saved favourite tutorial link ready"
        : `${curated.videoTitle} — ${curated.channelName}`
      : "Tutorial not available yet";

    const actions = [];
    if (hasVerifiedOrSaved && curated.embedAllowed !== false) {
      const watchBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: showInlinePlayer ? "Hide Tutorial Player" : "Watch Tutorial",
        attrs: { type: "button" }
      });
      watchBtn.addEventListener("click", () => renderTutorialSection(!showInlinePlayer));
      actions.push(watchBtn);
    }

    if (hasVerifiedOrSaved) {
      actions.push(
        createElement("a", {
          className: "btn btn--secondary btn--sm",
          text: "Open on YouTube",
          attrs: {
            href: parsed.watchUrl,
            target: "_blank",
            rel: "noopener noreferrer"
          }
        })
      );
    }

    actions.push(
      createElement("a", {
        className: "btn btn--ghost btn--sm",
        text: "Find Demonstration on YouTube",
        attrs: {
          href: curated.youtubeSearchUrl || exercise.youtubeSearchUrl,
          target: "_blank",
          rel: "noopener noreferrer"
        }
      })
    );

    const customField = createFormField({
      id: `guide-video-${exercise.id}`,
      label: "Save Your Favourite Tutorial Link",
      type: "text",
      value: userSaved,
      placeholder: "https://www.youtube.com/watch?v=...",
      hint: "Save a verified YouTube link for quick replay inside AVERO (no API key required)."
    });
    const saveLinkBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Save Tutorial Link",
      attrs: { type: "submit" }
    });
    const customForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        customField.group,
        createElement("div", { className: "btn-group", children: [saveLinkBtn] })
      ]
    });
    customForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const raw = customField.input.value.trim();
      if (!raw) {
        await saveExerciseVideoPreference(exercise.id, "");
        showToast("Cleared saved tutorial link.");
        renderTutorialSection(false);
        return;
      }
      const check = validateYouTubeUrl(raw);
      if (!check.valid) {
        setFieldError(customField.input, customField.errorEl, check.error);
        return;
      }
      setFieldError(customField.input, customField.errorEl, "");
      await saveExerciseVideoPreference(exercise.id, check.watchUrl);
      showToast(`Saved favourite tutorial for ${exercise.name}.`);
      renderTutorialSection(true);
    });

    const boxChildren = [
      createElement("span", { className: "notice-title", text: "Video Tutorial & Demonstration" }),
      createElement("p", {
        className: "notice-text",
        text: statusLine
      }),
      createElement("div", { className: "btn-group", children: actions })
    ];

    if (showInlinePlayer && hasVerifiedOrSaved) {
      boxChildren.push(
        createElement("div", {
          className: "video-frame-wrap",
          children: [
            createElement("iframe", {
              attrs: {
                src: parsed.embedUrl,
                title: `${exercise.name} tutorial video`,
                allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
                allowfullscreen: "true",
                loading: "lazy"
              }
            })
          ]
        })
      );
    }

    boxChildren.push(customForm);
    tutorialSection.append(
      createElement("div", {
        className: "notice-banner",
        children: boxChildren
      })
    );
  }
  renderTutorialSection(false);
  tutorialMount.append(tutorialSection);
  renderModalTabState();

  const content = createElement("div", {
    className: "form-stack",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            className: "tag-list",
            children: [
              createElement("span", { className: "badge", text: exercise.difficulty }),
              createElement("span", { className: "badge badge--muted", text: exercise.muscleGroupCategory || exercise.category }),
              createElement("span", { className: "badge badge--muted", text: exercise.equipmentTier }),
              createElement("span", {
                className: "badge badge--muted",
                text: exercise.environment === "gym" ? "Gym Mode" : "Home & Gym"
              })
            ]
          }),
          favBtn
        ]
      }),
      modalTabsRow,
      demoMount,
      tutorialMount,
      createElement("p", {
        className: "card-meta",
        text: `Target Muscles: ${exercise.targetMuscleGroup} · Equipment: ${exercise.requiredEquipmentLabel} · Recommended: ${exercise.sets} × ${exercise.reps} · Rest ${exercise.restSeconds}s`
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: "Starting Position" }),
          createElement("p", { className: "notice-text", text: exercise.startingPosition })
        ]
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: "Movement Explanation" }),
          createElement("p", { className: "notice-text", text: exercise.movementExplanation })
        ]
      }),
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("strong", { text: "Step-by-Step Instructions" }),
          createElement("ol", {
            className: "instruction-list",
            children: (exercise.instructions || []).map((step) =>
              createElement("li", { text: step })
            )
          })
        ]
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: "Breathing Guidance" }),
          createElement("p", { className: "notice-text", text: exercise.breathingGuidance })
        ]
      }),
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("strong", { text: "Common Form Mistakes to Avoid" }),
          createElement("ul", {
            className: "instruction-list",
            children: (exercise.commonMistakes || []).map((mistake) =>
              createElement("li", { text: mistake })
            )
          })
        ]
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: "Safety Precautions & Easier Option" }),
          createElement("p", {
            className: "notice-text",
            text: `${exercise.safetyGuidance} Easier variation: ${exercise.easierAlternative}`
          })
        ]
      }),
      ...altNodes
    ]
  });

  const closeActionBtn = createElement("button", {
    className: typeof options.onAddToPlan === "function" ? "btn btn--ghost" : "btn btn--primary",
    text: "Close Guide",
    attrs: { type: "button" }
  });
  closeActionBtn.addEventListener("click", () => modalHandle?.close());

  const fullDetailLink = createElement("a", {
    className: "btn btn--secondary",
    text: "Open Full Detail View",
    attrs: { href: `#exercise-details/${encodeURIComponent(exercise.id)}` }
  });
  fullDetailLink.addEventListener("click", () => modalHandle?.close());

  const footerActions = [closeActionBtn, fullDetailLink];
  if (typeof options.onAddToPlan === "function") {
    const addBtn = createElement("button", {
      className: "btn btn--primary",
      text: options.addLabel || "Add to Plan",
      attrs: { type: "button" }
    });
    addBtn.addEventListener("click", () => {
      modalHandle?.close();
      options.onAddToPlan(exercise);
    });
    footerActions.push(addBtn);
  }

  modalHandle = openModal({
    title: exercise.name,
    subtitle: `${exercise.category} · ${exercise.targetMuscleGroup}`,
    body: content,
    footerActions,
    onClose: () => {
      if (activeDemo) {
        activeDemo.destroy();
        activeDemo = null;
      }
    }
  });
}
