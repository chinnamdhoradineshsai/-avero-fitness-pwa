/**
 * AVERO — Recovery & Mobility Centre Page (#recovery)
 * By RaynTech
 */

import { createSectionHeading } from "../components/card.js";
import { createEmptyState } from "../components/emptyState.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { showToast } from "../components/toast.js";
import {
  RECOVERY_EDUCATION_CARDS,
  RECOVERY_TYPES
} from "../data/recovery-routines.js";
import {
  getAllLibraryExercises,
  getExerciseById
} from "../services/library.service.js";
import { getUserProfile } from "../services/profile.service.js";
import {
  filterRecoveryRoutines,
  getAllRecoveryRoutines,
  getFavoriteRecoveryIds,
  startRecoveryRoutineSession,
  toggleFavoriteRecoveryRoutine
} from "../services/recovery.service.js";
import { clearElement, createElement } from "../utils/dom.js";

/**
 * Render the Stage 11 Recovery & Mobility Centre.
 * @returns {HTMLElement}
 */
export function renderRecoveryPage() {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();
  const routines = getAllRecoveryRoutines();

  const filters = {
    type: "All",
    maxDuration: 0,
    equipmentTier: "All",
    difficulty: "All",
    onlyMyEquipment: true,
    favoritesOnly: false
  };

  const resultsContainer = createElement("section", {
    className: "card-grid card-grid--two",
    attrs: { "aria-label": "Filtered recovery routines" }
  });

  function renderRoutines() {
    clearElement(resultsContainer);
    const favIds = getFavoriteRecoveryIds();
    const favSet = new Set(favIds);
    const matches = filterRecoveryRoutines(routines, { ...filters, favoriteIds: favIds }, profile);

    if (matches.length === 0) {
      resultsContainer.append(
        createEmptyState({
          title: "No Matching Recovery Routines",
          description:
            "Loosen a filter or turn off Favourites Only to explore all stretching, mobility, and rest-day routines.",
          actionLabel: "Reset Filters",
          onAction: () => {
            filters.type = "All";
            filters.maxDuration = 0;
            filters.equipmentTier = "All";
            filters.difficulty = "All";
            filters.favoritesOnly = false;
            renderRoutines();
          }
        })
      );
      return;
    }

    for (const routine of matches) {
      const isFav = favSet.has(routine.id);
      const favBtn = createElement("button", {
        className: "btn btn--ghost btn--sm favorite-btn",
        text: isFav ? "★ Saved" : "☆ Save",
        attrs: { type: "button", "aria-pressed": String(isFav) }
      });
      favBtn.addEventListener("click", () => {
        const res = toggleFavoriteRecoveryRoutine(routine.id);
        showToast(
          res.isFavorite
            ? `Saved "${routine.title}" to recovery favourites.`
            : `Removed "${routine.title}" from favourites.`
        );
        renderRoutines();
      });

      const launchBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: "Start Guided Session",
        attrs: { type: "button" }
      });
      launchBtn.addEventListener("click", () => {
        const started = startRecoveryRoutineSession(routine, profile);
        if (started) {
          window.location.hash = "#session";
        }
      });

      const includedExercises = routine.exerciseIds
        .map((id) => getExerciseById(id))
        .filter(Boolean);

      resultsContainer.append(
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", { className: "card-title", text: routine.title }),
                    createElement("p", {
                      className: "card-meta",
                      text: `${routine.type} · ${routine.durationMinutes} min · ${routine.difficulty}`
                    })
                  ]
                }),
                favBtn
              ]
            }),
            createElement("p", { className: "metric-sub", text: routine.description }),
            createElement("div", {
              className: "tag-list",
              children: [
                createElement("span", { className: "badge", text: routine.type }),
                createElement("span", { className: "badge badge--muted", text: routine.equipmentTier }),
                ...includedExercises.map((ex) => {
                  const chip = createElement("button", {
                    className: "btn btn--ghost btn--sm",
                    text: ex.name,
                    attrs: { type: "button" }
                  });
                  chip.addEventListener("click", () => openExerciseGuideModal(ex, profile));
                  return chip;
                })
              ]
            }),
            createElement("div", { className: "btn-group", children: [launchBtn] })
          ]
        })
      );
    }
  }

  // Filters
  const makeSelect = (label, id, optionsList, onChange) => {
    const sel = createElement("select", { className: "form-control", attrs: { id } });
    for (const item of optionsList) {
      const val = typeof item === "object" ? String(item.value) : String(item);
      const txt = typeof item === "object" ? item.label : String(item);
      sel.append(createElement("option", { text: txt, attrs: { value: val } }));
    }
    sel.addEventListener("change", () => onChange(sel.value));
    return createElement("div", {
      className: "form-group",
      children: [
        createElement("label", { className: "form-label", attrs: { for: id }, text: label }),
        sel
      ]
    });
  };

  const onlyMineCheck = createElement("input", {
    attrs: { type: "checkbox", id: "recovery-only-mine" }
  });
  onlyMineCheck.checked = filters.onlyMyEquipment;
  onlyMineCheck.addEventListener("change", () => {
    filters.onlyMyEquipment = onlyMineCheck.checked;
    renderRoutines();
  });

  const favOnlyCheck = createElement("input", {
    attrs: { type: "checkbox", id: "recovery-fav-only" }
  });
  favOnlyCheck.addEventListener("change", () => {
    filters.favoritesOnly = favOnlyCheck.checked;
    renderRoutines();
  });

  const filterCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "library-filters",
        children: [
          makeSelect("Routine Type", "rec-filter-type", RECOVERY_TYPES, (v) => {
            filters.type = v;
            renderRoutines();
          }),
          makeSelect(
            "Duration",
            "rec-filter-dur",
            [
              { value: "0", label: "Any Duration" },
              { value: "10", label: "10 min or less" },
              { value: "15", label: "Up to 15 min" },
              { value: "20", label: "Up to 20 min" }
            ],
            (v) => {
              filters.maxDuration = Number(v) || 0;
              renderRoutines();
            }
          ),
          makeSelect(
            "Equipment",
            "rec-filter-eq",
            ["All", "No equipment", "Basic equipment"],
            (v) => {
              filters.equipmentTier = v;
              renderRoutines();
            }
          ),
          makeSelect(
            "Experience Level",
            "rec-filter-diff",
            ["All", "Beginner", "Intermediate"],
            (v) => {
              filters.difficulty = v;
              renderRoutines();
            }
          )
        ]
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          createElement("label", {
            className: "toggle-card",
            attrs: { for: "recovery-only-mine" },
            children: [
              createElement("span", {
                className: "form-label",
                text: `Matches my equipment (${profile.equipment})`
              }),
              onlyMineCheck
            ]
          }),
          createElement("label", {
            className: "toggle-card",
            attrs: { for: "recovery-fav-only" },
            children: [
              createElement("span", { className: "form-label", text: "Saved Favourites Only" }),
              favOnlyCheck
            ]
          })
        ]
      })
    ]
  });

  // Lighter Exercise Alternatives section
  const lighterExercises = getAllLibraryExercises()
    .filter((ex) => ex.isRecovery || ex.difficulty === "Beginner")
    .filter((ex) => ex.equipmentTier === "No equipment")
    .slice(0, 6);

  const lighterCard = createElement("section", {
    className: "card-grid card-grid--two",
    attrs: { "aria-label": "Lighter exercise alternatives" },
    children: lighterExercises.map((ex) => {
      const btn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Inspect Gentle Form",
        attrs: { type: "button" }
      });
      btn.addEventListener("click", () => openExerciseGuideModal(ex, profile));
      return createElement("article", {
        className: "card",
        children: [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("h3", { className: "card-title", text: ex.name }),
              createElement("span", { className: "badge badge--muted", text: "No equipment" })
            ]
          }),
          createElement("p", {
            className: "card-meta",
            text: `Easier option: ${ex.easierAlternative}`
          }),
          btn
        ]
      });
    })
  });

  // Warm-up & Cool-down education cards
  const educationGrid = createElement("section", {
    className: "card-grid card-grid--three",
    attrs: { "aria-label": "Warm-up and cool-down guidance" },
    children: RECOVERY_EDUCATION_CARDS.map((edu) =>
      createElement("article", {
        className: "card",
        children: [
          createElement("h3", { className: "card-title", text: edu.title }),
          createElement("p", { className: "metric-sub", text: edu.summary })
        ]
      })
    )
  });

  renderRoutines();

  root.append(
    createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "Supportive Pacing" }),
        createElement("h1", { text: "Recovery & Mobility Centre" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Guided stretching, joint mobility, rest-day movement, and warm-up/cool-down habits powered by AVERO's session timer and celebration system."
        })
      ]
    }),
    createElement("div", {
      className: "btn-group",
      children: [
        createElement("a", {
          className: "btn btn--ghost btn--sm",
          text: "Back to Workouts",
          attrs: { href: "#workouts" }
        })
      ]
    }),
    filterCard,
    resultsContainer,
    createSectionHeading("Warm-Up & Cool-Down Guidance"),
    educationGrid,
    createSectionHeading("Lighter Exercise Alternatives"),
    lighterCard
  );

  return root;
}
