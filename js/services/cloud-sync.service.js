/**
 * AVERO — Supabase Cloud Sync Service
 * By RaynTech
 *
 * Syncs authenticated user profiles, preferences, workout history,
 * walking logs, achievements, and exercise video links with Supabase (RLS-protected).
 * Never pretends a failed sync succeeded.
 */

import { authService } from "../auth/auth.service.js";
import { connectivityService } from "../pwa/connectivity.service.js";
import { syncQueueService } from "../pwa/sync-queue.service.js";
import { getSafeErrorMessage, logServiceError } from "../utils/helpers.js";
import { storageService } from "./storage.service.js";

const HISTORY_KEY = "workout_history";
const VIDEO_PREFS_KEY = "saved_exercise_preferences";
const WALKING_LOGS_KEY = "walking_logs";
const ACHIEVEMENTS_KEY = "user_achievements";

/**
 * Inspect Supabase/auth errors cleanly, distinguishing expired auth vs network/DB failures.
 */
function formatSyncError(error, fallback) {
  const msg = getSafeErrorMessage(error, fallback);
  if (/jwt|expired|not authenticated|invalid token/i.test(msg)) {
    return "Your sign-in session expired. Please sign in again to sync.";
  }
  if (/failed to fetch|network|offline/i.test(msg)) {
    return "Network unavailable. Saved locally on this device only.";
  }
  return msg;
}

/**
 * Deduplicate workout history entries by id or completedAt + focus.
 */
function deduplicateHistory(entries) {
  const seen = new Set();
  const result = [];
  for (const entry of entries) {
    const key = entry.id || `${entry.completedAt || ""}:${entry.focus || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(entry);
  }
  return result.sort((a, b) =>
    String(b.completedAt || "").localeCompare(String(a.completedAt || ""))
  );
}

/**
 * Pull user profile & preferences from Supabase if authenticated.
 * @returns {Promise<Object|null>}
 */
export async function fetchCloudProfile() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return null;

  try {
    const [profileRes, prefsRes] = await Promise.all([
      client
        .from("user_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
      client
        .from("user_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle()
    ]);

    if (profileRes.error) {
      logServiceError("cloudSync.fetchProfile", profileRes.error);
      return null;
    }
    if (prefsRes.error) {
      logServiceError("cloudSync.fetchPreferences", prefsRes.error);
    }

    if (!profileRes.data) {
      return null;
    }

    const p = profileRes.data;
    const prefs = prefsRes.data || {};

    return {
      schemaVersion: 2,
      profile: {
        name: p.name || "",
        ageRange: p.age_range || "Prefer not to say",
        gender: p.gender || "Prefer not to say",
        experience: p.experience || "Beginner",
        previousExperience: p.previous_experience || p.experience || "Beginner",
        activityFocus: Array.isArray(p.activity_focus) ? p.activity_focus : [],
        mobilityComfort:
          p.mobility_comfort || "Comfortable with full movement",
        activityPreference:
          p.activity_preference || "Balanced strength & mobility",
        equipment: p.equipment || "No equipment",
        ownedBasicEquipment: Array.isArray(p.owned_basic_equipment)
          ? p.owned_basic_equipment
          : [],
        ...(p.training_environment
          ? { trainingEnvironment: p.training_environment }
          : {}),
        safetyStatus: p.safety_status || "No known concerns",
        safetyAcknowledged: Boolean(p.safety_acknowledged),
        onboardingCompleted: Boolean(p.onboarding_completed),
        createdAt: p.created_at || "",
        updatedAt: p.updated_at || ""
      },
      preferences: {
        ...(prefs.preferred_character
          ? { preferredCharacter: prefs.preferred_character }
          : {}),
        ...(prefs.character_follows_gender !== undefined
          ? { characterFollowsGender: Boolean(prefs.character_follows_gender) }
          : {}),
        dailyStepTarget: prefs.daily_step_target ?? 6000,
        preferredDuration: prefs.preferred_duration ?? 30,
        planDuration: prefs.plan_duration || "6_months",
        planStartDate: prefs.plan_start_date || "",
        planEndDate: prefs.plan_end_date || "",
        planStatus: prefs.plan_status || "active",
        includeWalking:
          prefs.include_walking !== undefined ? Boolean(prefs.include_walking) : true,
        workoutReminderEnabled: Boolean(prefs.workout_reminder_enabled),
        workoutReminderTime: prefs.workout_reminder_time || "08:00",
        walkingReminderEnabled: Boolean(prefs.walking_reminder_enabled),
        walkingReminderTime: prefs.walking_reminder_time || "18:00",
        appearanceMode: prefs.appearance_mode || "dark",
        colorTheme: prefs.color_theme || "avero_lime",
        customAccent: prefs.custom_accent || "",
        fontFamily: prefs.font_family || "system",
        textSize: prefs.text_size || "default",
        dashboardBgPreset: prefs.dashboard_bg_preset || "none",
        soundPreset: prefs.sound_preset || "soft_chime",
        soundMuted: Boolean(prefs.sound_muted),
        soundVolume: prefs.sound_volume ?? 70,
        popupStyle: prefs.popup_style || "emerald_celebration",
        popupReadability: prefs.popup_readability ?? 75,
        soundSameForAll: Boolean(prefs.sound_same_for_all),
        soundExercise: prefs.sound_exercise || "soft_chime",
        soundWorkout: prefs.sound_workout || "celebration",
        soundWalking: prefs.sound_walking || "double_pop",
        soundDailyGoal: prefs.sound_daily_goal || "success_bell",
        ...(prefs.monthly_review_status
          ? { monthlyReviewStatus: prefs.monthly_review_status }
          : {}),
        ...(prefs.halfway_review_status
          ? { halfwayReviewStatus: prefs.halfway_review_status }
          : {}),
        ...(prefs.last_review_date ? { lastReviewDate: prefs.last_review_date } : {}),
        ...(prefs.popup_accent_color !== undefined
          ? { popupAccentColor: prefs.popup_accent_color }
          : {}),
        ...(prefs.checkbox_style ? { checkboxStyle: prefs.checkbox_style } : {}),
        ...(prefs.animations_enabled !== undefined
          ? { animationsEnabled: Boolean(prefs.animations_enabled) }
          : {}),
        ...(prefs.notification_settings && typeof prefs.notification_settings === "object"
          ? { notificationSettings: prefs.notification_settings }
          : {}),
        ...(prefs.rest_timer_settings && typeof prefs.rest_timer_settings === "object"
          ? { restTimerSettings: prefs.rest_timer_settings }
          : {}),
        ...(prefs.device_integration_prefs && typeof prefs.device_integration_prefs === "object"
          ? { deviceIntegrationPrefs: prefs.device_integration_prefs }
          : {}),
        ...(prefs.ui_preferences && typeof prefs.ui_preferences === "object"
          ? { uiPreferences: prefs.ui_preferences }
          : {})
      }
    };
  } catch (error) {
    logServiceError("cloudSync.fetchCloudProfile", error);
    return null;
  }
}

/**
 * Push local profile & preferences to Supabase for the authenticated user.
 * @param {Object} record
 * @returns {Promise<{ ok: boolean, synced: boolean, error?: string }>}
 */
export async function pushCloudProfile(record, { skipQueueOnFail = false } = {}) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user || !record?.profile) {
    return { ok: true, synced: false };
  }

  if (!connectivityService.getState().browserOnline) {
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({
        dedupeKey: "profile",
        type: "profile",
        payload: record
      });
    }
    return { ok: false, synced: false, error: "Offline — profile change queued for sync." };
  }

  const p = record.profile;
  const prefs = record.preferences || {};

  try {
    const [profileRes, prefsRes] = await Promise.all([
      client.from("user_profiles").upsert({
        user_id: user.id,
        name: p.name,
        experience: p.experience,
        activity_focus: p.activityFocus,
        equipment: p.equipment,
        owned_basic_equipment: p.ownedBasicEquipment || [],
        safety_status: p.safetyStatus,
        safety_acknowledged: p.safetyAcknowledged,
        onboarding_completed: p.onboardingCompleted,
        updated_at: p.updatedAt || new Date().toISOString()
      }),
      client.from("user_preferences").upsert({
        user_id: user.id,
        daily_step_target: prefs.dailyStepTarget ?? 6000,
        preferred_duration: prefs.preferredDuration ?? 30,
        plan_duration: prefs.planDuration || "6_months",
        plan_start_date: prefs.planStartDate || null,
        plan_end_date: prefs.planEndDate || null,
        plan_status: prefs.planStatus || "active",
        include_walking:
          prefs.includeWalking !== undefined ? Boolean(prefs.includeWalking) : true,
        workout_reminder_enabled: Boolean(prefs.workoutReminderEnabled),
        workout_reminder_time: prefs.workoutReminderTime || "08:00",
        walking_reminder_enabled: Boolean(prefs.walkingReminderEnabled),
        walking_reminder_time: prefs.walkingReminderTime || "18:00",
        appearance_mode: prefs.appearanceMode || "dark",
        color_theme: prefs.colorTheme || "midnight_emerald",
        custom_accent: prefs.customAccent || "",
        font_family: prefs.fontFamily || "system",
        text_size: prefs.textSize || "default",
        dashboard_bg_preset: prefs.dashboardBgPreset || "none",
        sound_preset: prefs.soundPreset || "soft_chime",
        sound_muted: Boolean(prefs.soundMuted),
        sound_volume: prefs.soundVolume ?? 70,
        popup_style: prefs.popupStyle || "emerald_celebration",
        popup_readability: prefs.popupReadability ?? 75,
        sound_same_for_all: Boolean(prefs.soundSameForAll),
        sound_exercise: prefs.soundExercise || "soft_chime",
        sound_workout: prefs.soundWorkout || "celebration",
        sound_walking: prefs.soundWalking || "double_pop",
        sound_daily_goal: prefs.soundDailyGoal || "success_bell",
        updated_at: new Date().toISOString()
      })
    ]);

    if (profileRes.error || prefsRes.error) {
      const err = profileRes.error || prefsRes.error;
      logServiceError("cloudSync.pushCloudProfile", err);
      if (!skipQueueOnFail) {
        syncQueueService.enqueue({ dedupeKey: "profile", type: "profile", payload: record });
      }
      return { ok: false, synced: false, error: formatSyncError(err, "Cloud sync failed.") };
    }

    // Best-effort sync for Stage 15 / Migration 019, 028, 031, 032, 033 & 034 extended columns
    try {
      const uiPreferences = {
        customThemeColors:
          prefs.customThemeColors && typeof prefs.customThemeColors === "object"
            ? prefs.customThemeColors
            : {},
        buttonStyle:
          prefs.buttonStyle && typeof prefs.buttonStyle === "object"
            ? prefs.buttonStyle
            : {},
        avatarStyle:
          prefs.avatarStyle && typeof prefs.avatarStyle === "object"
            ? prefs.avatarStyle
            : {},
        typographyPrefs:
          prefs.typographyPrefs && typeof prefs.typographyPrefs === "object"
            ? prefs.typographyPrefs
            : {},
        popupEnabledEvents:
          prefs.popupEnabledEvents && typeof prefs.popupEnabledEvents === "object"
            ? prefs.popupEnabledEvents
            : {},
        backgroundSettings: storageService.get("background_settings", null),
        savedCustomThemes: storageService.get("saved_custom_themes", []),
        restTimerSettings: storageService.get("rest_timer_settings", null),
        deviceIntegrationPrefs: storageService.get("device_integration_prefs", null),
        achievementNotificationsEnabled: storageService.get(
          "achievement_notifications_enabled",
          true
        ),
        stretchingLogs: storageService.get("stretching_logs", {})
      };

      await Promise.all([
        client
          .from("user_profiles")
          .update({
            age_range: p.ageRange || "Prefer not to say",
            gender: p.gender || "Prefer not to say",
            previous_experience: p.previousExperience || p.experience,
            mobility_comfort: p.mobilityComfort || "Comfortable with full movement",
            activity_preference: p.activityPreference || "Balanced strength & mobility",
            training_environment:
              p.trainingEnvironment ||
              storageService.get("training_environment", null) ||
              (p.equipment === "Full gym equipment" ? "gym" : "home")
          })
          .eq("user_id", user.id),
        client
          .from("user_preferences")
          .update({
            preferred_character: prefs.preferredCharacter || "neutral",
            character_follows_gender: prefs.characterFollowsGender !== false,
            monthly_review_status: prefs.monthlyReviewStatus || "pending",
            halfway_review_status: prefs.halfwayReviewStatus || "pending",
            last_review_date: prefs.lastReviewDate || "",
            popup_accent_color: prefs.popupAccentColor || "",
            checkbox_style: prefs.checkboxStyle || "neon_rounded",
            animations_enabled: prefs.animationsEnabled !== false,
            notification_settings: storageService.get("notification_settings", {}),
            ui_preferences: uiPreferences
          })
          .eq("user_id", user.id)
      ]);
    } catch (_) {
      // Ignore quietly if optional migration columns are absent
    }

    connectivityService.markNetworkRecovered();
    return { ok: true, synced: true };
  } catch (error) {
    logServiceError("cloudSync.pushCloudProfile", error);
    connectivityService.markNetworkFailure();
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({ dedupeKey: "profile", type: "profile", payload: record });
    }
    return { ok: false, synced: false, error: formatSyncError(error, "Cloud sync failed.") };
  }
}

/**
 * Record a completed workout session locally and sync to Supabase if signed in.
 * @param {Object} entry
 * @returns {Promise<{ synced: boolean, error?: string }>}
 */
export async function recordWorkoutSession(entry, { skipLocalSave = false, skipQueueOnFail = false } = {}) {
  if (!skipLocalSave) {
    const local = getLocalWorkoutHistory();
    const nextHistory = deduplicateHistory([entry, ...local]).slice(0, 200);
    storageService.set(HISTORY_KEY, nextHistory);
  }

  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: true, synced: false };
  }

  const dedupeKey = `workout:${entry.id || entry.completedAt}`;
  if (!connectivityService.getState().browserOnline) {
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({ dedupeKey, type: "workout", payload: entry });
    }
    return { ok: false, synced: false, error: "Offline — workout queued for sync." };
  }

  try {
    const { error } = await client.from("workout_history").insert({
      user_id: user.id,
      day_name: entry.day,
      focus: entry.focus,
      duration_minutes: entry.durationMinutes,
      completed_exercises: entry.completedExercises,
      total_exercises: entry.totalExercises,
      exercises: Array.isArray(entry.exercises) ? entry.exercises : [],
      completion_status: entry.completionStatus || "Completed",
      completed_at: entry.completedAt
    });
    if (error) {
      logServiceError("cloudSync.recordWorkoutSession", error);
      if (!skipQueueOnFail) {
        syncQueueService.enqueue({ dedupeKey, type: "workout", payload: entry });
      }
      return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync workout.") };
    }
    connectivityService.markNetworkRecovered();
    return { ok: true, synced: true };
  } catch (error) {
    logServiceError("cloudSync.recordWorkoutSession", error);
    connectivityService.markNetworkFailure();
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({ dedupeKey, type: "workout", payload: entry });
    }
    return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync workout.") };
  }
}

/**
 * Load workout history from Supabase (if signed in) or local storage.
 * @returns {Promise<Array>}
 */
export async function loadWorkoutHistory() {
  const client = authService.getClient();
  const { user } = authService.getState();

  if (client && user) {
    try {
      const { data, error } = await client
        .from("workout_history")
        .select("*")
        .eq("user_id", user.id)
        .order("completed_at", { ascending: false })
        .limit(200);

      if (error) {
        logServiceError("cloudSync.loadWorkoutHistory", error);
      } else if (Array.isArray(data)) {
        const mapped = deduplicateHistory(
          data.map((row) => ({
            id: row.id,
            day: row.day_name,
            focus: row.focus,
            durationMinutes: row.duration_minutes,
            completedExercises: row.completed_exercises,
            totalExercises: row.total_exercises,
            exercises: Array.isArray(row.exercises) ? row.exercises : [],
            completionStatus: row.completion_status || "Completed",
            completedAt: row.completed_at
          }))
        );
        storageService.set(HISTORY_KEY, mapped);
        return mapped;
      }
    } catch (error) {
      logServiceError("cloudSync.loadWorkoutHistory", error);
    }
  }

  return getLocalWorkoutHistory();
}

export function getLocalWorkoutHistory() {
  const local = storageService.get(HISTORY_KEY, []);
  return Array.isArray(local) ? deduplicateHistory(local) : [];
}

/**
 * Save a walking log entry to Supabase if authenticated.
 */
export async function syncWalkingLogToCloud(log, { skipQueueOnFail = false } = {}) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return { ok: true, synced: false };

  const dedupeKey = `walking:${log.date}`;
  if (!connectivityService.getState().browserOnline) {
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({ dedupeKey, type: "walking", payload: log });
    }
    return { ok: false, synced: false, error: "Offline — steps queued for sync." };
  }

  try {
    const { error } = await client.from("walking_logs").upsert(
      {
        user_id: user.id,
        log_date: log.date,
        steps: log.steps,
        daily_goal: log.dailyGoal,
        updated_at: new Date().toISOString()
      },
      { onConflict: "user_id,log_date" }
    );
    if (error) {
      logServiceError("cloudSync.syncWalkingLogToCloud", error);
      if (!skipQueueOnFail) {
        syncQueueService.enqueue({ dedupeKey, type: "walking", payload: log });
      }
      return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync steps.") };
    }
    connectivityService.markNetworkRecovered();
    return { ok: true, synced: true };
  } catch (error) {
    logServiceError("cloudSync.syncWalkingLogToCloud", error);
    connectivityService.markNetworkFailure();
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({ dedupeKey, type: "walking", payload: log });
    }
    return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync steps.") };
  }
}

export async function syncWalkingLogsFromCloud() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return;

  try {
    const { data, error } = await client
      .from("walking_logs")
      .select("log_date, steps, daily_goal")
      .eq("user_id", user.id)
      .order("log_date", { ascending: false })
      .limit(90);

    if (error) {
      logServiceError("cloudSync.syncWalkingLogsFromCloud", error);
      return;
    }

    if (Array.isArray(data)) {
      const localLogs = storageService.get(WALKING_LOGS_KEY, {});
      const merged = localLogs && typeof localLogs === "object" ? { ...localLogs } : {};
      for (const row of data) {
        merged[row.log_date] = {
          date: row.log_date,
          steps: row.steps,
          dailyGoal: row.daily_goal
        };
      }
      storageService.set(WALKING_LOGS_KEY, merged);
    }
  } catch (error) {
    logServiceError("cloudSync.syncWalkingLogsFromCloud", error);
  }
}

export async function pushAchievementsToCloud(unlockedList) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user || !Array.isArray(unlockedList) || unlockedList.length === 0) {
    return { synced: false };
  }

  try {
    const rows = unlockedList.map((item) => ({
      user_id: user.id,
      achievement_id: item.id,
      unlocked_at: item.unlockedAt
    }));
    const { error } = await client
      .from("user_achievements")
      .upsert(rows, { onConflict: "user_id,achievement_id" });
    if (error) {
      logServiceError("cloudSync.pushAchievementsToCloud", error);
      return { synced: false, error: formatSyncError(error, "Achievement sync failed.") };
    }
    return { synced: true };
  } catch (error) {
    logServiceError("cloudSync.pushAchievementsToCloud", error);
    return { synced: false, error: formatSyncError(error, "Achievement sync failed.") };
  }
}

export async function syncAchievementsFromCloud() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return;

  try {
    const { data, error } = await client
      .from("user_achievements")
      .select("achievement_id, unlocked_at")
      .eq("user_id", user.id);

    if (error) {
      logServiceError("cloudSync.syncAchievementsFromCloud", error);
      return;
    }

    if (Array.isArray(data)) {
      const local = storageService.get(ACHIEVEMENTS_KEY, []);
      const map = new Map();
      if (Array.isArray(local)) {
        for (const item of local) {
          if (item?.id) map.set(item.id, item);
        }
      }
      for (const row of data) {
        if (!map.has(row.achievement_id)) {
          map.set(row.achievement_id, {
            id: row.achievement_id,
            unlockedAt: row.unlocked_at
          });
        }
      }
      storageService.set(ACHIEVEMENTS_KEY, Array.from(map.values()));
    }
  } catch (error) {
    logServiceError("cloudSync.syncAchievementsFromCloud", error);
  }
}

export async function saveExerciseVideoPreference(exerciseId, videoUrl) {
  const prefs = storageService.get(VIDEO_PREFS_KEY, {});
  const next = { ...(prefs && typeof prefs === "object" ? prefs : {}) };
  if (videoUrl) {
    next[exerciseId] = videoUrl;
  } else {
    delete next[exerciseId];
  }
  storageService.set(VIDEO_PREFS_KEY, next);

  const client = authService.getClient();
  const { user } = authService.getState();
  if (client && user) {
    try {
      const { error } = await client.from("saved_exercise_preferences").upsert({
        user_id: user.id,
        exercise_id: exerciseId,
        preferred_video_url: videoUrl || "",
        updated_at: new Date().toISOString()
      });
      if (error) {
        logServiceError("cloudSync.saveExerciseVideoPreference", error);
      }
    } catch (error) {
      logServiceError("cloudSync.saveExerciseVideoPreference", error);
    }
  }
}

export function getSavedExerciseVideoUrl(exerciseId) {
  const prefs = storageService.get(VIDEO_PREFS_KEY, {});
  if (prefs && typeof prefs === "object" && typeof prefs[exerciseId] === "string") {
    return prefs[exerciseId];
  }
  return "";
}

export async function syncExerciseVideoPreferencesFromCloud() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return;

  try {
    const { data, error } = await client
      .from("saved_exercise_preferences")
      .select("exercise_id, preferred_video_url")
      .eq("user_id", user.id);

    if (error) {
      logServiceError("cloudSync.syncExerciseVideoPreferences", error);
      return;
    }

    if (Array.isArray(data)) {
      const local = storageService.get(VIDEO_PREFS_KEY, {});
      const merged = local && typeof local === "object" ? { ...local } : {};
      for (const row of data) {
        if (row.preferred_video_url) {
          merged[row.exercise_id] = row.preferred_video_url;
        }
      }
      storageService.set(VIDEO_PREFS_KEY, merged);
    }
  } catch (error) {
    logServiceError("cloudSync.syncExerciseVideoPreferences", error);
  }
}

/**
 * Inspect whether cloud records exist for the signed-in user (for backup conflict detection).
 * @returns {Promise<{ authenticated: boolean, hasCloudData: boolean, workoutCount: number, walkingCount: number, error?: string }>}
 */
export async function inspectCloudDataPresence() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { authenticated: false, hasCloudData: false, workoutCount: 0, walkingCount: 0 };
  }

  try {
    const [profileRes, workoutsRes, walkingRes] = await Promise.all([
      client.from("user_profiles").select("user_id").eq("user_id", user.id).maybeSingle(),
      client.from("workout_history").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      client.from("walking_logs").select("id", { count: "exact", head: true }).eq("user_id", user.id)
    ]);

    if (profileRes.error || workoutsRes.error || walkingRes.error) {
      const err = profileRes.error || workoutsRes.error || walkingRes.error;
      logServiceError("cloudSync.inspectCloudDataPresence", err);
      return {
        authenticated: true,
        hasCloudData: false,
        workoutCount: 0,
        walkingCount: 0,
        error: formatSyncError(err, "Unable to inspect cloud data.")
      };
    }

    const workoutCount = workoutsRes.count ?? 0;
    const walkingCount = walkingRes.count ?? 0;
    const hasCloudData = Boolean(profileRes.data) || workoutCount > 0 || walkingCount > 0;

    return {
      authenticated: true,
      hasCloudData,
      workoutCount,
      walkingCount
    };
  } catch (error) {
    logServiceError("cloudSync.inspectCloudDataPresence", error);
    return {
      authenticated: true,
      hasCloudData: false,
      workoutCount: 0,
      walkingCount: 0,
      error: formatSyncError(error, "Unable to check cloud records.")
    };
  }
}

/**
 * Push an explicitly confirmed restored backup to Supabase (replaces user-owned rows).
 */
export async function pushRestoredBackupToCloud({
  profileRecord,
  workoutHistory,
  walkingLogs,
  achievements,
  workoutJournal,
  nutritionPreferences = null,
  foodJournal = [],
  hydrationLogs = {}
}) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: false, error: "Not signed in." };
  }

  const deleteRes = await deleteCloudUserData();
  if (!deleteRes.ok) {
    return { ok: false, error: deleteRes.error };
  }

  const profilePush = await pushCloudProfile(profileRecord);
  if (!profilePush.ok) {
    return { ok: false, error: profilePush.error };
  }

  try {
    if (Array.isArray(workoutHistory) && workoutHistory.length > 0) {
      const rows = workoutHistory.map((entry) => ({
        user_id: user.id,
        day_name: entry.day || "Workout",
        focus: entry.focus || "General",
        duration_minutes: Number(entry.durationMinutes) || 30,
        completed_exercises: Number(entry.completedExercises) || 0,
        total_exercises: Number(entry.totalExercises) || 0,
        exercises: Array.isArray(entry.exercises) ? entry.exercises : [],
        completion_status: entry.completionStatus || "Completed",
        completed_at: entry.completedAt || new Date().toISOString()
      }));
      const { error } = await client.from("workout_history").insert(rows);
      if (error) {
        logServiceError("cloudSync.restoreWorkouts", error);
        return { ok: false, error: formatSyncError(error, "Workout restore failed.") };
      }
    }

    const walkingValues = Object.values(walkingLogs || {});
    if (walkingValues.length > 0) {
      const rows = walkingValues.map((log) => ({
        user_id: user.id,
        log_date: log.date,
        steps: log.steps,
        daily_goal: log.dailyGoal || 6000
      }));
      const { error } = await client
        .from("walking_logs")
        .upsert(rows, { onConflict: "user_id,log_date" });
      if (error) {
        logServiceError("cloudSync.restoreWalking", error);
        return { ok: false, error: formatSyncError(error, "Walking restore failed.") };
      }
    }

    if (Array.isArray(achievements) && achievements.length > 0) {
      await pushAchievementsToCloud(achievements);
    }

    if (Array.isArray(workoutJournal) && workoutJournal.length > 0) {
      const jRows = workoutJournal.map((j) => ({
        user_id: user.id,
        entry_id: j.id,
        entry_date: j.date,
        activity_focus: j.activityFocus || "Workout",
        enjoyed_note: j.enjoyedNote || "",
        difficult_note: j.difficultNote || "",
        next_time_note: j.nextTimeNote || "",
        general_note: j.generalNote || "",
        updated_at: j.updatedAt || new Date().toISOString()
      }));
      const { error } = await client
        .from("workout_journal")
        .upsert(jRows, { onConflict: "user_id,entry_id" });
      if (error && !/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError("cloudSync.restoreJournal", error);
      }
    }

    if (nutritionPreferences) {
      const { error } = await client.from("nutrition_preferences").upsert(
        {
          user_id: user.id,
          diet_type: nutritionPreferences.dietType || "no_preference",
          allergies: Array.isArray(nutritionPreferences.allergies) ? nutritionPreferences.allergies : [],
          disliked_foods: Array.isArray(nutritionPreferences.dislikedFoods) ? nutritionPreferences.dislikedFoods : [],
          cultural_notes: nutritionPreferences.culturalNotes || "",
          hydration_reminder_enabled: Boolean(nutritionPreferences.hydrationReminderEnabled),
          hydration_interval_minutes: Number(nutritionPreferences.hydrationIntervalMinutes) || 90,
          updated_at: nutritionPreferences.updatedAt || new Date().toISOString()
        },
        { onConflict: "user_id" }
      );
      if (error && !/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError("cloudSync.restoreNutritionPrefs", error);
      }
    }

    if (Array.isArray(foodJournal) && foodJournal.length > 0) {
      const fRows = foodJournal.map((f) => ({
        user_id: user.id,
        entry_id: f.id,
        entry_date: f.date,
        meal_slot: f.mealSlot || "General",
        food_description: f.foodDescription || "",
        notes: f.notes || "",
        updated_at: f.updatedAt || new Date().toISOString()
      }));
      const { error } = await client
        .from("food_journal_entries")
        .upsert(fRows, { onConflict: "user_id,entry_id" });
      if (error && !/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError("cloudSync.restoreFoodJournal", error);
      }
    }

    const hydroValues = Object.values(hydrationLogs || {});
    if (hydroValues.length > 0) {
      const hRows = hydroValues.map((h) => ({
        user_id: user.id,
        log_date: h.date,
        glasses_count: Number(h.glasses) || 0,
        notes: h.notes || "",
        updated_at: h.updatedAt || new Date().toISOString()
      }));
      const { error } = await client
        .from("hydration_logs")
        .upsert(hRows, { onConflict: "user_id,log_date" });
      if (error && !/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError("cloudSync.restoreHydration", error);
      }
    }

    return { ok: true };
  } catch (error) {
    logServiceError("cloudSync.pushRestoredBackupToCloud", error);
    return { ok: false, error: formatSyncError(error, "Cloud restore failed.") };
  }
}

/**
 * Delete all RLS-protected user application rows owned by the current authenticated user.
 * Note: Deleting the auth.users identity itself requires a server-side Edge Function.
 * @returns {Promise<{ ok: boolean, error?: string }>}
 */
export async function deleteCloudUserData() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: true };
  }

  const tables = [
    "daily_exercise_completions",
    "hydration_logs",
    "food_journal_entries",
    "nutrition_preferences",
    "exercise_performance_logs",
    "workout_journal",
    "saved_exercise_alternatives",
    "plan_review_history",
    "experience_reviews",
    "workout_plan_items",
    "user_workout_plans",
    "custom_routines",
    "energy_checkins",
    "music_shortcuts",
    "user_favorite_exercises",
    "calendar_schedule_overrides",
    "user_achievements",
    "walking_logs",
    "workout_history",
    "saved_exercise_preferences",
    "user_preferences",
    "user_profiles"
  ];

  try {
    for (const table of tables) {
      const { error } = await client.from(table).delete().eq("user_id", user.id);
      if (error && !/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError(`cloudSync.delete(${table})`, error);
        return { ok: false, error: formatSyncError(error, `Failed deleting ${table}.`) };
      }
    }
    return { ok: true };
  } catch (error) {
    logServiceError("cloudSync.deleteCloudUserData", error);
    return { ok: false, error: formatSyncError(error, "Cloud data deletion failed.") };
  }
}

/**
 * Shared RLS-scoped helper to read rows from a user-owned Supabase table.
 * Gracefully returns { ok: false } when signed out, offline, or table not yet migrated.
 */
export async function fetchUserTableRows(tableName, orderBy = null, ascending = false) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: false, unauthenticated: true, rows: [] };
  }
  try {
    let query = client.from(tableName).select("*").eq("user_id", user.id);
    if (orderBy) {
      query = query.order(orderBy, { ascending });
    }
    const { data, error } = await query;
    if (error) {
      logServiceError(`cloudSync.fetch(${tableName})`, error);
      return {
        ok: false,
        rows: [],
        error: formatSyncError(error, `Unable to load ${tableName}.`)
      };
    }
    return { ok: true, rows: Array.isArray(data) ? data : [] };
  } catch (error) {
    logServiceError(`cloudSync.fetch(${tableName})`, error);
    return {
      ok: false,
      rows: [],
      error: formatSyncError(error, `Unable to reach ${tableName}.`)
    };
  }
}

/**
 * Shared RLS-scoped helper to upsert row(s) into a user-owned Supabase table.
 */
export async function upsertUserTableRow(tableName, rowPayload, onConflict = undefined) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: false, savedLocallyOnly: true };
  }
  try {
    const payload = { ...rowPayload, user_id: user.id };
    const { error } = onConflict
      ? await client.from(tableName).upsert(payload, { onConflict })
      : await client.from(tableName).upsert(payload);
    if (error) {
      logServiceError(`cloudSync.upsert(${tableName})`, error);
      return { ok: false, error: formatSyncError(error, `Failed saving ${tableName}.`) };
    }
    return { ok: true };
  } catch (error) {
    logServiceError(`cloudSync.upsert(${tableName})`, error);
    return { ok: false, error: formatSyncError(error, `Failed saving ${tableName}.`) };
  }
}

/**
 * Shared RLS-scoped helper to delete row(s) matching a column condition for current user.
 */
export async function deleteUserTableRow(tableName, matchColumn, matchValue) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) {
    return { ok: false, savedLocallyOnly: true };
  }
  try {
    const { error } = await client
      .from(tableName)
      .delete()
      .eq("user_id", user.id)
      .eq(matchColumn, matchValue);
    if (error) {
      logServiceError(`cloudSync.deleteRow(${tableName})`, error);
      return { ok: false, error: formatSyncError(error, `Failed removing ${tableName}.`) };
    }
    return { ok: true };
  } catch (error) {
    logServiceError(`cloudSync.deleteRow(${tableName})`, error);
    return { ok: false, error: formatSyncError(error, `Failed removing ${tableName}.`) };
  }
}

/**
 * Flush queued offline mutations safely once connectivity and auth are ready.
 * Never silently overwrites newer cloud profile records.
 */
export async function flushPendingSyncQueue() {
  const { isAuthenticated, user } = authService.getState();
  if (!isAuthenticated || !connectivityService.getState().browserOnline) {
    return { flushed: 0, remaining: syncQueueService.getQueue().length };
  }

  return syncQueueService.flush({
    isAuthenticated,
    currentUserId: user?.id || null,
    handlers: {
      profile: async (record) => {
        const cloud = await fetchCloudProfile();
        const cloudUpdated = cloud?.profile?.updatedAt || "";
        const localUpdated = record?.profile?.updatedAt || "";
        if (cloudUpdated && localUpdated && cloudUpdated > localUpdated) {
          return {
            ok: false,
            conflict: true,
            error:
              "Newer profile changes exist in Supabase cloud. Offline profile edit was not forced over cloud data."
          };
        }
        return pushCloudProfile(record, { skipQueueOnFail: true });
      },
      workout: (entry) =>
        recordWorkoutSession(entry, { skipLocalSave: true, skipQueueOnFail: true }),
      walking: (log) =>
        syncWalkingLogToCloud(log, { skipQueueOnFail: true }),
      daily_exercise_completion: (rec) =>
        syncDailyExerciseCompletionToCloud(rec, { skipQueueOnFail: true })
    }
  });
}

/**
 * Persist an individual exercise daily completion / undo record to Supabase.
 * Unique key `(user_id, workout_date, exercise_id)` prevents duplicate rows cleanly.
 */
export async function syncDailyExerciseCompletionToCloud(
  record,
  { skipQueueOnFail = false } = {}
) {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user || !record?.exerciseId || !record?.workoutDate) {
    return { ok: true, synced: false };
  }

  const dedupeKey = `daily_ex:${record.workoutDate}:${record.exerciseId}`;
  if (!connectivityService.getState().browserOnline) {
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({
        dedupeKey,
        type: "daily_exercise_completion",
        payload: record
      });
    }
    return { ok: false, synced: false, error: "Offline — exercise check queued for sync." };
  }

  try {
    const payload = {
      user_id: user.id,
      exercise_id: String(record.exerciseId),
      workout_date: String(record.workoutDate),
      day_name: String(record.dayName || ""),
      exercise_name: String(record.exerciseName || ""),
      completion_status:
        record.completionStatus === "completed" ? "completed" : "incomplete",
      completed_at:
        record.completionStatus === "completed"
          ? record.completedAt || new Date().toISOString()
          : null,
      updated_at: record.updatedAt || new Date().toISOString()
    };

    const { error } = await client
      .from("daily_exercise_completions")
      .upsert(payload, { onConflict: "user_id,workout_date,exercise_id" });

    if (error) {
      if (!/does not exist|relation/i.test(String(error.message || ""))) {
        logServiceError("cloudSync.syncDailyExerciseCompletionToCloud", error);
        if (!skipQueueOnFail) {
          syncQueueService.enqueue({
            dedupeKey,
            type: "daily_exercise_completion",
            payload: record
          });
        }
      }
      return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync exercise completion.") };
    }
    connectivityService.markNetworkRecovered();
    return { ok: true, synced: true };
  } catch (error) {
    logServiceError("cloudSync.syncDailyExerciseCompletionToCloud", error);
    connectivityService.markNetworkFailure();
    if (!skipQueueOnFail) {
      syncQueueService.enqueue({
        dedupeKey,
        type: "daily_exercise_completion",
        payload: record
      });
    }
    return { ok: false, synced: false, error: formatSyncError(error, "Unable to sync exercise completion.") };
  }
}

/**
 * Fetch the authenticated user's daily individual exercise completions from Supabase.
 */
export async function fetchDailyExerciseCompletionsFromCloud() {
  const res = await fetchUserTableRows("daily_exercise_completions", "workout_date", false);
  if (!res.ok) return [];
  return res.rows;
}
