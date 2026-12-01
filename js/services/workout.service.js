/**
 * AVERO — Workout Engine & Weekly Schedule Service
 * By RaynTech
 */

import { EXERCISE_LIBRARY } from "../data/exercises.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import { DURATION_BREAKDOWNS, WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getStartOfWeekIso, getTodayIsoDate } from "../utils/date.js";
import { logServiceError } from "../utils/helpers.js";
import { authService } from "../auth/auth.service.js";
import {
  getAllScheduleOverrides,
  getScheduledPlanForDate
} from "./calendar.service.js";
import {
  fetchDailyExerciseCompletionsFromCloud,
  syncDailyExerciseCompletionToCloud
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

const ACTIVE_SESSION_KEY = "active_workout_session";
export const TRAINING_ENVIRONMENT_KEY = "training_environment";

/**
 * Determine user's active workout mode ("home" or "gym").
 * Preserves their saved Home equipment configuration when switching back to Home Mode.
 */
export function getTrainingEnvironment(profile = {}) {
  const stored = storageService.get(TRAINING_ENVIRONMENT_KEY, null);
  if (stored === "gym" || stored === "home") {
    return stored;
  }
  if (profile.trainingEnvironment === "gym" || profile.equipment === "Full gym equipment") {
    return "gym";
  }
  return "home";
}

/**
 * Switch cleanly between Home Workout Mode ("home") and Gym Workout Mode ("gym").
 */
export async function setTrainingEnvironment(mode) {
  const next = mode === "gym" ? "gym" : "home";
  storageService.set(TRAINING_ENVIRONMENT_KEY, next);

  const client = authService.getClient();
  const { user } = authService.getState();
  if (client && user) {
    try {
      const { error } = await client
        .from("user_profiles")
        .update({ training_environment: next, updated_at: new Date().toISOString() })
        .eq("user_id", user.id);
      if (error && !/column|does not exist/i.test(String(error.message || ""))) {
        logServiceError("workout.setTrainingEnvironment", error);
      }
    } catch (error) {
      logServiceError("workout.setTrainingEnvironment", error);
    }
  }
  return next;
}

/**
 * Determine whether an exercise is permitted given the user's equipment setup
 * and active Home vs Gym environment.
 * Home Workout Mode strictly forbids Gym Machine / gym-only exercises.
 * @param {Object} exercise
 * @param {string} equipmentTier
 * @param {string[]} [ownedBasicEquipment=[]]
 * @param {"home"|"gym"|null} [trainingEnvironment=null]
 * @returns {boolean}
 */
export function isExerciseAllowed(
  exercise,
  equipmentTier,
  ownedBasicEquipment = [],
  trainingEnvironment = null
) {
  const enriched = enrichExerciseRecord(exercise);
  if (!enriched) return false;

  // Enforce strict Home Mode safety: never include gym-only machine exercises in Home Mode
  if (trainingEnvironment === "home" && (enriched.environment === "gym" || enriched.equipmentTier === "Full gym equipment")) {
    return false;
  }

  // In Gym Mode, machines, free weights, and bodyweight movements are available
  if (trainingEnvironment === "gym") {
    return true;
  }

  if (equipmentTier === "No equipment") {
    return (
      enriched.equipmentTier === "No equipment" &&
      enriched.requiredEquipment.length === 0
    );
  }

  if (equipmentTier === "Basic equipment") {
    if (enriched.equipmentTier === "No equipment") {
      return true;
    }
    if (enriched.equipmentTier === "Basic equipment") {
      return enriched.requiredEquipment.every((req) =>
        ownedBasicEquipment.includes(req)
      );
    }
    return false;
  }

  return true;
}

/**
 * Return warm-up, main work & rest, and cool-down minutes for a selected availability.
 * @param {number} durationMinutes
 */
export function getDurationBreakdown(durationMinutes) {
  return DURATION_BREAKDOWNS[durationMinutes] || DURATION_BREAKDOWNS[30];
}

const DAY_WARMUP_COOLDOWN_DEFAULTS = Object.freeze({
  push: { warmup: ["shoulder-rolls", "arm-circles"], cooldown: ["chest-stretch", "arm-stretches"] },
  legs: { warmup: ["hip-circles-mobility", "ankle-circles"], cooldown: ["hamstring-stretch", "standing-quad-stretch"] },
  core_cardio: { warmup: ["cat-cow-mobility", "neck-mobility"], cooldown: ["childs-pose", "seated-spinal-rotation"] },
  pull: { warmup: ["shoulder-rolls", "thoracic-rotation"], cooldown: ["arm-stretches", "neck-mobility"] },
  balance_legs: { warmup: ["ankle-circles", "hip-90-90"], cooldown: ["calf-stretch", "standing-quad-stretch"] },
  fullbody: { warmup: ["gentle-full-body-stretch", "arm-circles"], cooldown: ["childs-pose", "hamstring-stretch"] }
});

function resolveFocusProfile(focus = "") {
  const norm = String(focus || "").toLowerCase();
  if (/push|chest|tricep/.test(norm)) {
    return {
      slotType: "push",
      matches: (ex) => ex.category === "Chest and Triceps" || ex.id === "db-shoulder-press" || ex.id === "machine-shoulder-press"
    };
  }
  if (/pull|back|bicep/.test(norm)) {
    return {
      slotType: "pull",
      matches: (ex) => ex.category === "Back and Biceps" || ex.id === "cable-face-pull"
    };
  }
  if (/balance/.test(norm) || /friday/.test(norm)) {
    const balanceIds = new Set([
      "supported-lunge",
      "step-up",
      "side-leg-raise",
      "calf-raise",
      "standing-weight-shift",
      "lateral-lunge",
      "single-leg-balance",
      "tandem-balance",
      "single-leg-balance-reach",
      "single-leg-rdl-reach",
      "single-leg-calf-raise",
      "standing-knee-raise"
    ]);
    return {
      slotType: "balance_legs",
      matches: (ex) => balanceIds.has(ex.id)
    };
  }
  if (/leg|glute|squat|lower/.test(norm)) {
    const balanceOnlyIds = new Set(["standing-weight-shift", "single-leg-calf-raise", "tandem-balance", "single-leg-balance"]);
    return {
      slotType: "legs",
      matches: (ex) => ex.category === "Legs" && !balanceOnlyIds.has(ex.id)
    };
  }
  if (/core.*cardio|stability.*cardio|walking and recovery/.test(norm)) {
    const coreCardioIds = new Set([
      "brisk-walk",
      "march-in-place",
      "step-touches",
      "step-back-jack",
      "cardio-boxing-jabs",
      "bird-dog",
      "dead-bug",
      "slow-contralateral-dead-bug",
      "modified-plank",
      "forearm-plank",
      "side-plank-knee",
      "side-plank-full",
      "plank-up-down",
      "heel-taps",
      "cat-cow-mobility",
      "thoracic-rotation",
      "hip-90-90"
    ]);
    return {
      slotType: "core_cardio",
      matches: (ex) => coreCardioIds.has(ex.id)
    };
  }
  if (/shoulder|core/.test(norm)) {
    return {
      slotType: "core_cardio",
      matches: (ex) => ex.category === "Shoulders and Core"
    };
  }
  if (/stretch|mobility/.test(norm)) {
    return {
      slotType: "fullbody",
      matches: (ex) => ex.category === "Stretching and Mobility"
    };
  }
  return {
    slotType: "fullbody",
    matches: (ex) => ex.category === "Full Body"
  };
}

/**
 * Score candidate exercises so Beginner, Intermediate, and Experienced levels
 * genuinely receive distinct level-matched exercises without unsafe jumps.
 */
function scoreCandidateForLevel(ex, experience, mode, prefersSupportedOrGentle, isYouthUser) {
  const rank = { Beginner: 1, Intermediate: 2, Experienced: 3 };
  const userRank = rank[experience] || 1;
  const exRank = rank[ex.difficulty] || 1;
  let score = 0;

  if (prefersSupportedOrGentle || isYouthUser) {
    const isGentle =
      /wall|chair|supported|modified|bridge|bird-dog|dead-bug|march|step-touches|balance|tandem|weight-shift/i.test(
        `${ex.id} ${ex.name}`
      ) || ex.equipmentTier === "No equipment";
    score += isGentle ? -20 : 15;
  }

  if (userRank === 1) {
    // Beginner strictly prefers Beginner moves first
    if (exRank === 1) score += 0;
    else if (exRank === 2) score += 20;
    else score += 50;
  } else if (userRank === 2) {
    // Intermediate strictly prioritizes Intermediate variations over Beginner
    if (exRank === 2) score += 0;
    else if (exRank === 1) score += 12;
    else score += 30;
  } else {
    // Experienced prioritizes Experienced first, then Intermediate, then Beginner
    if (exRank === 3) score += 0;
    else if (exRank === 2) score += 6;
    else score += 20;
  }

  if (mode === "gym") {
    score +=
      ex.environment === "gym" || ex.equipmentTier === "Full gym equipment"
        ? -15
        : ex.equipmentTier === "Basic equipment"
          ? -3
          : 0;
  } else if (ex.equipmentTier === "Basic equipment") {
    score -= 2; // mildly highlight owned dumbbells/bands alongside bodyweight moves
  }
  return score;
}

/**
 * Build a tailored workout session respecting duration, experience, and equipment.
 * Includes tailored warm-up, main exercises, and cool-down on every session.
 * @param {Object} options
 */
export function buildWorkoutSession({
  day,
  focus,
  durationMinutes,
  experience,
  equipment,
  ownedBasicEquipment = [],
  trainingEnvironment = null,
  customDayPlan = null,
  mobilityComfort = "",
  ageRange = ""
}) {
  const mode = trainingEnvironment || getTrainingEnvironment({ equipment });
  const effectiveEquipment = mode === "gym" ? "Full gym equipment" : equipment;
  const normalizedFocus = focus.toLowerCase();
  const breakdown = getDurationBreakdown(durationMinutes);
  const isYouthUser = ageRange === "Under 18";
  let setDelta = 0;
  if (experience === "Beginner" || isYouthUser) setDelta = -1;
  if (experience === "Experienced" && durationMinutes >= 45 && !isYouthUser) setDelta = 1;

  const byId = new Map(EXERCISE_LIBRARY.map((item) => [item.id, enrichExerciseRecord(item)]));
  const buildSlot = (ids, slotRole) =>
    (Array.isArray(ids) ? ids : [])
      .map((id) => byId.get(id))
      .filter(
        (ex) =>
          ex && isExerciseAllowed(ex, effectiveEquipment, ownedBasicEquipment, mode)
      )
      .map((ex) => ({
        ...ex,
        slotRole,
        sessionSlot:
          slotRole === "warmup"
            ? "Warm-Up"
            : slotRole === "cooldown"
              ? "Cool-Down"
              : "Main",
        sets:
          slotRole === "main"
            ? Math.max(1, ex.sets + setDelta)
            : Math.max(1, ex.sets)
      }));

  const storedPlan = customDayPlan
    ? null
    : storageService.get("user_workout_plan", null);
  const planDay = customDayPlan || storedPlan?.days?.[day] || null;
  const matchesFocus =
    planDay &&
    typeof planDay.focus === "string" &&
    planDay.focus.toLowerCase() === normalizedFocus &&
    !planDay.isRest;

  let selected = [];
  if (matchesFocus) {
    selected = [
      ...buildSlot(planDay.warmupIds, "warmup"),
      ...buildSlot(planDay.exerciseIds, "main"),
      ...buildSlot(planDay.cooldownIds, "cooldown")
    ];
  }

  if (selected.length === 0) {
    const focusProfile = resolveFocusProfile(focus);
    let eligible = EXERCISE_LIBRARY.map(enrichExerciseRecord).filter(
      (ex) =>
        focusProfile.matches(ex) &&
        isExerciseAllowed(ex, effectiveEquipment, ownedBasicEquipment, mode)
    );

    if (eligible.length === 0) {
      eligible = EXERCISE_LIBRARY.map(enrichExerciseRecord).filter(
        (ex) =>
          ex.category.toLowerCase() === normalizedFocus &&
          isExerciseAllowed(ex, effectiveEquipment, ownedBasicEquipment, mode)
      );
    }

    const prefersSupportedOrGentle = /gentle|wall or chair|supported/i.test(
      mobilityComfort || ""
    );

    const sorted = [...eligible].sort((a, b) => {
      const scoreA = scoreCandidateForLevel(a, experience, mode, prefersSupportedOrGentle, isYouthUser);
      const scoreB = scoreCandidateForLevel(b, experience, mode, prefersSupportedOrGentle, isYouthUser);
      return scoreA - scoreB;
    });

    const mainExercises = sorted.slice(0, breakdown.maxExercises).map((ex) => ({
      ...ex,
      slotRole: "main",
      sessionSlot: "Main",
      sets: Math.max(1, ex.sets + setDelta)
    }));

    const mainIds = new Set(mainExercises.map((e) => e.id));
    const slotDefaults = DAY_WARMUP_COOLDOWN_DEFAULTS[focusProfile.slotType] || DAY_WARMUP_COOLDOWN_DEFAULTS.fullbody;
    const warmups = buildSlot(
      slotDefaults.warmup.filter((id) => !mainIds.has(id)),
      "warmup"
    ).slice(0, 1);
    const cooldowns = buildSlot(
      slotDefaults.cooldown.filter((id) => !mainIds.has(id)),
      "cooldown"
    ).slice(0, 1);

    selected = [...warmups, ...mainExercises, ...cooldowns];
  }

  return {
    id: `${day.toLowerCase()}-${Date.now()}`,
    day,
    focus,
    durationMinutes,
    trainingEnvironment: mode,
    breakdown,
    exercises: selected,
    currentIndex: 0,
    completedIds: [],
    skippedIds: [],
    started: false,
    paused: false,
    restRemainingSec: 0,
    restEndsAtMs: null,
    startedAt: null
  };
}

/**
 * Build the 7-day weekly schedule enriched with walking preference,
 * duration, equipment-filtered exercise count, and real completion status.
 * @param {Object} profile
 * @param {Array} [history=[]]
 */
export function getWeeklyScheduleWithStatus(profile, history = []) {
  const weekStartIso = getStartOfWeekIso();
  const [sy, sm, sd] = weekStartIso.split("-").map(Number);
  const completedDatesThisWeek = new Set();
  const completedDaysThisWeek = new Set();

  for (const entry of Array.isArray(history) ? history : []) {
    const completedDate =
      typeof entry.completedAt === "string" ? entry.completedAt.slice(0, 10) : "";
    if (completedDate >= weekStartIso) {
      completedDatesThisWeek.add(completedDate);
      if (entry.day) completedDaysThisWeek.add(entry.day);
    }
  }

  const overrides = getAllScheduleOverrides();
  const savedUserPlan = storageService.get("user_workout_plan", null);
  const defaultDuration = profile.preferredDuration || 30;

  return WEEKLY_SPLIT.map((dayItem, idx) => {
    const dateObj = new Date(sy, (sm || 1) - 1, (sd || 1) + idx);
    const isoDate = getTodayIsoDate(dateObj);
    const effective = getScheduledPlanForDate(isoDate, profile, overrides);
    const editedDayPlan =
      !effective.isOverridden && savedUserPlan?.days?.[dayItem.day]
        ? savedUserPlan.days[dayItem.day]
        : null;

    if (dayItem.isWalkingDay && !profile.includeWalking && !effective.isOverridden && !editedDayPlan) {
      return {
        ...dayItem,
        scheduledDateIso: isoDate,
        focus: "Rest / Optional Mobility",
        muscleGroups: ["Recovery"],
        isRest: true,
        walkingExcluded: true,
        plannedDuration: 0,
        exerciseCount: 0,
        equipment: "No equipment",
        hasEquipment: false,
        completionStatus: "Walking Excluded",
        summary:
          "Walking is currently excluded from your plan. Use this as a flexible rest day or enable walking in Activity settings."
      };
    }

    const activeFocus = editedDayPlan?.focus || effective.focus;
    const isDayRest = editedDayPlan ? Boolean(editedDayPlan.isRest) : effective.isRest;

    if (isDayRest) {
      return {
        ...dayItem,
        scheduledDateIso: isoDate,
        focus: activeFocus,
        muscleGroups: effective.muscleGroups,
        isRest: true,
        isWalkingDay: false,
        isOverridden: effective.isOverridden,
        isCustomized: Boolean(editedDayPlan),
        plannedDuration: 0,
        exerciseCount: 0,
        equipment: "No equipment",
        hasEquipment: false,
        completionStatus: "Rest Day",
        summary: editedDayPlan?.notes || effective.notes || dayItem.summary
      };
    }

    const duration = editedDayPlan?.durationMinutes || effective.durationMinutes || defaultDuration;
    const mode = getTrainingEnvironment(profile);
    const preview = buildWorkoutSession({
      day: dayItem.day,
      focus: activeFocus,
      durationMinutes: duration,
      experience: profile.experience,
      equipment: profile.equipment,
      ownedBasicEquipment: profile.ownedBasicEquipment,
      trainingEnvironment: mode,
      customDayPlan: editedDayPlan
    });

    const isCompleted =
      completedDatesThisWeek.has(isoDate) ||
      (!effective.isOverridden && completedDaysThisWeek.has(dayItem.day));

    return {
      ...dayItem,
      scheduledDateIso: isoDate,
      focus: activeFocus,
      muscleGroups: effective.muscleGroups,
      isRest: false,
      isWalkingDay: editedDayPlan ? Boolean(editedDayPlan.isWalkingDay) : effective.isWalkingDay,
      isOverridden: effective.isOverridden,
      isCustomized: Boolean(editedDayPlan),
      customRoutineId: effective.customRoutineId || null,
      plannedDuration: duration,
      exerciseCount: preview.exercises.length,
      equipment: mode === "gym" ? "Full gym equipment (Gym Mode)" : profile.equipment,
      trainingEnvironment: mode,
      hasEquipment: mode === "gym" || profile.equipment !== "No equipment",
      completionStatus: isCompleted ? "Completed" : "Scheduled",
      isCompleted,
      summary: editedDayPlan?.notes || effective.notes || dayItem.summary
    };
  });
}

/**
 * Determine today's day entry and the next scheduled active day.
 * @param {Array} schedule
 * @param {Date} [now=new Date()]
 */
export function getTodayAndNextActivity(schedule, now = new Date()) {
  const jsDay = now.getDay();
  const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
  const todayEntry = schedule[todayIdx];

  let nextEntry = null;
  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = schedule[(todayIdx + offset) % 7];
    if (!candidate.isRest) {
      nextEntry = candidate;
      break;
    }
  }

  return { todayEntry, nextEntry, todayDateIso: getTodayIsoDate(now) };
}

/**
 * Rule-based intelligent replacement suggestions (non-AI).
 * Matches target muscles & movement pattern while strictly enforcing user equipment,
 * training environment (Home vs Gym), and experience safety.
 */
export function getIntelligentReplacementOptions(
  currentExercise,
  profile = {},
  excludeIds = []
) {
  const current = enrichExerciseRecord(currentExercise);
  if (!current) return [];

  const equipment = profile.equipment || "No equipment";
  const ownedBasic = Array.isArray(profile.ownedBasicEquipment)
    ? profile.ownedBasicEquipment
    : [];
  const environment =
    profile.trainingEnvironment === "gym" || profile.trainingEnvironment === "home"
      ? profile.trainingEnvironment
      : getTrainingEnvironment(profile);
  const effectiveEquipment = environment === "gym" ? "Full gym equipment" : equipment;
  const expRank = { Beginner: 1, Intermediate: 2, Experienced: 3 };
  const userRank = expRank[profile.experience] || 1;

  const excluded = new Set([current.id, ...excludeIds]);
  const preferredIds = Array.isArray(current.replacementIds)
    ? current.replacementIds
    : [];
  const currentMuscles = String(current.targetMuscleGroup || "")
    .toLowerCase()
    .split(/[,/]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const candidates = [];

  for (const raw of EXERCISE_LIBRARY) {
    if (excluded.has(raw.id)) continue;
    const candidate = enrichExerciseRecord(raw);

    // Strict equipment + environment safety rule
    if (!isExerciseAllowed(candidate, effectiveEquipment, ownedBasic, environment)) continue;

    const candidateMuscles = String(candidate.targetMuscleGroup || "")
      .toLowerCase()
      .split(/[,/]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const muscleMatches = currentMuscles.filter((m) =>
      candidateMuscles.some((cm) => cm.includes(m) || m.includes(cm))
    );
    const sameCategory = candidate.category === current.category;
    const samePattern = candidate.movementPattern === current.movementPattern;
    const isDirectPair = preferredIds.includes(candidate.id);

    if (!sameCategory && muscleMatches.length === 0 && !samePattern && !isDirectPair) {
      continue;
    }

    const candRank = expRank[candidate.difficulty] || 1;
    let score = 0;
    const reasons = [];

    if (muscleMatches.length > 0) {
      score += muscleMatches.length * 4;
      reasons.push(`Targets ${muscleMatches.join(", ")}`);
    } else if (sameCategory) {
      reasons.push(`Matches ${candidate.category} focus`);
    }

    if (sameCategory) score += 5;
    if (isDirectPair) score += 6;
    if (samePattern) {
      score += 4;
      reasons.push(`Same ${candidate.movementPattern} movement pattern`);
    }

    if (candRank <= userRank) {
      score += 4;
      reasons.push(`Fits ${profile.experience || "Beginner"} experience`);
    } else {
      score -= 3;
      reasons.push(`${candidate.difficulty} level (take comfortable tempo)`);
    }

    reasons.push(
      candidate.requiredEquipment.length > 0
        ? `Uses ${candidate.requiredEquipment.join(", ")}`
        : "No equipment required"
    );

    candidates.push({
      exercise: candidate,
      score,
      reasons,
      reasonSummary: reasons.join(" · ")
    });
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Get equipment-safe replacement exercises for a given exercise.
 */
export function getReplacementOptions(
  currentExercise,
  equipment,
  ownedBasicEquipment = [],
  excludeIds = []
) {
  return getIntelligentReplacementOptions(
    currentExercise,
    {
      equipment,
      ownedBasicEquipment,
      trainingEnvironment: equipment === "Full gym equipment" ? "gym" : "home",
      experience: "Experienced"
    },
    excludeIds
  ).map((item) => item.exercise);
}

export function saveActiveSession(session) {
  storageService.set(ACTIVE_SESSION_KEY, session);
}

export function getActiveSession() {
  const session = storageService.get(ACTIVE_SESSION_KEY, null);
  if (!session || !Array.isArray(session.exercises) || session.exercises.length === 0) {
    return null;
  }
  return session;
}

export function clearActiveSession() {
  storageService.remove(ACTIVE_SESSION_KEY);
}

export const DAILY_CHECKS_KEY = "workout_daily_checks";

/**
 * Resolve local calendar weekday name ("Monday".."Sunday") for a Date object.
 * @param {Date} [date]
 * @returns {string}
 */
export function getLocalWeekdayName(date = new Date()) {
  const names = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday"
  ];
  return names[date.getDay()] || "Monday";
}

function getActiveCheckUserId(explicitUserId = "") {
  if (explicitUserId) return explicitUserId;
  return authService.getState()?.user?.id || storageService.get("active_auth_user_id", "") || "local";
}

function normalizeDayCheckBucket(rawBucket) {
  const bucket = rawBucket && typeof rawBucket === "object" ? { ...rawBucket } : {};
  const rawEntries = bucket.entries && typeof bucket.entries === "object" ? { ...bucket.entries } : {};
  const rawIds = Array.isArray(bucket.completedIds) ? bucket.completedIds : [];

  // Reconcile completedIds cleanly from entries when entries exist
  for (const id of rawIds) {
    if (!rawEntries[id]) {
      rawEntries[id] = {
        exerciseId: id,
        completionStatus: "completed",
        completedAt: bucket.updatedAt || new Date().toISOString(),
        updatedAt: bucket.updatedAt || new Date().toISOString()
      };
    }
  }

  const completedSet = new Set();
  for (const [id, rec] of Object.entries(rawEntries)) {
    if (rec?.completionStatus === "completed") {
      completedSet.add(id);
    }
  }

  return {
    day: bucket.day || "",
    focus: bucket.focus || "",
    entries: rawEntries,
    completedIds: [...completedSet],
    updatedAt: bucket.updatedAt || ""
  };
}

/**
 * Return exercise IDs checked off by the user for a specific local ISO date (YYYY-MM-DD).
 * Stored independently of completed workout history.
 * @param {string} [dateIso]
 * @returns {string[]}
 */
export function getDailyCompletedExerciseIds(dateIso = getTodayIsoDate()) {
  const all = storageService.get(DAILY_CHECKS_KEY, {});
  const raw = all && typeof all === "object" ? all[dateIso] : null;
  if (!raw) return [];
  return normalizeDayCheckBucket(raw).completedIds;
}

/**
 * Return detailed completion record for a single exercise on a local ISO date.
 * @param {string} dateIso
 * @param {string} exerciseId
 * @returns {Object|null}
 */
export function getDailyExerciseCompletionRecord(dateIso, exerciseId) {
  const keyDate = dateIso || getTodayIsoDate();
  const all = storageService.get(DAILY_CHECKS_KEY, {});
  const raw = all && typeof all === "object" ? all[keyDate] : null;
  if (!raw) return null;
  const bucket = normalizeDayCheckBucket(raw);
  return bucket.entries[exerciseId] || null;
}

/**
 * Toggle or set completion state for a single exercise on a specific local ISO date.
 * Deduplicates unchanged clicks, prevents duplicate records, syncs to Supabase when signed in,
 * and never alters past workout history records.
 * @param {string} dateIso
 * @param {string} exerciseId
 * @param {boolean} completed
 * @param {Object} [meta]
 * @returns {{ completedIds: string[], record: Object, changed: boolean }}
 */
export function setDailyExerciseCompleted(dateIso, exerciseId, completed, meta = {}) {
  const keyDate = dateIso || getTodayIsoDate();
  const prev = storageService.get(DAILY_CHECKS_KEY, {});
  const all = prev && typeof prev === "object" ? { ...prev } : {};
  const existing = normalizeDayCheckBucket(all[keyDate]);
  const currentEntry = existing.entries[exerciseId] || null;
  const wasCompleted = Boolean(
    currentEntry
      ? currentEntry.completionStatus === "completed"
      : existing.completedIds.includes(exerciseId)
  );
  const nextCompleted = Boolean(completed);
  const changed = wasCompleted !== nextCompleted;

  if (!changed && currentEntry) {
    return {
      completedIds: existing.completedIds,
      record: currentEntry,
      changed: false
    };
  }

  const nowIso = new Date().toISOString();
  const record = {
    userId: getActiveCheckUserId(meta.userId),
    exerciseId,
    exerciseName: meta.exerciseName || currentEntry?.exerciseName || "",
    workoutDate: keyDate,
    dayName: meta.day || existing.day || currentEntry?.dayName || "",
    completionStatus: nextCompleted ? "completed" : "incomplete",
    completedAt: nextCompleted ? nowIso : null,
    updatedAt: nowIso
  };

  existing.entries[exerciseId] = record;
  const set = new Set(existing.completedIds);
  if (nextCompleted) {
    set.add(exerciseId);
  } else {
    set.delete(exerciseId);
  }
  existing.completedIds = [...set];
  if (meta.day) existing.day = meta.day;
  if (meta.focus) existing.focus = meta.focus;
  existing.updatedAt = nowIso;
  all[keyDate] = existing;
  storageService.set(DAILY_CHECKS_KEY, all);

  if (changed && !meta.skipCloudSync) {
    syncDailyExerciseCompletionToCloud(record);
  }

  return {
    completedIds: [...set],
    record,
    changed
  };
}

/**
 * Pull and merge Supabase `daily_exercise_completions` rows cleanly into local date buckets.
 */
export async function syncDailyExerciseCompletionsFromCloud() {
  const cloudRows = await fetchDailyExerciseCompletionsFromCloud();
  if (!Array.isArray(cloudRows) || cloudRows.length === 0) {
    return getDailyCompletedExerciseIds(getTodayIsoDate());
  }

  const prev = storageService.get(DAILY_CHECKS_KEY, {});
  const all = prev && typeof prev === "object" ? { ...prev } : {};

  for (const row of cloudRows) {
    const keyDate = String(row.workout_date || "").slice(0, 10);
    const exId = row.exercise_id;
    if (!keyDate || !exId) continue;

    const bucket = normalizeDayCheckBucket(all[keyDate]);
    const localEntry = bucket.entries[exId];
    const cloudUpdated = row.updated_at || row.completed_at || "";
    const localUpdated = localEntry?.updatedAt || "";

    if (!localEntry || (cloudUpdated && cloudUpdated >= localUpdated)) {
      const isDone = row.completion_status === "completed";
      bucket.entries[exId] = {
        userId: row.user_id || getActiveCheckUserId(),
        exerciseId: exId,
        exerciseName: row.exercise_name || localEntry?.exerciseName || "",
        workoutDate: keyDate,
        dayName: row.day_name || bucket.day || "",
        completionStatus: isDone ? "completed" : "incomplete",
        completedAt: isDone ? row.completed_at || cloudUpdated : null,
        updatedAt: cloudUpdated || new Date().toISOString()
      };
      if (row.day_name && !bucket.day) bucket.day = row.day_name;
      bucket.updatedAt = cloudUpdated || bucket.updatedAt;
      all[keyDate] = normalizeDayCheckBucket(bucket);
    }
  }

  storageService.set(DAILY_CHECKS_KEY, all);
  return getDailyCompletedExerciseIds(getTodayIsoDate());
}

