/**
 * AVERO — Workout Plan Editor Service
 * By RaynTech
 *
 * Manages the user's editable weekly schedule (`user_workout_plan`), snapshots
 * for restoring previous plans (`previous_plan_snapshot`), saved exercise
 * alternatives, and Supabase synchronization without ever altering completed
 * `workout_history`.
 */

import { EXERCISE_LIBRARY } from "../data/exercises.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { authService } from "../auth/auth.service.js";
import { getSafeErrorMessage, logServiceError } from "../utils/helpers.js";
import { fetchUserTableRows, upsertUserTableRow } from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";
import {
  buildWorkoutSession,
  getTrainingEnvironment,
  isExerciseAllowed
} from "./workout.service.js";

export const USER_PLAN_KEY = "user_workout_plan";
export const PREVIOUS_PLAN_KEY = "previous_plan_snapshot";
export const SAVED_ALTERNATIVES_KEY = "saved_exercise_alternatives";

const FOCUS_CHOICES = [
  "Upper Body — Push",
  "Lower Body — Legs & Glutes",
  "Core, Stability and Cardio",
  "Upper Body — Pull",
  "Lower Body & Balance",
  "Full-Body & Enjoyable Cardio",
  "Rest, Recovery & Gentle Mobility",
  "Chest and Triceps",
  "Back and Biceps",
  "Walking and Recovery",
  "Legs",
  "Shoulders and Core",
  "Full Body",
  "Stretching and Mobility",
  "Rest"
];

export function getPlanFocusChoices() {
  return [...FOCUS_CHOICES];
}

function getExerciseMap() {
  return new Map(EXERCISE_LIBRARY.map((item) => [item.id, enrichExerciseRecord(item)]));
}

/**
 * Derive sensible default warm-up and cool-down stretch IDs matching available equipment.
 */
function getDefaultStretchPair(profile) {
  const mode = getTrainingEnvironment(profile);
  const effEquip = mode === "gym" ? "Full gym equipment" : profile.equipment;
  const owned = Array.isArray(profile?.ownedBasicEquipment) ? profile.ownedBasicEquipment : [];
  const stretches = EXERCISE_LIBRARY.map(enrichExerciseRecord).filter(
    (ex) =>
      ex.category === "Stretching and Mobility" &&
      isExerciseAllowed(ex, effEquip, owned, mode)
  );
  const warmup = stretches.find((ex) => ex.stretchRoles?.includes("warmup"));
  const cooldown = stretches.find((ex) => ex.stretchRoles?.includes("cooldown"));
  return {
    warmupIds: warmup ? [warmup.id] : [],
    cooldownIds: cooldown ? [cooldown.id] : []
  };
}

/**
 * Build a fresh editable 7-day plan from WEEKLY_SPLIT + user profile.
 * @param {Object} profile
 */
export function buildDefaultEditablePlan(profile = {}) {
  const mode = getTrainingEnvironment(profile);
  const stretchDefaults = getDefaultStretchPair(profile);
  const days = {};

  for (const split of WEEKLY_SPLIT) {
    if (split.isRest) {
      days[split.day] = {
        day: split.day,
        shortDay: split.shortDay,
        focus: split.focus,
        isRest: true,
        isWalkingDay: false,
        durationMinutes: 0,
        warmupIds: [],
        exerciseIds: [],
        cooldownIds: [],
        notes: split.summary
      };
      continue;
    }

    const built = buildWorkoutSession({
      day: split.day,
      focus: split.focus,
      durationMinutes: profile.preferredDuration || 30,
      experience: profile.experience || "Beginner",
      equipment: profile.equipment || "No equipment",
      ownedBasicEquipment: profile.ownedBasicEquipment || [],
      trainingEnvironment: mode,
      mobilityComfort: profile.mobilityComfort || "Comfortable with full movement",
      customDayPlan: { focus: split.focus, isRest: true } // force baseline selector
    });

    days[split.day] = {
      day: split.day,
      shortDay: split.shortDay,
      focus: split.focus,
      isRest: false,
      isWalkingDay: Boolean(split.isWalkingDay),
      durationMinutes: profile.preferredDuration || 30,
      warmupIds: [...stretchDefaults.warmupIds],
      exerciseIds: built.exercises
        .filter((ex) => ex.slotRole !== "warmup" && ex.slotRole !== "cooldown")
        .map((ex) => ex.id),
      cooldownIds: [...stretchDefaults.cooldownIds],
      notes: split.summary
    };
  }

  return {
    schemaVersion: 1,
    updatedAt: "",
    days
  };
}

/**
 * Build an unsaved 7-day weekly plan preview for a target experience level
 * using the user's current equipment, environment, duration, and mobility settings.
 * Never alters stored `user_workout_plan` or completed `workout_history`.
 * @param {string} targetLevel - "Beginner" | "Intermediate" | "Experienced"
 * @param {Object} [profile={}]
 */
export function buildPlanPreviewForExperience(targetLevel, profile = {}) {
  const safeLevel = ["Beginner", "Intermediate", "Experienced"].includes(targetLevel)
    ? targetLevel
    : profile.experience || "Beginner";
  const plan = buildDefaultEditablePlan({
    ...profile,
    experience: safeLevel
  });
  const byId = new Map(EXERCISE_LIBRARY.map((ex) => [ex.id, ex]));

  const days = WEEKLY_SPLIT.map((split) => {
    const dayPlan = plan.days[split.day];
    return {
      ...dayPlan,
      warmupExercises: (dayPlan.warmupIds || []).map((id) => byId.get(id)).filter(Boolean),
      mainExercises: (dayPlan.exerciseIds || []).map((id) => byId.get(id)).filter(Boolean),
      cooldownExercises: (dayPlan.cooldownIds || []).map((id) => byId.get(id)).filter(Boolean)
    };
  });

  return {
    experienceLevel: safeLevel,
    plan,
    days
  };
}

/**
 * Retrieve stored user workout plan merged safely with WEEKLY_SPLIT defaults.
 * @param {Object} profile
 */
export function getEditablePlan(profile = {}) {
  const baseline = buildDefaultEditablePlan(profile);
  const stored = storageService.get(USER_PLAN_KEY, null);
  if (!stored || typeof stored !== "object" || !stored.days) {
    return baseline;
  }

  const mergedDays = {};
  for (const split of WEEKLY_SPLIT) {
    const def = baseline.days[split.day];
    const saved = stored.days[split.day];
    if (!saved || typeof saved !== "object") {
      mergedDays[split.day] = def;
      continue;
    }
    mergedDays[split.day] = {
      day: split.day,
      shortDay: split.shortDay,
      focus: typeof saved.focus === "string" && saved.focus ? saved.focus : def.focus,
      isRest: saved.isRest !== undefined ? Boolean(saved.isRest) : def.isRest,
      isWalkingDay:
        saved.isWalkingDay !== undefined ? Boolean(saved.isWalkingDay) : def.isWalkingDay,
      durationMinutes: Number(saved.durationMinutes) || def.durationMinutes,
      warmupIds: Array.isArray(saved.warmupIds) ? [...saved.warmupIds] : [...def.warmupIds],
      exerciseIds: Array.isArray(saved.exerciseIds)
        ? [...saved.exerciseIds]
        : [...def.exerciseIds],
      cooldownIds: Array.isArray(saved.cooldownIds)
        ? [...saved.cooldownIds]
        : [...def.cooldownIds],
      notes: typeof saved.notes === "string" ? saved.notes : def.notes
    };
  }

  return {
    schemaVersion: 1,
    updatedAt: stored.updatedAt || "",
    days: mergedDays
  };
}

export function getPreviousPlanSnapshot() {
  const snap = storageService.get(PREVIOUS_PLAN_KEY, null);
  return snap && typeof snap === "object" && snap.days ? snap : null;
}

function getSlotKey(slot) {
  if (slot === "warmup") return "warmupIds";
  if (slot === "cooldown") return "cooldownIds";
  return "exerciseIds";
}

function clonePlan(plan) {
  return structuredClone(plan);
}

/**
 * Add an exercise ID to a specific day & slot ("warmup" | "main" | "cooldown").
 */
export function addExerciseToDay(plan, dayName, exerciseId, slot = "main") {
  const next = clonePlan(plan);
  const dayPlan = next.days?.[dayName];
  if (!dayPlan || !exerciseId) return next;
  const key = getSlotKey(slot);
  if (!Array.isArray(dayPlan[key])) dayPlan[key] = [];
  if (!dayPlan[key].includes(exerciseId)) {
    dayPlan[key].push(exerciseId);
    if (dayPlan.isRest && slot === "main") {
      dayPlan.isRest = false;
      if (dayPlan.focus === "Rest") dayPlan.focus = "Custom Activity";
    }
  }
  return next;
}

/**
 * Remove an exercise at `index` from a specific day & slot.
 */
export function removeExerciseFromDay(plan, dayName, index, slot = "main") {
  const next = clonePlan(plan);
  const dayPlan = next.days?.[dayName];
  if (!dayPlan) return next;
  const key = getSlotKey(slot);
  if (Array.isArray(dayPlan[key]) && index >= 0 && index < dayPlan[key].length) {
    dayPlan[key].splice(index, 1);
  }
  return next;
}

/**
 * Replace an exercise at `index` with `newExerciseId` while keeping position.
 */
export function replaceExerciseInDay(plan, dayName, index, newExerciseId, slot = "main") {
  const next = clonePlan(plan);
  const dayPlan = next.days?.[dayName];
  if (!dayPlan || !newExerciseId) return next;
  const key = getSlotKey(slot);
  if (Array.isArray(dayPlan[key]) && index >= 0 && index < dayPlan[key].length) {
    dayPlan[key][index] = newExerciseId;
  }
  return next;
}

/**
 * Reorder an exercise within a day's slot (`fromIndex` -> `toIndex`).
 */
export function reorderExerciseInDay(plan, dayName, fromIndex, toIndex, slot = "main") {
  const next = clonePlan(plan);
  const dayPlan = next.days?.[dayName];
  if (!dayPlan) return next;
  const key = getSlotKey(slot);
  const arr = dayPlan[key];
  if (
    !Array.isArray(arr) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= arr.length ||
    toIndex >= arr.length ||
    fromIndex === toIndex
  ) {
    return next;
  }
  const [moved] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, moved);
  return next;
}

/**
 * Update a day's focus, rest flag, or notes cleanly.
 */
export function updateDayPlanMeta(plan, dayName, { focus, isRest, notes } = {}) {
  const next = clonePlan(plan);
  const dayPlan = next.days?.[dayName];
  if (!dayPlan) return next;
  if (typeof focus === "string" && focus.trim()) {
    dayPlan.focus = focus.trim();
  }
  if (isRest !== undefined) {
    dayPlan.isRest = Boolean(isRest);
    if (dayPlan.isRest) dayPlan.focus = "Rest";
  }
  if (typeof notes === "string") {
    dayPlan.notes = notes.trim();
  }
  return next;
}

/**
 * Resolve rich exercise records for display in the plan editor / preview.
 */
export function resolveDayExercises(dayPlan) {
  if (!dayPlan) return { warmup: [], main: [], cooldown: [] };
  const map = getExerciseMap();
  const hydrate = (ids) =>
    (Array.isArray(ids) ? ids : []).map((id) => map.get(id)).filter(Boolean);
  return {
    warmup: hydrate(dayPlan.warmupIds),
    main: hydrate(dayPlan.exerciseIds),
    cooldown: hydrate(dayPlan.cooldownIds)
  };
}

/**
 * Persist edited weekly plan, storing the prior version in `previous_plan_snapshot`.
 * NEVER clears or modifies `workout_history`.
 * @param {Object} plan
 * @param {Object} [profile={}]
 * @param {Object} [options={}]
 */
export async function saveEditedWorkoutPlan(
  plan,
  profile = {},
  { saveSnapshot = true } = {}
) {
  const existing = storageService.get(USER_PLAN_KEY, null);
  if (saveSnapshot) {
    const snapshotTarget =
      existing && existing.days ? existing : buildDefaultEditablePlan(profile);
    storageService.set(PREVIOUS_PLAN_KEY, {
      savedAt: new Date().toISOString(),
      days: structuredClone(snapshotTarget.days)
    });
  }

  const nowIso = new Date().toISOString();
  const payload = {
    schemaVersion: 1,
    updatedAt: nowIso,
    days: structuredClone(plan.days || {})
  };
  storageService.set(USER_PLAN_KEY, payload);

  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: true, synced: false, updatedAt: nowIso };
  }

  try {
    const planId = `active_plan_${user.id}`;
    const planRes = await upsertUserTableRow(
      "user_workout_plans",
      {
        id: planId,
        title: "AVERO Weekly Plan",
        experience_level: profile.experience || "Beginner",
        equipment_mode: getTrainingEnvironment(profile),
        plan_json: payload,
        is_active: true,
        updated_at: nowIso
      },
      "id"
    );

    if (!planRes.ok) {
      return { ok: true, synced: false, error: planRes.error, updatedAt: nowIso };
    }

    // Also sync normalized item rows for workout_plan_items table cleanly
    const itemRows = [];
    for (const dayPlan of Object.values(payload.days)) {
      const slots = [
        { slot: "warmup", ids: dayPlan.warmupIds || [] },
        { slot: "main", ids: dayPlan.exerciseIds || [] },
        { slot: "cooldown", ids: dayPlan.cooldownIds || [] }
      ];
      for (const s of slots) {
        s.ids.forEach((exerciseId, idx) => {
          itemRows.push({
            id: `${user.id}_${dayPlan.day}_${s.slot}_${idx}`,
            user_id: user.id,
            plan_id: planId,
            day_of_week: dayPlan.day,
            slot_type: s.slot,
            exercise_id: exerciseId,
            sort_order: idx,
            is_rest: Boolean(dayPlan.isRest)
          });
        });
      }
    }

    await client.from("workout_plan_items").delete().eq("user_id", user.id).eq("plan_id", planId);
    if (itemRows.length > 0) {
      const { error: itemsErr } = await client.from("workout_plan_items").insert(itemRows);
      if (itemsErr) {
        logServiceError("planEditor.syncItems", itemsErr);
      }
    }

    return { ok: true, synced: true, updatedAt: nowIso };
  } catch (error) {
    logServiceError("planEditor.savePlan", error);
    return {
      ok: true,
      synced: false,
      error: getSafeErrorMessage(error, "Saved locally; cloud sync pending."),
      updatedAt: nowIso
    };
  }
}

/**
 * Restore the previously saved plan snapshot cleanly without touching workout_history.
 */
export async function restorePreviousWorkoutPlan(profile = {}) {
  const snap = getPreviousPlanSnapshot();
  if (!snap || !snap.days) {
    return {
      ok: false,
      error: "No previous plan snapshot found yet. Save an edit first to enable restore."
    };
  }
  const restoredPlan = {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    days: structuredClone(snap.days)
  };
  await saveEditedWorkoutPlan(restoredPlan, profile, { saveSnapshot: true });
  return { ok: true, plan: restoredPlan };
}

/**
 * Fetch user's saved weekly plan from Supabase on sign-in if available and newer.
 */
export async function syncWorkoutPlansFromCloud() {
  try {
    const res = await fetchUserTableRows("user_workout_plans", "updated_at", false);
    if (!res.ok || !Array.isArray(res.rows) || res.rows.length === 0) {
      return null;
    }
    const latest = res.rows[0];
    const cloudPlan = latest?.plan_json;
    if (!cloudPlan || !cloudPlan.days) return null;

    const localPlan = storageService.get(USER_PLAN_KEY, null);
    const localUpdated = String(localPlan?.updatedAt || "");
    const cloudUpdated = String(latest.updated_at || cloudPlan.updatedAt || "");

    if (!localPlan || (cloudUpdated && cloudUpdated > localUpdated)) {
      const normalized = {
        schemaVersion: 1,
        updatedAt: cloudUpdated,
        days: cloudPlan.days
      };
      storageService.set(USER_PLAN_KEY, normalized);
      return normalized;
    }
    return localPlan;
  } catch (error) {
    logServiceError("planEditor.syncFromCloud", error);
    return null;
  }
}

/**
 * Manage saved alternative exercises per movement (`saved_exercise_alternatives`).
 */
export function getSavedAlternativesMap() {
  const map = storageService.get(SAVED_ALTERNATIVES_KEY, {});
  return map && typeof map === "object" && !Array.isArray(map) ? map : {};
}

export function getSavedAlternativesForExercise(exerciseId) {
  const map = getSavedAlternativesMap();
  return Array.isArray(map[exerciseId]) ? map[exerciseId] : [];
}

export async function saveExerciseAlternativeChoice(originalId, alternativeId) {
  if (!originalId || !alternativeId || originalId === alternativeId) return [];
  const map = getSavedAlternativesMap();
  const list = Array.isArray(map[originalId]) ? map[originalId] : [];
  const next = [alternativeId, ...list.filter((id) => id !== alternativeId)].slice(0, 6);
  map[originalId] = next;
  storageService.set(SAVED_ALTERNATIVES_KEY, map);

  const { user } = authService.getState();
  const scopedId = user?.id
    ? `${user.id}__${originalId}__${alternativeId}`
    : `${originalId}__${alternativeId}`;

  await upsertUserTableRow(
    "saved_exercise_alternatives",
    {
      id: scopedId,
      original_exercise_id: originalId,
      alternative_exercise_id: alternativeId,
      updated_at: new Date().toISOString()
    },
    "id"
  );

  return next;
}

/**
 * Pull user's saved alternative exercise choices from Supabase on login.
 */
export async function syncSavedAlternativesFromCloud() {
  try {
    const res = await fetchUserTableRows("saved_exercise_alternatives", "updated_at", false);
    if (!res.ok || !Array.isArray(res.rows) || res.rows.length === 0) {
      return getSavedAlternativesMap();
    }
    const map = getSavedAlternativesMap();
    for (const row of res.rows) {
      const orig = row.original_exercise_id;
      const alt = row.alternative_exercise_id;
      if (!orig || !alt || orig === alt) continue;
      const existing = Array.isArray(map[orig]) ? map[orig] : [];
      if (!existing.includes(alt)) {
        map[orig] = [alt, ...existing].slice(0, 6);
      }
    }
    storageService.set(SAVED_ALTERNATIVES_KEY, map);
    return map;
  } catch (error) {
    logServiceError("planEditor.syncSavedAlternatives", error);
    return getSavedAlternativesMap();
  }
}
