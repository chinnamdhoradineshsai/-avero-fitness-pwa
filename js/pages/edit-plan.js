/**
 * AVERO — Permanent Weekly Plan Editor Page (#edit-plan)
 * By RaynTech
 *
 * Allows users to inspect and edit every weekday of their workout plan:
 * add/remove/replace/rearrange exercises, attach warm-up & cool-down stretches,
 * switch Home vs Gym or update owned equipment, preview the full week,
 * save to Supabase, and restore their previous snapshot — never losing workout_history.
 */

import { createSectionHeading } from "../components/card.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { openExperienceReviewModal } from "../components/experience-review-modal.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getExercisePreviewImage } from "../services/exercise-visual.service.js";
import {
  filterLibraryExercises,
  getAllLibraryExercises,
  LIBRARY_DIFFICULTIES,
  LIBRARY_EQUIPMENT_TIERS,
  LIBRARY_MOVEMENT_GROUPS
} from "../services/library.service.js";
import {
  addExerciseToDay,
  buildDefaultEditablePlan,
  getEditablePlan,
  getPlanFocusChoices,
  getPreviousPlanSnapshot,
  getSavedAlternativesForExercise,
  removeExerciseFromDay,
  reorderExerciseInDay,
  replaceExerciseInDay,
  resolveDayExercises,
  restorePreviousWorkoutPlan,
  saveEditedWorkoutPlan,
  saveExerciseAlternativeChoice,
  updateDayPlanMeta
} from "../services/plan-editor.service.js";
import {
  BASIC_EQUIPMENT_ITEMS,
  EQUIPMENT_OPTIONS,
  getUserProfile,
  saveUserProfile
} from "../services/profile.service.js";
import {
  buildWorkoutSession,
  getIntelligentReplacementOptions,
  getLocalWeekdayName,
  getTrainingEnvironment,
  isExerciseAllowed,
  saveActiveSession,
  setTrainingEnvironment
} from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";

function createPreviewThumbRow(ex, tagLabel, actionNodes, compatible = true) {
  const preview = getExercisePreviewImage(ex);
  const thumbNode = preview?.src
    ? createElement("img", {
        className: "ep-candidate-thumb",
        attrs: { src: preview.src, alt: preview.label || ex.name, loading: "lazy" }
      })
    : createElement("div", {
        className: "ep-candidate-thumb daily-ex-card__fallback",
        text: "3D Motion"
      });

  const compatBadge = createElement("span", {
    className: compatible ? "badge badge--accent" : "badge",
    text: compatible ? "Compatible" : ex.equipmentTier || "Equipment needed"
  });

  const firstCue =
    (Array.isArray(ex.instructions) && ex.instructions[0]) ||
    ex.guidance ||
    "Controlled technique and breathing.";

  return createElement("div", {
    className: "ep-candidate-row",
    children: [
      thumbNode,
      createElement("div", {
        className: "ep-candidate-info",
        children: [
          createElement("div", {
            className: "cluster",
            children: [
              createElement("span", {
                className: "plan-exercise-row__name",
                text: ex.name
              }),
              compatBadge
            ]
          }),
          createElement("span", {
            className: "plan-exercise-row__meta",
            text: `${tagLabel} · ${ex.targetMuscleGroup} · ${ex.sets || 2}×${ex.reps || "8–12"} · ${ex.difficulty}`
          }),
          createElement("span", {
            className: "card-meta",
            text: firstCue
          })
        ]
      }),
      createElement("div", {
        className: "btn-group",
        children: actionNodes
      })
    ]
  });
}

/**
 * Render the permanent #edit-plan workspace.
 * @returns {HTMLElement}
 */
export function renderEditPlanPage({ param = "" } = {}) {
  const root = createElement("div", { className: "form-stack" });
  let profile = getUserProfile();
  let draftPlan = getEditablePlan(profile);
  const requestedDay = WEEKLY_SPLIT.find(
    (s) => s.day.toLowerCase() === String(param || "").trim().toLowerCase()
  )?.day;
  const todayDay = getLocalWeekdayName(new Date());
  let selectedDay = requestedDay || (WEEKLY_SPLIT.some((s) => s.day === todayDay) ? todayDay : WEEKLY_SPLIT[0].day);
  let hasUnsavedChanges = false;
  let targetSlot = "main"; // "warmup" | "main" | "cooldown"

  const searchFilters = {
    search: "",
    movementGroup: "All",
    equipmentTier: "All",
    difficulty: "All"
  };

  const allLibrary = getAllLibraryExercises();

  const header = createElement("header", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Adaptive Plan Studio" }),
      createElement("h1", { text: "Edit Workout Plan" }),
      createElement("p", {
        className: "page-subtitle",
        text: "Customize exercises, warm-up and cool-down stretches, order, and equipment. Completed workout history is always protected."
      })
    ]
  });

  const actionBar = createElement("div", { className: "btn-group" });
  const dayTabsMount = createElement("div", {
    className: "edit-plan-days",
    attrs: { role: "tablist", "aria-label": "Select day of the week" }
  });
  const editorColumn = createElement("div", { className: "form-stack" });
  const browserColumn = createElement("div", { className: "form-stack" });
  const equipmentCardMount = createElement("section", {
    className: "card",
    attrs: { "aria-label": "Equipment & workout mode controls" }
  });

  const shell = createElement("div", {
    className: "edit-plan-shell",
    children: [editorColumn, browserColumn]
  });

  function markChanged() {
    hasUnsavedChanges = true;
    renderActionBar();
    renderDayTabs();
    renderDayEditor();
  }

  function openWeeklyPreviewModal() {
    const rows = WEEKLY_SPLIT.map((split) => {
      const dp = draftPlan.days[split.day];
      const resolved = resolveDayExercises(dp);
      const totalItems =
        resolved.warmup.length + resolved.main.length + resolved.cooldown.length;

      return createElement("div", {
        className: "review-row",
        children: [
          createElement("div", {
            className: "review-row__content",
            children: [
              createElement("span", {
                className: "card-meta",
                text: `${split.day} · ${dp.isRest ? "Rest Day" : `${totalItems} movements (${resolved.warmup.length} warm-up, ${resolved.main.length} main, ${resolved.cooldown.length} cool-down)`}`
              }),
              createElement("span", {
                className: "option-card__title",
                text: dp.focus
              }),
              ...(resolved.main.length > 0
                ? [
                    createElement("span", {
                      className: "card-meta",
                      text: resolved.main.map((ex) => ex.name).join(" · ")
                    })
                  ]
                : [])
            ]
          })
        ]
      });
    });

    const closeBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Done Previewing",
      attrs: { type: "button" }
    });
    const modal = openModal({
      title: "Updated Weekly Schedule Preview",
      subtitle: hasUnsavedChanges
        ? "Showing your draft edits (click Save Plan Changes to apply)."
        : "Showing your saved AVERO weekly plan.",
      body: [createElement("div", { className: "form-stack", children: rows })],
      footerActions: [closeBtn]
    });
    closeBtn.addEventListener("click", () => modal.close());
  }

  function openReplaceExerciseModal(slotKey, index, currentExercise) {
    const mode = getTrainingEnvironment(profile);
    const savedIds = getSavedAlternativesForExercise(currentExercise.id);
    const intelligent = getIntelligentReplacementOptions(
      currentExercise,
      { ...profile, trainingEnvironment: mode },
      []
    );

    const byId = new Map(allLibrary.map((ex) => [ex.id, ex]));
    const prioritized = [];
    const seen = new Set();

    const effEquip = mode === "gym" ? "Full gym equipment" : profile.equipment;
    for (const sid of savedIds) {
      const found = byId.get(sid);
      if (found && !seen.has(found.id) && isExerciseAllowed(found, effEquip, profile.ownedBasicEquipment, mode)) {
        seen.add(found.id);
        prioritized.push({ ex: found, tag: "Saved Alternative" });
      }
    }
    for (const item of intelligent) {
      const candEx = item?.exercise || item;
      if (candEx?.id && !seen.has(candEx.id)) {
        seen.add(candEx.id);
        prioritized.push({
          ex: candEx,
          tag: item.reasonSummary || "Matched Target & Equipment"
        });
      }
    }

    const listHost = createElement("div", { className: "plan-catalog-list" });
    const searchInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "search",
        placeholder: "Search any replacement exercise..."
      }
    });

    const closeBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel",
      attrs: { type: "button" }
    });

    const modal = openModal({
      title: `Replace ${currentExercise.name}`,
      subtitle: `${currentExercise.targetMuscleGroup} · Choose a compatible alternative`,
      body: [searchInput, listHost],
      footerActions: [closeBtn]
    });
    closeBtn.addEventListener("click", () => modal.close());

    function renderCandidates() {
      clearElement(listHost);
      const q = searchInput.value.trim().toLowerCase();
      let items = prioritized;
      if (q) {
        const effEquip = mode === "gym" ? "Full gym equipment" : profile.equipment;
        items = allLibrary
          .filter(
            (ex) =>
              ex.id !== currentExercise.id &&
              isExerciseAllowed(ex, effEquip, profile.ownedBasicEquipment, mode) &&
              (`${ex.name} ${ex.targetMuscleGroup} ${ex.category}`.toLowerCase().includes(q))
          )
          .map((ex) => ({ ex, tag: ex.category }));
      }

      if (items.length === 0) {
        listHost.append(
          createElement("p", {
            className: "card-meta",
            text: "No compatible replacements matched that search. Check your equipment tier if you want gym alternatives."
          })
        );
        return;
      }

      for (const { ex, tag } of items.slice(0, 24)) {
        const selectBtn = createElement("button", {
          className: "btn btn--primary btn--sm",
          text: "Use This",
          attrs: { type: "button", "data-use-replacement": ex.id }
        });
        selectBtn.addEventListener("click", async () => {
          draftPlan = replaceExerciseInDay(draftPlan, selectedDay, index, ex.id, slotKey);
          await saveExerciseAlternativeChoice(currentExercise.id, ex.id);
          modal.close();
          showToast(`Replaced with ${ex.name} on ${selectedDay}. Click Save Plan Changes to keep.`);
          markChanged();
        });

        listHost.append(createPreviewThumbRow(ex, tag, [selectBtn], true));
      }
    }

    searchInput.addEventListener("input", renderCandidates);
    renderCandidates();
  }

  function renderActionBar() {
    clearElement(actionBar);
    const hasSnapshot = Boolean(getPreviousPlanSnapshot());

    const saveBtn = createElement("button", {
      className: "btn btn--primary",
      text: hasUnsavedChanges ? "Save Plan Changes *" : "Save Plan Changes",
      attrs: { type: "button", id: "edit-plan-save-btn" }
    });
    saveBtn.addEventListener("click", async () => {
      const res = await saveEditedWorkoutPlan(draftPlan, profile);
      hasUnsavedChanges = false;
      renderActionBar();
      showToast(
        res.synced
          ? "Workout plan saved & synced to Supabase! History preserved."
          : "Workout plan saved locally! Completed workout history preserved."
      );
    });

    const previewBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Preview Weekly Schedule",
      attrs: { type: "button", id: "edit-plan-preview-btn" }
    });
    previewBtn.addEventListener("click", openWeeklyPreviewModal);

    const restoreBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Restore Previous Plan",
      attrs: {
        type: "button",
        id: "edit-plan-restore-btn",
        ...(hasSnapshot ? {} : { title: "Save at least one edit to create a restore point" })
      }
    });
    restoreBtn.disabled = !hasSnapshot;
    restoreBtn.addEventListener("click", async () => {
      const res = await restorePreviousWorkoutPlan(profile);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      draftPlan = res.plan;
      hasUnsavedChanges = false;
      renderActionBar();
      renderDayTabs();
      renderDayEditor();
      showToast("Restored your previous workout plan cleanly.");
    });

    const resetDefaultBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Generate Adaptive Default",
      attrs: { type: "button" }
    });
    resetDefaultBtn.addEventListener("click", () => {
      draftPlan = buildDefaultEditablePlan(profile);
      showToast("Loaded adaptive default split. Save changes to apply.");
      markChanged();
    });

    const reviewExpBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Review Experience Level",
      attrs: { type: "button" }
    });
    reviewExpBtn.addEventListener("click", () => {
      openExperienceReviewModal({
        reviewType: "manual",
        onPlanUpdated: () => {
          profile = getUserProfile();
          renderEquipmentCard();
          renderCatalogBrowser();
        }
      });
    });

    const discardBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel Changes",
      attrs: { type: "button", id: "edit-plan-discard-btn" }
    });
    discardBtn.hidden = !hasUnsavedChanges;
    discardBtn.addEventListener("click", () => {
      draftPlan = getEditablePlan(profile);
      hasUnsavedChanges = false;
      renderActionBar();
      renderDayTabs();
      renderDayEditor();
      showToast("Unsaved plan edits cancelled.");
    });

    actionBar.append(
      saveBtn,
      discardBtn,
      previewBtn,
      restoreBtn,
      resetDefaultBtn,
      reviewExpBtn,
      createElement("a", {
        className: "btn btn--secondary",
        text: "Back to Daily Workout",
        attrs: { href: "#workouts" }
      }),
      createElement("a", {
        className: "btn btn--ghost",
        text: "3D Exercise Library",
        attrs: { href: "#library" }
      }),
      createElement("a", {
        className: "btn btn--ghost",
        text: "Stretching Library",
        attrs: { href: "#stretching" }
      })
    );
  }

  function renderDayTabs() {
    clearElement(dayTabsMount);
    for (const split of WEEKLY_SPLIT) {
      const dayPlan = draftPlan.days[split.day];
      const active = split.day === selectedDay;
      const btn = createElement("button", {
        className: "edit-plan-day-btn",
        attrs: {
          type: "button",
          role: "tab",
          "aria-selected": String(active),
          "aria-pressed": String(active)
        },
        children: [
          createElement("span", {
            className: "edit-plan-day-btn__name",
            text: split.day
          }),
          createElement("span", {
            className: "edit-plan-day-btn__focus",
            text: dayPlan.isRest
              ? "Rest"
              : `${dayPlan.focus} (${(dayPlan.exerciseIds || []).length})`
          })
        ]
      });
      btn.addEventListener("click", () => {
        selectedDay = split.day;
        renderDayTabs();
        renderDayEditor();
      });
      dayTabsMount.append(btn);
    }
  }

  function renderSlotSection(title, slotKey, exercises, hintText) {
    const slotCard = createElement("div", { className: "plan-slot-card" });

    const setAddTargetBtn = createElement("button", {
      className: targetSlot === slotKey ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
      text: targetSlot === slotKey ? "Adding Here" : "+ Target This Slot",
      attrs: { type: "button" }
    });
    setAddTargetBtn.addEventListener("click", () => {
      targetSlot = slotKey;
      renderDayEditor();
      renderCatalogBrowser();
    });

    slotCard.append(
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("h3", { className: "card-title", text: title }),
              createElement("p", { className: "card-meta", text: hintText })
            ]
          }),
          setAddTargetBtn
        ]
      })
    );

    if (exercises.length === 0) {
      slotCard.append(
        createElement("p", {
          className: "card-meta",
          text: "No exercises added in this section yet. Use the search list to add one."
        })
      );
      return slotCard;
    }

    exercises.forEach((ex, index) => {
      const upBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "↑",
        attrs: { type: "button", "aria-label": `Move ${ex.name} up` }
      });
      upBtn.disabled = index === 0;
      upBtn.addEventListener("click", () => {
        draftPlan = reorderExerciseInDay(draftPlan, selectedDay, index, index - 1, slotKey);
        markChanged();
      });

      const downBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "↓",
        attrs: { type: "button", "aria-label": `Move ${ex.name} down` }
      });
      downBtn.disabled = index === exercises.length - 1;
      downBtn.addEventListener("click", () => {
        draftPlan = reorderExerciseInDay(draftPlan, selectedDay, index, index + 1, slotKey);
        markChanged();
      });

      const infoBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Info",
        attrs: { type: "button" }
      });
      infoBtn.addEventListener("click", () => {
        openExerciseGuideModal(ex);
      });

      const replaceBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Replace",
        attrs: { type: "button" }
      });
      replaceBtn.addEventListener("click", () => {
        openReplaceExerciseModal(slotKey, index, ex);
      });

      const removeBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Remove",
        attrs: { type: "button" }
      });
      removeBtn.addEventListener("click", () => {
        const confirmBtn = createElement("button", {
          className: "btn btn--danger",
          text: "Confirm Remove",
          attrs: { type: "button", id: "confirm-remove-exercise-btn" }
        });
        const cancelBtn = createElement("button", {
          className: "btn btn--ghost",
          text: "Cancel",
          attrs: { type: "button" }
        });
        const modal = openModal({
          title: `Remove ${ex.name}?`,
          subtitle: `Remove from ${selectedDay}'s workout? Completed workout history will not be affected.`,
          body: [],
          footerActions: [cancelBtn, confirmBtn]
        });
        cancelBtn.addEventListener("click", () => modal.close());
        confirmBtn.addEventListener("click", () => {
          modal.close();
          draftPlan = removeExerciseFromDay(draftPlan, selectedDay, index, slotKey);
          showToast(`Removed ${ex.name} from ${selectedDay}.`);
          markChanged();
        });
      });

      slotCard.append(
        createElement("div", {
          className: "plan-exercise-row",
          children: [
            createElement("div", {
              className: "plan-exercise-row__info",
              children: [
                createElement("span", {
                  className: "plan-exercise-row__name",
                  text: `${index + 1}. ${ex.name}`
                }),
                createElement("span", {
                  className: "plan-exercise-row__meta",
                  text: `${ex.targetMuscleGroup} · ${ex.sets} × ${ex.reps} · ${ex.equipmentTier}`
                })
              ]
            }),
            createElement("div", {
              className: "btn-group",
              children: [upBtn, downBtn, infoBtn, replaceBtn, removeBtn]
            })
          ]
        })
      );
    });

    return slotCard;
  }

  function renderDayEditor() {
    clearElement(editorColumn);
    const dayPlan = draftPlan.days[selectedDay];
    const resolved = resolveDayExercises(dayPlan);

    const focusSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "edit-plan-focus-select", "aria-label": "Day workout focus" },
      children: getPlanFocusChoices().map((choice) => {
        const opt = createElement("option", {
          text: choice,
          attrs: { value: choice }
        });
        if (choice === dayPlan.focus) opt.selected = true;
        return opt;
      })
    });
    if (!getPlanFocusChoices().includes(dayPlan.focus)) {
      const customOpt = createElement("option", {
        text: dayPlan.focus,
        attrs: { value: dayPlan.focus }
      });
      customOpt.selected = true;
      focusSelect.prepend(customOpt);
    }

    focusSelect.addEventListener("change", () => {
      const nextFocus = focusSelect.value;
      draftPlan = updateDayPlanMeta(draftPlan, selectedDay, {
        focus: nextFocus,
        isRest: nextFocus === "Rest" || nextFocus === "Rest, Recovery & Gentle Mobility"
      });
      markChanged();
    });

    const restToggle = createCustomCheckbox({
      id: "edit-plan-rest-toggle",
      label: "Mark this day as a Rest & Recovery Day",
      checked: Boolean(dayPlan.isRest),
      onChange: (checked) => {
        draftPlan = updateDayPlanMeta(draftPlan, selectedDay, {
          isRest: checked,
          focus: checked ? "Rest" : WEEKLY_SPLIT.find((d) => d.day === selectedDay)?.focus || "Full Body"
        });
        markChanged();
      }
    });

    const startDayBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Start This Day Now",
      attrs: { type: "button" }
    });
    startDayBtn.disabled = Boolean(dayPlan.isRest);
    startDayBtn.addEventListener("click", () => {
      const built = buildWorkoutSession({
        day: selectedDay,
        focus: dayPlan.focus,
        durationMinutes: profile.preferredDuration || 30,
        experience: profile.experience,
        equipment: profile.equipment,
        ownedBasicEquipment: profile.ownedBasicEquipment,
        mobilityComfort: profile.mobilityComfort,
        customDayPlan: dayPlan
      });
      saveActiveSession(built);
      window.location.hash = "#session";
    });

    editorColumn.append(
      createElement("article", {
        className: "card form-stack",
        children: [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("div", {
                children: [
                  createElement("h2", {
                    className: "card-title",
                    text: `${selectedDay} Schedule`
                  }),
                  createElement("p", {
                    className: "card-meta",
                    text: dayPlan.isRest
                      ? "Rest days support recovery and are never treated as missed."
                      : `${resolved.warmup.length} warm-up · ${resolved.main.length} main · ${resolved.cooldown.length} cool-down`
                  })
                ]
              }),
              startDayBtn
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "edit-plan-focus-select" },
                text: "Day Focus"
              }),
              focusSelect
            ]
          }),
          restToggle.element,
          ...(dayPlan.isRest
            ? [
                createElement("p", {
                  className: "notice-text",
                  text: "You can still add optional gentle cool-down stretches below or switch off Rest Day to customize exercises."
                })
              ]
            : [
                renderSlotSection(
                  "Warm-Up Stretches & Activation",
                  "warmup",
                  resolved.warmup,
                  "3–5 min gentle preparation before main exercises."
                ),
                renderSlotSection(
                  "Main Workout Exercises",
                  "main",
                  resolved.main,
                  "Core exercises in exact playback order."
                )
              ]),
          renderSlotSection(
            "Cool-Down Stretching & Mobility",
            "cooldown",
            resolved.cooldown,
            "3–5 min relaxed post-session stretching."
          )
        ]
      })
    );
  }

  function renderCatalogBrowser() {
    clearElement(browserColumn);

    const searchInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "search",
        id: "edit-plan-search",
        value: searchFilters.search,
        placeholder: "Search push-ups, squats, marching, stretches..."
      }
    });

    const slotSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "edit-plan-target-slot", "aria-label": "Target workout slot" },
      children: [
        { value: "warmup", label: "Add to Warm-Up" },
        { value: "main", label: "Add to Main Workout" },
        { value: "cooldown", label: "Add to Cool-Down Stretching" }
      ].map((optData) => {
        const opt = createElement("option", {
          text: optData.label,
          attrs: { value: optData.value }
        });
        if (targetSlot === optData.value) opt.selected = true;
        return opt;
      })
    });
    slotSelect.addEventListener("change", () => {
      targetSlot = slotSelect.value;
      renderDayEditor();
    });

    const buildSelect = (id, label, items, currentValue, onChange) => {
      const sel = createElement("select", {
        className: "form-control",
        attrs: { id, "aria-label": label },
        children: items.map((item) => {
          const val = typeof item === "string" ? item : item.value;
          const lbl = typeof item === "string" ? item : item.label;
          const opt = createElement("option", { text: lbl, attrs: { value: val } });
          if (val === currentValue) opt.selected = true;
          return opt;
        })
      });
      sel.addEventListener("change", () => onChange(sel.value));
      return createElement("div", {
        className: "form-group",
        children: [
          createElement("label", { className: "form-label", attrs: { for: id }, text: label }),
          sel
        ]
      });
    };

    const listContainer = createElement("div", { className: "plan-catalog-list" });
    const countMeta = createElement("p", { className: "card-meta" });

    function refreshCatalogList() {
      clearElement(listContainer);
      const matches = filterLibraryExercises(
        allLibrary,
        {
          ...searchFilters,
          onlyMyEquipment: false
        },
        profile
      );

      countMeta.textContent = `${matches.length} exercise${matches.length === 1 ? "" : "s"} found · Adding to ${selectedDay} (${targetSlot})`;

      if (matches.length === 0) {
        listContainer.append(
          createElement("p", {
            className: "card-meta",
            text: "No matching exercises found. Try clearing filters."
          })
        );
        return;
      }

      for (const ex of matches.slice(0, 35)) {
        const infoBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Details",
          attrs: { type: "button" }
        });
        infoBtn.addEventListener("click", () => {
          openExerciseGuideModal(ex, {
            addLabel: `Add to ${selectedDay}`,
            onAddToPlan: (item) => {
              const autoSlot =
                item.category === "Stretching and Mobility" && targetSlot === "main"
                  ? "cooldown"
                  : targetSlot;
              draftPlan = addExerciseToDay(draftPlan, selectedDay, item.id, autoSlot);
              showToast(`Added ${item.name} to ${selectedDay} (${autoSlot}).`);
              markChanged();
            }
          });
        });

        const addBtn = createElement("button", {
          className: "btn btn--primary btn--sm",
          text: "+ Add",
          attrs: { type: "button" }
        });
        addBtn.addEventListener("click", () => {
          draftPlan = addExerciseToDay(draftPlan, selectedDay, ex.id, targetSlot);
          showToast(`Added ${ex.name} to ${selectedDay} (${targetSlot}).`);
          markChanged();
        });

        const mode = getTrainingEnvironment(profile);
        const effEquip = mode === "gym" ? "Full gym equipment" : profile.equipment;
        const compatible = isExerciseAllowed(ex, effEquip, profile.ownedBasicEquipment, mode);

        listContainer.append(
          createPreviewThumbRow(
            ex,
            ex.muscleGroupCategory || ex.category,
            [infoBtn, addBtn],
            compatible
          )
        );
      }
    }

    searchInput.addEventListener("input", () => {
      searchFilters.search = searchInput.value;
      refreshCatalogList();
    });

    browserColumn.append(
      createElement("article", {
        className: "card form-stack",
        children: [
          createElement("h2", { className: "card-title", text: "Add Exercises & Stretches" }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "edit-plan-search" },
                text: "Search Exercise Library"
              }),
              searchInput
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "edit-plan-target-slot" },
                text: "Target Section"
              }),
              slotSelect
            ]
          }),
          createElement("div", {
            className: "library-filters",
            children: [
              buildSelect(
                "edit-plan-group",
                "Movement Group",
                LIBRARY_MOVEMENT_GROUPS,
                searchFilters.movementGroup,
                (val) => {
                  searchFilters.movementGroup = val;
                  refreshCatalogList();
                }
              ),
              buildSelect(
                "edit-plan-equip",
                "Equipment Tier",
                LIBRARY_EQUIPMENT_TIERS,
                searchFilters.equipmentTier,
                (val) => {
                  searchFilters.equipmentTier = val;
                  refreshCatalogList();
                }
              ),
              buildSelect(
                "edit-plan-diff",
                "Difficulty",
                LIBRARY_DIFFICULTIES,
                searchFilters.difficulty,
                (val) => {
                  searchFilters.difficulty = val;
                  refreshCatalogList();
                }
              )
            ]
          }),
          countMeta,
          listContainer
        ]
      })
    );

    refreshCatalogList();
  }

  function renderEquipmentCard() {
    clearElement(equipmentCardMount);
    profile = getUserProfile();
    const currentMode = getTrainingEnvironment(profile);

    const equipSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "edit-plan-equip-tier", "aria-label": "Available equipment" },
      children: EQUIPMENT_OPTIONS.map((optData) => {
        const opt = createElement("option", {
          text: optData.title,
          attrs: { value: optData.id }
        });
        if (profile.equipment === optData.id) opt.selected = true;
        return opt;
      })
    });

    equipSelect.addEventListener("change", async () => {
      const nextEquip = equipSelect.value;
      saveUserProfile({ equipment: nextEquip });
      if (nextEquip === "Full gym equipment") {
        await setTrainingEnvironment("gym");
      } else {
        await setTrainingEnvironment("home");
      }
      profile = getUserProfile();
      showToast(`Available equipment updated to ${nextEquip}.`);
      renderEquipmentCard();
    });

    const ownedWrap = createElement("div", { className: "chip-group" });
    if (profile.equipment === "Basic equipment") {
      for (const item of BASIC_EQUIPMENT_ITEMS) {
        const cb = createCustomCheckbox({
          id: `edit-plan-owned-${item.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
          label: item,
          checked: (profile.ownedBasicEquipment || []).includes(item),
          onChange: (checked) => {
            const cur = new Set(profile.ownedBasicEquipment || []);
            if (checked) cur.add(item);
            else cur.delete(item);
            saveUserProfile({ ownedBasicEquipment: [...cur] });
            profile = getUserProfile();
          }
        });
        ownedWrap.append(cb.element);
      }
    }

    const modeHint = createElement("span", {
      className: "badge",
      text: currentMode === "gym" ? "Gym Mode" : "Home Mode"
    });

    equipmentCardMount.append(
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("div", {
                children: [
                  createElement("h2", { className: "card-title", text: "Available Equipment" }),
                  createElement("p", {
                    className: "card-meta",
                    text: "Update your equipment access cleanly without deleting any workout history."
                  })
                ]
              }),
              modeHint
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "edit-plan-equip-tier" },
                text: "Equipment Tier"
              }),
              equipSelect
            ]
          }),
          ...(profile.equipment === "Basic equipment"
            ? [
                createElement("div", {
                  className: "form-group",
                  children: [
                    createElement("label", {
                      className: "form-label",
                      text: "Owned Basic Equipment"
                    }),
                    ownedWrap
                  ]
                })
              ]
            : [])
        ]
      })
    );
  }

  renderActionBar();
  renderDayTabs();
  renderDayEditor();
  renderCatalogBrowser();
  renderEquipmentCard();

  root.append(
    header,
    actionBar,
    createSectionHeading("Choose Day to Customize"),
    dayTabsMount,
    shell,
    equipmentCardMount
  );

  return root;
}
