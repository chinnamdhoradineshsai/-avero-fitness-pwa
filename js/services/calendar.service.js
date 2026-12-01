/**
 * AVERO — Smart Calendar & Rescheduling Service
 * By RaynTech
 *
 * Powers monthly and weekly calendar views, date-specific schedule overrides,
 * upcoming reminder indicators, and non-punitive status classification.
 * Rest days are never marked as missed.
 */

import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getStartOfWeekIso, getTodayIsoDate } from "../utils/date.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const CALENDAR_OVERRIDES_KEY = "calendar_schedule_overrides";

const WALKING_FOCUS = "Walking and Recovery";
const REST_FOCUS = "Rest";

/**
 * Return map of date (YYYY-MM-DD) -> override object from local storage.
 * @returns {Record<string, Object>}
 */
export function getAllScheduleOverrides() {
  const map = storageService.get(CALENDAR_OVERRIDES_KEY, {});
  return map && typeof map === "object" && !Array.isArray(map) ? map : {};
}

/**
 * Return single date override if present.
 * @param {string} isoDate
 */
export function getScheduleOverrideForDate(isoDate) {
  if (!isoDate) return null;
  const map = getAllScheduleOverrides();
  return map[isoDate] || null;
}

/**
 * Derive Monday-first weekday index (0=Mon..6=Sun) from YYYY-MM-DD.
 */
function getSplitIndexFromIso(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const jsDay = dt.getDay();
  return jsDay === 0 ? 6 : jsDay - 1;
}

/**
 * Compute default weekly split plan for a specific YYYY-MM-DD date.
 */
export function getDefaultSplitForIsoDate(isoDate, profile = {}) {
  const idx = getSplitIndexFromIso(isoDate);
  const dayPlan = WEEKLY_SPLIT[idx] || WEEKLY_SPLIT[0];
  const preferredDuration = Number(profile.preferredDuration) || 30;

  if (dayPlan.isWalkingDay && !profile.includeWalking) {
    return {
      day: dayPlan.day,
      shortDay: dayPlan.shortDay,
      focus: "Rest / Optional Mobility",
      muscleGroups: ["Recovery"],
      isRest: true,
      isWalkingDay: false,
      durationMinutes: 0,
      customRoutineId: null,
      notes: "Walking is excluded from your current plan settings.",
      isOverridden: false
    };
  }

  return {
    day: dayPlan.day,
    shortDay: dayPlan.shortDay,
    focus: dayPlan.focus,
    muscleGroups: [...dayPlan.muscleGroups],
    isRest: Boolean(dayPlan.isRest),
    isWalkingDay: Boolean(dayPlan.isWalkingDay),
    durationMinutes: dayPlan.isRest ? 0 : preferredDuration,
    customRoutineId: null,
    notes: dayPlan.summary || "",
    isOverridden: false
  };
}

/**
 * Resolve effective scheduled activity for any YYYY-MM-DD date (defaults + overrides).
 */
export function getScheduledPlanForDate(
  isoDate,
  profile = {},
  overridesMap = null
) {
  const defaults = getDefaultSplitForIsoDate(isoDate, profile);
  const overrides = overridesMap || getAllScheduleOverrides();
  const ov = overrides[isoDate];
  if (!ov) {
    return defaults;
  }

  const isRest = Boolean(ov.isRest);
  return {
    day: defaults.day,
    shortDay: defaults.shortDay,
    focus: ov.focus || (isRest ? REST_FOCUS : defaults.focus),
    muscleGroups: isRest
      ? ["Recovery"]
      : ov.isWalkingDay
        ? ["Active Recovery", "Mobility"]
        : [ov.focus || defaults.focus],
    isRest,
    isWalkingDay: Boolean(ov.isWalkingDay),
    durationMinutes: isRest ? 0 : Number(ov.durationMinutes) || defaults.durationMinutes || 30,
    customRoutineId: ov.customRoutineId || null,
    notes: typeof ov.notes === "string" ? ov.notes : "",
    isOverridden: true,
    updatedAt: ov.updatedAt || null
  };
}

/**
 * Classify a calendar cell into a supportive, clear status indicator.
 * Rest days are NEVER marked as missed.
 */
export function getDayStatus(cell, todayIso = getTodayIsoDate()) {
  if (cell.hasWorkout) {
    return {
      key: "completed",
      label: "Workout Completed",
      shortLabel: "Done",
      badgeVariant: "accent"
    };
  }
  if (cell.isRestDay) {
    return {
      key: "rest",
      label: "Planned Rest Day",
      shortLabel: "Rest",
      badgeVariant: "muted"
    };
  }
  if (cell.plan?.isWalkingDay && cell.hasWalking) {
    return {
      key: "completed",
      label: "Walking Completed",
      shortLabel: "Walked",
      badgeVariant: "accent"
    };
  }
  if (cell.iso > todayIso) {
    return {
      key: "upcoming",
      label: "Upcoming Activity",
      shortLabel: "Upcoming",
      badgeVariant: "muted"
    };
  }
  if (cell.iso === todayIso) {
    return {
      key: "today",
      label: "Scheduled Today",
      shortLabel: "Today",
      badgeVariant: "accent"
    };
  }
  return {
    key: "unlogged",
    label: "Flexible / Unlogged",
    shortLabel: "Unlogged",
    badgeVariant: "muted"
  };
}

/**
 * Save or update an activity override for a specific YYYY-MM-DD date and sync to Supabase.
 */
export async function saveScheduleOverride({
  date,
  focus,
  isRest = false,
  isWalkingDay = false,
  durationMinutes = 30,
  customRoutineId = null,
  notes = ""
}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) {
    return { ok: false, error: "Invalid calendar date format." };
  }

  const normalizedFocus = isRest
    ? focus && /rest|recovery/i.test(focus)
      ? focus
      : "Rest"
    : String(focus || "").trim() || "Full Body";

  const entry = {
    date,
    focus: normalizedFocus,
    isRest: Boolean(isRest),
    isWalkingDay: Boolean(!isRest && (isWalkingDay || normalizedFocus === WALKING_FOCUS)),
    durationMinutes: isRest ? 0 : Number(durationMinutes) || 30,
    customRoutineId: customRoutineId || null,
    notes: String(notes || "").slice(0, 240),
    updatedAt: new Date().toISOString()
  };

  const all = getAllScheduleOverrides();
  all[date] = entry;
  storageService.set(CALENDAR_OVERRIDES_KEY, all);

  const cloudRes = await upsertUserTableRow(
    "calendar_schedule_overrides",
    {
      override_date: entry.date,
      focus: entry.focus,
      is_rest: entry.isRest,
      is_walking_day: entry.isWalkingDay,
      duration_minutes: entry.durationMinutes,
      custom_routine_id: entry.customRoutineId,
      notes: entry.notes,
      updated_at: entry.updatedAt
    },
    "user_id,override_date"
  );

  return { ok: true, entry, cloudSynced: Boolean(cloudRes.ok) };
}

/**
 * Remove a date override so that date falls back to the user's weekly split default.
 */
export async function removeScheduleOverride(isoDate) {
  if (!isoDate) return { ok: false };
  const all = getAllScheduleOverrides();
  delete all[isoDate];
  storageService.set(CALENDAR_OVERRIDES_KEY, all);
  const cloudRes = await deleteUserTableRow(
    "calendar_schedule_overrides",
    "override_date",
    isoDate
  );
  return { ok: true, cloudSynced: Boolean(cloudRes.ok) };
}

/**
 * Reschedule (move or swap) an activity from one date to another.
 */
export async function rescheduleActivityDate({
  fromIso,
  toIso,
  profile = {},
  swap = false
}) {
  if (!fromIso || !toIso || fromIso === toIso) {
    return { ok: false, error: "Please pick a different target date." };
  }

  const overrides = getAllScheduleOverrides();
  const fromPlan = getScheduledPlanForDate(fromIso, profile, overrides);
  const toPlan = getScheduledPlanForDate(toIso, profile, overrides);

  await saveScheduleOverride({
    date: toIso,
    focus: fromPlan.focus,
    isRest: fromPlan.isRest,
    isWalkingDay: fromPlan.isWalkingDay,
    durationMinutes: fromPlan.durationMinutes,
    customRoutineId: fromPlan.customRoutineId,
    notes: fromPlan.isRest ? "" : `Rescheduled from ${fromIso}`
  });

  if (swap) {
    await saveScheduleOverride({
      date: fromIso,
      focus: toPlan.focus,
      isRest: toPlan.isRest,
      isWalkingDay: toPlan.isWalkingDay,
      durationMinutes: toPlan.durationMinutes,
      customRoutineId: toPlan.customRoutineId,
      notes: toPlan.isRest ? "" : `Swapped with ${toIso}`
    });
  } else {
    await saveScheduleOverride({
      date: fromIso,
      focus: "Rest / Rescheduled",
      isRest: true,
      isWalkingDay: false,
      durationMinutes: 0,
      notes: `Moved to ${toIso}`
    });
  }

  return { ok: true };
}

/**
 * Pull schedule overrides from Supabase for signed-in users and merge locally.
 */
export async function syncScheduleOverridesFromCloud() {
  const res = await fetchUserTableRows("calendar_schedule_overrides", "override_date", true);
  if (!res.ok) return res;

  const merged = { ...getAllScheduleOverrides() };
  for (const row of res.rows) {
    const iso = String(row.override_date || "").slice(0, 10);
    if (!iso) continue;
    const localUpdated = merged[iso]?.updatedAt || "";
    const cloudUpdated = row.updated_at || "";
    if (!localUpdated || cloudUpdated >= localUpdated) {
      merged[iso] = {
        date: iso,
        focus: row.focus,
        isRest: Boolean(row.is_rest),
        isWalkingDay: Boolean(row.is_walking_day),
        durationMinutes: Number(row.duration_minutes) || 0,
        customRoutineId: row.custom_routine_id || null,
        notes: row.notes || "",
        updatedAt: cloudUpdated || new Date().toISOString()
      };
    }
  }
  storageService.set(CALENDAR_OVERRIDES_KEY, merged);
  return { ok: true, count: Object.keys(merged).length };
}

/**
 * Map history & walking logs by ISO date for fast lookup.
 */
function buildLookupMaps(history, walkingLogs) {
  const workoutsByDate = new Map();
  for (const entry of Array.isArray(history) ? history : []) {
    const d =
      typeof entry.completedAt === "string" ? entry.completedAt.slice(0, 10) : "";
    if (!d) continue;
    if (!workoutsByDate.has(d)) workoutsByDate.set(d, []);
    workoutsByDate.get(d).push(entry);
  }
  const logsMap =
    walkingLogs && typeof walkingLogs === "object" ? walkingLogs : {};
  return { workoutsByDate, logsMap };
}

/**
 * Build a rich calendar cell object for a single date.
 */
function buildCalendarDayCell({
  iso,
  dayNum,
  todayIso,
  profile,
  overridesMap,
  workoutsByDate,
  logsMap
}) {
  const workouts = workoutsByDate.get(iso) || [];
  const walking = logsMap[iso] || null;
  const plan = getScheduledPlanForDate(iso, profile, overridesMap);
  const isRestDay = Boolean(plan.isRest);
  const hasWorkout = workouts.length > 0;
  const hasWalking = Boolean(walking && walking.steps > 0);
  const isWalkDay = Boolean(plan.isWalkingDay);
  const reminderActive = isWalkDay
    ? Boolean(profile.walkingReminderEnabled ?? profile.remindersEnabled)
    : Boolean(profile.workoutReminderEnabled ?? profile.remindersEnabled);
  const reminderClock = isWalkDay
    ? profile.walkingReminderTime || profile.reminderTime || "17:30"
    : profile.workoutReminderTime || profile.reminderTime || "08:00";

  const hasUpcomingReminder = Boolean(
    reminderActive && iso >= todayIso && !isRestDay && !hasWorkout
  );

  const cell = {
    isEmpty: false,
    iso,
    dayNum,
    isToday: iso === todayIso,
    isFuture: iso > todayIso,
    isPast: iso < todayIso,
    isRestDay,
    isWalkingDay: isWalkDay,
    isOverridden: Boolean(plan.isOverridden),
    plan,
    workouts,
    hasWorkout,
    walking,
    hasWalking,
    hasUpcomingReminder,
    reminderTime: hasUpcomingReminder ? reminderClock : null
  };

  cell.statusInfo = getDayStatus(cell, todayIso);
  return cell;
}

/**
 * Build enriched 7-day Monday–Sunday weekly calendar data around `anchorIso`.
 */
export function getWeeklyCalendarData(
  anchorIso = getTodayIsoDate(),
  history = [],
  walkingLogs = {},
  profile = {},
  overridesMap = null,
  todayIso = getTodayIsoDate()
) {
  const [y, m, d] = anchorIso.split("-").map(Number);
  const anchorDate = new Date(y, (m || 1) - 1, d || 1);
  const weekStartIso = getStartOfWeekIso(anchorDate);
  const [sy, sm, sd] = weekStartIso.split("-").map(Number);
  const overrides = overridesMap || getAllScheduleOverrides();
  const { workoutsByDate, logsMap } = buildLookupMaps(history, walkingLogs);

  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const dt = new Date(sy, (sm || 1) - 1, (sd || 1) + i);
    const iso = getTodayIsoDate(dt);
    days.push(
      buildCalendarDayCell({
        iso,
        dayNum: dt.getDate(),
        todayIso,
        profile,
        overridesMap: overrides,
        workoutsByDate,
        logsMap
      })
    );
  }

  const endDate = new Date(sy, (sm || 1) - 1, (sd || 1) + 6);
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const startDt = new Date(sy, (sm || 1) - 1, sd || 1);

  return {
    weekStartIso,
    weekEndIso: days[6].iso,
    weekLabel: `${fmt.format(startDt)} – ${fmt.format(endDate)}, ${endDate.getFullYear()}`,
    days
  };
}

/**
 * Build enriched monthly calendar grid (Monday-first) with statuses, overrides, & reminders.
 */
export function getExtendedMonthlyCalendarData(
  year,
  month,
  history = [],
  walkingLogs = {},
  profile = {},
  overridesMap = null,
  todayIso = getTodayIsoDate()
) {
  const firstOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const jsStartDay = firstOfMonth.getDay();
  const leadingBlanks = jsStartDay === 0 ? 6 : jsStartDay - 1;
  const overrides = overridesMap || getAllScheduleOverrides();
  const { workoutsByDate, logsMap } = buildLookupMaps(history, walkingLogs);

  const cells = [];
  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push({ isEmpty: true });
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(dayNum).padStart(2, "0");
    const iso = `${year}-${mm}-${dd}`;
    cells.push(
      buildCalendarDayCell({
        iso,
        dayNum,
        todayIso,
        profile,
        overridesMap: overrides,
        workoutsByDate,
        logsMap
      })
    );
  }

  return {
    year,
    month,
    monthLabel: new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric"
    }).format(firstOfMonth),
    cells
  };
}

/**
 * Available activity choices for editing/rescheduling a calendar date.
 */
export function getEditableActivityOptions(customRoutines = []) {
  const baseOptions = WEEKLY_SPLIT.map((item) => ({
    value: item.focus,
    label: item.isRest ? "Rest Day" : item.focus,
    isRest: Boolean(item.isRest),
    isWalkingDay: Boolean(item.isWalkingDay),
    customRoutineId: null
  }));

  const extra = [
    {
      value: "Mobility & Recovery",
      label: "Mobility & Recovery (Light)",
      isRest: false,
      isWalkingDay: false,
      customRoutineId: null
    }
  ];

  const routineOptions = (Array.isArray(customRoutines) ? customRoutines : []).map(
    (routine) => ({
      value: `Custom: ${routine.name}`,
      label: `Custom Routine: ${routine.name}`,
      isRest: false,
      isWalkingDay: false,
      customRoutineId: routine.id
    })
  );

  return [...baseOptions, ...extra, ...routineOptions];
}
