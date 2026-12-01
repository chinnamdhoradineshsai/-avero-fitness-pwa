/**
 * AVERO Nutrition Service
 * By RaynTech
 *
 * Manages diet preferences, strict allergy filtering, optional food journal,
 * hydration tracking, hydration reminders, and RLS-protected Supabase sync.
 */

import {
  FOOD_CATALOG,
  MEAL_SLOTS,
  NUTRITION_WORKOUT_TIPS
} from "../data/nutrition.js";
import { getTodayIsoDate } from "../utils/date.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const NUTRITION_PREFS_KEY = "nutrition_preferences";
export const FOOD_JOURNAL_KEY = "food_journal_entries";
export const HYDRATION_LOGS_KEY = "hydration_logs";

export const DEFAULT_NUTRITION_PREFS = Object.freeze({
  dietType: "no_preference",
  allergies: [],
  dislikedFoods: [],
  culturalNotes: "",
  hydrationReminderEnabled: false,
  hydrationIntervalMinutes: 90,
  updatedAt: ""
});

export function normalizeNutritionPrefs(raw = {}) {
  const validDiets = ["no_preference", "vegetarian", "non_vegetarian", "eggetarian", "vegan"];
  const dietType = validDiets.includes(raw.dietType) ? raw.dietType : "no_preference";
  const allergies = Array.isArray(raw.allergies)
    ? Array.from(new Set(raw.allergies.map((a) => String(a).trim().toLowerCase()).filter(Boolean)))
    : [];
  const dislikedFoods = Array.isArray(raw.dislikedFoods)
    ? Array.from(new Set(raw.dislikedFoods.map((d) => String(d).trim().toLowerCase()).filter(Boolean)))
    : [];
  const interval = Number(raw.hydrationIntervalMinutes);

  return {
    dietType,
    allergies,
    dislikedFoods,
    culturalNotes: String(raw.culturalNotes || "").trim().slice(0, 240),
    hydrationReminderEnabled: Boolean(raw.hydrationReminderEnabled),
    hydrationIntervalMinutes:
      Number.isFinite(interval) && interval >= 30 && interval <= 360 ? Math.round(interval) : 90,
    updatedAt: raw.updatedAt || ""
  };
}

export function getNutritionPreferences() {
  const raw = storageService.get(NUTRITION_PREFS_KEY, {});
  return normalizeNutritionPrefs(raw);
}

export async function saveNutritionPreferences(partial = {}) {
  const current = getNutritionPreferences();
  const next = normalizeNutritionPrefs({
    ...current,
    ...partial,
    updatedAt: new Date().toISOString()
  });
  storageService.set(NUTRITION_PREFS_KEY, next);

  await upsertUserTableRow(
    "nutrition_preferences",
    {
      diet_type: next.dietType,
      allergies: next.allergies,
      disliked_foods: next.dislikedFoods,
      cultural_notes: next.culturalNotes,
      hydration_reminder_enabled: next.hydrationReminderEnabled,
      hydration_interval_minutes: next.hydrationIntervalMinutes,
      updated_at: next.updatedAt
    },
    "user_id"
  );

  return { ok: true, preferences: next };
}

/**
 * Filter food items STRICTLY by user diet preference, known allergies, and dislikes.
 * Safety rule: Never return any item containing a declared allergy or disliked ingredient.
 */
const ALLERGEN_SYNONYMS = Object.freeze({
  dairy: ["dairy", "milk", "curd", "dahi", "paneer", "raita", "ghee", "cheese", "butter"],
  peanuts: ["peanut", "peanuts", "groundnut", "groundnuts"],
  eggs: ["egg", "eggs"],
  gluten: ["gluten", "wheat", "roti", "chapati", "naan", "semolina", "rava", "bread", "toast"]
});

export function filterRecommendedFoods(
  foods = FOOD_CATALOG,
  prefs = getNutritionPreferences(),
  mealSlot = "All",
  searchQuery = ""
) {
  const allergies = (prefs.allergies || []).map((a) => a.toLowerCase().trim()).filter(Boolean);
  const dislikes = (prefs.dislikedFoods || []).map((d) => d.toLowerCase().trim()).filter(Boolean);
  const diet = prefs.dietType || "no_preference";
  const query = String(searchQuery || "").trim().toLowerCase();

  return (Array.isArray(foods) ? foods : []).filter((food) => {
    if (mealSlot && mealSlot !== "All" && !(food.mealSlots || []).includes(mealSlot)) {
      return false;
    }

    if (diet !== "no_preference" && !(food.dietTypes || []).includes(diet)) {
      return false;
    }

    const foodAllergens = (food.allergens || []).map((a) => a.toLowerCase());
    const ingredientHaystack = `${food.name} ${food.ingredientsText || ""}`.toLowerCase();

    for (const allergen of allergies) {
      if (foodAllergens.includes(allergen) || ingredientHaystack.includes(allergen)) {
        return false;
      }
      const syns = ALLERGEN_SYNONYMS[allergen];
      if (syns && syns.some((kw) => new RegExp(`\\b${kw}s?\\b`, "i").test(ingredientHaystack))) {
        return false;
      }
    }

    for (const dislike of dislikes) {
      if (dislike && ingredientHaystack.includes(dislike)) {
        return false;
      }
    }

    if (query) {
      const componentsText = (food.mealComponents || [])
        .map((c) => `${c.part} ${c.provides}`)
        .join(" ");
      const searchable = [
        food.name,
        food.category,
        (food.mealSlots || []).join(" "),
        food.ingredientsText,
        food.generalNutrition,
        (food.importantNutrients || []).join(" "),
        componentsText,
        food.servingDescription,
        food.pairingIdeas
      ]
        .join(" ")
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Filter important nutrient cards safely by search query.
 */
export function filterNutrientGuide(nutrients = [], searchQuery = "") {
  const list = Array.isArray(nutrients) ? nutrients : [];
  const query = String(searchQuery || "").trim().toLowerCase();
  if (!query) return list;
  return list.filter((item) => {
    const searchable = [
      item.name,
      item.shortRole,
      item.whyUseful,
      (item.foodExamples || []).join(" "),
      item.everydaySourcesText,
      item.simplePairingTip
    ]
      .join(" ")
      .toLowerCase();
    return searchable.includes(query);
  });
}

// ---- Optional Daily Food Journal ----

export function getFoodJournalEntries() {
  const list = storageService.get(FOOD_JOURNAL_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const dCmp = String(b.date || "").localeCompare(String(a.date || ""));
    if (dCmp !== 0) return dCmp;
    return String(b.updatedAt || b.createdAt || "").localeCompare(
      String(a.updatedAt || a.createdAt || "")
    );
  });
}

export async function saveFoodJournalEntry({
  id,
  date = getTodayIsoDate(),
  mealSlot = "Breakfast",
  foodDescription = "",
  notes = ""
}) {
  const cleanDesc = String(foodDescription || "").trim().slice(0, 300);
  if (!cleanDesc) {
    return { ok: false, error: "Please enter what meal or food you had." };
  }
  const cleanSlot = MEAL_SLOTS.includes(mealSlot) ? mealSlot : "General";
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))
    ? date
    : getTodayIsoDate();
  const cleanNotes = String(notes || "").trim().slice(0, 300);

  const nowIso = new Date().toISOString();
  const list = getFoodJournalEntries();
  const existingIdx = id ? list.findIndex((e) => e.id === id) : -1;

  const entry = {
    id:
      existingIdx >= 0
        ? list[existingIdx].id
        : `food-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: cleanDate,
    mealSlot: cleanSlot,
    foodDescription: cleanDesc,
    notes: cleanNotes,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : nowIso,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) list[existingIdx] = entry;
  else list.unshift(entry);
  storageService.set(FOOD_JOURNAL_KEY, list.slice(0, 365));

  await upsertUserTableRow(
    "food_journal_entries",
    {
      entry_id: entry.id,
      entry_date: entry.date,
      meal_slot: entry.mealSlot,
      food_description: entry.foodDescription,
      notes: entry.notes,
      updated_at: entry.updatedAt
    },
    "user_id,entry_id"
  );

  return { ok: true, entry };
}

export async function deleteFoodJournalEntry(entryId) {
  if (!entryId) return { ok: false };
  const next = getFoodJournalEntries().filter((e) => e.id !== entryId);
  storageService.set(FOOD_JOURNAL_KEY, next);
  await deleteUserTableRow("food_journal_entries", "entry_id", entryId);
  return { ok: true };
}

// ---- Optional Daily Hydration Tracker ----

export function getAllHydrationLogs() {
  const map = storageService.get(HYDRATION_LOGS_KEY, {});
  return map && typeof map === "object" && !Array.isArray(map) ? map : {};
}

export function getTodayHydration(dateIso = getTodayIsoDate()) {
  const logs = getAllHydrationLogs();
  return logs[dateIso] || { date: dateIso, glasses: 0, notes: "", updatedAt: "" };
}

export async function recordHydration(glassesCount, dateIso = getTodayIsoDate(), notes = "") {
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(dateIso || ""))
    ? dateIso
    : getTodayIsoDate();
  const cleanGlasses = Math.max(0, Math.min(40, Math.round(Number(glassesCount) || 0)));
  const cleanNotes = String(notes || "").trim().slice(0, 160);
  const nowIso = new Date().toISOString();

  const logs = { ...getAllHydrationLogs() };
  const record = {
    date: cleanDate,
    glasses: cleanGlasses,
    notes: cleanNotes,
    updatedAt: nowIso
  };
  logs[cleanDate] = record;
  storageService.set(HYDRATION_LOGS_KEY, logs);

  await upsertUserTableRow(
    "hydration_logs",
    {
      log_date: cleanDate,
      glasses_count: cleanGlasses,
      notes: cleanNotes,
      updated_at: nowIso
    },
    "user_id,log_date"
  );

  return { ok: true, record };
}

export async function incrementHydrationGlass(delta = 1, dateIso = getTodayIsoDate()) {
  const current = getTodayHydration(dateIso);
  return recordHydration(Math.max(0, (current.glasses || 0) + delta), dateIso, current.notes || "");
}

export function getNutritionWorkoutTip(context = "post") {
  return NUTRITION_WORKOUT_TIPS[context] || NUTRITION_WORKOUT_TIPS.post;
}

export async function syncNutritionFromCloud() {
  const [prefRes, journalRes, hydroRes] = await Promise.all([
    fetchUserTableRows("nutrition_preferences"),
    fetchUserTableRows("food_journal_entries", "entry_date", false),
    fetchUserTableRows("hydration_logs", "log_date", false)
  ]);

  if (prefRes.ok && prefRes.rows.length > 0) {
    const r = prefRes.rows[0];
    const localPrefs = getNutritionPreferences();
    if (!localPrefs.updatedAt || (r.updated_at || "") >= localPrefs.updatedAt) {
      storageService.set(
        NUTRITION_PREFS_KEY,
        normalizeNutritionPrefs({
          dietType: r.diet_type,
          allergies: r.allergies,
          dislikedFoods: r.disliked_foods,
          culturalNotes: r.cultural_notes,
          hydrationReminderEnabled: r.hydration_reminder_enabled,
          hydrationIntervalMinutes: r.hydration_interval_minutes,
          updatedAt: r.updated_at
        })
      );
    }
  }

  if (journalRes.ok) {
    const byId = new Map();
    for (const item of getFoodJournalEntries()) byId.set(item.id, item);
    for (const row of journalRes.rows) {
      if (!row.entry_id) continue;
      const localU = byId.get(row.entry_id)?.updatedAt || "";
      if (!localU || (row.updated_at || "") >= localU) {
        byId.set(row.entry_id, {
          id: row.entry_id,
          date: String(row.entry_date || "").slice(0, 10),
          mealSlot: row.meal_slot || "Breakfast",
          foodDescription: row.food_description || "",
          notes: row.notes || "",
          createdAt: row.created_at || row.updated_at || new Date().toISOString(),
          updatedAt: row.updated_at || new Date().toISOString()
        });
      }
    }
    storageService.set(FOOD_JOURNAL_KEY, Array.from(byId.values()));
  }

  if (hydroRes.ok) {
    const merged = { ...getAllHydrationLogs() };
    for (const row of hydroRes.rows) {
      const iso = String(row.log_date || "").slice(0, 10);
      if (!iso) continue;
      const localU = merged[iso]?.updatedAt || "";
      if (!localU || (row.updated_at || "") >= localU) {
        merged[iso] = {
          date: iso,
          glasses: Number(row.glasses_count) || 0,
          notes: row.notes || "",
          updatedAt: row.updated_at || new Date().toISOString()
        };
      }
    }
    storageService.set(HYDRATION_LOGS_KEY, merged);
  }

  return { ok: true };
}
