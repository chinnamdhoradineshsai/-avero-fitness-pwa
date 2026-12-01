/**
 * AVERO — Workout Performance Tracking Service
 * By RaynTech
 *
 * Records actual sets, reps, timed durations, rest intervals, optional difficulty
 * feeling, dates, and notes. Surfaces previous performance without progressive-overload pressure.
 */

import { getTodayIsoDate } from "../utils/date.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const PERFORMANCE_LOGS_KEY = "exercise_performance_logs";

export const DIFFICULTY_FEELINGS = Object.freeze([
  "",
  "Easy",
  "Manageable",
  "Challenging",
  "Hard"
]);

/**
 * Return all exercise performance logs sorted newest date & timestamp first.
 */
export function getPerformanceLogs() {
  const list = storageService.get(PERFORMANCE_LOGS_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const dCmp = String(b.logDate || "").localeCompare(String(a.logDate || ""));
    if (dCmp !== 0) return dCmp;
    return String(b.updatedAt || b.createdAt || "").localeCompare(
      String(a.updatedAt || a.createdAt || "")
    );
  });
}

/**
 * Retrieve the most recent recorded performance log for an exercise.
 */
export function getLatestPerformanceForExercise(exerciseId, excludeLogId = null) {
  if (!exerciseId) return null;
  return (
    getPerformanceLogs().find(
      (item) => item.exerciseId === exerciseId && item.id !== excludeLogId
    ) || null
  );
}

/**
 * Save or update an exercise performance record and sync to Supabase.
 */
export async function savePerformanceLog({
  id,
  exerciseId,
  exerciseName,
  completedSets = 1,
  completedReps = "",
  timedDurationSeconds = 0,
  restDurationSeconds = 60,
  difficultyFeeling = "",
  logDate = getTodayIsoDate(),
  notes = ""
}) {
  if (!exerciseId || !exerciseName) {
    return { ok: false, error: "Missing exercise details." };
  }

  const setsNum = Math.round(Number(completedSets));
  if (!Number.isFinite(setsNum) || setsNum < 1 || setsNum > 20) {
    return { ok: false, error: "Completed sets must be between 1 and 20." };
  }

  const cleanReps = String(completedReps || "").trim().slice(0, 60);
  const timedSec = Math.max(0, Math.min(3600, Math.round(Number(timedDurationSeconds) || 0)));
  const restSec = Math.max(0, Math.min(600, Math.round(Number(restDurationSeconds) || 0)));

  if (!cleanReps && timedSec <= 0) {
    return {
      ok: false,
      error: "Record either completed reps or a timed duration in seconds."
    };
  }

  const feeling = DIFFICULTY_FEELINGS.includes(difficultyFeeling)
    ? difficultyFeeling
    : "";
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(logDate || ""))
    ? logDate
    : getTodayIsoDate();
  const cleanNotes = String(notes || "").trim().slice(0, 400);

  const nowIso = new Date().toISOString();
  const list = getPerformanceLogs();
  const existingIdx = id ? list.findIndex((item) => item.id === id) : -1;

  const entry = {
    id:
      existingIdx >= 0
        ? list[existingIdx].id
        : `perf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    exerciseId,
    exerciseName: String(exerciseName).trim(),
    completedSets: setsNum,
    completedReps: cleanReps,
    timedDurationSeconds: timedSec,
    restDurationSeconds: restSec,
    difficultyFeeling: feeling,
    logDate: cleanDate,
    notes: cleanNotes,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : nowIso,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.unshift(entry);
  }
  storageService.set(PERFORMANCE_LOGS_KEY, list);

  await upsertUserTableRow(
    "exercise_performance_logs",
    {
      log_id: entry.id,
      exercise_id: entry.exerciseId,
      exercise_name: entry.exerciseName,
      completed_sets: entry.completedSets,
      completed_reps: entry.completedReps,
      timed_duration_seconds: entry.timedDurationSeconds,
      rest_duration_seconds: entry.restDurationSeconds,
      difficulty_feeling: entry.difficultyFeeling,
      log_date: entry.logDate,
      notes: entry.notes,
      updated_at: entry.updatedAt
    },
    "user_id,log_id"
  );

  return { ok: true, entry };
}

/**
 * Delete a performance log entry locally and from Supabase.
 */
export async function deletePerformanceLog(logId) {
  if (!logId) return { ok: false };
  const next = getPerformanceLogs().filter((item) => item.id !== logId);
  storageService.set(PERFORMANCE_LOGS_KEY, next);
  await deleteUserTableRow("exercise_performance_logs", "log_id", logId);
  return { ok: true };
}

/**
 * Pull performance logs from Supabase and merge locally.
 */
export async function syncPerformanceLogsFromCloud() {
  const res = await fetchUserTableRows("exercise_performance_logs", "log_date", false);
  if (!res.ok) return res;

  const byId = new Map();
  for (const item of getPerformanceLogs()) {
    byId.set(item.id, item);
  }

  for (const row of res.rows) {
    if (!row.log_id) continue;
    const localUpdated = byId.get(row.log_id)?.updatedAt || "";
    const cloudUpdated = row.updated_at || "";
    if (!localUpdated || cloudUpdated >= localUpdated) {
      byId.set(row.log_id, {
        id: row.log_id,
        exerciseId: row.exercise_id,
        exerciseName: row.exercise_name,
        completedSets: Number(row.completed_sets) || 1,
        completedReps: row.completed_reps || "",
        timedDurationSeconds: Number(row.timed_duration_seconds) || 0,
        restDurationSeconds: Number(row.rest_duration_seconds) || 60,
        difficultyFeeling: row.difficulty_feeling || "",
        logDate: String(row.log_date || "").slice(0, 10),
        notes: row.notes || "",
        createdAt: row.created_at || cloudUpdated || new Date().toISOString(),
        updatedAt: cloudUpdated || new Date().toISOString()
      });
    }
  }

  storageService.set(PERFORMANCE_LOGS_KEY, Array.from(byId.values()));
  return { ok: true, count: byId.size };
}
