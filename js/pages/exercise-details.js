/**
 * AVERO — Full Exercise Detail Page (#exercise-details/<exerciseId>)
 * By RaynTech
 *
 * Displays complete exercise metadata, interactive 3D visual demonstration +
 * 4-phase movement breakdown, verified/saved YouTube tutorial player alongside
 * safe fallbacks, form mistakes, safety notes, easier variations, equipment-safe
 * alternatives, and direct Add-to-Plan controls.
 */

import { createSectionHeading } from "../components/card.js";
import { createExerciseDemonstration } from "../components/exercise-demonstration.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import { getExerciseTutorialEntry } from "../data/exercise-videos.js";
import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import {
  getSavedExerciseVideoUrl,
  saveExerciseVideoPreference
} from "../services/cloud-sync.service.js";
import {
  getAllLibraryExercises,
  getExerciseById,
  isFavoriteExercise,
  toggleFavoriteExercise
} from "../services/library.service.js";
import {
  addExerciseToDay,
  getEditablePlan,
  saveEditedWorkoutPlan
} from "../services/plan-editor.service.js";
import { getUserProfile } from "../services/profile.service.js";
import { getExerciseDemonstrationSpec } from "../services/exercise-visual.service.js";
import {
  getReplacementOptions,
  getTrainingEnvironment,
  isExerciseAllowed
} from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { validateYouTubeUrl } from "../utils/validation.js";

/**
 * Open a quick dialog letting the user add `exercise` cleanly to any day's plan
 * without removing completed workout_history.
 */
export function openAddToPlanModal(exercise, profile = getUserProfile()) {
  const daySelect = createElement("select", {
    className: "form-control",
    attrs: { id: "add-plan-day-select", "aria-label": "Select day" },
    children: WEEKLY_SPLIT.map((d) =>
      createElement("option", { text: `${d.day} (${d.focus})`, attrs: { value: d.day } })
    )
  });

  const defaultSlot =
    exercise.category === "Stretching and Mobility" ? "cooldown" : "main";
  const slotSelect = createElement("select", {
    className: "form-control",
    attrs: { id: "add-plan-slot-select", "aria-label": "Select plan slot" },
    children: [
      { value: "warmup", label: "Before Workout (Warm-Up)" },
      { value: "main", label: "Main Workout Exercises" },
      { value: "cooldown", label: "After Workout (Cool-Down)" }
    ].map((opt) => {
      const el = createElement("option", { text: opt.label, attrs: { value: opt.value } });
      if (opt.value === defaultSlot) el.selected = true;
      return el;
    })
  });

  const cancelBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Cancel",
    attrs: { type: "button" }
  });
  const confirmBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Save to Plan",
    attrs: { type: "button" }
  });

  const modal = openModal({
    title: `Add ${exercise.name} to Weekly Plan`,
    subtitle: "Updates your custom weekly schedule while protecting completed history.",
    body: [
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "add-plan-day-select" },
                text: "Day of Week"
              }),
              daySelect
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "add-plan-slot-select" },
                text: "Section in Workout"
              }),
              slotSelect
            ]
          })
        ]
      })
    ],
    footerActions: [cancelBtn, confirmBtn]
  });

  cancelBtn.addEventListener("click", () => modal.close());
  confirmBtn.addEventListener("click", async () => {
    const plan = getEditablePlan(profile);
    const updated = addExerciseToDay(
      plan,
      daySelect.value,
      exercise.id,
      slotSelect.value
    );
    await saveEditedWorkoutPlan(updated, profile);
    modal.close();
    showToast(`Added ${exercise.name} to ${daySelect.value} (${slotSelect.value}).`);
  });
}

/**
 * Render full dedicated Exercise Detail Page (`#exercise-details/<id>`).
 * @param {Object} [routeParams]
 * @returns {HTMLElement}
 */
export function renderExerciseDetailsPage({ param = "" } = {}) {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();
  const mode = getTrainingEnvironment(profile);
  const allExercises = getAllLibraryExercises();

  const resolved = (param ? getExerciseById(param) : null) || allExercises[0];
  const exercise = enrichExerciseRecord(resolved);

  if (!exercise) {
    return createElement("div", {
      className: "card",
      children: [createElement("p", { text: "No exercise found." })]
    });
  }

  const hashQuery = String(window.location.hash || "").split("?")[1] || "";
  const urlTab = hashQuery ? new URLSearchParams(hashQuery).get("tab") : "";
  let activeMainTab = urlTab === "youtube" ? "youtube" : "3d";
  const demoSpec = getExerciseDemonstrationSpec(exercise);
  const ownsEquipment = isExerciseAllowed(
    exercise,
    mode === "gym" ? "Full gym equipment" : profile.equipment,
    profile.ownedBasicEquipment,
    mode
  );

  document.title = `AVERO — ${exercise.name}`;

  let isFav = isFavoriteExercise(exercise.id);
  const favBtn = createElement("button", {
    className: "btn btn--ghost btn--sm favorite-btn",
    text: isFav ? "★ Saved to Favourites" : "☆ Save Favourite",
    attrs: { type: "button", "aria-pressed": String(isFav) }
  });
  favBtn.addEventListener("click", async () => {
    const res = await toggleFavoriteExercise(exercise.id);
    isFav = res.isFavorite;
    favBtn.textContent = isFav ? "★ Saved to Favourites" : "☆ Save Favourite";
    favBtn.setAttribute("aria-pressed", String(isFav));
    showToast(isFav ? `Saved ${exercise.name} to favourites.` : `Removed ${exercise.name} from favourites.`);
  });

  const addToPlanBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "+ Add to Plan",
    attrs: { type: "button" }
  });
  addToPlanBtn.addEventListener("click", () => openAddToPlanModal(exercise, profile));

  const header = createElement("header", {
    className: "page-header",
    children: [
      createElement("div", {
        className: "btn-group mb-space-2",
        children: [
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "← Back to Exercise Library",
            attrs: { href: "#library" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Edit Weekly Plan",
            attrs: { href: "#edit-plan" }
          })
        ]
      }),
      createElement("span", {
        className: "page-eyebrow",
        text: `${exercise.muscleGroupCategory || exercise.category} · Movement Detail`
      }),
      createElement("h1", { text: exercise.name }),
      createElement("div", {
        className: "tag-list",
        children: [
          createElement("span", { className: "badge", text: exercise.difficulty }),
          createElement("span", {
            className: "badge badge--muted",
            text: `Movement Area: ${exercise.targetMuscleGroup}`
          }),
          createElement("span", {
            className: "badge badge--muted",
            text: `Equipment: ${exercise.requiredEquipmentLabel} (${exercise.equipmentTier})`
          }),
          createElement("span", {
            className: "badge badge--muted",
            text: `Support Object: ${demoSpec.supportLabel}`
          }),
          createElement("span", {
            className: "badge badge--muted",
            text: `Suggested: ${exercise.sets} × ${exercise.reps} · Rest ${exercise.restSeconds}s`
          })
        ]
      }),
      createElement("div", {
        className: "btn-group mt-space-2",
        children: [addToPlanBtn, favBtn]
      })
    ]
  });

  // Two crisp top tabs: "3D Motion" (lazy-loaded & click-to-play) and "YouTube Tutorial"
  let demoWidget = null;
  const detailTabsBar = createElement("div", {
    className: "ex-detail-tabs tab-group",
    attrs: { role: "tablist", "aria-label": "Exercise demonstration mode" }
  });
  const demoMount = createElement("div", { className: "form-stack" });

  // Right Column: YouTube Tutorial + Key Parameters + Instructions + Safety
  const tutorialMount = createElement("div", { className: "form-stack" });

  function renderVideoSection(showInline = false) {
    clearElement(tutorialMount);
    const curated = getExerciseTutorialEntry(exercise.id, exercise.name);
    const userSaved = getSavedExerciseVideoUrl(exercise.id);
    const effectiveRaw = userSaved || curated.videoUrl || "";
    const parsed = effectiveRaw ? validateYouTubeUrl(effectiveRaw) : { valid: false };
    const hasVerifiedOrSaved = parsed.valid && (Boolean(userSaved) || curated.verified);

    const actions = [];
    if (hasVerifiedOrSaved && curated.embedAllowed !== false) {
      const watchBtn = createElement("button", {
        className: "btn btn--primary",
        text: showInline ? "Hide Video Player" : "Watch Video",
        attrs: { type: "button", id: "detail-watch-video-btn" }
      });
      watchBtn.addEventListener("click", () => renderVideoSection(!showInline));
      actions.push(watchBtn);
    } else {
      actions.push(
        createElement("a", {
          className: "btn btn--primary",
          text: "Watch Video (Search YouTube)",
          attrs: {
            id: "detail-watch-video-btn",
            href: curated.youtubeSearchUrl || exercise.youtubeSearchUrl,
            target: "_blank",
            rel: "noopener noreferrer"
          }
        })
      );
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

    const customField = createFormField({
      id: "detail-save-video-input",
      label: "Save Trusted Tutorial Link (Optional)",
      type: "text",
      value: userSaved,
      placeholder: "https://www.youtube.com/watch?v=...",
      hint: "Stored cleanly per exercise without requiring a YouTube API key."
    });
    const saveLinkBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Save Tutorial Link",
      attrs: { type: "submit" }
    });
    const linkForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        customField.group,
        createElement("div", { className: "btn-group", children: [saveLinkBtn] })
      ]
    });
    linkForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const raw = customField.input.value.trim();
      if (!raw) {
        await saveExerciseVideoPreference(exercise.id, "");
        showToast("Cleared saved tutorial link.");
        renderVideoSection(false);
        return;
      }
      const check = validateYouTubeUrl(raw);
      if (!check.valid) {
        setFieldError(customField.input, customField.errorEl, check.error);
        return;
      }
      setFieldError(customField.input, customField.errorEl, "");
      await saveExerciseVideoPreference(exercise.id, check.watchUrl);
      showToast(`Saved tutorial link for ${exercise.name}.`);
      renderVideoSection(true);
    });

    const cardChildren = [
      createElement("h2", { className: "card-title", text: "YouTube Tutorial" }),
      createElement("p", {
        className: "metric-sub",
        text: hasVerifiedOrSaved
          ? userSaved
            ? `Saved Tutorial Link · Ready to play or open on YouTube`
            : `${curated.videoTitle} — Channel: ${curated.channelName}`
          : "No verified direct tutorial video is bundled yet for this exercise. Use the official search link below or save your trusted tutorial URL."
      }),
      createElement("div", { className: "btn-group", children: actions })
    ];

    if (showInline && hasVerifiedOrSaved) {
      const iframe = createElement("iframe", {
        attrs: {
          src: parsed.embedUrl,
          title: `${exercise.name} tutorial video`,
          allow:
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: "true",
          loading: "lazy"
        }
      });
      cardChildren.push(
        createElement("div", { className: "video-frame-wrap", children: [iframe] }),
        createElement("p", {
          className: "card-meta",
          text: "If playback is restricted by the video owner, click Open on YouTube above."
        })
      );
    }

    cardChildren.push(linkForm);
    tutorialMount.append(createElement("article", { className: "card form-stack", children: cardChildren }));
  }
  renderVideoSection(false);

  const alternatives = getReplacementOptions(
    exercise,
    mode === "gym" ? "Full gym equipment" : profile.equipment || "No equipment",
    profile.ownedBasicEquipment || [],
    []
  ).slice(0, 4);

  const infoCard = createElement("article", {
    className: "card form-stack",
    children: [
      createElement("h2", { className: "card-title", text: "Step-by-Step Instructions" }),
      createElement("p", {
        className: "card-meta",
        text: `Starting Position: ${exercise.startingPosition}`
      }),
      createElement("ol", {
        className: "instruction-list",
        children: (exercise.instructions || []).map((step) => createElement("li", { text: step }))
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", { className: "notice-title", text: "Posture & Breathing Cues" }),
          createElement("p", { className: "notice-text", text: `${demoSpec.postureReminder} ${exercise.breathingGuidance}` })
        ]
      }),
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("strong", { text: "Common Mistakes to Avoid" }),
          createElement("ul", {
            className: "instruction-list",
            children: (exercise.commonMistakes || []).map((m) => createElement("li", { text: m }))
          })
        ]
      }),
      createElement("ul", {
        className: "info-list",
        children: [
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Safety Notes" }),
              createElement("span", { className: "info-value", text: exercise.safetyGuidance })
            ]
          }),
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Easier Variation" }),
              createElement("span", {
                className: "info-value",
                text: exercise.easierAlternative || "Perform slower controlled tempo or reduced range."
              })
            ]
          }),
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Rest Guidance" }),
              createElement("span", {
                className: "info-value",
                text: exercise.restGuidance || `Rest ${exercise.restSeconds}s between sets cleanly.`
              })
            ]
          })
        ]
      }),
      ...(alternatives.length > 0
        ? [
            createElement("div", {
              className: "form-stack",
              children: [
                createElement("strong", { text: "Alternative Exercises" }),
                createElement("div", {
                  className: "btn-group",
                  children: alternatives.map((alt) =>
                    createElement("a", {
                      className: "btn btn--secondary btn--sm",
                      text: alt.name,
                      attrs: { href: `#exercise-details/${encodeURIComponent(alt.id)}` }
                    })
                  )
                })
              ]
            })
          ]
        : [])
    ]
  });

  const ownedBodyweightAlts = getReplacementOptions(
    exercise,
    profile.equipment || "No equipment",
    profile.ownedBasicEquipment || [],
    [exercise.id]
  ).slice(0, 3);

  const equipWarningNodes = !ownsEquipment
    ? [
        createElement("aside", {
          className: "notice-banner",
          children: [
            createElement("span", {
              className: "notice-title",
              text: "Equipment Notice: Gear Not Saved in Your Profile"
            }),
            createElement("p", {
              className: "notice-text",
              text: `${exercise.name} uses ${exercise.requiredEquipmentLabel}, which is not selected in your saved equipment settings. Use an owned-equipment alternative below or update your equipment in Profile.`
            }),
            ...(ownedBodyweightAlts.length > 0
              ? [
                  createElement("div", {
                    className: "btn-group mt-space-2",
                    children: ownedBodyweightAlts.map((alt) =>
                      createElement("a", {
                        className: "btn btn--primary btn--sm",
                        text: `Switch to ${alt.name}`,
                        attrs: { href: `#exercise-details/${encodeURIComponent(alt.id)}` }
                      })
                    )
                  })
                ]
              : [])
          ]
        })
      ]
    : [];

  const detailGrid = createElement("div", { className: "ex-detail-grid" });

  function renderDetailTabs() {
    clearElement(detailTabsBar);
    for (const tab of [
      { id: "3d", label: "3D Motion" },
      { id: "youtube", label: "YouTube Tutorial" }
    ]) {
      const tBtn = createElement("button", {
        className: "tab-btn",
        text: tab.label,
        attrs: {
          type: "button",
          role: "tab",
          "data-detail-tab": tab.id,
          "aria-pressed": String(activeMainTab === tab.id),
          "aria-selected": String(activeMainTab === tab.id)
        }
      });
      tBtn.addEventListener("click", () => {
        activeMainTab = tab.id;
        renderDetailTabs();
      });
      detailTabsBar.append(tBtn);
    }

    clearElement(detailGrid);
    if (activeMainTab === "3d") {
      if (!demoWidget || demoWidget.isDisposed()) {
        demoWidget = createExerciseDemonstration(exercise, { variant: "full" });
        clearElement(demoMount);
        demoMount.append(demoWidget.element);
      }
      detailGrid.append(
        createElement("div", { className: "form-stack", children: [demoMount] }),
        createElement("div", { className: "form-stack", children: [infoCard] })
      );
    } else {
      // Dispose 3D canvas/RAF/observer resources cleanly when switching away from 3D Motion
      if (demoWidget) {
        demoWidget.destroy();
        demoWidget = null;
        clearElement(demoMount);
      }
      detailGrid.append(
        createElement("div", { className: "form-stack", children: [tutorialMount] }),
        createElement("div", { className: "form-stack", children: [infoCard] })
      );
    }
  }
  renderDetailTabs();

  const previewMediaWrap = createElement("div", {
    className: "daily-ex-card__media ex-detail-preview-media",
    attrs: { id: "exercise-detail-preview" }
  });
  if (demoSpec.hasPreviewImage && demoSpec.previewImage?.src) {
    const previewImg = createElement("img", {
      className: "daily-ex-card__img",
      attrs: {
        src: demoSpec.previewImage.src,
        alt: demoSpec.previewImage.label || `${exercise.name} exercise posture preview`
      }
    });
    previewMediaWrap.append(previewImg);
  } else {
    previewMediaWrap.append(
      createElement("div", {
        className: "daily-ex-card__fallback",
        attrs: { "data-preview-status": "needs_attention" },
        text: `${exercise.name} · Preview photo pending verification. Use interactive 3D Motion below.`
      })
    );
  }

  const previewSection = createElement("section", {
    className: "card form-stack",
    attrs: { "aria-label": `${exercise.name} preview photograph` },
    children: [
      createElement("div", {
        className: "cluster-between",
        children: [
          createElement("h2", { className: "card-title", text: "Exercise Preview Photograph" }),
          createElement("span", {
            className: demoSpec.hasPreviewImage ? "badge badge--accent" : "badge",
            text: demoSpec.hasPreviewImage ? "Posture Preview" : "Needs Photo Verification"
          })
        ]
      }),
      previewMediaWrap
    ]
  });

  root.append(
    header,
    ...equipWarningNodes,
    previewSection,
    detailTabsBar,
    detailGrid,
    createSectionHeading("Explore More Movements"),
    createElement("div", {
      className: "btn-group",
      children: allExercises
        .filter((e) => e.id !== exercise.id && e.muscleGroupCategory === exercise.muscleGroupCategory)
        .slice(0, 6)
        .map((rel) =>
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: rel.name,
            attrs: { href: `#exercise-details/${encodeURIComponent(rel.id)}` }
          })
        )
    })
  );

  root._dispose = () => {
    if (demoWidget) {
      demoWidget.destroy();
      demoWidget = null;
    }
  };

  return root;
}
