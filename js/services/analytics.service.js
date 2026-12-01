/**
 * AVERO — Progress Analytics & Calendar Service
 * By RaynTech
 *
 * Pure analytics computations over real saved workouts and walking logs.
 * Never uses body weight, BMI, or restrictive streak punishments.
 */

import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import {
  getRecentCalendarDays,
  getStartOfWeekIso,
  getTodayIsoDate
} from "../utils/date.js";
import {
  getExtendedMonthlyCalendarData,
  getScheduledPlanForDate
} from "./calendar.service.js";

/**
 * Filter workout history by timeframe: today, week, month, or all.
 * @param {Array} history
 * @param {"today"|"week"|"month"|"all"} filter
 * @param {Date} [now=new Date()]
 * @returns {Array}
 */
export function filterWorkoutHistory(history, filter = "all", now = new Date()) {
  const list = Array.isArray(history) ? history : [];
  if (filter === "all") return list;

  const todayIso = getTodayIsoDate(now);
  const weekStartIso = getStartOfWeekIso(now);
  const monthPrefix = todayIso.slice(0, 7); // YYYY-MM

  return list.filter((entry) => {
    const entryDate =
      typeof entry.completedAt === "string" ? entry.completedAt.slice(0, 10) : "";
    if (!entryDate) return false;
    if (filter === "today") return entryDate === todayIso;
    if (filter === "week") return entryDate >= weekStartIso && entryDate <= todayIso;
    if (filter === "month") return entryDate.startsWith(monthPrefix);
    return true;
  });
}

/**
 * Check whether a calendar date (YYYY-MM-DD) is a planned rest day.
 * Accounts for user schedule overrides so rescheduled rest days never show missed.
 * @param {string} isoDate
 * @param {Object} profile
 * @returns {boolean}
 */
export function isPlannedRestDay(isoDate, profile) {
  return Boolean(getScheduledPlanForDate(isoDate, profile).isRest);
}

/**
 * Compute real analytics for weekly (7 days), monthly (30 days), or yearly (12 months) views.
 * @param {Array} history
 * @param {Record<string, { date: string, steps: number }>} walkingLogs
 * @param {Object} profile
 * @param {"week"|"month"|"year"} [period="week"]
 * @param {Date} [now=new Date()]
 */
export function getAnalyticsOverview(
  history,
  walkingLogs,
  profile,
  period = "week",
  now = new Date()
) {
  const allWorkouts = Array.isArray(history) ? history : [];
  const logsMap = walkingLogs && typeof walkingLogs === "object" ? walkingLogs : {};
  const dayCount = period === "year" ? 365 : period === "month" ? 30 : 7;
  const calendarDays = getRecentCalendarDays(dayCount, now);
  const startIso = calendarDays[0].iso;
  const endIso = calendarDays[calendarDays.length - 1].iso;

  const workoutsInPeriod = allWorkouts.filter((w) => {
    const d = typeof w.completedAt === "string" ? w.completedAt.slice(0, 10) : "";
    return d >= startIso && d <= endIso;
  });

  const workoutCountByDate = new Map();
  for (const w of workoutsInPeriod) {
    const d = w.completedAt.slice(0, 10);
    workoutCountByDate.set(d, (workoutCountByDate.get(d) || 0) + 1);
  }

  let totalStepsInPeriod = 0;
  let plannedActiveDays = 0;
  let activeDaysCompleted = 0;

  for (const dayInfo of calendarDays) {
    const steps = logsMap[dayInfo.iso]?.steps || 0;
    totalStepsInPeriod += steps;

    const hasWorkout = (workoutCountByDate.get(dayInfo.iso) || 0) > 0;
    const hasWalking = profile.includeWalking && steps > 0;
    const restDay = isPlannedRestDay(dayInfo.iso, profile);

    if (!restDay) {
      plannedActiveDays += 1;
      if (hasWorkout || hasWalking) {
        activeDaysCompleted += 1;
      }
    } else if (hasWorkout || hasWalking) {
      activeDaysCompleted += 1;
    }
  }

  const consistencyPercent =
    plannedActiveDays > 0
      ? Math.min(100, Math.round((activeDaysCompleted / plannedActiveDays) * 100))
      : 0;

  // Build chart buckets: 7 days (week), 5×6-day buckets (month), or 12 calendar months (year)
  let workoutChartBuckets = [];
  let walkingChartBuckets = [];

  if (period === "week") {
    workoutChartBuckets = calendarDays.map((d) => ({
      day: d.shortDay,
      steps: workoutCountByDate.get(d.iso) || 0,
      workoutDone: (workoutCountByDate.get(d.iso) || 0) > 0
    }));
    walkingChartBuckets = calendarDays.map((d) => {
      const steps = logsMap[d.iso]?.steps || 0;
      return {
        day: d.shortDay,
        steps,
        workoutDone: steps >= (profile.dailyStepTarget || 6000)
      };
    });
  } else if (period === "month") {
    for (let i = 0; i < calendarDays.length; i += 6) {
      const slice = calendarDays.slice(i, i + 6);
      const label = `${slice[0].iso.slice(5)}`;
      const workoutSum = slice.reduce(
        (acc, d) => acc + (workoutCountByDate.get(d.iso) || 0),
        0
      );
      const stepSum = slice.reduce(
        (acc, d) => acc + (logsMap[d.iso]?.steps || 0),
        0
      );
      workoutChartBuckets.push({
        day: label,
        steps: workoutSum,
        workoutDone: workoutSum > 0
      });
      walkingChartBuckets.push({
        day: label,
        steps: stepSum,
        workoutDone: stepSum > 0
      });
    }
  } else {
    // Yearly view: 12 monthly buckets leading up to current month
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let offset = 11; offset >= 0; offset -= 1) {
      const mDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const prefix = `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, "0")}`;
      const label = monthNames[mDate.getMonth()];
      const monthWorkouts = allWorkouts.filter(
        (w) => typeof w.completedAt === "string" && w.completedAt.startsWith(prefix)
      ).length;
      const monthSteps = Object.entries(logsMap).reduce(
        (acc, [iso, log]) => (iso.startsWith(prefix) ? acc + (log?.steps || 0) : acc),
        0
      );
      workoutChartBuckets.push({
        day: label,
        steps: monthWorkouts,
        workoutDone: monthWorkouts > 0
      });
      walkingChartBuckets.push({
        day: label,
        steps: monthSteps,
        workoutDone: monthSteps > 0
      });
    }
  }

  return {
    period,
    totalCompletedSessions: allWorkouts.length,
    periodSessionsCount: workoutsInPeriod.length,
    totalMinutesInPeriod: workoutsInPeriod.reduce(
      (sum, w) => sum + (Number(w.durationMinutes) || 0),
      0
    ),
    totalStepsInPeriod,
    consistencyPercent,
    activeDaysCompleted,
    plannedActiveDays,
    workoutChartBuckets,
    walkingChartBuckets,
    hasAnyData: allWorkouts.length > 0 || totalStepsInPeriod > 0
  };
}

/**
 * Compute detailed Personal Progress Insights from genuine stored workouts & walking logs.
 * @param {Array} history
 * @param {Record<string, { date: string, steps: number }>} walkingLogs
 * @param {Object} profile
 * @param {Date} [now=new Date()]
 */
export function getPersonalProgressInsights(
  history,
  walkingLogs,
  profile,
  now = new Date()
) {
  const allWorkouts = Array.isArray(history) ? history : [];
  const logsMap = walkingLogs && typeof walkingLogs === "object" ? walkingLogs : {};

  // Focus & individual exercise completion counts
  const focusCounts = new Map();
  const exerciseCounts = new Map();
  let totalExercisesDone = 0;
  let totalDurationMinutes = 0;

  for (const w of allWorkouts) {
    const focus = w.focus || "General";
    focusCounts.set(focus, (focusCounts.get(focus) || 0) + 1);
    totalExercisesDone += Number(w.completedExercises) || 0;
    totalDurationMinutes += Number(w.durationMinutes) || 0;

    for (const ex of Array.isArray(w.exercises) ? w.exercises : []) {
      if (ex && ex.completed && ex.name) {
        exerciseCounts.set(ex.name, (exerciseCounts.get(ex.name) || 0) + 1);
      }
    }
  }

  const topCategories = Array.from(focusCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({ name, count }));

  const topExercises = Array.from(exerciseCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // Walking aggregate
  const walkingEntries = Object.values(logsMap).filter((l) => l && Number(l.steps) > 0);
  const lifetimeSteps = walkingEntries.reduce((sum, l) => sum + (Number(l.steps) || 0), 0);
  const walkingDaysCount = walkingEntries.length;

  // Consistency trend: compare last 7 days active days vs previous 7 days
  const last14 = getRecentCalendarDays(14, now);
  const prev7 = last14.slice(0, 7);
  const curr7 = last14.slice(7, 14);
  const activeDates = new Set(
    allWorkouts
      .map((w) => (typeof w.completedAt === "string" ? w.completedAt.slice(0, 10) : ""))
      .filter(Boolean)
  );
  if (profile.includeWalking) {
    for (const log of walkingEntries) {
      if (log.date) activeDates.add(log.date);
    }
  }

  const current7Active = curr7.filter((d) => activeDates.has(d.iso)).length;
  const previous7Active = prev7.filter((d) => activeDates.has(d.iso)).length;
  let trendLabel = "Getting Started";
  if (allWorkouts.length > 0 || walkingDaysCount > 0) {
    if (current7Active > previous7Active) trendLabel = "Trending Up";
    else if (current7Active === previous7Active && current7Active > 0) trendLabel = "Steady Consistency";
    else trendLabel = "Active at Your Own Pace";
  }

  const avgSessionMinutes =
    allWorkouts.length > 0 ? Math.round(totalDurationMinutes / allWorkouts.length) : 0;

  return {
    totalCompletedSessions: allWorkouts.length,
    totalDurationMinutes,
    avgSessionMinutes,
    totalExercisesDone,
    lifetimeSteps,
    walkingDaysCount,
    current7Active,
    previous7Active,
    trendLabel,
    topCategories,
    topExercises
  };
}

/**
 * Build monthly calendar data for a given year & zero-based month (0–11).
 * @param {number} year
 * @param {number} month
 * @param {Array} history
 * @param {Record<string, { date: string, steps: number }>} walkingLogs
 * @param {Object} profile
 */
export function getMonthlyCalendarData(year, month, history, walkingLogs, profile) {
  return getExtendedMonthlyCalendarData(year, month, history, walkingLogs, profile);
}

