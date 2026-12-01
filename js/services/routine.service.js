/**
 * AVERO — Custom Workout Builder Service
 * By RaynTech
 *
 * Manages creation, editing, duplication, deletion, reordering, equipment
 * compatibility validation, and session launching for user custom routines.
 */

import { getDurationBreakdown, getTrainingEnvironment } from "./workout.service.js";
import { getExerciseById } from "./library.service.js";
import { isExerciseAllowed, saveActiveSession } from "./workout.service.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const CUSTOM_ROUTINES_KEY = "custom_workout_routines";

function normalizeRoutineExercises(items) {
  if (!Array.isArray(items)) return [];
  const normalized = [];
  for (const item of items) {
    if (!item || !item.exerciseId) continue;
    const base = getExerciseById(item.exerciseId);
    if (!base) continue;
    normalized.push({
      exerciseId: base.id,
      name: base.name,
      category: base.category,
      sets: Math.max(1, Math.min(10, Math.round(Number(item.sets) || base.sets || 3))),
      reps: String(item.reps || base.reps || "8–12").slice(0, 32),
      restSeconds: Math.max(
        15,
        Math.min(300, Math.round(Number(item.restSeconds) || base.restSeconds || 60))
      )
    });
  }
  return normalized;
}

/**
 * Return all saved custom routines sorted newest-updated first.
 */
export function getCustomRoutines() {
  const list = storageService.get(CUSTOM_ROUTINES_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) =>
    String(b.updatedAt || b.createdAt || "").localeCompare(
      String(a.updatedAt || a.createdAt || "")
    )
  );
}

/**
 * Retrieve one custom routine by ID.
 */
export function getCustomRoutineById(routineId) {
  return getCustomRoutines().find((r) => r.id === routineId) || null;
}

/**
 * Validate equipment compatibility of a custom exercise sequence against a user's profile.
 */
export function validateRoutineEquipmentCompatibility(exercises = [], profile = {}) {
  const mode = getTrainingEnvironment(profile);
  const equipmentTier = mode === "gym" ? "Full gym equipment" : profile.equipment || "No equipment";
  const ownedBasic = Array.isArray(profile.ownedBasicEquipment)
    ? profile.ownedBasicEquipment
    : [];

  const incompatible = [];
  for (const item of Array.isArray(exercises) ? exercises : []) {
    const fullEx = getExerciseById(item.exerciseId || item.id);
    if (!fullEx) continue;
    if (!isExerciseAllowed(fullEx, equipmentTier, ownedBasic, mode)) {
      incompatible.push({
        id: fullEx.id,
        name: fullEx.name,
        requiredEquipment: fullEx.requiredEquipment,
        equipmentTier: fullEx.equipmentTier
      });
    }
  }

  return {
    compatible: incompatible.length === 0,
    incompatibleExercises: incompatible
  };
}

/**
 * Reorder an exercise item up (-1) or down (+1) cleanly without mutating original array.
 */
export function reorderRoutineExercise(items, index, direction) {
  const list = Array.isArray(items) ? [...items] : [];
  const targetIdx = index + direction;
  if (index < 0 || index >= list.length || targetIdx < 0 || targetIdx >= list.length) {
    return list;
  }
  const [moved] = list.splice(index, 1);
  list.splice(targetIdx, 0, moved);
  return list;
}

/**
 * Create or update a custom workout routine, validating name & non-empty exercises.
 */
export async function saveCustomRoutine({ id, name, targetDuration = 30, exercises = [] }) {
  const cleanName = String(name || "").trim();
  if (!cleanName || cleanName.length > 60) {
    return {
      ok: false,
      error: "Please give your routine a clear name (1–60 characters)."
    };
  }

  const normalizedExercises = normalizeRoutineExercises(exercises);
  if (normalizedExercises.length === 0) {
    return {
      ok: false,
      error: "Add at least 1 exercise before saving your custom routine."
    };
  }

  const validDurations = [15, 20, 30, 45, 60, 90, 120];
  const rawNum = Number(targetDuration);
  const clampedDur = Number.isFinite(rawNum) && rawNum > 120 && rawNum <= 300 ? 120 : rawNum;
  const duration = validDurations.includes(clampedDur) ? clampedDur : 30;

  const nowIso = new Date().toISOString();
  const list = getCustomRoutines();
  const existingIdx = id ? list.findIndex((r) => r.id === id) : -1;

  const routine = {
    id:
      existingIdx >= 0
        ? list[existingIdx].id
        : `routine-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    targetDuration: duration,
    exercises: normalizedExercises,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : nowIso,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) {
    list[existingIdx] = routine;
  } else {
    list.unshift(routine);
  }
  storageService.set(CUSTOM_ROUTINES_KEY, list);

  await upsertUserTableRow(
    "custom_routines",
    {
      routine_id: routine.id,
      name: routine.name,
      target_duration: routine.targetDuration,
      exercises: routine.exercises,
      updated_at: routine.updatedAt
    },
    "user_id,routine_id"
  );

  return { ok: true, routine };
}

/**
 * Duplicate an existing custom routine with a "(Copy)" suffix.
 */
export async function duplicateCustomRoutine(routineId) {
  const source = getCustomRoutineById(routineId);
  if (!source) return { ok: false, error: "Routine not found." };
  return saveCustomRoutine({
    name: `${source.name.slice(0, 50)} (Copy)`,
    targetDuration: source.targetDuration,
    exercises: source.exercises
  });
}

/**
 * Delete a custom routine locally and from Supabase.
 */
export async function deleteCustomRoutine(routineId) {
  if (!routineId) return { ok: false };
  const list = getCustomRoutines().filter((r) => r.id !== routineId);
  storageService.set(CUSTOM_ROUTINES_KEY, list);
  await deleteUserTableRow("custom_routines", "routine_id", routineId);
  return { ok: true };
}

/**
 * Launch a custom routine into an active workout session compatible with #session.
 */
export function startCustomRoutineSession(routine, profile = {}) {
  if (!routine || !Array.isArray(routine.exercises) || routine.exercises.length === 0) {
    return null;
  }

  const resolvedExercises = routine.exercises
    .map((item) => {
      const full = getExerciseById(item.exerciseId);
      if (!full) return null;
      return {
        ...full,
        sets: item.sets || full.sets,
        reps: item.reps || full.reps,
        restSeconds: item.restSeconds || full.restSeconds
      };
    })
    .filter(Boolean);

  if (resolvedExercises.length === 0) return null;

  const durationMinutes = Number(routine.targetDuration) || 30;
  const session = {
    id: `custom-${routine.id}-${Date.now()}`,
    day: new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date()),
    focus: routine.name,
    isCustomRoutine: true,
    customRoutineId: routine.id,
    durationMinutes,
    breakdown: getDurationBreakdown(durationMinutes),
    exercises: resolvedExercises,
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

/**
 * Pull custom routines from Supabase and merge locally.
 */
export async function syncCustomRoutinesFromCloud() {
  const res = await fetchUserTableRows("custom_routines", "updated_at", false);
  if (!res.ok) return res;

  const byId = new Map();
  for (const r of getCustomRoutines()) {
    byId.set(r.id, r);
  }

  for (const row of res.rows) {
    if (!row.routine_id) continue;
    const localUpdated = byId.get(row.routine_id)?.updatedAt || "";
    const cloudUpdated = row.updated_at || "";
    if (!localUpdated || cloudUpdated >= localUpdated) {
      byId.set(row.routine_id, {
        id: row.routine_id,
        name: row.name || "Custom Routine",
        targetDuration: Number(row.target_duration) || 30,
        exercises: normalizeRoutineExercises(row.exercises),
        createdAt: row.created_at || cloudUpdated || new Date().toISOString(),
        updatedAt: cloudUpdated || new Date().toISOString()
      });
    }
  }

  storageService.set(CUSTOM_ROUTINES_KEY, Array.from(byId.values()));
  return { ok: true, count: byId.size };
}
