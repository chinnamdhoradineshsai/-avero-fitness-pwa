/**
 * AVERO — Advanced Searchable Exercise Library Page (#library)
 * By RaynTech
 *
 * Interactive 3D flip-card directory with category/movement/equipment/experience/time
 * filters, direct 3D demonstration & video tutorial modals, detail page navigation,
 * and one-click plan additions without affecting workout_history.
 */

import { createSectionHeading } from "../components/card.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { createEmptyState } from "../components/emptyState.js";
import { createExerciseFlipCard } from "../components/exercise-flip-card.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { observeScrollFlipReveals } from "../services/scroll-animation.service.js";
import {
  DURATION_OPTIONS,
  formatDurationLabel,
  getUserProfile
} from "../services/profile.service.js";
import {
  filterLibraryExercises,
  getAllLibraryExercises,
  getFavoriteExerciseIds,
  LIBRARY_CATEGORIES,
  LIBRARY_DIFFICULTIES,
  LIBRARY_EQUIPMENT_TIERS,
  LIBRARY_MOVEMENT_GROUPS,
  LIBRARY_MUSCLE_FILTERS
} from "../services/library.service.js";
import { getTrainingEnvironment, isExerciseAllowed } from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { openAddToPlanModal } from "./exercise-details.js";

function createFilterSelect(labelText, id, options, currentVal, onChange) {
  const select = createElement("select", {
    className: "form-control",
    attrs: { id, "aria-label": labelText }
  });
  for (const item of options) {
    const value = typeof item === "string" ? item : item.value;
    const text = typeof item === "string" ? item : item.label;
    const opt = createElement("option", { text, attrs: { value } });
    if (value === String(currentVal)) opt.selected = true;
    select.append(opt);
  }
  select.addEventListener("change", () => onChange(select.value));
  return createElement("div", {
    className: "form-group",
    children: [
      createElement("label", { className: "form-label", attrs: { for: id }, text: labelText }),
      select
    ]
  });
}

/**
 * Render the Enhanced Interactive Flip-Card Exercise Library Page.
 * @returns {HTMLElement}
 */
export function renderExerciseLibraryPage() {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();
  const allExercises = getAllLibraryExercises();

  const activeMode = getTrainingEnvironment(profile);
  const filters = {
    search: "",
    movementGroup: "All",
    category: "All",
    muscleGroup: "All",
    equipmentTier: "All",
    difficulty: "All",
    environment: "All",
    maxDuration: 0,
    onlyMyEquipment: true,
    favoritesOnly: false
  };

  const searchInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "search",
      id: "library-search-input",
      placeholder: "Search push-ups, squats, balance, mobility, or muscles..."
    }
  });

  const onlyMineCb = createCustomCheckbox({
    id: "library-only-my-equip",
    label: `Only my available equipment (${activeMode === "gym" ? "Gym Mode" : profile.equipment})`,
    checked: filters.onlyMyEquipment,
    onChange: (checked) => {
      filters.onlyMyEquipment = checked;
      renderResults();
    }
  });

  const favOnlyCb = createCustomCheckbox({
    id: "library-favorites-only",
    label: "Favourites Only",
    checked: filters.favoritesOnly,
    onChange: (checked) => {
      filters.favoritesOnly = checked;
      renderResults();
    }
  });

  const PAGE_SIZE = 18;
  let visibleCount = PAGE_SIZE;

  const countLabel = createElement("p", { className: "card-meta" });
  const resultsGrid = createElement("section", {
    className: "library-flip-grid",
    attrs: { "aria-label": "Interactive exercise flip cards" }
  });
  const loadMoreRow = createElement("div", { className: "btn-group" });
  const groupPillRow = createElement("div", { className: "group-pill-row" });

  function resetAllFilters() {
    filters.search = "";
    filters.movementGroup = "All";
    filters.category = "All";
    filters.muscleGroup = "All";
    filters.equipmentTier = "All";
    filters.difficulty = "All";
    filters.environment = "All";
    filters.maxDuration = 0;
    filters.favoritesOnly = false;
    searchInput.value = "";
    favOnlyCb.setChecked(false);
    const selectDefaults = {
      "#library-filter-group": "All",
      "#library-filter-category": "All",
      "#library-filter-muscle": "All",
      "#library-filter-equip": "All",
      "#library-filter-diff": "All",
      "#library-filter-env": "All",
      "#library-filter-time": "0"
    };
    for (const [selector, val] of Object.entries(selectDefaults)) {
      const el = root.querySelector(selector);
      if (el) el.value = val;
    }
    renderGroupPills();
    renderResults(true);
  }

  function renderGroupPills() {
    clearElement(groupPillRow);
    for (const grp of LIBRARY_MOVEMENT_GROUPS) {
      const btn = createElement("button", {
        className: filters.movementGroup === grp ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
        text: grp,
        attrs: { type: "button", "aria-pressed": String(filters.movementGroup === grp) }
      });
      btn.addEventListener("click", () => {
        filters.movementGroup = grp;
        const sel = root.querySelector("#library-filter-group");
        if (sel) sel.value = grp;
        renderGroupPills();
        renderResults(true);
      });
      groupPillRow.append(btn);
    }
  }

  function renderResults(resetPagination = true) {
    if (resetPagination) visibleCount = PAGE_SIZE;
    clearElement(resultsGrid);
    clearElement(loadMoreRow);

    const favoriteIds = getFavoriteExerciseIds();
    const matches = filterLibraryExercises(
      allExercises,
      { ...filters, favoriteIds },
      profile
    );

    const visibleMatches = matches.slice(0, visibleCount);
    countLabel.textContent = `Showing ${visibleMatches.length} of ${matches.length} matching exercise${matches.length === 1 ? "" : "s"} (${allExercises.length} total movements · Tap or press Enter on any card to flip).`;

    if (matches.length === 0) {
      resultsGrid.append(
        createEmptyState({
          title: "No Matching Exercises Found",
          description:
            "Try resetting filters, clearing the search box, or turning off 'Only my available equipment' to browse all exercises.",
          actionLabel: "Reset Filters",
          onAction: resetAllFilters
        })
      );
      return;
    }

    for (const ex of visibleMatches) {
      const isAllowed = isExerciseAllowed(
        ex,
        activeMode === "gym" ? "Full gym equipment" : profile.equipment,
        profile.ownedBasicEquipment,
        activeMode
      );

      const flipCard = createExerciseFlipCard(ex, {
        isAllowed,
        onViewDetails: (item) => {
          window.location.hash = `#exercise-details/${encodeURIComponent(item.id)}`;
        },
        onWatchTutorial: (item) => {
          openExerciseGuideModal(item, profile, {
            initialTab: "youtube",
            onFavoriteToggled: () => renderResults(false),
            onAddToPlan: (picked) => openAddToPlanModal(picked, profile)
          });
        },
        onAddToPlan: (item) => openAddToPlanModal(item, profile),
        onFavoriteToggled: () => renderResults(false)
      });

      resultsGrid.append(flipCard.element);
    }

    if (matches.length > visibleMatches.length) {
      const remaining = matches.length - visibleMatches.length;
      const loadMoreBtn = createElement("button", {
        className: "btn btn--secondary",
        text: `Show More Exercises (${remaining} remaining)`,
        attrs: { type: "button" }
      });
      loadMoreBtn.addEventListener("click", () => {
        visibleCount += PAGE_SIZE;
        renderResults(false);
      });
      loadMoreRow.append(loadMoreBtn);
    }

    observeScrollFlipReveals(resultsGrid, { append: true });
  }

  searchInput.addEventListener("input", () => {
    filters.search = searchInput.value;
    renderResults();
  });

  const timeOptions = [
    { value: "0", label: "Any time" },
    ...DURATION_OPTIONS.map((m) => ({
      value: String(m),
      label: `Fits ${formatDurationLabel(m)}+`
    }))
  ];

  const resetTopBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Reset Filters",
    attrs: { type: "button" }
  });
  resetTopBtn.addEventListener("click", resetAllFilters);

  const filterCard = createElement("article", {
    className: "card form-stack",
    children: [
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", {
            className: "form-label",
            attrs: { for: "library-search-input" },
            text: "Search Exercises"
          }),
          searchInput
        ]
      }),
      groupPillRow,
      createElement("div", {
        className: "library-filters",
        children: [
          createFilterSelect(
            "Movement Type",
            "library-filter-group",
            LIBRARY_MOVEMENT_GROUPS,
            filters.movementGroup,
            (val) => {
              filters.movementGroup = val;
              renderGroupPills();
              renderResults();
            }
          ),
          createFilterSelect(
            "Workout Category",
            "library-filter-category",
            LIBRARY_CATEGORIES,
            filters.category,
            (val) => {
              filters.category = val;
              renderResults();
            }
          ),
          createFilterSelect(
            "Muscle Group",
            "library-filter-muscle",
            LIBRARY_MUSCLE_FILTERS,
            filters.muscleGroup,
            (val) => {
              filters.muscleGroup = val;
              renderResults();
            }
          ),
          createFilterSelect(
            "Equipment",
            "library-filter-equip",
            LIBRARY_EQUIPMENT_TIERS,
            filters.equipmentTier,
            (val) => {
              filters.equipmentTier = val;
              renderResults();
            }
          ),
          createFilterSelect(
            "Experience Level",
            "library-filter-diff",
            LIBRARY_DIFFICULTIES,
            filters.difficulty,
            (val) => {
              filters.difficulty = val;
              renderResults();
            }
          ),
          createFilterSelect(
            "Workout Mode",
            "library-filter-env",
            [
              { value: "All", label: "All Environments" },
              { value: "home", label: "Home Safe Only" },
              { value: "gym", label: "Gym Compatible" }
            ],
            filters.environment,
            (val) => {
              filters.environment = val;
              renderResults();
            }
          ),
          createFilterSelect(
            "Available Time",
            "library-filter-time",
            timeOptions,
            String(filters.maxDuration),
            (val) => {
              filters.maxDuration = Number(val) || 0;
              renderResults();
            }
          )
        ]
      }),
      createElement("div", {
        className: "btn-group",
        children: [onlyMineCb.element, favOnlyCb.element, resetTopBtn]
      })
    ]
  });

  const header = createElement("section", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Interactive 3D Directory" }),
      createElement("h1", { text: "Exercise Library & 3D Demonstrations" }),
      createElement("p", {
        className: "page-subtitle",
        text: `Browse ${allExercises.length} structured movements with 3D form demonstrations, step sequences, equipment matching, and YouTube tutorials.`
      }),
      createElement("div", {
        className: "btn-group",
        children: [
          createElement("a", {
            className: "btn btn--primary btn--sm",
            text: "Open Edit Plan",
            attrs: { href: "#edit-plan" }
          }),
          createElement("a", {
            className: "btn btn--secondary btn--sm",
            text: "Stretching & Mobility Hub",
            attrs: { href: "#stretching" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Back to Workouts",
            attrs: { href: "#workouts" }
          })
        ]
      })
    ]
  });

  renderGroupPills();
  renderResults();

  root.append(
    header,
    filterCard,
    createSectionHeading("Exercises", countLabel),
    resultsGrid,
    loadMoreRow
  );
  return root;
}
