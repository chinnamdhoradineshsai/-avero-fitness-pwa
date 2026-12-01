/**
 * AVERO — Advanced Exercise Library & Favorites Service
 * By RaynTech
 *
 * Powers search, multi-filter discovery (muscle, equipment, difficulty,
 * category, time), strict equipment-safety checks, and saved favorites.
 */

import { EXERCISE_LIBRARY } from "../data/exercises.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";
import { getTrainingEnvironment, isExerciseAllowed } from "./workout.service.js";

export const FAVORITE_EXERCISES_KEY = "favorite_exercise_ids";

export const LIBRARY_CATEGORIES = Object.freeze([
  "All",
  "Chest and Triceps",
  "Back and Biceps",
  "Legs",
  "Shoulders and Core",
  "Full Body",
  "Walking and Recovery",
  "Stretching and Mobility"
]);

export const LIBRARY_MOVEMENT_GROUPS = Object.freeze([
  "All",
  "Upper Body",
  "Lower Body",
  "Core & Stability",
  "Cardio & Movement",
  "Stretching & Mobility"
]);

export const STRETCH_TIMING_ROLES = Object.freeze([
  { id: "All", label: "All Stretching & Mobility" },
  { id: "warmup", label: "Before-Workout Warm-Ups" },
  { id: "between", label: "Between-Activity Mobility" },
  { id: "cooldown", label: "After-Workout Cool-Downs" },
  { id: "flexibility", label: "Dedicated Flexibility" }
]);

export const LIBRARY_MUSCLE_FILTERS = Object.freeze([
  "All",
  "Chest",
  "Triceps",
  "Back",
  "Biceps",
  "Shoulders",
  "Core",
  "Quads",
  "Glutes",
  "Hamstrings",
  "Calves",
  "Full Body",
  "Mobility"
]);

export const LIBRARY_DIFFICULTIES = Object.freeze([
  "All",
  "Beginner",
  "Intermediate",
  "Experienced"
]);

export const LIBRARY_EQUIPMENT_TIERS = Object.freeze([
  "All",
  "No equipment",
  "Basic equipment",
  "Full gym equipment"
]);

let CACHED_ENRICHED_LIBRARY = null;

/**
 * Return all local exercises enriched with starting position, breathing cues,
 * common mistakes, YouTube links, duration metadata, and environment tags (cached).
 */
export function getAllLibraryExercises() {
  if (!CACHED_ENRICHED_LIBRARY) {
    CACHED_ENRICHED_LIBRARY = EXERCISE_LIBRARY.map(enrichExerciseRecord);
  }
  return CACHED_ENRICHED_LIBRARY;
}

/**
 * Look up a single enriched exercise by ID.
 */
export function getExerciseById(exerciseId) {
  const found = EXERCISE_LIBRARY.find((ex) => ex.id === exerciseId);
  return found ? enrichExerciseRecord(found) : null;
}

/**
 * Match a normalized muscle filter tag against targetMuscleGroup + category.
 */
function matchesMuscleFilter(exercise, muscleFilter) {
  if (!muscleFilter || muscleFilter === "All") return true;
  const target = `${exercise.targetMuscleGroup || ""} ${exercise.category || ""}`.toLowerCase();
  if (muscleFilter === "Back") {
    return /back|lat/.test(target);
  }
  if (muscleFilter === "Mobility") {
    return /mobility|spine|recovery/.test(target);
  }
  if (muscleFilter === "Shoulders") {
    return /shoulder|deltoid/.test(target);
  }
  return target.includes(muscleFilter.toLowerCase());
}

/**
 * Filter exercises strictly and honestly across search, category, muscle,
 * equipment tier, difficulty, available time, favorites, and user safety rules.
 */
export function filterLibraryExercises(exercises, filters = {}, profile = {}) {
  const search = String(filters.search || "").trim().toLowerCase();
  const category = filters.category || "All";
  const movementGroup = filters.movementGroup || "All";
  const stretchRole = filters.stretchRole || "All";
  const muscleGroup = filters.muscleGroup || "All";
  const equipmentTier = filters.equipmentTier || "All";
  const difficulty = filters.difficulty || "All";
  const environmentFilter = filters.environment || "All";
  const maxDuration = Number(filters.maxDuration) || 0;
  const onlyMyEquipment = Boolean(filters.onlyMyEquipment);
  const favoritesOnly = Boolean(filters.favoritesOnly);
  const activeMode = getTrainingEnvironment(profile);
  const favoriteSet = new Set(
    Array.isArray(filters.favoriteIds) ? filters.favoriteIds : getFavoriteExerciseIds()
  );

  return (Array.isArray(exercises) ? exercises : []).filter((ex) => {
    if (
      onlyMyEquipment &&
      !isExerciseAllowed(
        ex,
        activeMode === "gym" ? "Full gym equipment" : profile.equipment,
        profile.ownedBasicEquipment,
        activeMode
      )
    ) {
      return false;
    }
    if (environmentFilter === "home" && ex.environment === "gym") {
      return false;
    }
    if (environmentFilter === "gym" && ex.environment === "home") {
      return false;
    }
    if (favoritesOnly && !favoriteSet.has(ex.id)) {
      return false;
    }
    if (category !== "All" && ex.category !== category) {
      return false;
    }
    if (movementGroup !== "All" && ex.muscleGroupCategory !== movementGroup) {
      return false;
    }
    if (
      stretchRole !== "All" &&
      !(Array.isArray(ex.stretchRoles) && ex.stretchRoles.includes(stretchRole))
    ) {
      return false;
    }
    if (!matchesMuscleFilter(ex, muscleGroup)) {
      return false;
    }
    if (equipmentTier !== "All" && ex.equipmentTier !== equipmentTier) {
      return false;
    }
    if (difficulty !== "All" && ex.difficulty !== difficulty) {
      return false;
    }
    if (maxDuration > 0 && Number(ex.minPlanDuration || 15) > maxDuration) {
      return false;
    }
    if (search) {
      const haystack = [
        ex.name,
        ex.category,
        ex.targetMuscleGroup,
        ex.difficulty,
        ex.equipmentTier,
        ...(ex.instructions || []),
        ...(ex.commonMistakes || [])
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Return array of saved favorite exercise IDs.
 */
export function getFavoriteExerciseIds() {
  const list = storageService.get(FAVORITE_EXERCISES_KEY, []);
  return Array.isArray(list) ? list : [];
}

/**
 * Check whether an exercise ID is saved as a favorite.
 */
export function isFavoriteExercise(exerciseId) {
  return getFavoriteExerciseIds().includes(exerciseId);
}

/**
 * Toggle favorite status for an exercise and sync to Supabase if authenticated.
 */
export async function toggleFavoriteExercise(exerciseId) {
  if (!exerciseId) return { ok: false, isFavorite: false };
  const current = new Set(getFavoriteExerciseIds());
  let added = false;

  if (current.has(exerciseId)) {
    current.delete(exerciseId);
    added = false;
  } else {
    current.add(exerciseId);
    added = true;
  }

  const nextList = Array.from(current);
  storageService.set(FAVORITE_EXERCISES_KEY, nextList);

  if (added) {
    await upsertUserTableRow(
      "user_favorite_exercises",
      { exercise_id: exerciseId },
      "user_id,exercise_id"
    );
  } else {
    await deleteUserTableRow("user_favorite_exercises", "exercise_id", exerciseId);
  }

  return { ok: true, isFavorite: added, favoriteIds: nextList };
}

/**
 * Pull favorite exercises from Supabase for authenticated user and merge locally.
 */
export async function syncFavoriteExercisesFromCloud() {
  const res = await fetchUserTableRows("user_favorite_exercises", "created_at", false);
  if (!res.ok) return res;
  const merged = new Set(getFavoriteExerciseIds());
  for (const row of res.rows) {
    if (row.exercise_id) merged.add(row.exercise_id);
  }
  const nextList = Array.from(merged);
  storageService.set(FAVORITE_EXERCISES_KEY, nextList);
  return { ok: true, count: nextList.length };
}
