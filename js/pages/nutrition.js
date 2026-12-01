/**
 * AVERO — Nutrition, Important Nutrients & Everyday Food Guide Page
 * By RaynTech
 *
 * Interactive educational nutrition experience with genuine food photography,
 * 7 foundational nutrients, 26 everyday Indian home food examples, meal-part
 * breakdowns, optional daily routine example, live search/filters, strict diet &
 * allergy safety filtering, hydration tracker, and optional food journal.
 */

import {
  COMMON_ALLERGIES,
  DIET_TYPE_OPTIONS,
  EAT_MORE_OFTEN_GROUPS,
  FOOD_CATALOG,
  FOODS_TO_LIMIT_GUIDANCE,
  MEAL_SLOTS,
  NUTRIENT_GUIDE,
  NUTRITION_LIMITATION_NOTICE,
  NUTRITION_WORKOUT_TIPS,
  SAMPLE_DAILY_ROUTINE
} from "../data/nutrition.js";
import {
  deleteFoodJournalEntry,
  filterNutrientGuide,
  filterRecommendedFoods,
  getFoodJournalEntries,
  getNutritionPreferences,
  getNutritionWorkoutTip,
  getTodayHydration,
  incrementHydrationGlass,
  saveFoodJournalEntry,
  saveNutritionPreferences
} from "../services/nutrition.service.js";
import { observeScrollFlipReveals } from "../services/scroll-animation.service.js";
import { getTodayIsoDate, formatIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";
import { createFoodIllustration } from "../utils/food-illustrations.js";
import { createEmptyState } from "../components/emptyState.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";

const FILTER_CATEGORIES = Object.freeze([
  { id: "All", label: "All Guides" },
  { id: "Nutrients", label: "Important Nutrients" },
  { id: "Breakfast", label: "Breakfast" },
  { id: "Lunch", label: "Lunch" },
  { id: "Evening Snack", label: "Evening Snacks" },
  { id: "Dinner", label: "Dinner" }
]);

function buildPlaceholderElement(title, subtitle) {
  return createElement("div", {
    className: "nutrition-photo-placeholder",
    children: [
      createElement("span", {
        className: "nutrition-photo-placeholder__title",
        text: title
      }),
      createElement("span", {
        className: "nutrition-photo-placeholder__sub",
        text: subtitle || "Fresh everyday kitchen meal — photo placeholder"
      })
    ]
  });
}

function buildPhotoFrame({ verifiedImage, imageAlt, badgeText, title, heroMode = false }) {
  const frame = createElement("div", {
    className: heroMode ? "nutrition-modal-hero" : "nutrition-photo-frame"
  });

  if (verifiedImage) {
    const img = createElement("img", {
      attrs: {
        src: verifiedImage,
        alt: imageAlt || title,
        loading: heroMode ? "eager" : "lazy",
        decoding: "async",
        width: "640",
        height: "400"
      }
    });
    img.addEventListener("error", () => {
      img.remove();
      if (!frame.querySelector(".nutrition-photo-placeholder")) {
        frame.prepend(
          buildPlaceholderElement(title, "Image unavailable offline — clean placeholder active")
        );
      }
    });
    frame.append(img);
  } else {
    frame.append(
      buildPlaceholderElement(title, "Verified photo pending — clean placeholder shown instead of a guess")
    );
  }

  if (badgeText && !heroMode) {
    frame.append(
      createElement("span", {
        className: "nutrition-photo-badge",
        text: badgeText
      })
    );
  }

  return frame;
}

/**
 * Open a friendly educational breakdown modal for one of the 7 important nutrients.
 * @param {Object} nutrient
 */
export function openNutrientDetailModal(nutrient) {
  const examplesRow = createElement("div", {
    className: "nutrition-chip-row",
    children: (nutrient.foodExamples || []).map((ex) =>
      createElement("span", { className: "nutrition-food-pill", text: ex })
    )
  });

  const body = createElement("div", {
    className: "stack",
    children: [
      buildPhotoFrame({
        verifiedImage: nutrient.verifiedImage,
        imageAlt: nutrient.imageAlt,
        title: nutrient.name,
        heroMode: true
      }),
      createElement("p", {
        className: "card-copy",
        text: `${nutrient.shortRole} ${nutrient.whyUseful}`
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("p", {
            className: "field-label",
            text: "Everyday Indian & Home Food Sources"
          }),
          examplesRow
        ]
      }),
      createElement("div", {
        className: "nutrition-breakdown-row",
        children: [
          createElement("span", { className: "nutrition-breakdown-part", text: "Simple Daily Tip" }),
          createElement("p", { className: "nutrition-breakdown-desc", text: nutrient.simplePairingTip })
        ]
      }),
      createElement("div", {
        className: "nutrition-honest-note",
        text: `${nutrient.variationNote} No single nutrient or single food works alone — balanced everyday variety helps the whole body.`
      })
    ]
  });

  openModal({
    title: nutrient.name,
    subtitle: nutrient.shortRole,
    body,
    footerActions: []
  });
}

/**
 * Open a detailed meal-breakdown modal explaining every part of an everyday dish.
 * @param {Object} food
 * @param {Function} [onJournalLogged]
 */
export function openFoodDetailModal(food, onJournalLogged) {
  const breakdownList = createElement("div", {
    className: "nutrition-breakdown-list",
    children: (food.mealComponents || []).map((comp) =>
      createElement("div", {
        className: "nutrition-breakdown-row",
        children: [
          createElement("span", { className: "nutrition-breakdown-part", text: comp.part }),
          createElement("p", { className: "nutrition-breakdown-desc", text: comp.provides })
        ]
      })
    )
  });

  const nutrientsChips = createElement("div", {
    className: "nutrition-chip-row",
    children: (food.importantNutrients || []).map((n) =>
      createElement("span", { className: "pill pill--accent", text: n })
    )
  });

  const logMealBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Log Meal to Today's Journal",
    attrs: { type: "button" }
  });

  const body = createElement("div", {
    className: "stack",
    children: [
      buildPhotoFrame({
        verifiedImage: food.verifiedImage,
        imageAlt: food.imageAlt,
        title: food.name,
        heroMode: true
      }),
      createElement("p", {
        className: "card-copy",
        text: `${food.generalNutrition} ${food.balancedDietRole || ""}`
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("p", { className: "field-label", text: "What's Inside This Meal" }),
          breakdownList
        ]
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("p", { className: "field-label", text: "Main Nutrients Provided" }),
          nutrientsChips
        ]
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("p", { className: "field-label", text: "Simple Home Serving & Pairing" }),
          createElement("p", { className: "card-copy", text: food.servingDescription }),
          createElement("p", { className: "card-copy", text: `Pairing ideas: ${food.pairingIdeas}` })
        ]
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("p", { className: "field-label", text: "Ingredients & Allergy Considerations" }),
          createElement("p", { className: "card-copy", text: food.ingredientsText }),
          createElement("p", { className: "card-meta", text: food.allergyInfo })
        ]
      }),
      createElement("div", {
        className: "nutrition-honest-note",
        text: `${food.singleFoodDisclaimer || ""} ${NUTRITION_LIMITATION_NOTICE}`
      })
    ]
  });

  const modalHandle = openModal({
    title: food.name,
    subtitle: `${(food.mealSlots || []).join(" · ")} | ${food.category}`,
    body,
    footerActions: [logMealBtn]
  });

  logMealBtn.addEventListener("click", async () => {
    logMealBtn.disabled = true;
    const result = await saveFoodJournalEntry({
      date: getTodayIsoDate(),
      mealSlot: (food.mealSlots && food.mealSlots[0]) || "Lunch",
      foodDescription: food.name,
      notes: "Added from Everyday Food Guide"
    });
    logMealBtn.disabled = false;
    if (result.ok) {
      modalHandle.close();
      showToast(`Logged "${food.name}" to your food journal.`);
      if (typeof onJournalLogged === "function") {
        onJournalLogged();
      }
    } else {
      showToast(result.message || "Could not log meal right now.", "error");
    }
  });
}

function buildNutrientCard(nutrient) {
  const cardBtn = createElement("button", {
    className: "nutrition-visual-card",
    attrs: {
      type: "button",
      "data-nutrient-id": nutrient.id,
      "aria-label": `${nutrient.name}: ${nutrient.shortRole} Click for examples`
    }
  });

  const photo = buildPhotoFrame({
    verifiedImage: nutrient.verifiedImage,
    imageAlt: nutrient.imageAlt,
    badgeText: "Essential Nutrient",
    title: nutrient.name
  });

  const examplePills = createElement("div", {
    className: "nutrition-chip-row",
    children: (nutrient.foodExamples || []).slice(0, 6).map((ex) =>
      createElement("span", { className: "nutrition-food-pill", text: ex })
    )
  });

  const cardBody = createElement("div", {
    className: "nutrition-card-body",
    children: [
      createElement("h3", { className: "nutrition-card-title", text: nutrient.name }),
      createElement("p", { className: "nutrition-card-copy", text: nutrient.shortRole }),
      examplePills,
      createElement("span", {
        className: "nutrition-card-cta",
        text: "Learn how it helps ->"
      })
    ]
  });

  cardBtn.append(photo, cardBody);
  cardBtn.addEventListener("click", () => openNutrientDetailModal(nutrient));
  return cardBtn;
}

function buildMealCard(food, slotBadge, onJournalLogged) {
  const cardBtn = createElement("button", {
    className: "nutrition-visual-card",
    attrs: {
      type: "button",
      "data-food-id": food.id,
      "aria-label": `${food.name}: see meal breakdown`
    }
  });

  const photo = buildPhotoFrame({
    verifiedImage: food.verifiedImage,
    imageAlt: food.imageAlt,
    badgeText: slotBadge || (food.mealSlots && food.mealSlots[0]) || food.category,
    title: food.name
  });

  const nutrientPills = createElement("div", {
    className: "nutrition-chip-row",
    children: (food.importantNutrients || []).slice(0, 4).map((tag) =>
      createElement("span", { className: "nutrition-food-pill", text: tag })
    )
  });

  const previewSummary =
    (food.mealComponents || [])
      .slice(0, 2)
      .map((c) => `${c.part}`)
      .join(" + ") || food.category;

  const cardBody = createElement("div", {
    className: "nutrition-card-body",
    children: [
      createElement("h3", { className: "nutrition-card-title", text: food.name }),
      createElement("p", { className: "nutrition-card-copy", text: food.generalNutrition }),
      createElement("span", {
        className: "card-meta",
        text: `Inside: ${previewSummary}`
      }),
      nutrientPills,
      createElement("span", {
        className: "nutrition-card-cta",
        text: "See meal breakdown ->"
      })
    ]
  });

  cardBtn.append(photo, cardBody);
  cardBtn.addEventListener("click", () => openFoodDetailModal(food, onJournalLogged));
  return cardBtn;
}

/**
 * Render the complete Nutrition & Everyday Food Guide workspace page.
 * @returns {HTMLElement}
 */
export function renderNutritionPage() {
  let activeCategory = "All";
  let searchQuery = "";
  const todayIso = getTodayIsoDate();

  const root = createElement("div", { className: "stack" });

  // 1. Editorial Hero Header
  const hero = createElement("section", {
    className: "studio-banner",
    children: [
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("span", {
            className: "eyebrow-studio",
            text: "Nutrition & Daily Food Guide"
          }),
          createElement("h1", {
            className: "display-heading",
            text: "Nourish Every Move"
          }),
          createElement("p", {
            className: "card-copy",
            text: "Explore the 7 important nutrients, real Indian home meals across every mealtime, and simple ingredient breakdowns — with zero rigid food maths or restrictive rules."
          })
        ]
      })
    ]
  });

  const disclaimer = createElement("div", {
    className: "notice-banner",
    text: NUTRITION_LIMITATION_NOTICE
  });

  // 2. Search & Category Filter Toolbar
  const tabsWrap = createElement("div", {
    className: "nutrition-category-tabs",
    attrs: { role: "group", "aria-label": "Filter food and nutrition guide" }
  });

  const searchInput = createElement("input", {
    className: "nutrition-search-input",
    attrs: {
      id: "nutrition-search-input",
      type: "search",
      placeholder: "Search dal, idli, rajma, fibre, protein, poha...",
      "aria-label": "Search nutrients and everyday foods"
    }
  });

  const clearBtn = createElement("button", {
    className: "nutrition-search-clear hidden",
    text: "×",
    attrs: { type: "button", "aria-label": "Clear nutrition search" }
  });

  const searchWrap = createElement("div", {
    className: "nutrition-search-wrap",
    children: [searchInput, clearBtn]
  });

  const filterToolbar = createElement("div", {
    className: "nutrition-filter-toolbar",
    children: [tabsWrap, searchWrap]
  });

  const activeSafetyBar = createElement("div", {
    className: "pill-row"
  });

  const nutrientsMount = createElement("section", {
    className: "nutrition-section-shell",
    attrs: { "aria-label": "Important Nutrients Guide" }
  });

  const mealsSectionMount = createElement("section", {
    className: "nutrition-section-shell",
    attrs: { "aria-label": "Everyday Food Guide" }
  });

  const hydrationMount = createElement("div", { className: "stack" });
  const prefsMount = createElement("div", { className: "stack" });
  const journalMount = createElement("div", { className: "stack" });

  // ---- Dynamic Section Renderers ----

  function renderHydration() {
    clearElement(hydrationMount);
    const todayHydro = getTodayHydration(todayIso);
    const waterTip = getNutritionWorkoutTip("water");

    const addGlassBtn = createElement("button", {
      className: "btn btn--primary",
      text: "+1 Glass Water",
      attrs: { type: "button" }
    });
    const minusGlassBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "-1 Glass",
      attrs: { type: "button" }
    });

    addGlassBtn.addEventListener("click", async () => {
      await incrementHydrationGlass(1, todayIso);
      renderHydration();
      showToast("Water intake updated.");
    });

    minusGlassBtn.addEventListener("click", async () => {
      await incrementHydrationGlass(-1, todayIso);
      renderHydration();
    });

    const headerRow = createElement("div", {
      className: "spread",
      children: [
        createElement("div", {
          className: "stack-sm",
          children: [
            createElement("h2", { className: "card-title", text: "Daily Hydration Tracker" }),
            createElement("p", {
              className: "card-meta",
              text: `${todayHydro.glasses} glass(es) recorded today`
            })
          ]
        }),
        createFoodIllustration("hydration", "Hydration Water Glass")
      ]
    });

    const actionRow = createElement("div", {
      className: "hero-actions",
      children: [addGlassBtn, minusGlassBtn]
    });

    hydrationMount.append(
      headerRow,
      createElement("p", { className: "card-copy", text: waterTip }),
      actionRow
    );
  }

  function renderSafetyBar(prefs) {
    clearElement(activeSafetyBar);
    const dietOpt = DIET_TYPE_OPTIONS.find((d) => d.id === prefs.dietType);
    activeSafetyBar.append(
      createElement("span", {
        className: "pill pill--accent",
        text: `Diet: ${dietOpt ? dietOpt.label : "All Suitable Foods"}`
      })
    );
    if ((prefs.allergies || []).length > 0) {
      activeSafetyBar.append(
        createElement("span", {
          className: "pill",
          text: `Strict Allergen Exclusion Active: ${prefs.allergies.join(", ")}`
        })
      );
    }
    if ((prefs.dislikedFoods || []).length > 0) {
      activeSafetyBar.append(
        createElement("span", {
          className: "pill",
          text: `Hiding dislikes: ${prefs.dislikedFoods.join(", ")}`
        })
      );
    }
  }

  function renderFilterTabs() {
    clearElement(tabsWrap);
    for (const cat of FILTER_CATEGORIES) {
      const active = cat.id === activeCategory;
      const tabBtn = createElement("button", {
        className: active ? "chip-btn chip-btn--active" : "chip-btn",
        text: cat.label,
        attrs: {
          type: "button",
          "aria-pressed": active ? "true" : "false",
          "data-category-tab": cat.id
        }
      });
      tabBtn.addEventListener("click", () => {
        activeCategory = cat.id;
        renderFilterTabs();
        renderInteractiveGuides();
      });
      tabsWrap.append(tabBtn);
    }
  }

  function renderInteractiveGuides() {
    const prefs = getNutritionPreferences();
    renderSafetyBar(prefs);

    clearElement(nutrientsMount);
    clearElement(mealsSectionMount);

    const showNutrients = activeCategory === "All" || activeCategory === "Nutrients";
    const showMeals = activeCategory === "All" || MEAL_SLOTS.includes(activeCategory);

    if (showNutrients) {
      const matchedNutrients = filterNutrientGuide(NUTRIENT_GUIDE, searchQuery);
      const heading = createElement("div", {
        className: "stack-sm",
        children: [
          createElement("div", {
            className: "spread",
            children: [
              createElement("h2", {
                className: "section-heading__title",
                text: "Important Nutrients With Real Foods"
              }),
              createElement("span", {
                className: "pill",
                text: `${matchedNutrients.length} of ${NUTRIENT_GUIDE.length} nutrients`
              })
            ]
          }),
          createElement("p", {
            className: "card-copy",
            text: "Understand why Protein, Carbohydrates, Healthy Fats, Vitamins, Minerals, Fibre, and Water matter in everyday Indian meals."
          })
        ]
      });

      if (matchedNutrients.length === 0) {
        nutrientsMount.append(
          heading,
          createEmptyState({
            title: "No nutrients match this search",
            description: "Clear the search filter to browse all 7 essential nutrients.",
            actionLabel: "Reset Search",
            onAction: () => {
              searchQuery = "";
              searchInput.value = "";
              clearBtn.classList.add("hidden");
              renderInteractiveGuides();
            }
          })
        );
      } else {
        const grid = createElement("div", {
          className: "nutrition-nutrient-grid",
          children: matchedNutrients.map((n) => buildNutrientCard(n))
        });
        nutrientsMount.append(heading, grid);
      }
      nutrientsMount.classList.remove("hidden");
    } else {
      nutrientsMount.classList.add("hidden");
    }

    if (showMeals) {
      const guideHeader = createElement("div", {
        className: "stack-sm",
        children: [
          createElement("div", {
            className: "spread",
            children: [
              createElement("h2", {
                className: "section-heading__title",
                text: "Everyday Food Guide"
              }),
              createElement("span", {
                className: "pill pill--accent",
                text: activeCategory === "All" ? "Home Meals Across the Day" : activeCategory
              })
            ]
          }),
          createElement("p", {
            className: "card-copy",
            text: "Real everyday home food examples across Breakfast, Lunch, Evening Snacks, and Dinner. Tap any dish to inspect how each ingredient contributes."
          })
        ]
      });
      mealsSectionMount.append(guideHeader);

      if (activeCategory === "All") {
        const allSafeMatches = filterRecommendedFoods(FOOD_CATALOG, prefs, "All", searchQuery);
        if (allSafeMatches.length === 0) {
          mealsSectionMount.append(
            createEmptyState({
              title: "No meals match your search & safety filters",
              description:
                "Try clearing your search or reviewing allergen/diet settings below — strict allergen exclusions stay active.",
              actionLabel: "Show All Suitable Foods",
              onAction: () => {
                searchQuery = "";
                searchInput.value = "";
                clearBtn.classList.add("hidden");
                renderInteractiveGuides();
              }
            })
          );
        } else {
          for (const slot of MEAL_SLOTS) {
            const slotItems = allSafeMatches.filter(
              (f) => f.mealSlots && f.mealSlots[0] === slot
            );
            if (slotItems.length === 0) continue;

            const slotHeading = createElement("div", {
              className: "nutrition-slot-header",
              children: [
                createElement("h3", { text: slot === "Evening Snack" ? "Evening Snacks" : slot }),
                createElement("span", {
                  className: "pill",
                  text: `${slotItems.length} meal example${slotItems.length === 1 ? "" : "s"}`
                })
              ]
            });

            const grid = createElement("div", {
              className: "nutrition-food-grid",
              children: slotItems.map((food) => buildMealCard(food, slot, renderJournal))
            });

            mealsSectionMount.append(slotHeading, grid);
          }
        }
      } else {
        const slotMatches = filterRecommendedFoods(FOOD_CATALOG, prefs, activeCategory, searchQuery);
        if (slotMatches.length === 0) {
          mealsSectionMount.append(
            createEmptyState({
              title: `No ${activeCategory} meals match these filters`,
              description: "Try clearing the search query or viewing All Guides.",
              actionLabel: "View All Meal Times",
              onAction: () => {
                activeCategory = "All";
                searchQuery = "";
                searchInput.value = "";
                clearBtn.classList.add("hidden");
                renderFilterTabs();
                renderInteractiveGuides();
              }
            })
          );
        } else {
          const grid = createElement("div", {
            className: "nutrition-food-grid",
            children: slotMatches.map((food) => buildMealCard(food, activeCategory, renderJournal))
          });
          mealsSectionMount.append(grid);
        }
      }

      mealsSectionMount.classList.remove("hidden");
    } else {
      mealsSectionMount.classList.add("hidden");
    }

    observeScrollFlipReveals(root, { append: true });
  }

  function renderPrefs() {
    clearElement(prefsMount);
    const prefs = getNutritionPreferences();

    const dietSelect = createElement("select", {
      className: "field-input",
      attrs: { id: "nutrition-diet-select", "aria-label": "Dietary preference" }
    });
    for (const opt of DIET_TYPE_OPTIONS) {
      const optionEl = createElement("option", {
        text: opt.label,
        attrs: { value: opt.id }
      });
      if (opt.id === prefs.dietType) optionEl.selected = true;
      dietSelect.append(optionEl);
    }

    const selectedAllergies = new Set(prefs.allergies || []);
    const allergyList = createElement("div", { className: "chip-row" });
    for (const allergy of COMMON_ALLERGIES) {
      const active = selectedAllergies.has(allergy);
      const chip = createElement("button", {
        className: active ? "chip-btn chip-btn--active" : "chip-btn",
        text: allergy,
        attrs: { type: "button", "aria-pressed": active ? "true" : "false" }
      });
      chip.addEventListener("click", () => {
        if (selectedAllergies.has(allergy)) {
          selectedAllergies.delete(allergy);
          chip.className = "chip-btn";
          chip.setAttribute("aria-pressed", "false");
        } else {
          selectedAllergies.add(allergy);
          chip.className = "chip-btn chip-btn--active";
          chip.setAttribute("aria-pressed", "true");
        }
      });
      allergyList.append(chip);
    }

    const dislikeInput = createElement("input", {
      className: "field-input",
      attrs: {
        id: "nutrition-dislikes-input",
        type: "text",
        value: (prefs.dislikedFoods || []).join(", "),
        placeholder: "e.g., mushroom, brinjal, coconut"
      }
    });

    const savePrefsBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Save Food & Allergy Preferences",
      attrs: { type: "button" }
    });

    savePrefsBtn.addEventListener("click", async () => {
      const dislikedList = dislikeInput.value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await saveNutritionPreferences({
        dietType: dietSelect.value,
        allergies: Array.from(selectedAllergies),
        dislikedFoods: dislikedList
      });
      renderInteractiveGuides();
      showToast("Food preferences saved and applied strictly.");
    });

    prefsMount.append(
      createElement("h2", { className: "card-title", text: "Dietary Preferences & Allergy Safety" }),
      createElement("p", {
        className: "card-copy",
        text: "Items containing selected allergies, incompatible ingredients, or listed dislikes are strictly hidden across every meal list."
      }),
      createElement("div", {
        className: "field",
        children: [
          createElement("label", {
            className: "field-label",
            text: "Dietary Preference",
            attrs: { for: "nutrition-diet-select" }
          }),
          dietSelect
        ]
      }),
      createElement("div", {
        className: "field",
        children: [
          createElement("span", {
            className: "field-label",
            text: "Allergies to Exclude Strictly"
          }),
          allergyList
        ]
      }),
      createElement("div", {
        className: "field",
        children: [
          createElement("label", {
            className: "field-label",
            text: "Foods You Dislike (comma-separated)",
            attrs: { for: "nutrition-dislikes-input" }
          }),
          dislikeInput
        ]
      }),
      savePrefsBtn
    );
  }

  function renderJournal() {
    clearElement(journalMount);
    const entries = getFoodJournalEntries();

    const dateInput = createElement("input", {
      className: "field-input",
      attrs: { id: "food-journal-date", type: "date", value: todayIso }
    });
    const slotSelect = createElement("select", {
      className: "field-input",
      attrs: { id: "food-journal-slot" }
    });
    for (const s of MEAL_SLOTS) {
      slotSelect.append(createElement("option", { text: s, attrs: { value: s } }));
    }
    const descInput = createElement("input", {
      className: "field-input",
      attrs: {
        id: "food-journal-desc",
        type: "text",
        placeholder: "e.g., 2 idlis with vegetable sambar"
      }
    });
    const notesInput = createElement("input", {
      className: "field-input",
      attrs: {
        id: "food-journal-notes",
        type: "text",
        placeholder: "Optional: energy level, comfort, taste notes"
      }
    });

    const addLogBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Save Meal Log",
      attrs: { type: "button" }
    });

    addLogBtn.addEventListener("click", async () => {
      const res = await saveFoodJournalEntry({
        date: dateInput.value || todayIso,
        mealSlot: slotSelect.value,
        foodDescription: descInput.value,
        notes: notesInput.value
      });
      if (!res.ok) {
        showToast(res.message || "Enter what you ate first.", "error");
        return;
      }
      renderJournal();
      showToast("Saved entry to your private food journal.");
    });

    const listEl = createElement("div", { className: "stack-sm" });
    if (entries.length === 0) {
      listEl.append(
        createElement("p", {
          className: "card-meta",
          text: "No meals logged yet — this food journal is completely optional."
        })
      );
    } else {
      for (const entry of entries.slice(0, 12)) {
        const delBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Delete",
          attrs: { type: "button" }
        });
        delBtn.addEventListener("click", async () => {
          await deleteFoodJournalEntry(entry.id);
          renderJournal();
        });
        listEl.append(
          createElement("div", {
            className: "list-row",
            children: [
              createElement("div", {
                className: "stack-sm",
                children: [
                  createElement("strong", {
                    text: `${entry.mealSlot} — ${entry.foodDescription}`
                  }),
                  createElement("span", {
                    className: "card-meta",
                    text: `${formatIsoDate(entry.date)}${entry.notes ? ` · ${entry.notes}` : ""}`
                  })
                ]
              }),
              delBtn
            ]
          })
        );
      }
    }

    journalMount.append(
      createElement("h2", { className: "card-title", text: "Optional Daily Food Journal" }),
      createElement("p", {
        className: "card-copy",
        text: "Jot down everyday meals if you enjoy noticing patterns between food, sleep, and workout energy."
      }),
      createElement("div", {
        className: "card-grid card-grid--2",
        children: [
          createElement("div", {
            className: "field",
            children: [
              createElement("label", {
                className: "field-label",
                text: "Date",
                attrs: { for: "food-journal-date" }
              }),
              dateInput
            ]
          }),
          createElement("div", {
            className: "field",
            children: [
              createElement("label", {
                className: "field-label",
                text: "Meal Time",
                attrs: { for: "food-journal-slot" }
              }),
              slotSelect
            ]
          })
        ]
      }),
      createElement("div", {
        className: "card-grid card-grid--2",
        children: [
          createElement("div", {
            className: "field",
            children: [
              createElement("label", {
                className: "field-label",
                text: "What You Ate",
                attrs: { for: "food-journal-desc" }
              }),
              descInput
            ]
          }),
          createElement("div", {
            className: "field",
            children: [
              createElement("label", {
                className: "field-label",
                text: "How You Felt (Optional)",
                attrs: { for: "food-journal-notes" }
              }),
              notesInput
            ]
          })
        ]
      }),
      addLogBtn,
      listEl
    );
  }

  // ---- Static / Reference Educational Cards ----

  const routineCard = createElement("section", {
    className: "card stack",
    attrs: { "aria-label": "Simple Daily Meal Example" },
    children: [
      createElement("div", {
        className: "spread",
        children: [
          createElement("div", {
            className: "stack-sm",
            children: [
              createElement("span", {
                className: "pill pill--accent",
                text: SAMPLE_DAILY_ROUTINE.badge
              }),
              createElement("h2", {
                className: "card-title",
                text: SAMPLE_DAILY_ROUTINE.title
              }),
              createElement("p", {
                className: "card-copy",
                text: SAMPLE_DAILY_ROUTINE.subtitle
              })
            ]
          })
        ]
      }),
      createElement("div", {
        className: "nutrition-honest-note",
        text: SAMPLE_DAILY_ROUTINE.nonCompulsoryNotice
      }),
      createElement("div", {
        className: "nutrition-routine-grid",
        children: SAMPLE_DAILY_ROUTINE.slots.map((slot) =>
          createElement("div", {
            className: "nutrition-routine-slot",
            children: [
              createElement("span", {
                className: "nutrition-routine-slot__time",
                text: slot.timeOfDay
              }),
              createElement("p", {
                className: "nutrition-routine-slot__meal",
                text: slot.exampleMeal
              }),
              createElement("p", {
                className: "nutrition-routine-slot__why",
                text: slot.whyHelpful
              })
            ]
          })
        )
      })
    ]
  });

  const eatMoreCard = createElement("article", {
    className: "card stack",
    children: [
      createElement("h2", { className: "card-title", text: "Foods to Include Regularly" }),
      createElement("div", {
        className: "stack-sm",
        children: EAT_MORE_OFTEN_GROUPS.map((g) =>
          createElement("div", {
            className: "stack-sm",
            children: [
              createElement("strong", { text: g.title }),
              createElement("p", { className: "card-meta", text: `Examples: ${g.examples}` }),
              createElement("p", { className: "card-copy", text: g.why })
            ]
          })
        )
      })
    ]
  });

  const limitModerateCard = createElement("article", {
    className: "card stack",
    children: [
      createElement("h2", { className: "card-title", text: "Everyday Balance & Activity Tips" }),
      createElement("div", {
        className: "stack-sm",
        children: FOODS_TO_LIMIT_GUIDANCE.map((item) =>
          createElement("div", {
            className: "stack-sm",
            children: [
              createElement("strong", { text: item.category }),
              createElement("p", { className: "card-copy", text: item.note })
            ]
          })
        )
      }),
      createElement("div", {
        className: "stack-sm",
        children: [
          createElement("strong", { text: "Movement & Meal Harmony" }),
          createElement("ul", {
            className: "stack-sm",
            children: NUTRITION_WORKOUT_TIPS.map((tip) =>
              createElement("li", { className: "card-copy", text: tip })
            )
          })
        ]
      })
    ]
  });

  const hydroPrefsGrid = createElement("section", {
    className: "grid-12",
    children: [
      createElement("article", { className: "card span-5", children: [hydrationMount] }),
      createElement("article", { className: "card span-7", children: [prefsMount] })
    ]
  });

  const guidanceGrid = createElement("section", {
    className: "card-grid card-grid--2",
    children: [eatMoreCard, limitModerateCard]
  });

  const journalSection = createElement("article", {
    className: "card",
    children: [journalMount]
  });

  // Search wiring
  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    if (searchQuery.trim()) {
      clearBtn.classList.remove("hidden");
    } else {
      clearBtn.classList.add("hidden");
    }
    renderInteractiveGuides();
  });

  clearBtn.addEventListener("click", () => {
    searchQuery = "";
    searchInput.value = "";
    clearBtn.classList.add("hidden");
    renderInteractiveGuides();
    searchInput.focus();
  });

  // Initial population
  renderFilterTabs();
  renderInteractiveGuides();
  renderHydration();
  renderPrefs();
  renderJournal();

  root.append(
    hero,
    disclaimer,
    filterToolbar,
    activeSafetyBar,
    nutrientsMount,
    mealsSectionMount,
    routineCard,
    hydroPrefsGrid,
    guidanceGrid,
    journalSection
  );

  return root;
}
