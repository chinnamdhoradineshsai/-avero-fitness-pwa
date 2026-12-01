/**
 * AVERO — Versioned Backup & Restore Service
 * By RaynTech
 *
 * Exports and validates versioned JSON backups, inspects local vs Supabase
 * cloud data conflicts, and restores data only after explicit confirmation.
 */

import { APP_CONFIG } from "../config/app.config.js";
import {
  getLocalWorkoutHistory,
  inspectCloudDataPresence,
  pushRestoredBackupToCloud
} from "./cloud-sync.service.js";
import {
  applyCloudProfileRecord,
  getProfileRecord,
  normalizeProfileRecord
} from "./profile.service.js";
import { storageService } from "./storage.service.js";
import { getJournalEntries, WORKOUT_JOURNAL_KEY } from "./journal.service.js";
import {
  FOOD_JOURNAL_KEY,
  getAllHydrationLogs,
  getFoodJournalEntries,
  getNutritionPreferences,
  HYDRATION_LOGS_KEY,
  normalizeNutritionPrefs,
  NUTRITION_PREFS_KEY
} from "./nutrition.service.js";
import { getAllWalkingLogs } from "./walking.service.js";
import { logServiceError } from "../utils/helpers.js";

const BACKUP_VERSION = 1;
const VIDEO_PREFS_KEY = "saved_exercise_preferences";
const ACHIEVEMENTS_KEY = "user_achievements";
const HISTORY_KEY = "workout_history";
const WALKING_LOGS_KEY = "walking_logs";

export class BackupService {
  constructor(storage = storageService) {
    this.storage = storage;
  }

  getSummary() {
    const available = this.storage.isAvailable();
    const keyCount = available ? this.storage.keys().length : 0;
    return { available, keyCount };
  }

  /**
   * Build a clean versioned Stage 6 JSON backup payload.
   */
  createExportPayload() {
    const record = getProfileRecord();
    const workoutHistory = getLocalWorkoutHistory();
    const walkingHistory = getAllWalkingLogs();
    const achievements = this.storage.get(ACHIEVEMENTS_KEY, []);
    const savedExercisePreferences = this.storage.get(VIDEO_PREFS_KEY, {});
    const workoutJournal = getJournalEntries();
    const nutritionPreferences = getNutritionPreferences();
    const foodJournal = getFoodJournalEntries();
    const hydrationLogs = getAllHydrationLogs();
    const userWorkoutPlan = this.storage.get("user_workout_plan", null);
    const previousPlanSnapshot = this.storage.get("previous_plan_snapshot", null);
    const planReviewHistory = this.storage.get("plan_review_history", []);
    const backgroundSettings = this.storage.get("background_settings", null);
    const savedCustomThemes = this.storage.get("saved_custom_themes", []);
    const savedExerciseAlternatives = this.storage.get("saved_exercise_alternatives", {});
    const notificationSettings = this.storage.get("notification_settings", null);
    const stretchingLogs = this.storage.get("stretching_logs", {});

    return {
      app: APP_CONFIG.name,
      backupVersion: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        profile: record.profile,
        preferences: record.preferences,
        workoutHistory,
        walkingHistory,
        achievements: Array.isArray(achievements) ? achievements : [],
        savedExercisePreferences:
          savedExercisePreferences && typeof savedExercisePreferences === "object"
            ? savedExercisePreferences
            : {},
        workoutJournal,
        nutritionPreferences,
        foodJournal,
        hydrationLogs,
        userWorkoutPlan,
        previousPlanSnapshot,
        planReviewHistory: Array.isArray(planReviewHistory) ? planReviewHistory : [],
        backgroundSettings,
        savedCustomThemes: Array.isArray(savedCustomThemes) ? savedCustomThemes : [],
        savedExerciseAlternatives:
          savedExerciseAlternatives && typeof savedExerciseAlternatives === "object"
            ? savedExerciseAlternatives
            : {},
        notificationSettings,
        stretchingLogs:
          stretchingLogs && typeof stretchingLogs === "object" && !Array.isArray(stretchingLogs)
            ? stretchingLogs
            : {}
      }
    };
  }

  /**
   * Validate an imported JSON string or parsed object against the AVERO backup schema.
   * Rejects malformed or incompatible files before touching any stored state.
   * @param {string|unknown} rawInput
   * @returns {{ valid: boolean, payload?: Object, summary?: Object, error?: string }}
   */
  validateBackup(rawInput) {
    let parsed = rawInput;
    if (typeof rawInput === "string") {
      try {
        parsed = JSON.parse(rawInput);
      } catch (error) {
        logServiceError("backup.validateJson", error);
        return {
          valid: false,
          error: "Invalid JSON file. Please select a valid AVERO backup file."
        };
      }
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, error: "Backup file must be a JSON object." };
    }

    if (parsed.app !== APP_CONFIG.name) {
      return {
        valid: false,
        error: "Incompatible backup file: missing AVERO application signature."
      };
    }

    if (parsed.backupVersion !== BACKUP_VERSION) {
      return {
        valid: false,
        error: `Unsupported backup version (${String(parsed.backupVersion)}). Expected version ${BACKUP_VERSION}.`
      };
    }

    if (!parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data)) {
      return { valid: false, error: "Backup file is missing the data object." };
    }

    const { data } = parsed;
    if (!data.profile || typeof data.profile !== "object") {
      return { valid: false, error: "Backup data is missing profile information." };
    }

    const normalizedProfile = normalizeProfileRecord({
      profile: data.profile,
      preferences: data.preferences || {}
    });

    const workoutHistory = Array.isArray(data.workoutHistory)
      ? data.workoutHistory.filter(
          (item) => item && typeof item === "object" && typeof item.focus === "string"
        )
      : [];

    const walkingHistory =
      data.walkingHistory &&
      typeof data.walkingHistory === "object" &&
      !Array.isArray(data.walkingHistory)
        ? data.walkingHistory
        : {};

    const achievements = Array.isArray(data.achievements)
      ? data.achievements.filter(
          (a) => a && typeof a === "object" && typeof a.id === "string"
        )
      : [];

    const savedExercisePreferences =
      data.savedExercisePreferences &&
      typeof data.savedExercisePreferences === "object" &&
      !Array.isArray(data.savedExercisePreferences)
        ? data.savedExercisePreferences
        : {};

    const workoutJournal = Array.isArray(data.workoutJournal)
      ? data.workoutJournal.filter(
          (j) => j && typeof j === "object" && typeof j.id === "string"
        )
      : [];

    const nutritionPreferences = data.nutritionPreferences
      ? normalizeNutritionPrefs(data.nutritionPreferences)
      : null;

    const foodJournal = Array.isArray(data.foodJournal)
      ? data.foodJournal.filter((f) => f && typeof f === "object" && typeof f.id === "string")
      : [];

    const hydrationLogs =
      data.hydrationLogs &&
      typeof data.hydrationLogs === "object" &&
      !Array.isArray(data.hydrationLogs)
        ? data.hydrationLogs
        : {};

    const cleanPayload = {
      app: APP_CONFIG.name,
      backupVersion: BACKUP_VERSION,
      exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : "",
      data: {
        profile: normalizedProfile.profile,
        preferences: normalizedProfile.preferences,
        workoutHistory,
        walkingHistory,
        achievements,
        savedExercisePreferences,
        workoutJournal,
        nutritionPreferences,
        foodJournal,
        hydrationLogs,
        userWorkoutPlan:
          data.userWorkoutPlan && typeof data.userWorkoutPlan === "object"
            ? data.userWorkoutPlan
            : null,
        previousPlanSnapshot:
          data.previousPlanSnapshot && typeof data.previousPlanSnapshot === "object"
            ? data.previousPlanSnapshot
            : null,
        planReviewHistory: Array.isArray(data.planReviewHistory)
          ? data.planReviewHistory
          : [],
        backgroundSettings:
          data.backgroundSettings && typeof data.backgroundSettings === "object"
            ? data.backgroundSettings
            : null,
        savedCustomThemes: Array.isArray(data.savedCustomThemes)
          ? data.savedCustomThemes
          : [],
        savedExerciseAlternatives:
          data.savedExerciseAlternatives &&
          typeof data.savedExerciseAlternatives === "object" &&
          !Array.isArray(data.savedExerciseAlternatives)
            ? data.savedExerciseAlternatives
            : {},
        notificationSettings:
          data.notificationSettings && typeof data.notificationSettings === "object"
            ? data.notificationSettings
            : null,
        stretchingLogs:
          data.stretchingLogs &&
          typeof data.stretchingLogs === "object" &&
          !Array.isArray(data.stretchingLogs)
            ? data.stretchingLogs
            : {}
      }
    };

    return {
      valid: true,
      payload: cleanPayload,
      summary: {
        exportedAt: cleanPayload.exportedAt || "Unknown date",
        profileName: normalizedProfile.profile.name || "Unnamed Athlete",
        workoutCount: workoutHistory.length,
        walkingDaysCount: Object.keys(walkingHistory).length,
        achievementsCount: achievements.length,
        journalCount: workoutJournal.length
      }
    };
  }

  /**
   * Check for existing local or cloud data conflicts before importing.
   * Never silently overwrites cloud data.
   */
  async inspectRestoreConflicts() {
    const localHistory = getLocalWorkoutHistory();
    const localWalking = getAllWalkingLogs();
    const localProfile = getProfileRecord();
    const hasLocalData =
      Boolean(localProfile.profile.onboardingCompleted) ||
      localHistory.length > 0 ||
      Object.keys(localWalking).length > 0;

    const cloudStatus = await inspectCloudDataPresence();

    return {
      hasLocalData,
      localWorkoutCount: localHistory.length,
      localWalkingCount: Object.keys(localWalking).length,
      ...cloudStatus
    };
  }

  /**
   * Apply a validated backup locally and optionally synchronize to Supabase.
   * @param {Object} cleanPayload
   * @param {{ syncToCloud?: boolean }} [options]
   */
  async applyBackup(cleanPayload, { syncToCloud = false } = {}) {
    const { data } = cleanPayload;

    const normalizedRecord = applyCloudProfileRecord({
      profile: data.profile,
      preferences: data.preferences
    });

    this.storage.set(HISTORY_KEY, data.workoutHistory);
    this.storage.set(WALKING_LOGS_KEY, data.walkingHistory);
    this.storage.set(ACHIEVEMENTS_KEY, data.achievements);
    this.storage.set(VIDEO_PREFS_KEY, data.savedExercisePreferences);
    this.storage.set(WORKOUT_JOURNAL_KEY, data.workoutJournal || []);
    if (data.nutritionPreferences) {
      this.storage.set(NUTRITION_PREFS_KEY, data.nutritionPreferences);
    }
    if (Array.isArray(data.foodJournal)) {
      this.storage.set(FOOD_JOURNAL_KEY, data.foodJournal);
    }
    if (data.hydrationLogs) {
      this.storage.set(HYDRATION_LOGS_KEY, data.hydrationLogs);
    }
    if (data.userWorkoutPlan) {
      this.storage.set("user_workout_plan", data.userWorkoutPlan);
    }
    if (data.previousPlanSnapshot) {
      this.storage.set("previous_plan_snapshot", data.previousPlanSnapshot);
    }
    if (Array.isArray(data.planReviewHistory)) {
      this.storage.set("plan_review_history", data.planReviewHistory);
    }
    if (data.backgroundSettings) {
      this.storage.set("background_settings", data.backgroundSettings);
    }
    if (Array.isArray(data.savedCustomThemes)) {
      this.storage.set("saved_custom_themes", data.savedCustomThemes);
    }
    if (data.savedExerciseAlternatives) {
      this.storage.set("saved_exercise_alternatives", data.savedExerciseAlternatives);
    }
    if (data.notificationSettings) {
      this.storage.set("notification_settings", data.notificationSettings);
    }
    if (data.stretchingLogs && typeof data.stretchingLogs === "object") {
      this.storage.set("stretching_logs", data.stretchingLogs);
    }

    if (syncToCloud) {
      return await pushRestoredBackupToCloud({
        profileRecord: normalizedRecord,
        workoutHistory: data.workoutHistory,
        walkingLogs: data.walkingHistory,
        achievements: data.achievements,
        workoutJournal: data.workoutJournal || [],
        nutritionPreferences: data.nutritionPreferences || null,
        foodJournal: data.foodJournal || [],
        hydrationLogs: data.hydrationLogs || {}
      });
    }

    return { ok: true };
  }

  resetAllData() {
    return this.storage.clearNamespace();
  }
}

export const backupService = new BackupService();
