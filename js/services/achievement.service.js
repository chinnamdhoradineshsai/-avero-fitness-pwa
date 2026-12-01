/**
 * AVERO — Achievements Service
 * By RaynTech
 *
 * Evaluates and persists genuine consistency & activity achievements.
 * Never unlocks unearned badges or uses body-weight/weight-loss criteria.
 */

import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getStartOfWeekIso } from "../utils/date.js";
import { logServiceError } from "../utils/helpers.js";
import { pushAchievementsToCloud } from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

const ACHIEVEMENTS_KEY = "user_achievements";
const ACHIEVEMENT_NOTIFY_KEY = "achievement_notifications_enabled";
const CUSTOM_ROUTINES_KEY = "custom_workout_routines";

export const ACHIEVEMENT_CATALOG = Object.freeze([
  {
    id: "first_workout",
    icon: "🏅",
    title: "First Workout",
    description: "Completed your first AVERO workout session."
  },
  {
    id: "getting_started",
    icon: "✨",
    title: "Getting Started",
    description: "Completed 2 workout sessions or logged movement on 3 distinct days."
  },
  {
    id: "seven_days_tracking",
    icon: "📅",
    title: "7 Days of Activity Tracking",
    description: "Recorded workouts or walking activity on 7 distinct days."
  },
  {
    id: "consistency_builder",
    icon: "🌿",
    title: "Consistency Builder",
    description: "Completed 3 active days within a single Monday–Sunday week."
  },
  {
    id: "five_workouts",
    icon: "🎯",
    title: "Five Workout Sessions",
    description: "Completed 5 workout sessions at your own pace."
  },
  {
    id: "walking_milestone",
    icon: "👟",
    title: "Walking Milestone",
    description: "Logged 25,000 total walking steps across your activity history."
  },
  {
    id: "exercise_explorer",
    icon: "🧭",
    title: "Exercise Explorer",
    description: "Completed at least 8 different exercises across your sessions."
  },
  {
    id: "routine_builder",
    icon: "🛠️",
    title: "Routine Builder",
    description: "Created your first custom workout routine in Custom Workout Builder."
  },
  {
    id: "ten_workouts",
    icon: "🏆",
    title: "Ten Workout Sessions",
    description: "Completed 10 workout sessions with steady consistency."
  },
  {
    id: "first_weekly_plan",
    icon: "⭐",
    title: "First Completed Weekly Plan",
    description: "Completed every planned active day within a single Monday–Sunday week."
  }
]);

export function getAchievementNotificationsEnabled() {
  const val = storageService.get(ACHIEVEMENT_NOTIFY_KEY, true);
  return val !== false;
}

export function setAchievementNotificationsEnabled(enabled) {
  const next = Boolean(enabled);
  storageService.set(ACHIEVEMENT_NOTIFY_KEY, next);
  return next;
}

/**
 * Determine whether any calendar week (Mon–Sun) has all planned active days completed.
 */
function hasCompletedFullWeeklyPlan(history, profile) {
  if (!Array.isArray(history) || history.length === 0) return false;

  const activeDayNames = WEEKLY_SPLIT.filter((d) => {
    if (d.isRest) return false;
    if (d.isWalkingDay && !profile.includeWalking) return false;
    return true;
  }).map((d) => d.day);

  const daysByWeek = new Map();
  for (const entry of history) {
    const iso =
      typeof entry.completedAt === "string" ? entry.completedAt.slice(0, 10) : "";
    if (!iso) continue;
    const [y, m, d] = iso.split("-").map(Number);
    const weekStart = getStartOfWeekIso(new Date(y, m - 1, d));
    if (!daysByWeek.has(weekStart)) {
      daysByWeek.set(weekStart, new Set());
    }
    if (entry.day) {
      daysByWeek.get(weekStart).add(entry.day);
    }
  }

  for (const completedSet of daysByWeek.values()) {
    if (activeDayNames.every((dayName) => completedSet.has(dayName))) {
      return true;
    }
  }
  return false;
}

/**
 * Count distinct calendar days with either a completed workout or logged steps.
 */
function countDistinctTrackedDays(history, walkingLogs) {
  const dates = new Set();
  for (const entry of Array.isArray(history) ? history : []) {
    const iso =
      typeof entry.completedAt === "string" ? entry.completedAt.slice(0, 10) : "";
    if (iso) dates.add(iso);
  }
  if (walkingLogs && typeof walkingLogs === "object") {
    for (const [iso, log] of Object.entries(walkingLogs)) {
      if (log && typeof log.steps === "number" && log.steps > 0) {
        dates.add(iso);
      }
    }
  }
  return dates.size;
}

function countTotalWalkingSteps(walkingLogs) {
  if (!walkingLogs || typeof walkingLogs !== "object") return 0;
  return Object.values(walkingLogs).reduce(
    (sum, log) => sum + (log && typeof log.steps === "number" ? Math.max(0, log.steps) : 0),
    0
  );
}

function countDistinctCompletedExercises(history) {
  const ids = new Set();
  for (const entry of Array.isArray(history) ? history : []) {
    for (const ex of Array.isArray(entry.exercises) ? entry.exercises : []) {
      if (ex?.completed && (ex.id || ex.name)) {
        ids.add(ex.id || ex.name);
      }
    }
  }
  return ids.size;
}

function maxActiveDaysInSingleWeek(history, walkingLogs) {
  const daysByWeek = new Map();
  const markDate = (iso) => {
    if (!iso || iso.length < 10) return;
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    const weekStart = getStartOfWeekIso(new Date(y, m - 1, d));
    if (!daysByWeek.has(weekStart)) daysByWeek.set(weekStart, new Set());
    daysByWeek.get(weekStart).add(iso.slice(0, 10));
  };
  for (const entry of Array.isArray(history) ? history : []) {
    if (typeof entry.completedAt === "string") markDate(entry.completedAt);
  }
  if (walkingLogs && typeof walkingLogs === "object") {
    for (const [iso, log] of Object.entries(walkingLogs)) {
      if (log && typeof log.steps === "number" && log.steps > 0) markDate(iso);
    }
  }
  let best = 0;
  for (const set of daysByWeek.values()) {
    if (set.size > best) best = set.size;
  }
  return best;
}

/**
 * Evaluate earned achievements against real user data and persist newly unlocked entries.
 * @param {Array} history
 * @param {Record<string, { steps: number }>} walkingLogs
 * @param {Object} profile
 * @param {Array} [customRoutines]
 * @returns {Array<{ id: string, icon: string, title: string, description: string, unlocked: boolean, justUnlocked: boolean, unlockedAt: string, progressText: string }>}
 */
export function evaluateAchievements(
  history,
  walkingLogs,
  profile,
  customRoutines = null
) {
  const workouts = Array.isArray(history) ? history : [];
  const routines = Array.isArray(customRoutines)
    ? customRoutines
    : storageService.get(CUSTOM_ROUTINES_KEY, []);
  const routineCount = Array.isArray(routines) ? routines.length : 0;

  const storedRaw = storageService.get(ACHIEVEMENTS_KEY, []);
  const storedMap = new Map();
  if (Array.isArray(storedRaw)) {
    for (const item of storedRaw) {
      if (item?.id && item?.unlockedAt) {
        storedMap.set(item.id, item.unlockedAt);
      }
    }
  }

  const trackedDays = countDistinctTrackedDays(workouts, walkingLogs);
  const fullWeekCompleted = hasCompletedFullWeeklyPlan(workouts, profile || {});
  const totalSteps = countTotalWalkingSteps(walkingLogs);
  const distinctExercises = countDistinctCompletedExercises(workouts);
  const bestWeekActive = maxActiveDaysInSingleWeek(workouts, walkingLogs);

  const conditions = {
    first_workout: workouts.length >= 1,
    getting_started: workouts.length >= 2 || trackedDays >= 3,
    seven_days_tracking: trackedDays >= 7,
    consistency_builder: bestWeekActive >= 3,
    five_workouts: workouts.length >= 5,
    walking_milestone: totalSteps >= 25000,
    exercise_explorer: distinctExercises >= 8,
    routine_builder: routineCount >= 1,
    ten_workouts: workouts.length >= 10,
    first_weekly_plan: fullWeekCompleted
  };

  const progressMap = {
    first_workout: `${Math.min(1, workouts.length)} / 1 workout`,
    getting_started: `${Math.min(2, workouts.length)} / 2 workouts or ${Math.min(3, trackedDays)} / 3 days`,
    seven_days_tracking: `${Math.min(7, trackedDays)} / 7 active days`,
    consistency_builder: `${Math.min(3, bestWeekActive)} / 3 days in one week`,
    five_workouts: `${Math.min(5, workouts.length)} / 5 workouts`,
    walking_milestone: `${Math.min(25000, totalSteps).toLocaleString()} / 25,000 steps`,
    exercise_explorer: `${Math.min(8, distinctExercises)} / 8 distinct exercises`,
    routine_builder: `${Math.min(1, routineCount)} / 1 custom routine`,
    ten_workouts: `${Math.min(10, workouts.length)} / 10 workouts`,
    first_weekly_plan: fullWeekCompleted ? "Completed" : "Finish all active days in a week"
  };

  const newlyUnlocked = [];
  const nowIso = new Date().toISOString();

  const evaluated = ACHIEVEMENT_CATALOG.map((item) => {
    const satisfied = Boolean(conditions[item.id]);
    let unlockedAt = storedMap.get(item.id) || "";
    let justUnlocked = false;

    if (satisfied && !unlockedAt) {
      unlockedAt = nowIso;
      storedMap.set(item.id, unlockedAt);
      newlyUnlocked.push({ id: item.id, unlockedAt });
      justUnlocked = true;
    }

    return {
      ...item,
      unlocked: Boolean(unlockedAt),
      justUnlocked,
      unlockedAt,
      progressText: progressMap[item.id] || ""
    };
  });

  if (newlyUnlocked.length > 0) {
    const updatedList = Array.from(storedMap.entries()).map(([id, unlockedAt]) => ({
      id,
      unlockedAt
    }));
    storageService.set(ACHIEVEMENTS_KEY, updatedList);
    pushAchievementsToCloud(newlyUnlocked).catch((error) => {
      logServiceError("achievements.pushToCloud", error);
    });
  }

  return evaluated;
}

