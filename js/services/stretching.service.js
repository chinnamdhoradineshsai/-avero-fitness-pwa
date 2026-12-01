/**
 * AVERO — Daily Stretching & Recovery Service
 * By RaynTech
 *
 * Provides day-specific gentle stretching routines (Monday–Sunday) complementary
 * to each day's training focus, strictly separated from the active day's workout
 * exercises, with easier alternatives, hold durations, non-punitive skipping,
 * and independent completion tracking in `stretching_logs`.
 */

import { EXERCISE_LIBRARY } from "../data/exercises.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import { getTodayIsoDate } from "../utils/date.js";
import { storageService } from "./storage.service.js";

export const STRETCH_LOGS_KEY = "stretching_logs";
const USER_PLAN_KEY = "user_workout_plan";

export const DAY_ORDER = Object.freeze([
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
]);

export const EASIER_STRETCH_ALTERNATIVES = Object.freeze({
  "chest-stretch": "shoulder-rolls",
  "arm-stretches": "neck-mobility",
  "hip-90-90": "hip-circles-mobility",
  "standing-quad-stretch": "hamstring-stretch",
  "hamstring-stretch": "calf-stretch",
  "thoracic-rotation": "seated-spinal-rotation",
  "cat-cow-mobility": "seated-spinal-rotation",
  "childs-pose": "neck-mobility",
  "hip-circles-mobility": "ankle-circles",
  "calf-stretch": "ankle-circles",
  "gentle-full-body-stretch": "seated-spinal-rotation",
  "shoulder-rolls": "neck-mobility",
  "neck-mobility": "shoulder-rolls",
  "seated-spinal-rotation": "neck-mobility",
  "ankle-circles": "shoulder-rolls"
});

const FALLBACK_STRETCH_POOL = [
  "neck-mobility",
  "shoulder-rolls",
  "chest-stretch",
  "seated-spinal-rotation",
  "ankle-circles",
  "calf-stretch",
  "gentle-full-body-stretch"
];

/**
 * Day-specific stretching templates designed to complement (never duplicate)
 * the 7-day weekly workout split and keep routines comfortably concise (4–5 stretches).
 */
export const DAILY_STRETCH_ROUTINES = Object.freeze({
  Monday: {
    day: "Monday",
    title: "Upper Push Unwind & Posture Reset",
    focusLabel: "Chest, Shoulders & Neck Relief",
    durationMinutes: 8,
    benefitsNote: "Gently opens the chest, anterior shoulders, and triceps after push movements.",
    stretchIds: ["shoulder-rolls", "chest-stretch", "arm-stretches", "neck-mobility"]
  },
  Tuesday: {
    day: "Tuesday",
    title: "Lower-Body Length & Hip Release",
    focusLabel: "Hips, Quads, Hamstrings & Calves",
    durationMinutes: 10,
    benefitsNote: "Eases tension across hips and legs following lower-body strength work.",
    stretchIds: ["hip-90-90", "standing-quad-stretch", "hamstring-stretch", "calf-stretch"]
  },
  Wednesday: {
    day: "Wednesday",
    title: "Spine Flow & Light Joint Refresh",
    focusLabel: "Spine Mobility & Ankle Comfort",
    durationMinutes: 8,
    benefitsNote: "Encourages relaxed thoracic breathing and smooth midrange joint motion.",
    stretchIds: ["cat-cow-mobility", "thoracic-rotation", "seated-spinal-rotation", "ankle-circles"]
  },
  Thursday: {
    day: "Thursday",
    title: "Upper Pull & Back Release",
    focusLabel: "Upper Back, Neck & Lats",
    durationMinutes: 10,
    benefitsNote: "Unwinds upper-back stiffness and supports overhead comfort after pull movements.",
    stretchIds: ["neck-mobility", "shoulder-rolls", "thoracic-rotation", "childs-pose"]
  },
  Friday: {
    day: "Friday",
    title: "Balance Recovery & Lower-Limb Ease",
    focusLabel: "Ankles, Calves, Hips & Hamstrings",
    durationMinutes: 10,
    benefitsNote: "Restores smooth ankle, hip, and leg comfort after single-leg balance work.",
    stretchIds: [
      "ankle-circles",
      "calf-stretch",
      "hip-circles-mobility",
      "standing-quad-stretch",
      "hamstring-stretch"
    ]
  },
  Saturday: {
    day: "Saturday",
    title: "Full-Body Smooth Flow",
    focusLabel: "Total-Body Release",
    durationMinutes: 10,
    benefitsNote: "Refreshes posture from shoulders to hips after weekend active cardio.",
    stretchIds: ["chest-stretch", "cat-cow-mobility", "hip-circles-mobility", "gentle-full-body-stretch"]
  },
  Sunday: {
    day: "Sunday",
    title: "Restorative Mobility & Quiet Breathing",
    focusLabel: "Gentle Rest-Day Unwind",
    durationMinutes: 12,
    benefitsNote: "Unhurried rest-day sequence focusing on relaxed breathing and easy flexibility.",
    stretchIds: [
      "neck-mobility",
      "seated-spinal-rotation",
      "childs-pose",
      "hip-90-90",
      "gentle-full-body-stretch"
    ]
  }
});

/**
 * Resolve today's full English weekday name ("Monday"..."Sunday").
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getWeekdayName(date = new Date()) {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
  return DAY_ORDER.includes(name) ? name : "Monday";
}

function getExerciseMap() {
  return new Map(EXERCISE_LIBRARY.map((ex) => [ex.id, ex]));
}

function resolveHoldGuidance(profile = {}) {
  const comfort = String(profile.mobilityComfort || "").toLowerCase();
  const exp = profile.experience || "Beginner";
  if (comfort.includes("limited") || comfort.includes("gentle") || comfort.includes("stiff")) {
    return { holdSeconds: 20, holdLabel: "20s gentle hold or 6 slow reps per side" };
  }
  if (exp === "Experienced") {
    return { holdSeconds: 40, holdLabel: "40s slow hold or 10 controlled reps per side" };
  }
  if (exp === "Intermediate") {
    return { holdSeconds: 30, holdLabel: "30s steady hold or 8 smooth reps per side" };
  }
  return { holdSeconds: 25, holdLabel: "25s comfortable hold or 6–8 slow reps" };
}

/**
 * Return the tailored daily stretching routine for `dayName`, excluding any IDs
 * belonging to that day's active workout plan (never repeats workout exercises).
 * @param {string} [dayName]
 * @param {Object} [profile={}]
 * @param {{ excludeExerciseIds?: string[] }} [options={}]
 */
export function getDailyStretchRoutine(
  dayName = getWeekdayName(),
  profile = {},
  { excludeExerciseIds } = {}
) {
  const safeDay = DAY_ORDER.includes(dayName) ? dayName : getWeekdayName();
  const template = DAILY_STRETCH_ROUTINES[safeDay] || DAILY_STRETCH_ROUTINES.Monday;
  const byId = getExerciseMap();

  let excluded = new Set(Array.isArray(excludeExerciseIds) ? excludeExerciseIds : []);
  if (!Array.isArray(excludeExerciseIds)) {
    const savedPlan = storageService.get(USER_PLAN_KEY, null);
    const savedDay = savedPlan?.days?.[safeDay];
    if (savedDay) {
      const planIds = [
        ...(Array.isArray(savedDay.warmupIds) ? savedDay.warmupIds : []),
        ...(Array.isArray(savedDay.exerciseIds) ? savedDay.exerciseIds : []),
        ...(Array.isArray(savedDay.cooldownIds) ? savedDay.cooldownIds : [])
      ];
      excluded = new Set(planIds);
    }
  }

  const chosenIds = [];
  for (const id of template.stretchIds) {
    if (!excluded.has(id) && byId.has(id) && !chosenIds.includes(id)) {
      chosenIds.push(id);
    }
  }
  for (const fallbackId of FALLBACK_STRETCH_POOL) {
    if (chosenIds.length >= 4) break;
    if (!excluded.has(fallbackId) && byId.has(fallbackId) && !chosenIds.includes(fallbackId)) {
      chosenIds.push(fallbackId);
    }
  }

  const { holdSeconds, holdLabel } = resolveHoldGuidance(profile);
  const stretches = chosenIds.map((id) => {
    const raw = byId.get(id);
    const enriched = enrichExerciseRecord(raw);
    const altId = EASIER_STRETCH_ALTERNATIVES[id];
    const altRaw = altId && altId !== id ? byId.get(altId) : null;
    return {
      ...enriched,
      holdSeconds,
      holdLabel,
      reps: holdLabel,
      sets: 1,
      easierAlternative: altRaw ? enrichExerciseRecord(altRaw) : null
    };
  });

  const preferredDur = Number(profile.preferredDuration) || 30;
  const suggestedDurationMinutes =
    preferredDur <= 15
      ? Math.max(6, template.durationMinutes - 2)
      : template.durationMinutes;

  return {
    day: safeDay,
    title: template.title,
    focusLabel: template.focusLabel,
    durationMinutes: suggestedDurationMinutes,
    benefitsNote: template.benefitsNote,
    stretches
  };
}

/**
 * Load all stored daily stretching records keyed by YYYY-MM-DD.
 * @returns {Record<string, Object>}
 */
export function getAllStretchingLogs() {
  const raw = storageService.get(STRETCH_LOGS_KEY, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};
}

/**
 * Get recorded status for a specific ISO date (defaults to today).
 * @param {string} [dateIso]
 * @returns {Object|null}
 */
export function getStretchingStatusForDate(dateIso = getTodayIsoDate()) {
  const logs = getAllStretchingLogs();
  return logs[dateIso] && typeof logs[dateIso] === "object" ? logs[dateIso] : null;
}

/**
 * Count genuinely completed daily stretching sessions (never counts skipped days).
 * @returns {number}
 */
export function getCompletedStretchingCount() {
  const logs = getAllStretchingLogs();
  return Object.values(logs).filter((entry) => entry && entry.status === "completed").length;
}

/**
 * Return recent stretching entries sorted newest first.
 * @param {number} [limit=5]
 */
export function getRecentStretchingLogs(limit = 5) {
  const logs = getAllStretchingLogs();
  return Object.values(logs)
    .filter((entry) => entry && typeof entry === "object" && typeof entry.date === "string")
    .sort((a, b) => String(b.updatedAt || b.date).localeCompare(String(a.updatedAt || a.date)))
    .slice(0, Math.max(1, limit));
}

/**
 * Record a genuinely completed daily stretching session independently of workout_history.
 */
export function recordDailyStretchCompleted({
  day = getWeekdayName(),
  dateIso = getTodayIsoDate(),
  routineTitle = "Daily Stretching Routine",
  completedStretchIds = [],
  skippedIds = [],
  durationMinutes = 10
} = {}) {
  const logs = getAllStretchingLogs();
  const entry = {
    date: dateIso,
    day,
    routineTitle,
    status: "completed",
    completedStretchIds: Array.isArray(completedStretchIds) ? [...completedStretchIds] : [],
    skippedIds: Array.isArray(skippedIds) ? [...skippedIds] : [],
    durationMinutes: Math.max(1, Number(durationMinutes) || 10),
    updatedAt: new Date().toISOString()
  };
  logs[dateIso] = entry;
  storageService.set(STRETCH_LOGS_KEY, logs);
  return entry;
}

/**
 * Record a gentle, non-punitive Skip for today's stretching routine.
 * Preserves all prior completed history cleanly.
 */
export function skipDailyStretch({
  day = getWeekdayName(),
  dateIso = getTodayIsoDate(),
  routineTitle = "Daily Stretching Routine",
  reason = "Rested or skipped gently for today"
} = {}) {
  const logs = getAllStretchingLogs();
  const entry = {
    date: dateIso,
    day,
    routineTitle,
    status: "skipped",
    reason,
    completedStretchIds: [],
    skippedIds: [],
    durationMinutes: 0,
    updatedAt: new Date().toISOString()
  };
  logs[dateIso] = entry;
  storageService.set(STRETCH_LOGS_KEY, logs);
  return entry;
}
