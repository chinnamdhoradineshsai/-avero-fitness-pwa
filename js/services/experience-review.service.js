/**
 * AVERO — Adaptive Experience & Plan Review Service
 * By RaynTech
 *
 * Evaluates optional 1-month and halfway (3-month / 6-month) milestone reviews,
 * provides a calm non-medical readiness check, lets users step forward OR back
 * at any time without auto-escalating difficulty, and persists history locally + Supabase.
 */

import { PLAN_DURATIONS } from "../data/workout-plans.js";
import { getSafeErrorMessage, logServiceError } from "../utils/helpers.js";
import {
  fetchUserTableRows,
  getLocalWorkoutHistory,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import {
  buildPlanPreviewForExperience,
  saveEditedWorkoutPlan
} from "./plan-editor.service.js";
import { getUserProfile, saveUserProfile } from "./profile.service.js";
import { storageService } from "./storage.service.js";
import { getAllStretchingLogs } from "./stretching.service.js";

const REVIEW_HISTORY_KEY = "plan_review_history";

export const EXPERIENCE_REVIEW_QUESTIONS = Object.freeze([
  {
    id: "comfort",
    question: "How do your current workouts generally feel?",
    options: [
      { id: "too_easy", label: "Mostly light and very comfortable" },
      { id: "comfortable", label: "Balanced — challenging in a good way" },
      { id: "challenging", label: "Fairly demanding right now" }
    ]
  },
  {
    id: "technique",
    question: "How confident do you feel with exercise form and control?",
    options: [
      { id: "confident", label: "Very comfortable with form and tempo" },
      { id: "learning", label: "Still learning some movements" },
      { id: "unsure", label: "Would prefer simpler guidance" }
    ]
  },
  {
    id: "recovery",
    question: "How is your energy and recovery between sessions?",
    options: [
      { id: "energized", label: "Recovering well between workout days" },
      { id: "steady", label: "Steady with normal tiredness" },
      { id: "fatigued", label: "Feeling fatigued or needing gentler days" }
    ]
  },
  {
    id: "scheduleFit",
    question: "How well does the weekly routine fit your schedule?",
    options: [
      { id: "great", label: "Fits smoothly most weeks" },
      { id: "adjust_days", label: "I want to rearrange a few days" },
      { id: "too_intense", label: "Shorter or lighter sessions would fit better" }
    ]
  },
  {
    id: "variety",
    question: "What would you like from your next phase?",
    options: [
      { id: "current_ok", label: "Keep things steady and familiar" },
      { id: "more_variations", label: "Explore more exercise variations" },
      { id: "more_stretching", label: "Add more mobility and stretching" }
    ]
  }
]);

function parseIsoDayMs(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const isoDay = value.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDay)) return null;
  const parsed = new Date(`${isoDay}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.getTime();
}

/**
 * Compute days elapsed since the active plan started (or profile creation date).
 * @param {Object} profile
 * @param {Date} [now=new Date()]
 * @returns {number}
 */
export function getElapsedPlanDays(profile, now = new Date()) {
  const startMs =
    parseIsoDayMs(profile?.planStartDate) ??
    parseIsoDayMs(profile?.createdAt) ??
    null;
  if (startMs === null) return 0;

  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((todayUtc - startMs) / 86400000));
}

/**
 * Determine which adaptive review notifications are due for the current profile.
 * Never triggers a beginner-to-intermediate monthly prompt if already Experienced.
 * @param {Object} profile
 * @param {Object} [options]
 */
export function getDueExperienceReviews(profile, { now = new Date() } = {}) {
  if (!profile || !profile.onboardingCompleted) return [];

  const elapsedDays = getElapsedPlanDays(profile, now);
  const planObj =
    PLAN_DURATIONS.find((p) => p.id === profile.planDuration) || PLAN_DURATIONS[0];
  const halfwayThresholdDays = planObj.id === "1_year" ? 180 : 90;
  const exp = profile.experience || "Beginner";

  const due = [];

  if (
    elapsedDays >= 28 &&
    profile.monthlyReviewStatus === "pending" &&
    exp !== "Experienced"
  ) {
    due.push({
      type: "monthly",
      title:
        "Your first month with AVERO is complete! Would you like to review your workout plan?",
      subtitle:
        "We never increase difficulty automatically — choose what feels right for your routine.",
      elapsedDays,
      options: [
        { id: "keep", label: "Keep my current plan" },
        {
          id: "explore_next",
          label:
            exp === "Beginner"
              ? "Explore intermediate exercises"
              : "Explore more exercise variations"
        },
        { id: "review", label: "Review my plan with AVERO" }
      ]
    });
  }

  if (elapsedDays >= halfwayThresholdDays && profile.halfwayReviewStatus === "pending") {
    due.push({
      type: "halfway",
      title:
        "You're halfway through your AVERO journey! Would you like to review your exercise plan?",
      subtitle: `${planObj.label} checkpoint (~${halfwayThresholdDays} days) — keep steady, explore fresh variations, or adjust comfort level anytime.`,
      elapsedDays,
      options: [
        { id: "keep", label: "Keep my current plan" },
        { id: "explore_variations", label: "Explore more exercise variations" },
        { id: "review", label: "Review my experience level" }
      ]
    });
  }

  return due;
}

/**
 * Rule-based readiness check that proposes supportive options for user confirmation.
 * @param {Object} answers
 * @param {"Beginner"|"Intermediate"|"Experienced"} currentLevel
 */
export function evaluateReadinessAnswers(answers = {}, currentLevel = "Beginner") {
  const needsStepDown =
    answers.recovery === "fatigued" ||
    answers.scheduleFit === "too_intense" ||
    (answers.comfort === "challenging" && answers.technique === "unsure");

  const readyToExplore =
    !needsStepDown &&
    (answers.comfort === "too_easy" || answers.comfort === "comfortable") &&
    answers.technique === "confident" &&
    (answers.recovery === "energized" || answers.recovery === "steady");

  let recommendedLevel = currentLevel;
  let headline = "Keep your steady pace";
  let summary =
    "Your current routine appears well balanced. You can adjust specific exercises, stretches, or your level whenever you choose.";

  if (needsStepDown) {
    recommendedLevel = currentLevel === "Experienced" ? "Intermediate" : "Beginner";
    headline =
      currentLevel === "Beginner"
        ? "Focus on comfort and extra recovery"
        : `Step back gently to ${recommendedLevel}`;
    summary =
      "Based on your feedback, lighter or more restorative sessions may help recovery and consistency.";
  } else if (readyToExplore && currentLevel === "Beginner") {
    recommendedLevel = "Intermediate";
    headline = "Ready to optionally explore Intermediate";
    summary =
      "You feel confident with form and recovery. If you like, you can switch to Intermediate or keep Beginner and add a few new exercises in Edit Plan.";
  } else if (readyToExplore && currentLevel === "Intermediate") {
    recommendedLevel = "Experienced";
    headline = "Ready to optionally explore Experienced";
    summary =
      "You reported strong recovery and confidence. You can choose Experienced, stay at Intermediate, or customize your weekly exercises directly.";
  }

  return {
    currentLevel,
    recommendedLevel,
    needsStepDown,
    readyToExplore,
    wantsStretching: answers.variety === "more_stretching",
    wantsPlanEdit: answers.scheduleFit === "adjust_days" || answers.variety === "more_variations",
    headline,
    summary,
    requiresConfirmation: true
  };
}

/**
 * Return local plan/experience review history sorted newest first.
 */
export function getReviewHistory() {
  const list = storageService.get(REVIEW_HISTORY_KEY, []);
  return Array.isArray(list) ? list : [];
}

/**
 * Record an interactive review or milestone decision locally and sync to Supabase.
 */
export async function recordReviewDecision({
  reviewType = "manual",
  decision = "reviewed",
  previousLevel = "Beginner",
  selectedLevel = "Beginner",
  answers = {},
  notes = ""
} = {}) {
  const nowIso = new Date().toISOString();
  const entry = {
    id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    reviewType,
    decision,
    previousLevel,
    selectedLevel,
    answers,
    notes,
    createdAt: nowIso
  };

  const currentHistory = getReviewHistory();
  storageService.set(REVIEW_HISTORY_KEY, [entry, ...currentHistory].slice(0, 50));

  const profileUpdates = {
    lastReviewDate: nowIso.slice(0, 10)
  };
  if (reviewType === "monthly") {
    profileUpdates.monthlyReviewStatus = decision === "keep" ? "kept" : "reviewed";
  }
  if (reviewType === "halfway") {
    profileUpdates.halfwayReviewStatus = decision === "keep" ? "kept" : "reviewed";
  }
  if (selectedLevel && selectedLevel !== previousLevel) {
    profileUpdates.experience = selectedLevel;
  }

  saveUserProfile(profileUpdates);

  try {
    const res = await upsertUserTableRow("plan_review_history", {
      id: entry.id,
      review_type: entry.reviewType,
      decision: entry.decision,
      previous_level: entry.previousLevel,
      selected_level: entry.selectedLevel,
      answers_json: entry.answers,
      notes: entry.notes,
      created_at: entry.createdAt
    });
    if (!res.ok && !res.savedLocallyOnly) {
      logServiceError("experienceReview.recordDecision", res.error);
    }
    await upsertUserTableRow(
      "experience_reviews",
      {
        id: `exp_${entry.id}`,
        review_type: entry.reviewType,
        current_level: entry.previousLevel,
        suggested_level: entry.selectedLevel,
        chosen_level: entry.selectedLevel,
        action_taken: entry.decision,
        readiness_answers: entry.answers,
        reviewed_at: entry.createdAt
      }
    );
  } catch (error) {
    logServiceError("experienceReview.cloudSync", getSafeErrorMessage(error));
  }

  return entry;
}

/**
 * Dismiss or keep current plan for a due milestone prompt without changing level.
 */
export async function handleMilestonePromptAction(reviewType, actionId) {
  const profile = getUserProfile();
  const currentLevel = profile.experience || "Beginner";
  if (actionId === "keep") {
    return recordReviewDecision({
      reviewType,
      decision: "keep",
      previousLevel: currentLevel,
      selectedLevel: currentLevel,
      notes: "User chose to keep current workout plan."
    });
  }
  const updates = {};
  if (reviewType === "monthly") updates.monthlyReviewStatus = "dismissed";
  if (reviewType === "halfway") updates.halfwayReviewStatus = "dismissed";
  saveUserProfile(updates);
  return null;
}

/**
 * Update experience level directly (upgrade or step down) while preserving workout history.
 */
export async function changeExperienceLevel(newLevel, reason = "User choice") {
  const profile = getUserProfile();
  const previousLevel = profile.experience || "Beginner";
  return recordReviewDecision({
    reviewType: "manual",
    decision: newLevel === previousLevel ? "kept" : "level_updated",
    previousLevel,
    selectedLevel: newLevel,
    notes: reason
  });
}

/**
 * Apply an explicitly confirmed experience level change AND rebuild the weekly
 * workout plan to match that level (respecting existing equipment, duration,
 * and mobility settings while preserving `previous_plan_snapshot`, `workout_history`,
 * and `stretching_logs`).
 */
export async function applyConfirmedExperienceLevel({
  newLevel,
  reviewType = "manual",
  answers = {},
  notes = ""
} = {}) {
  const profile = getUserProfile();
  const previousLevel = profile.experience || "Beginner";
  const safeLevel = ["Beginner", "Intermediate", "Experienced"].includes(newLevel)
    ? newLevel
    : previousLevel;

  const entry = await recordReviewDecision({
    reviewType,
    decision: safeLevel === previousLevel ? "keep" : `change_to_${safeLevel.toLowerCase()}`,
    previousLevel,
    selectedLevel: safeLevel,
    answers,
    notes
  });

  const updatedProfile = getUserProfile();
  const preview = buildPlanPreviewForExperience(safeLevel, updatedProfile);
  await saveEditedWorkoutPlan(preview.plan, updatedProfile, { saveSnapshot: true });

  return {
    entry,
    plan: preview.plan,
    days: preview.days
  };
}

function addDaysToIso(isoDate, daysToAdd) {
  if (!isoDate || typeof isoDate !== "string") return "";
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return "";
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + daysToAdd);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Compute genuine Experience & Plan Progress metrics from real saved user records only.
 * Never invents workout counts, dates, or feedback.
 */
export function getExperienceProgressSummary(
  profile = getUserProfile(),
  workoutHistory = getLocalWorkoutHistory(),
  stretchLogs = getAllStretchingLogs(),
  reviewHistory = getReviewHistory(),
  now = new Date()
) {
  const experienceLevel = profile.experience || "Beginner";
  const planStartDate = profile.planStartDate || "";
  const planObj =
    PLAN_DURATIONS.find((p) => p.id === profile.planDuration) || PLAN_DURATIONS[0];
  const halfwayDays = planObj.id === "1_year" ? 180 : 90;
  const elapsedDays = getElapsedPlanDays(profile, now);

  let nextReviewDateIso = "";
  let nextReviewLabel = "Available anytime";
  if (planStartDate) {
    if (experienceLevel !== "Experienced" && profile.monthlyReviewStatus === "pending") {
      nextReviewDateIso = addDaysToIso(planStartDate, 28);
      nextReviewLabel =
        elapsedDays >= 28 ? "First-month review due now" : `First-month check-in`;
    } else if (profile.halfwayReviewStatus === "pending") {
      nextReviewDateIso = addDaysToIso(planStartDate, halfwayDays);
      nextReviewLabel =
        elapsedDays >= halfwayDays
          ? "Halfway checkpoint due now"
          : `Halfway check-in (${halfwayDays} days)`;
    } else {
      nextReviewLabel = "All checkpoints reviewed (manual review anytime)";
    }
  }

  const safeWorkouts = Array.isArray(workoutHistory) ? workoutHistory : [];
  const stretchEntries = Object.values(stretchLogs && typeof stretchLogs === "object" ? stretchLogs : {});
  const completedStretches = stretchEntries.filter((s) => s && s.status === "completed");
  const skippedStretches = stretchEntries.filter((s) => s && s.status === "skipped");

  const recentActivity = [
    ...safeWorkouts.map((w) => ({
      type: "workout",
      label: `${w.day || "Workout"} — ${w.focus || "Training"}`,
      detail: `${w.completedExercises || 0}/${w.totalExercises || 0} exercises · ${w.completionStatus || "Completed"}`,
      timestamp: w.completedAt || ""
    })),
    ...stretchEntries.map((s) => ({
      type: "stretching",
      label: `${s.day || "Daily"} — ${s.routineTitle || "Daily Stretching"}`,
      detail: s.status === "completed" ? `Completed (${s.durationMinutes || 10} min)` : "Skipped gently",
      timestamp: s.updatedAt || s.date || ""
    }))
  ]
    .filter((item) => item.label)
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
    .slice(0, 6);

  const safeReviews = Array.isArray(reviewHistory) ? reviewHistory : [];
  const dueReviews = getDueExperienceReviews(profile, { now });

  return {
    experienceLevel,
    planStartDate,
    planDurationLabel: planObj.label,
    elapsedDays,
    nextReviewDateIso,
    nextReviewLabel,
    completedWorkoutsCount: safeWorkouts.length,
    completedStretchingCount: completedStretches.length,
    skippedStretchingCount: skippedStretches.length,
    recentActivity,
    latestReview: safeReviews[0] || null,
    reviewHistory: safeReviews,
    dueReviews
  };
}

/**
 * Pull plan review history from Supabase on login.
 */
export async function syncPlanReviewsFromCloud() {
  try {
    const res = await fetchUserTableRows("plan_review_history", "created_at", false);
    if (!res.ok || !Array.isArray(res.rows) || res.rows.length === 0) {
      return [];
    }
    const normalized = res.rows.map((row) => ({
      id: row.id,
      reviewType: row.review_type || "manual",
      decision: row.decision || "reviewed",
      previousLevel: row.previous_level || "Beginner",
      selectedLevel: row.selected_level || "Beginner",
      answers: row.answers_json || {},
      notes: row.notes || "",
      createdAt: row.created_at || ""
    }));
    const local = getReviewHistory();
    const seen = new Set(normalized.map((item) => item.id));
    const merged = [...normalized, ...local.filter((item) => !seen.has(item.id))].slice(0, 50);
    storageService.set(REVIEW_HISTORY_KEY, merged);
    return merged;
  } catch (error) {
    logServiceError("experienceReview.syncFromCloud", error);
    return getReviewHistory();
  }
}
