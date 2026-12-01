/**
 * AVERO — Walking & Daily Step Goal Service
 * By RaynTech
 *
 * Handles flexible daily step targets, manual step entries, real weekly
 * summaries, and walking inclusion preference. Never claims automatic sensor tracking.
 */

import { getRecentCalendarDays, getTodayIsoDate } from "../utils/date.js";
import { logServiceError } from "../utils/helpers.js";
import { syncWalkingLogToCloud } from "./cloud-sync.service.js";
import { getUserProfile, saveUserProfile } from "./profile.service.js";
import { storageService } from "./storage.service.js";

const WALKING_LOGS_KEY = "walking_logs";
const LEGACY_TODAY_KEY = "manual_steps_today";
const STEP_GOAL_DISABLED_KEY = "walking_step_goal_disabled";

/**
 * Load all stored daily walking logs keyed by YYYY-MM-DD.
 * @returns {Record<string, { date: string, steps: number, dailyGoal: number, source?: string, durationMinutes?: number, distanceKm?: number, sessions?: Array, lastSyncedAt?: string|null }>}
 */
export function getAllWalkingLogs() {
  const raw = storageService.get(WALKING_LOGS_KEY, {});
  const logs = raw && typeof raw === "object" && !Array.isArray(raw) ? { ...raw } : {};

  // Migrate legacy single-day key if present
  const legacy = storageService.get(LEGACY_TODAY_KEY, null);
  if (legacy && typeof legacy.date === "string" && typeof legacy.steps === "number") {
    if (!logs[legacy.date]) {
      const profile = getUserProfile();
      logs[legacy.date] = {
        date: legacy.date,
        steps: legacy.steps,
        dailyGoal: profile.dailyStepTarget
      };
      storageService.set(WALKING_LOGS_KEY, logs);
    }
    storageService.remove(LEGACY_TODAY_KEY);
  }

  return logs;
}

/**
 * Get today's manual step record (or null if none logged today).
 * @returns {{ date: string, steps: number, dailyGoal: number } | null}
 */
export function getTodayWalkingRecord() {
  const today = getTodayIsoDate();
  const logs = getAllWalkingLogs();
  const entry = logs[today];
  if (entry && typeof entry.steps === "number") {
    return entry;
  }
  return null;
}

/**
 * Record step count for a date (defaults to today) with optional metadata & sync.
 * @param {number} steps
 * @param {string} [date=getTodayIsoDate()]
 * @param {Object} [meta={}]
 */
export function recordDailySteps(steps, date = getTodayIsoDate(), meta = {}) {
  const profile = getUserProfile();
  const logs = getAllWalkingLogs();
  const existing = logs[date] || {};
  const cleanSteps = Math.max(0, Math.min(100000, Math.round(Number(steps) || 0)));
  const durationMinutes =
    meta.durationMinutes !== undefined
      ? Math.max(0, Math.min(1440, Math.round(Number(meta.durationMinutes) || 0)))
      : Number(existing.durationMinutes) || 0;
  const distanceKm =
    meta.distanceKm !== undefined
      ? Math.max(0, Math.min(300, Number(Number(meta.distanceKm || 0).toFixed(2))))
      : Number(existing.distanceKm) || 0;

  const source = meta.source || "manual";
  const entry = {
    date,
    steps: cleanSteps,
    dailyGoal: profile.dailyStepTarget,
    source,
    manualSteps: source === "manual" ? cleanSteps : Number(existing.manualSteps) || 0,
    automaticSteps: source === "automatic" ? cleanSteps : Number(existing.automaticSteps) || 0,
    durationMinutes,
    distanceKm,
    sessions: Array.isArray(existing.sessions) ? existing.sessions : [],
    lastSyncedAt: meta.lastSyncedAt || existing.lastSyncedAt || null
  };
  logs[date] = entry;
  storageService.set(WALKING_LOGS_KEY, logs);

  syncWalkingLogToCloud(entry).catch((error) => {
    logServiceError("walking.syncToCloud", error);
  });

  return entry;
}

/**
 * Safely reconcile automatic step count from a native device source without double-counting manual steps.
 */
export function reconcileAutomaticSteps(autoSteps, date = getTodayIsoDate()) {
  const cleanAuto = Math.max(0, Math.min(100000, Math.round(Number(autoSteps) || 0)));
  const logs = getAllWalkingLogs();
  const existing = logs[date] || {};
  const manualPortion = Number(existing.manualSteps) || 0;
  const effectiveTotal = Math.max(cleanAuto, manualPortion);
  const profile = getUserProfile();
  const nowIso = new Date().toISOString();

  const entry = {
    date,
    steps: effectiveTotal,
    dailyGoal: profile.dailyStepTarget,
    source: manualPortion > cleanAuto ? "manual" : "automatic",
    manualSteps: manualPortion,
    automaticSteps: cleanAuto,
    durationMinutes: Number(existing.durationMinutes) || 0,
    distanceKm: Number(existing.distanceKm) || 0,
    sessions: Array.isArray(existing.sessions) ? existing.sessions : [],
    lastSyncedAt: nowIso
  };
  logs[date] = entry;
  storageService.set(WALKING_LOGS_KEY, logs);

  syncWalkingLogToCloud(entry).catch((error) => {
    logServiceError("walking.reconcileAutoCloud", error);
  });

  return entry;
}

/**
 * Add a distinct walking session (with optional steps, duration, and distance).
 * Avoids double-counting if daily automatic steps already exceed cumulative total.
 */
export function addWalkingSession({
  date = getTodayIsoDate(),
  steps = 0,
  durationMinutes = 0,
  distanceKm = 0,
  notes = ""
}) {
  const cleanSteps = Math.max(0, Math.min(100000, Math.round(Number(steps) || 0)));
  const cleanDur = Math.max(0, Math.min(1440, Math.round(Number(durationMinutes) || 0)));
  const cleanDist = Math.max(0, Math.min(300, Number(Number(distanceKm || 0).toFixed(2))));

  const logs = getAllWalkingLogs();
  const existing = logs[date] || {};
  const sessions = Array.isArray(existing.sessions) ? [...existing.sessions] : [];
  sessions.push({
    id: `walk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    steps: cleanSteps,
    durationMinutes: cleanDur,
    distanceKm: cleanDist,
    notes: String(notes || "").trim().slice(0, 120),
    createdAt: new Date().toISOString()
  });

  const nextManual = (Number(existing.manualSteps) || 0) + cleanSteps;
  const autoVal = Number(existing.automaticSteps) || 0;
  const effectiveSteps = Math.min(100000, Math.max(nextManual, autoVal));
  const profile = getUserProfile();

  const entry = {
    date,
    steps: effectiveSteps,
    dailyGoal: profile.dailyStepTarget,
    source: autoVal >= nextManual && autoVal > 0 ? "automatic" : "manual",
    manualSteps: nextManual,
    automaticSteps: autoVal,
    durationMinutes: (Number(existing.durationMinutes) || 0) + cleanDur,
    distanceKm: Number(((Number(existing.distanceKm) || 0) + cleanDist).toFixed(2)),
    sessions,
    lastSyncedAt: existing.lastSyncedAt || null
  };
  logs[date] = entry;
  storageService.set(WALKING_LOGS_KEY, logs);

  syncWalkingLogToCloud(entry).catch((error) => {
    logServiceError("walking.addSessionCloud", error);
  });

  return entry;
}

export function isStepGoalDisabled() {
  return Boolean(storageService.get(STEP_GOAL_DISABLED_KEY, false));
}

export function setStepGoalDisabled(disabled) {
  const val = Boolean(disabled);
  storageService.set(STEP_GOAL_DISABLED_KEY, val);
  return val;
}

/**
 * Return real logged step data for the last 7 calendar days (0 where unlogged).
 * @returns {Array<{ day: string, iso: string, steps: number, workoutDone: boolean }>}
 */
export function getWeeklyWalkingSeries() {
  const logs = getAllWalkingLogs();
  const profile = getUserProfile();
  const days = getRecentCalendarDays(7);

  return days.map(({ iso, shortDay }) => {
    const entry = logs[iso];
    const steps = entry && typeof entry.steps === "number" ? entry.steps : 0;
    return {
      day: shortDay,
      iso,
      steps,
      workoutDone: steps >= profile.dailyStepTarget
    };
  });
}

/**
 * Compute real total steps and active logged days for the last 7 days.
 * @returns {{ totalSteps: number, daysLogged: number, averageSteps: number }}
 */
export function getWeeklyWalkingSummary() {
  const series = getWeeklyWalkingSeries();
  const totalSteps = series.reduce((sum, item) => sum + item.steps, 0);
  const daysLogged = series.filter((item) => item.steps > 0).length;
  const averageSteps = daysLogged > 0 ? Math.round(totalSteps / daysLogged) : 0;
  return { totalSteps, daysLogged, averageSteps };
}

/**
 * Return real 30-day walking chart buckets (5 × 6-day slices).
 */
export function getMonthlyWalkingSeries() {
  const logs = getAllWalkingLogs();
  const days = getRecentCalendarDays(30);
  const buckets = [];
  for (let i = 0; i < days.length; i += 6) {
    const slice = days.slice(i, i + 6);
    const sum = slice.reduce((acc, d) => acc + (logs[d.iso]?.steps || 0), 0);
    buckets.push({
      day: slice[0].iso.slice(5),
      steps: sum,
      workoutDone: sum > 0
    });
  }
  return buckets;
}

/**
 * Compute genuine personal walking milestones from saved walking logs.
 */
export function getWalkingMilestones() {
  const entries = Object.values(getAllWalkingLogs()).filter((l) => l && l.steps > 0);
  const totalSteps = entries.reduce((sum, l) => sum + (Number(l.steps) || 0), 0);
  const daysCount = entries.length;
  return [
    {
      id: "walk_first",
      title: "First Recorded Walk",
      description: "Logged your first walking day.",
      unlocked: daysCount >= 1
    },
    {
      id: "walk_5_days",
      title: "5 Active Walking Days",
      description: "Logged walking activity on 5 distinct days.",
      unlocked: daysCount >= 5
    },
    {
      id: "walk_25k",
      title: "25,000 Total Steps",
      description: "Walked 25,000 cumulative recorded steps.",
      unlocked: totalSteps >= 25000
    },
    {
      id: "walk_50k",
      title: "50,000 Total Steps",
      description: "Reached 50,000 lifetime recorded steps.",
      unlocked: totalSteps >= 50000
    }
  ];
}

/**
 * Update whether walking is included in the user's activity plan.
 * @param {boolean} includeWalking
 */
export function setWalkingPreference(includeWalking) {
  return saveUserProfile({ includeWalking: Boolean(includeWalking) });
}

/**
 * Update the user's comfortable daily step goal.
 * @param {number} dailyStepTarget
 */
export function setDailyStepGoal(dailyStepTarget) {
  return saveUserProfile({ dailyStepTarget });
}

