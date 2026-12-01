/**
 * AVERO — Profile & Preferences Service
 * By RaynTech
 *
 * Manages user profile, Stage 5 consistency plan, exercise availability,
 * walking preference, daily step goal, and reminder settings.
 */

import { PLAN_DURATIONS } from "../data/workout-plans.js";
import { addMonthsToIso, getTodayIsoDate } from "../utils/date.js";
import { logServiceError } from "../utils/helpers.js";
import { validateReminderTime, validateStepGoal } from "../utils/validation.js";
import {
  AGE_RANGE_OPTIONS,
  CHARACTER_MODEL_OPTIONS,
  GENDER_OPTIONS,
  getActiveCharacterId,
  mapGenderToCharacter,
  normalizeCharacterId,
  notifyCharacterChanged
} from "./character-selection.service.js";
import { pushCloudProfile } from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export {
  AGE_RANGE_OPTIONS,
  CHARACTER_MODEL_OPTIONS,
  GENDER_OPTIONS,
  mapGenderToCharacter
};

const PROFILE_KEY = "user_profile";
const PROFILE_SCHEMA_VERSION = 2;

export const EXPERIENCE_LEVELS = Object.freeze([
  {
    id: "Beginner",
    title: "Beginner",
    description: "Beginner — I am starting out."
  },
  {
    id: "Intermediate",
    title: "Intermediate",
    description: "Intermediate — I exercise sometimes."
  },
  {
    id: "Experienced",
    title: "Experienced",
    description: "Experienced — I already have an exercise routine."
  }
]);

export const ACTIVITY_FOCUS_OPTIONS = Object.freeze([
  "Weight Loss & Endurance",
  "Build strength",
  "Improve mobility",
  "Improve general fitness",
  "Develop consistent activity habits",
  "Improve endurance",
  "Maintain an active lifestyle"
]);

export const EQUIPMENT_OPTIONS = Object.freeze([
  {
    id: "No equipment",
    label: "No equipment",
    description: "Bodyweight movements, walking, and floor mobility."
  },
  {
    id: "Basic equipment",
    label: "Basic equipment",
    description: "Select only the specific items you actually own."
  },
  {
    id: "Full gym equipment",
    label: "Full gym equipment",
    description: "Access to barbells, cables, machines, and free weights."
  }
]);

export const BASIC_EQUIPMENT_ITEMS = Object.freeze([
  "Dumbbells",
  "Resistance Bands",
  "Mat",
  "Pull-up Bar"
]);

export const DURATION_OPTIONS = Object.freeze([
  15,
  20,
  30,
  45,
  60,
  90,
  120
]);

export const ONBOARDING_WALKING_TARGETS = Object.freeze([
  { value: 3000, title: "3,000 steps / day", description: "Gentle daily walking baseline." },
  { value: 6000, title: "6,000 steps / day", description: "Balanced everyday walking habit." },
  { value: 10000, title: "10,000 steps / day", description: "Active extended daily walking target." }
]);

/**
 * Format duration minutes cleanly into minutes or hours (e.g. 90 -> "1 hr 30 min", 120 -> "2 hours").
 * @param {number} minutes
 * @returns {string}
 */
export function formatDurationLabel(minutes) {
  const mins = Number(minutes) || 30;
  if (mins < 60) return `${mins} minutes`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  const hrWord = hrs === 1 ? "hour" : "hours";
  return rem === 0 ? `${hrs} ${hrWord}` : `${hrs} hr ${rem} min`;
}

export const SAFETY_OPTIONS = Object.freeze([
  "No known concerns",
  "Yes, I have a concern",
  "Prefer not to say"
]);

export const PLAN_STATUS_OPTIONS = Object.freeze([
  "not_started",
  "active",
  "paused"
]);

export const MOBILITY_COMFORT_OPTIONS = Object.freeze([
  "Comfortable with full movement",
  "Prefer gentle / low-impact pacing",
  "Prefer wall or chair-supported options",
  "Still exploring comfortable range"
]);

export const ACTIVITY_PREFERENCE_OPTIONS = Object.freeze([
  "Balanced strength & mobility",
  "Steady daily consistency",
  "Extra stretching & flexibility",
  "Short guided sessions with rests"
]);

const VALID_APPEARANCE_MODES = ["dark", "light", "system"];
const VALID_COLOR_THEMES = [
  "avero_lime",
  "midnight_emerald",
  "midnight",
  "pure_light",
  "forest",
  "ocean_blue",
  "royal_purple",
  "sunset",
  "crimson",
  "cyber_blue",
  "custom"
];
const VALID_FONT_FAMILIES = [
  "system",
  "inter",
  "roboto",
  "poppins",
  "nunito",
  "lato",
  "humanist",
  "georgia",
  "mono"
];
const VALID_TEXT_SIZES = ["small", "default", "large"];
const VALID_BG_PRESETS = ["none", "aurora", "ridge", "grid"];
const VALID_REVIEW_STATUSES = ["pending", "kept", "reviewed", "dismissed"];
const VALID_CHECKBOX_STYLES = ["neon_rounded", "minimal"];
const VALID_CUSTOM_THEME_KEYS = [
  "primary",
  "secondary",
  "accent",
  "accentHover",
  "bgPrimary",
  "bgSecondary",
  "bgCard",
  "navBg",
  "textPrimary",
  "textSecondary",
  "textMuted",
  "headingColor",
  "buttonBg",
  "secondaryButtonBg",
  "buttonText",
  "border",
  "inputBg",
  "inputBorder",
  "selectedBg",
  "statusOk",
  "statusWarn"
];
const VALID_BTN_SHAPES = ["rounded", "soft", "pill", "square"];
const VALID_BTN_SIZES = ["compact", "default", "large"];
const VALID_BTN_APPEARANCES = ["solid", "outline", "soft"];
const VALID_AVATAR_SHAPES = ["circle", "rounded_square"];
const VALID_AVATAR_BORDERS = ["thin", "medium", "thick"];
const VALID_AVATAR_CARDS = ["default", "accent_tint", "elevated"];
const VALID_HEADING_SIZES = ["compact", "default", "large", "display"];
const VALID_LINE_SPACINGS = ["tight", "default", "relaxed"];
const VALID_LETTER_SPACINGS = ["tight", "default", "wide"];
const VALID_WEIGHTS = ["400", "500", "600", "700", "800", "900"];
const VALID_SOUND_PRESETS = [
  "soft_chime",
  "success_bell",
  "double_pop",
  "celebration",
  "digital_success",
  "gentle_sparkle",
  "silent",
  "chime",
  "crystal",
  "pulse"
];
const VALID_POPUP_STYLES = [
  "emerald_celebration",
  "minimal_success",
  "fitness_illustration",
  "nature_motivation",
  "custom_image"
];
const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

function sanitizeCustomThemeColors(rawMap) {
  if (!rawMap || typeof rawMap !== "object") return {};
  const cleaned = {};
  for (const key of VALID_CUSTOM_THEME_KEYS) {
    const val = rawMap[key];
    if (typeof val === "string" && HEX_REGEX.test(val.trim())) {
      cleaned[key] = val.trim().toLowerCase();
    }
  }
  return cleaned;
}

function sanitizeButtonStyle(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  return {
    shape: VALID_BTN_SHAPES.includes(obj.shape) ? obj.shape : "rounded",
    size: VALID_BTN_SIZES.includes(obj.size) ? obj.size : "default",
    appearance: VALID_BTN_APPEARANCES.includes(obj.appearance) ? obj.appearance : "solid"
  };
}

function sanitizeAvatarStyle(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const bCol = typeof obj.borderColor === "string" && HEX_REGEX.test(obj.borderColor.trim())
    ? obj.borderColor.trim().toLowerCase()
    : "";
  const bgCol = typeof obj.bgColor === "string" && HEX_REGEX.test(obj.bgColor.trim())
    ? obj.bgColor.trim().toLowerCase()
    : "";
  return {
    shape: VALID_AVATAR_SHAPES.includes(obj.shape) ? obj.shape : "circle",
    borderWidth: VALID_AVATAR_BORDERS.includes(obj.borderWidth) ? obj.borderWidth : "medium",
    borderColor: bCol,
    bgColor: bgCol,
    glow: obj.glow !== undefined ? Boolean(obj.glow) : true,
    cardStyle: VALID_AVATAR_CARDS.includes(obj.cardStyle) ? obj.cardStyle : "default"
  };
}

function sanitizeTypographyPrefs(raw) {
  const obj = raw && typeof raw === "object" ? raw : {};
  return {
    headingSize: VALID_HEADING_SIZES.includes(obj.headingSize) ? obj.headingSize : "default",
    headingWeight: VALID_WEIGHTS.includes(String(obj.headingWeight)) ? String(obj.headingWeight) : "900",
    bodyWeight: VALID_WEIGHTS.includes(String(obj.bodyWeight)) ? String(obj.bodyWeight) : "400",
    buttonWeight: VALID_WEIGHTS.includes(String(obj.buttonWeight)) ? String(obj.buttonWeight) : "600",
    lineSpacing: VALID_LINE_SPACINGS.includes(obj.lineSpacing) ? obj.lineSpacing : "default",
    letterSpacing: VALID_LETTER_SPACINGS.includes(obj.letterSpacing) ? obj.letterSpacing : "default"
  };
}

function sanitizePopupEnabledEvents(rawEvents) {
  const defaults = { exercise: true, workout: true, walking: true, daily_goal: true };
  if (!rawEvents || typeof rawEvents !== "object") return defaults;
  return {
    exercise: rawEvents.exercise !== undefined ? Boolean(rawEvents.exercise) : true,
    workout: rawEvents.workout !== undefined ? Boolean(rawEvents.workout) : true,
    walking: rawEvents.walking !== undefined ? Boolean(rawEvents.walking) : true,
    daily_goal: rawEvents.daily_goal !== undefined ? Boolean(rawEvents.daily_goal) : true
  };
}

export const DEFAULT_PROFILE_DATA = Object.freeze({
  schemaVersion: PROFILE_SCHEMA_VERSION,
  profile: {
    name: "",
    ageRange: "Prefer not to say",
    gender: "Prefer not to say",
    experience: "Beginner",
    previousExperience: "Beginner",
    activityFocus: [],
    equipment: "No equipment",
    ownedBasicEquipment: [],
    safetyStatus: "No known concerns",
    safetyAcknowledged: false,
    mobilityComfort: "Comfortable with full movement",
    activityPreference: "Balanced strength & mobility",
    onboardingCompleted: false,
    createdAt: "",
    updatedAt: ""
  },
  preferences: {
    preferredCharacter: "neutral",
    characterFollowsGender: true,
    dailyStepTarget: 6000,
    preferredDuration: 30,
    planDuration: "6_months",
    planStartDate: "",
    planEndDate: "",
    planStatus: "not_started",
    includeWalking: true,
    workoutReminderEnabled: false,
    workoutReminderTime: "08:00",
    walkingReminderEnabled: false,
    walkingReminderTime: "18:00",
    appearanceMode: "dark",
    colorTheme: "avero_lime",
    customAccent: "",
    customThemeColors: {},
    buttonStyle: { shape: "rounded", size: "default", appearance: "solid" },
    avatarStyle: {
      shape: "circle",
      borderWidth: "medium",
      borderColor: "",
      bgColor: "",
      glow: true,
      cardStyle: "default"
    },
    fontFamily: "system",
    textSize: "default",
    typographyPrefs: {
      headingSize: "default",
      headingWeight: "900",
      bodyWeight: "400",
      buttonWeight: "600",
      lineSpacing: "default",
      letterSpacing: "default"
    },
    dashboardBgPreset: "none",
    soundPreset: "soft_chime",
    soundMuted: false,
    soundVolume: 70,
    popupStyle: "emerald_celebration",
    popupReadability: 75,
    popupAccentColor: "",
    popupEnabledEvents: {
      exercise: true,
      workout: true,
      walking: true,
      daily_goal: true
    },
    checkboxStyle: "neon_rounded",
    animationsEnabled: true,
    soundSameForAll: false,
    soundExercise: "soft_chime",
    soundWorkout: "celebration",
    soundWalking: "double_pop",
    soundDailyGoal: "success_bell",
    monthlyReviewStatus: "pending",
    halfwayReviewStatus: "pending",
    lastReviewDate: ""
  }
});

/**
 * Compute start/end dates for a selected plan duration.
 * @param {"6_months"|"1_year"} planDuration
 * @param {string} [startDate]
 */
export function calculatePlanDates(planDuration, startDate = getTodayIsoDate()) {
  const durationObj =
    PLAN_DURATIONS.find((p) => p.id === planDuration) || PLAN_DURATIONS[0];
  const validStart =
    typeof startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(startDate)
      ? startDate
      : getTodayIsoDate();
  return {
    planDuration: durationObj.id,
    planStartDate: validStart,
    planEndDate: addMonthsToIso(validStart, durationObj.months)
  };
}

/**
 * Normalize stored or partial data into the canonical Stage 5 schema.
 * Gracefully recovers from missing fields, legacy v1 objects, or corrupted storage.
 * @param {unknown} raw
 * @returns {typeof DEFAULT_PROFILE_DATA}
 */
export function normalizeProfileRecord(raw) {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_PROFILE_DATA);
  }

  const sourceProfile =
    raw.profile && typeof raw.profile === "object" ? raw.profile : raw;
  const sourcePrefs =
    raw.preferences && typeof raw.preferences === "object" ? raw.preferences : raw;

  const validExperienceIds = EXPERIENCE_LEVELS.map((e) => e.id);
  const validEquipmentIds = EQUIPMENT_OPTIONS.map((e) => e.id);
  const validPlanDurations = PLAN_DURATIONS.map((p) => p.id);

  const name =
    typeof sourceProfile.name === "string"
      ? sourceProfile.name.trim().slice(0, 40)
      : "";

  const experience = validExperienceIds.includes(sourceProfile.experience)
    ? sourceProfile.experience
    : DEFAULT_PROFILE_DATA.profile.experience;

  const previousExperience = validExperienceIds.includes(sourceProfile.previousExperience)
    ? sourceProfile.previousExperience
    : experience;

  const activityFocus = Array.isArray(sourceProfile.activityFocus)
    ? sourceProfile.activityFocus.filter((item) =>
      ACTIVITY_FOCUS_OPTIONS.includes(item)
    )
    : [];

  const equipment = validEquipmentIds.includes(sourceProfile.equipment)
    ? sourceProfile.equipment
    : DEFAULT_PROFILE_DATA.profile.equipment;

  const ownedBasicEquipment = Array.isArray(sourceProfile.ownedBasicEquipment)
    ? sourceProfile.ownedBasicEquipment.filter((item) =>
      BASIC_EQUIPMENT_ITEMS.includes(item)
    )
    : [];

  const safetyStatus = SAFETY_OPTIONS.includes(sourceProfile.safetyStatus)
    ? sourceProfile.safetyStatus
    : DEFAULT_PROFILE_DATA.profile.safetyStatus;

  const mobilityComfort = MOBILITY_COMFORT_OPTIONS.includes(sourceProfile.mobilityComfort)
    ? sourceProfile.mobilityComfort
    : DEFAULT_PROFILE_DATA.profile.mobilityComfort;

  const activityPreference = ACTIVITY_PREFERENCE_OPTIONS.includes(
    sourceProfile.activityPreference
  )
    ? sourceProfile.activityPreference
    : DEFAULT_PROFILE_DATA.profile.activityPreference;

  const ageRange = AGE_RANGE_OPTIONS.includes(sourceProfile.ageRange)
    ? sourceProfile.ageRange
    : DEFAULT_PROFILE_DATA.profile.ageRange;

  const gender = GENDER_OPTIONS.includes(sourceProfile.gender)
    ? sourceProfile.gender
    : DEFAULT_PROFILE_DATA.profile.gender;

  const safetyAcknowledged = Boolean(sourceProfile.safetyAcknowledged);
  const onboardingCompleted = Boolean(
    sourceProfile.onboardingCompleted && name.length > 0
  );

  const characterFollowsGender =
    sourcePrefs.characterFollowsGender !== undefined
      ? Boolean(sourcePrefs.characterFollowsGender)
      : true;

  const validChars = CHARACTER_MODEL_OPTIONS.map((c) => c.id);
  const preferredCharacter =
    characterFollowsGender
      ? mapGenderToCharacter(gender)
      : validChars.includes(sourcePrefs.preferredCharacter)
        ? sourcePrefs.preferredCharacter
        : mapGenderToCharacter(gender);

  const stepGoalCheck = validateStepGoal(sourcePrefs.dailyStepTarget);
  const dailyStepTarget = stepGoalCheck.valid
    ? stepGoalCheck.value
    : DEFAULT_PROFILE_DATA.preferences.dailyStepTarget;

  const rawDuration = Number(sourcePrefs.preferredDuration);
  const clampedLegacyDuration =
    Number.isFinite(rawDuration) && rawDuration > 120 && rawDuration <= 300
      ? 120
      : rawDuration;
  const preferredDuration = DURATION_OPTIONS.includes(clampedLegacyDuration)
    ? clampedLegacyDuration
    : DEFAULT_PROFILE_DATA.preferences.preferredDuration;

  const planDuration = validPlanDurations.includes(sourcePrefs.planDuration)
    ? sourcePrefs.planDuration
    : DEFAULT_PROFILE_DATA.preferences.planDuration;

  let planStartDate =
    typeof sourcePrefs.planStartDate === "string" ? sourcePrefs.planStartDate : "";
  let planEndDate =
    typeof sourcePrefs.planEndDate === "string" ? sourcePrefs.planEndDate : "";
  let planStatus = PLAN_STATUS_OPTIONS.includes(sourcePrefs.planStatus)
    ? sourcePrefs.planStatus
    : onboardingCompleted
      ? "active"
      : "not_started";

  if (planStatus === "active" && (!planStartDate || !planEndDate)) {
    const computed = calculatePlanDates(planDuration);
    planStartDate = computed.planStartDate;
    planEndDate = computed.planEndDate;
  }

  const includeWalking =
    sourcePrefs.includeWalking !== undefined
      ? Boolean(sourcePrefs.includeWalking)
      : DEFAULT_PROFILE_DATA.preferences.includeWalking;

  const workoutTimeCheck = validateReminderTime(sourcePrefs.workoutReminderTime);
  const walkingTimeCheck = validateReminderTime(sourcePrefs.walkingReminderTime);

  const appearanceMode = VALID_APPEARANCE_MODES.includes(sourcePrefs.appearanceMode)
    ? sourcePrefs.appearanceMode
    : DEFAULT_PROFILE_DATA.preferences.appearanceMode;
  const colorTheme = VALID_COLOR_THEMES.includes(sourcePrefs.colorTheme)
    ? sourcePrefs.colorTheme
    : DEFAULT_PROFILE_DATA.preferences.colorTheme;
  const customAccent =
    typeof sourcePrefs.customAccent === "string" &&
      HEX_REGEX.test(sourcePrefs.customAccent.trim())
      ? sourcePrefs.customAccent.trim().toLowerCase()
      : "";
  const fontFamily = VALID_FONT_FAMILIES.includes(sourcePrefs.fontFamily)
    ? sourcePrefs.fontFamily
    : DEFAULT_PROFILE_DATA.preferences.fontFamily;
  const textSize = VALID_TEXT_SIZES.includes(sourcePrefs.textSize)
    ? sourcePrefs.textSize
    : DEFAULT_PROFILE_DATA.preferences.textSize;
  const dashboardBgPreset = VALID_BG_PRESETS.includes(sourcePrefs.dashboardBgPreset)
    ? sourcePrefs.dashboardBgPreset
    : DEFAULT_PROFILE_DATA.preferences.dashboardBgPreset;
  const soundPreset = VALID_SOUND_PRESETS.includes(sourcePrefs.soundPreset)
    ? sourcePrefs.soundPreset
    : DEFAULT_PROFILE_DATA.preferences.soundPreset;
  const soundMuted = Boolean(sourcePrefs.soundMuted);
  const rawVol = Number(sourcePrefs.soundVolume);
  const soundVolume =
    Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 100
      ? Math.round(rawVol)
      : DEFAULT_PROFILE_DATA.preferences.soundVolume;

  const popupStyle = VALID_POPUP_STYLES.includes(sourcePrefs.popupStyle)
    ? sourcePrefs.popupStyle
    : DEFAULT_PROFILE_DATA.preferences.popupStyle;
  const rawReadability = Number(sourcePrefs.popupReadability);
  const popupReadability =
    Number.isFinite(rawReadability) && rawReadability >= 40 && rawReadability <= 90
      ? Math.round(rawReadability)
      : DEFAULT_PROFILE_DATA.preferences.popupReadability;
  const soundSameForAll = Boolean(sourcePrefs.soundSameForAll);
  const pickSound = (val, fallback) =>
    VALID_SOUND_PRESETS.includes(val) ? val : fallback;
  const soundExercise = pickSound(
    sourcePrefs.soundExercise,
    DEFAULT_PROFILE_DATA.preferences.soundExercise
  );
  const soundWorkout = pickSound(
    sourcePrefs.soundWorkout,
    DEFAULT_PROFILE_DATA.preferences.soundWorkout
  );
  const soundWalking = pickSound(
    sourcePrefs.soundWalking,
    DEFAULT_PROFILE_DATA.preferences.soundWalking
  );
  const soundDailyGoal = pickSound(
    sourcePrefs.soundDailyGoal,
    DEFAULT_PROFILE_DATA.preferences.soundDailyGoal
  );
  const customThemeColors = sanitizeCustomThemeColors(sourcePrefs.customThemeColors);
  const buttonStyle = sanitizeButtonStyle(sourcePrefs.buttonStyle);
  const avatarStyle = sanitizeAvatarStyle(sourcePrefs.avatarStyle);
  const typographyPrefs = sanitizeTypographyPrefs(sourcePrefs.typographyPrefs);
  const popupAccentColor =
    typeof sourcePrefs.popupAccentColor === "string" &&
      HEX_REGEX.test(sourcePrefs.popupAccentColor.trim())
      ? sourcePrefs.popupAccentColor.trim().toLowerCase()
      : "";
  const popupEnabledEvents = sanitizePopupEnabledEvents(sourcePrefs.popupEnabledEvents);
  const checkboxStyle = VALID_CHECKBOX_STYLES.includes(sourcePrefs.checkboxStyle)
    ? sourcePrefs.checkboxStyle
    : DEFAULT_PROFILE_DATA.preferences.checkboxStyle;
  const animationsEnabled =
    sourcePrefs.animationsEnabled !== undefined
      ? Boolean(sourcePrefs.animationsEnabled)
      : true;
  const monthlyReviewStatus = VALID_REVIEW_STATUSES.includes(sourcePrefs.monthlyReviewStatus)
    ? sourcePrefs.monthlyReviewStatus
    : DEFAULT_PROFILE_DATA.preferences.monthlyReviewStatus;
  const halfwayReviewStatus = VALID_REVIEW_STATUSES.includes(sourcePrefs.halfwayReviewStatus)
    ? sourcePrefs.halfwayReviewStatus
    : DEFAULT_PROFILE_DATA.preferences.halfwayReviewStatus;
  const lastReviewDate =
    typeof sourcePrefs.lastReviewDate === "string" &&
      /^\d{4}-\d{2}-\d{2}/.test(sourcePrefs.lastReviewDate.trim())
      ? sourcePrefs.lastReviewDate.trim()
      : "";

  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    profile: {
      name,
      ageRange,
      gender,
      experience,
      previousExperience,
      activityFocus,
      equipment,
      ownedBasicEquipment,
      safetyStatus,
      safetyAcknowledged,
      mobilityComfort,
      activityPreference,
      onboardingCompleted,
      createdAt:
        typeof sourceProfile.createdAt === "string" ? sourceProfile.createdAt : "",
      updatedAt:
        typeof sourceProfile.updatedAt === "string" ? sourceProfile.updatedAt : ""
    },
    preferences: {
      preferredCharacter,
      characterFollowsGender,
      dailyStepTarget,
      preferredDuration,
      planDuration,
      planStartDate,
      planEndDate,
      planStatus,
      includeWalking,
      workoutReminderEnabled: Boolean(sourcePrefs.workoutReminderEnabled),
      workoutReminderTime: workoutTimeCheck.valid
        ? workoutTimeCheck.value
        : DEFAULT_PROFILE_DATA.preferences.workoutReminderTime,
      walkingReminderEnabled: Boolean(sourcePrefs.walkingReminderEnabled),
      walkingReminderTime: walkingTimeCheck.valid
        ? walkingTimeCheck.value
        : DEFAULT_PROFILE_DATA.preferences.walkingReminderTime,
      appearanceMode,
      colorTheme,
      customAccent,
      customThemeColors,
      buttonStyle,
      avatarStyle,
      fontFamily,
      textSize,
      typographyPrefs,
      dashboardBgPreset,
      soundPreset,
      soundMuted,
      soundVolume,
      popupStyle,
      popupReadability,
      popupAccentColor,
      popupEnabledEvents,
      checkboxStyle,
      animationsEnabled,
      soundSameForAll,
      soundExercise,
      soundWorkout,
      soundWalking,
      soundDailyGoal,
      monthlyReviewStatus,
      halfwayReviewStatus,
      lastReviewDate
    }
  };
}

export function getProfileRecord() {
  const raw = storageService.get(PROFILE_KEY, null);
  return normalizeProfileRecord(raw);
}

export function applyCloudProfileRecord(cloudRecord) {
  const uiPrefs =
    cloudRecord?.preferences?.uiPreferences &&
    typeof cloudRecord.preferences.uiPreferences === "object"
      ? cloudRecord.preferences.uiPreferences
      : {};

  const enrichedCloud = {
    ...(cloudRecord || {}),
    preferences: {
      ...(cloudRecord?.preferences || {}),
      ...(uiPrefs.customThemeColors && typeof uiPrefs.customThemeColors === "object"
        ? { customThemeColors: uiPrefs.customThemeColors }
        : {}),
      ...(uiPrefs.buttonStyle && typeof uiPrefs.buttonStyle === "object"
        ? { buttonStyle: uiPrefs.buttonStyle }
        : {}),
      ...(uiPrefs.avatarStyle && typeof uiPrefs.avatarStyle === "object"
        ? { avatarStyle: uiPrefs.avatarStyle }
        : {}),
      ...(uiPrefs.typographyPrefs && typeof uiPrefs.typographyPrefs === "object"
        ? { typographyPrefs: uiPrefs.typographyPrefs }
        : {}),
      ...(uiPrefs.popupEnabledEvents && typeof uiPrefs.popupEnabledEvents === "object"
        ? { popupEnabledEvents: uiPrefs.popupEnabledEvents }
        : {})
    }
  };

  const normalized = normalizeProfileRecord(enrichedCloud);
  storageService.set(PROFILE_KEY, normalized);

  if (
    cloudRecord?.profile?.trainingEnvironment === "gym" ||
    cloudRecord?.profile?.trainingEnvironment === "home"
  ) {
    storageService.set("training_environment", cloudRecord.profile.trainingEnvironment);
  }
  if (
    cloudRecord?.preferences?.notificationSettings &&
    typeof cloudRecord.preferences.notificationSettings === "object" &&
    Object.keys(cloudRecord.preferences.notificationSettings).length > 0
  ) {
    storageService.set("notification_settings", cloudRecord.preferences.notificationSettings);
  }
  if (uiPrefs.backgroundSettings && typeof uiPrefs.backgroundSettings === "object") {
    storageService.set("background_settings", uiPrefs.backgroundSettings);
  }
  if (Array.isArray(uiPrefs.savedCustomThemes) && uiPrefs.savedCustomThemes.length > 0) {
    storageService.set("saved_custom_themes", uiPrefs.savedCustomThemes);
  }
  const restTimer =
    cloudRecord?.preferences?.restTimerSettings || uiPrefs.restTimerSettings || null;
  if (restTimer && typeof restTimer === "object") {
    storageService.set("rest_timer_settings", restTimer);
  }
  const devicePrefs =
    cloudRecord?.preferences?.deviceIntegrationPrefs || uiPrefs.deviceIntegrationPrefs || null;
  if (devicePrefs && typeof devicePrefs === "object") {
    storageService.set("device_integration_prefs", devicePrefs);
  }
  if (typeof uiPrefs.achievementNotificationsEnabled === "boolean") {
    storageService.set(
      "achievement_notifications_enabled",
      uiPrefs.achievementNotificationsEnabled
    );
  }
  if (
    uiPrefs.stretchingLogs &&
    typeof uiPrefs.stretchingLogs === "object" &&
    !Array.isArray(uiPrefs.stretchingLogs)
  ) {
    storageService.set("stretching_logs", uiPrefs.stretchingLogs);
  }

  notifyCharacterChanged(getActiveCharacterId(normalized));
  return normalized;
}

export function getUserProfile() {
  const record = getProfileRecord();
  return {
    ...record.profile,
    ...record.preferences,
    equipmentPreference: record.profile.equipment,
    experienceLevel: record.profile.experience
  };
}

export function isOnboardingCompleted() {
  const record = getProfileRecord();
  return Boolean(record.profile.onboardingCompleted && record.profile.name);
}

/**
 * Save updates to profile and/or preferences locally and sync to Supabase if signed in.
 * @param {Object} updates
 * @returns {boolean}
 */
export function saveUserProfile(updates) {
  const current = getProfileRecord();
  const prevCharacter = getActiveCharacterId(current);
  const nowIso = new Date().toISOString();

  const nextProfile = {
    ...current.profile,
    ...(updates.name !== undefined ? { name: updates.name } : {}),
    ...(updates.ageRange !== undefined ? { ageRange: updates.ageRange } : {}),
    ...(updates.gender !== undefined ? { gender: updates.gender } : {}),
    ...(updates.experience !== undefined ? { experience: updates.experience } : {}),
    ...(updates.previousExperience !== undefined
      ? { previousExperience: updates.previousExperience }
      : {}),
    ...(updates.activityFocus !== undefined ? { activityFocus: updates.activityFocus } : {}),
    ...(updates.equipment !== undefined ? { equipment: updates.equipment } : {}),
    ...(updates.ownedBasicEquipment !== undefined
      ? { ownedBasicEquipment: updates.ownedBasicEquipment }
      : {}),
    ...(updates.safetyStatus !== undefined ? { safetyStatus: updates.safetyStatus } : {}),
    ...(updates.safetyAcknowledged !== undefined
      ? { safetyAcknowledged: updates.safetyAcknowledged }
      : {}),
    ...(updates.mobilityComfort !== undefined
      ? { mobilityComfort: updates.mobilityComfort }
      : {}),
    ...(updates.activityPreference !== undefined
      ? { activityPreference: updates.activityPreference }
      : {}),
    ...(updates.onboardingCompleted !== undefined
      ? { onboardingCompleted: updates.onboardingCompleted }
      : {}),
    createdAt: current.profile.createdAt || nowIso,
    updatedAt: nowIso
  };

  let nextPlanDates = {};
  if (updates.planDuration !== undefined || updates.planStatus === "active") {
    const targetDuration = updates.planDuration ?? current.preferences.planDuration;
    const baseStart =
      updates.planStartDate ||
      current.preferences.planStartDate ||
      getTodayIsoDate();
    nextPlanDates = calculatePlanDates(targetDuration, baseStart);
  }

  const nextGender = GENDER_OPTIONS.includes(nextProfile.gender)
    ? nextProfile.gender
    : DEFAULT_PROFILE_DATA.profile.gender;

  let nextFollowsGender =
    updates.characterFollowsGender !== undefined
      ? Boolean(updates.characterFollowsGender)
      : current.preferences.characterFollowsGender !== false;

  let nextCharacter = current.preferences.preferredCharacter;
  if (updates.preferredCharacter !== undefined) {
    nextCharacter = normalizeCharacterId(updates.preferredCharacter);
    if (updates.characterFollowsGender === undefined) {
      nextFollowsGender = nextCharacter === mapGenderToCharacter(nextGender);
    }
  } else if (updates.gender !== undefined && nextFollowsGender) {
    nextCharacter = mapGenderToCharacter(nextGender);
  } else if (nextFollowsGender) {
    nextCharacter = mapGenderToCharacter(nextGender);
  }

  const nextPrefs = {
    ...current.preferences,
    preferredCharacter: nextCharacter,
    characterFollowsGender: nextFollowsGender,
    ...(updates.dailyStepTarget !== undefined
      ? { dailyStepTarget: updates.dailyStepTarget }
      : {}),
    ...(updates.preferredDuration !== undefined
      ? { preferredDuration: updates.preferredDuration }
      : {}),
    ...(updates.planDuration !== undefined
      ? { planDuration: updates.planDuration }
      : {}),
    ...(updates.planStatus !== undefined
      ? { planStatus: updates.planStatus }
      : {}),
    ...nextPlanDates,
    ...(updates.planStartDate !== undefined
      ? { planStartDate: updates.planStartDate }
      : {}),
    ...(updates.planEndDate !== undefined
      ? { planEndDate: updates.planEndDate }
      : {}),
    ...(updates.includeWalking !== undefined
      ? { includeWalking: updates.includeWalking }
      : {}),
    ...(updates.workoutReminderEnabled !== undefined
      ? { workoutReminderEnabled: updates.workoutReminderEnabled }
      : {}),
    ...(updates.workoutReminderTime !== undefined
      ? { workoutReminderTime: updates.workoutReminderTime }
      : {}),
    ...(updates.walkingReminderEnabled !== undefined
      ? { walkingReminderEnabled: updates.walkingReminderEnabled }
      : {}),
    ...(updates.walkingReminderTime !== undefined
      ? { walkingReminderTime: updates.walkingReminderTime }
      : {}),
    ...(updates.appearanceMode !== undefined
      ? { appearanceMode: updates.appearanceMode }
      : {}),
    ...(updates.colorTheme !== undefined
      ? { colorTheme: updates.colorTheme }
      : {}),
    ...(updates.customAccent !== undefined
      ? { customAccent: updates.customAccent }
      : {}),
    ...(updates.customThemeColors !== undefined
      ? { customThemeColors: updates.customThemeColors }
      : {}),
    ...(updates.buttonStyle !== undefined
      ? { buttonStyle: updates.buttonStyle }
      : {}),
    ...(updates.avatarStyle !== undefined
      ? { avatarStyle: updates.avatarStyle }
      : {}),
    ...(updates.typographyPrefs !== undefined
      ? { typographyPrefs: updates.typographyPrefs }
      : {}),
    ...(updates.fontFamily !== undefined
      ? { fontFamily: updates.fontFamily }
      : {}),
    ...(updates.textSize !== undefined
      ? { textSize: updates.textSize }
      : {}),
    ...(updates.dashboardBgPreset !== undefined
      ? { dashboardBgPreset: updates.dashboardBgPreset }
      : {}),
    ...(updates.soundPreset !== undefined
      ? { soundPreset: updates.soundPreset }
      : {}),
    ...(updates.soundMuted !== undefined
      ? { soundMuted: updates.soundMuted }
      : {}),
    ...(updates.soundVolume !== undefined
      ? { soundVolume: updates.soundVolume }
      : {}),
    ...(updates.popupStyle !== undefined
      ? { popupStyle: updates.popupStyle }
      : {}),
    ...(updates.popupReadability !== undefined
      ? { popupReadability: updates.popupReadability }
      : {}),
    ...(updates.popupAccentColor !== undefined
      ? { popupAccentColor: updates.popupAccentColor }
      : {}),
    ...(updates.popupEnabledEvents !== undefined
      ? { popupEnabledEvents: updates.popupEnabledEvents }
      : {}),
    ...(updates.checkboxStyle !== undefined
      ? { checkboxStyle: updates.checkboxStyle }
      : {}),
    ...(updates.animationsEnabled !== undefined
      ? { animationsEnabled: updates.animationsEnabled }
      : {}),
    ...(updates.soundSameForAll !== undefined
      ? { soundSameForAll: updates.soundSameForAll }
      : {}),
    ...(updates.soundExercise !== undefined
      ? { soundExercise: updates.soundExercise }
      : {}),
    ...(updates.soundWorkout !== undefined
      ? { soundWorkout: updates.soundWorkout }
      : {}),
    ...(updates.soundWalking !== undefined
      ? { soundWalking: updates.soundWalking }
      : {}),
    ...(updates.soundDailyGoal !== undefined
      ? { soundDailyGoal: updates.soundDailyGoal }
      : {}),
    ...(updates.monthlyReviewStatus !== undefined
      ? { monthlyReviewStatus: updates.monthlyReviewStatus }
      : {}),
    ...(updates.halfwayReviewStatus !== undefined
      ? { halfwayReviewStatus: updates.halfwayReviewStatus }
      : {}),
    ...(updates.lastReviewDate !== undefined
      ? { lastReviewDate: updates.lastReviewDate }
      : {})
  };

  const normalized = normalizeProfileRecord({
    schemaVersion: PROFILE_SCHEMA_VERSION,
    profile: nextProfile,
    preferences: nextPrefs
  });

  const saved = storageService.set(PROFILE_KEY, normalized);
  if (saved && !updates._fromNotifService) {
    if (
      updates.workoutReminderEnabled !== undefined ||
      updates.workoutReminderTime !== undefined ||
      updates.walkingReminderEnabled !== undefined ||
      updates.walkingReminderTime !== undefined
    ) {
      const notifRaw = storageService.get("notification_settings", null);
      const nextNotif = notifRaw && typeof notifRaw === "object" ? { ...notifRaw } : {};
      nextNotif.channels = nextNotif.channels && typeof nextNotif.channels === "object"
        ? { ...nextNotif.channels }
        : {};
      if (
        updates.workoutReminderEnabled !== undefined ||
        updates.workoutReminderTime !== undefined
      ) {
        nextNotif.channels.workout = {
          ...(nextNotif.channels.workout || { id: "workout", schedule: "daily", sound: "soft_chime", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] }),
          enabled: Boolean(normalized.preferences.workoutReminderEnabled),
          time: normalized.preferences.workoutReminderTime
        };
      }
      if (
        updates.walkingReminderEnabled !== undefined ||
        updates.walkingReminderTime !== undefined
      ) {
        nextNotif.channels.walking = {
          ...(nextNotif.channels.walking || { id: "walking", schedule: "daily", sound: "double_pop", days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] }),
          enabled: Boolean(normalized.preferences.walkingReminderEnabled),
          time: normalized.preferences.walkingReminderTime
        };
      }
      storageService.set("notification_settings", nextNotif);
    }
  }
  if (saved) {
    const resolvedChar = getActiveCharacterId(normalized);
    if (resolvedChar !== prevCharacter || updates.preferredCharacter !== undefined || updates.gender !== undefined) {
      notifyCharacterChanged(resolvedChar);
    }
    pushCloudProfile(normalized).catch((error) => {
      logServiceError("profile.pushCloudProfile", error);
    });
  }
  return saved;
}

export function resetUserProfile() {
  return storageService.remove(PROFILE_KEY);
}

