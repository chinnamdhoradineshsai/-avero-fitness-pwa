/**
 * AVERO — Recovery & Mobility Centre Service
 * By RaynTech
 *
 * Powers filtering, saved favourites, and launching recovery/mobility flows
 * directly through AVERO's active session runner, rest timer & completion celebrations.
 */

import { RECOVERY_ROUTINES } from "../data/recovery-routines.js";
import { DURATION_BREAKDOWNS } from "../data/workout-plans.js";
import { getExerciseById } from "./library.service.js";
import { storageService } from "./storage.service.js";
import { isExerciseAllowed, saveActiveSession } from "./workout.service.js";

export const FAVORITE_RECOVERY_KEY = "favorite_recovery_routines";

export function getAllRecoveryRoutines() {
  return [...RECOVERY_ROUTINES];
}

export function getFavoriteRecoveryIds() {
  const list = storageService.get(FAVORITE_RECOVERY_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function isFavoriteRecoveryRoutine(routineId) {
  return getFavoriteRecoveryIds().includes(routineId);
}

export function toggleFavoriteRecoveryRoutine(routineId) {
  if (!routineId) return { isFavorite: false, ids: getFavoriteRecoveryIds() };
  const set = new Set(getFavoriteRecoveryIds());
  let added = false;
  if (set.has(routineId)) {
    set.delete(routineId);
    added = false;
  } else {
    set.add(routineId);
    added = true;
  }
  const next = Array.from(set);
  storageService.set(FAVORITE_RECOVERY_KEY, next);
  return { isFavorite: added, ids: next };
}

/**
 * Filter recovery routines by duration, type, equipment tier, experience level, & favorites.
 */
export function filterRecoveryRoutines(routines, filters = {}, profile = {}) {
  const type = filters.type || "All";
  const maxDuration = Number(filters.maxDuration) || 0;
  const equipment = filters.equipmentTier || "All";
  const difficulty = filters.difficulty || "All";
  const onlyMyEquipment = Boolean(filters.onlyMyEquipment);
  const favoritesOnly = Boolean(filters.favoritesOnly);
  const favSet = new Set(filters.favoriteIds || getFavoriteRecoveryIds());

  return (Array.isArray(routines) ? routines : []).filter((r) => {
    if (type !== "All" && r.type !== type) return false;
    if (maxDuration > 0 && Number(r.durationMinutes) > maxDuration) return false;
    if (equipment !== "All" && r.equipmentTier !== equipment) return false;
    if (difficulty !== "All" && r.difficulty !== difficulty) return false;
    if (favoritesOnly && !favSet.has(r.id)) return false;
    if (
      onlyMyEquipment &&
      !isExerciseAllowed(
        {
          equipmentTier: r.equipmentTier,
          requiredEquipment: r.requiredEquipment || [],
          category: "Walking and Recovery"
        },
        profile.equipment || "No equipment",
        profile.ownedBasicEquipment || [],
        "home"
      )
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Launch a Recovery & Mobility routine through the existing workout session engine
 * (uses Smart Rest Timer, Completion Popup, Sound System, and History saving).
 */
export function startRecoveryRoutineSession(routine, profile = {}) {
  if (!routine || !Array.isArray(routine.exerciseIds)) return null;
  const exercises = routine.exerciseIds
    .map((id) => getExerciseById(id))
    .filter(Boolean)
    .map((ex) => ({
      ...ex,
      sets: Math.min(2, ex.sets || 2),
      restSeconds: Math.min(45, ex.restSeconds || 30)
    }));

  if (exercises.length === 0) return null;

  const durationMinutes = Number(routine.durationMinutes) || 15;
  const session = {
    id: `recovery-${routine.id}-${Date.now()}`,
    day: new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date()),
    focus: `Recovery: ${routine.title}`,
    isRecoverySession: true,
    durationMinutes,
    breakdown: DURATION_BREAKDOWNS[durationMinutes] || DURATION_BREAKDOWNS[15] || DURATION_BREAKDOWNS[30],
    exercises,
    currentIndex: 0,
    completedIds: [],
    skippedIds: [],
    started: false,
    paused: false,
    restRemainingSec: 0,
    restEndsAtMs: null,
    startedAt: null,
    environment: profile.trainingEnvironment || "home"
  };

  saveActiveSession(session);
  return session;
}
