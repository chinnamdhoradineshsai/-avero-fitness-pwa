/**
 * AVERO — Complete Daily Notification & Reminder Service
 * By RaynTech
 *
 * Manages 6 configurable reminder channels (Workout, Walking, Stretching,
 * Weekly Activity Review, Workout Plan Review, Daily Motivation), local
 * timezone evaluation, weekday schedules, sound integration via soundService,
 * duplicate prevention, explicit permission requests, Service Worker
 * showNotification() where available, and honest limitation reporting.
 */

import { getTodayIsoDate } from "../utils/date.js";
import { logServiceError } from "../utils/helpers.js";
import { getNutritionPreferences } from "./nutrition.service.js";
import { getUserProfile, saveUserProfile } from "./profile.service.js";
import { normalizeSoundId, SOUND_PRESETS, soundService } from "./sound.service.js";
import { storageService } from "./storage.service.js";

export const NOTIFICATION_SETTINGS_KEY = "notification_settings";
const TRIGGER_LOG_KEY = "notification_trigger_log";
const LEGACY_TRIGGER_KEY = "reminder_triggers";
const HYDRATION_LAST_NOTIFY_MS_KEY = "hydration_last_notify_ms";

export const WEEKDAY_OPTIONS = Object.freeze([
  { id: "Mon", label: "M", fullLabel: "Monday" },
  { id: "Tue", label: "T", fullLabel: "Tuesday" },
  { id: "Wed", label: "W", fullLabel: "Wednesday" },
  { id: "Thu", label: "T", fullLabel: "Thursday" },
  { id: "Fri", label: "F", fullLabel: "Friday" },
  { id: "Sat", label: "S", fullLabel: "Saturday" },
  { id: "Sun", label: "S", fullLabel: "Sunday" }
]);

export const SCHEDULE_MODES = Object.freeze([
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays (Mon–Fri)" },
  { id: "weekends", label: "Weekends (Sat–Sun)" },
  { id: "custom", label: "Custom days" }
]);

export const NOTIFICATION_CHANNELS = Object.freeze([
  {
    id: "workout",
    title: "Daily Workout Reminder",
    description: "Gentle cue to start your scheduled Home or Gym workout.",
    defaultTime: "08:00",
    defaultSchedule: "daily",
    defaultDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    defaultSound: "soft_chime",
    sampleTitle: "AVERO Workout Reminder",
    sampleBody: "Ready for steady movement today? Open Workouts whenever your schedule is clear."
  },
  {
    id: "walking",
    title: "Daily Walking Reminder",
    description: "Optional nudge for daily steps and light outdoor or indoor walking.",
    defaultTime: "18:00",
    defaultSchedule: "daily",
    defaultDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    defaultSound: "double_pop",
    sampleTitle: "AVERO Walking Reminder",
    sampleBody: "A short, comfortable walk counts toward your daily activity goal."
  },
  {
    id: "stretching",
    title: "Scheduled Stretching Reminder",
    description: "Posture reset, mobility flow, or gentle cool-down break.",
    defaultTime: "12:30",
    defaultSchedule: "daily",
    defaultDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    defaultSound: "gentle_sparkle",
    sampleTitle: "AVERO Mobility & Stretch",
    sampleBody: "Take 3–5 minutes for gentle shoulder rolls, neck relief, or light stretching."
  },
  {
    id: "weeklyReview",
    title: "Weekly Activity Review",
    description: "Summary reminder to look back calmly at your real weekly progress.",
    defaultTime: "19:00",
    defaultSchedule: "custom",
    defaultDays: ["Sun"],
    defaultSound: "success_bell",
    sampleTitle: "AVERO Weekly Check-In",
    sampleBody: "Take a moment to review this week's workouts and steps cleanly in Progress."
  },
  {
    id: "planReview",
    title: "Workout Plan Review",
    description: "Reminder to adjust your experience comfort, days, or exercises.",
    defaultTime: "10:00",
    defaultSchedule: "custom",
    defaultDays: ["Sun"],
    defaultSound: "success_bell",
    sampleTitle: "AVERO Plan Comfort Review",
    sampleBody: "How does your current routine feel? Review exercises or swap moves anytime in Edit Plan."
  },
  {
    id: "motivation",
    title: "Daily Motivation Reminder",
    description: "Warm, non-pressuring encouragement focused on steady consistency.",
    defaultTime: "09:00",
    defaultSchedule: "daily",
    defaultDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    defaultSound: "gentle_sparkle",
    sampleTitle: "Move Better. Grow Stronger.",
    sampleBody: "Consistency grows from comfortable sessions you enjoy — every step counts."
  }
]);

const MOTIVATION_MESSAGES = Object.freeze([
  "Steady, comfortable movement today builds lasting confidence.",
  "Rest when needed, move gently when ready — AVERO grows with your pace.",
  "Five calm minutes of mobility still supports your long-term habit.",
  "Good form beats rushing. Take unhurried breaths and move comfortably."
]);

const BASE_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney"
];

export function detectDeviceTimezone() {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return resolved || "UTC";
  } catch (err) {
    logServiceError("notification.detectDeviceTimezone", err);
    return "UTC";
  }
}

export function getTimezoneOptions() {
  const current = detectDeviceTimezone();
  return Array.from(new Set([current, ...BASE_TIMEZONES]));
}

export function normalizeNotificationSettings(raw = {}, profile = null) {
  const src = raw && typeof raw === "object" ? raw : {};
  const prof = profile || getUserProfile();
  const deviceTz = detectDeviceTimezone();
  const validDays = new Set(WEEKDAY_OPTIONS.map((d) => d.id));
  const validModes = new Set(SCHEDULE_MODES.map((m) => m.id));

  const channels = {};
  for (const def of NOTIFICATION_CHANNELS) {
    const existing = src.channels?.[def.id] || {};
    let enabled = existing.enabled !== undefined ? Boolean(existing.enabled) : false;
    let time = typeof existing.time === "string" && /^\d{2}:\d{2}$/.test(existing.time)
      ? existing.time
      : def.defaultTime;

    // Preserve legacy profile workout/walking reminder settings if notification_settings hasn't been customized yet
    if (existing.enabled === undefined) {
      if (def.id === "workout") {
        enabled = Boolean(prof.workoutReminderEnabled);
        time = prof.workoutReminderTime || def.defaultTime;
      } else if (def.id === "walking") {
        enabled = Boolean(prof.walkingReminderEnabled && prof.includeWalking);
        time = prof.walkingReminderTime || def.defaultTime;
      }
    }

    const schedule = validModes.has(existing.schedule) ? existing.schedule : def.defaultSchedule;
    const days = Array.isArray(existing.days)
      ? Array.from(new Set(existing.days.filter((d) => validDays.has(d))))
      : [...def.defaultDays];

    channels[def.id] = {
      id: def.id,
      enabled,
      time,
      schedule,
      days: days.length > 0 ? days : [...def.defaultDays],
      sound: normalizeSoundId(existing.sound || def.defaultSound)
    };
  }

  return {
    timezone: typeof src.timezone === "string" && src.timezone.trim() ? src.timezone.trim() : deviceTz,
    soundEnabled: src.soundEnabled !== undefined ? Boolean(src.soundEnabled) : true,
    channels
  };
}

export function getNotificationSettings() {
  const raw = storageService.get(NOTIFICATION_SETTINGS_KEY, null);
  return normalizeNotificationSettings(raw || {});
}

export function saveNotificationSettings(nextSettings) {
  const normalized = normalizeNotificationSettings(nextSettings);
  storageService.set(NOTIFICATION_SETTINGS_KEY, normalized);

  // Keep user_profile legacy reminder fields synchronized cleanly
  const profile = getUserProfile();
  saveUserProfile({
    _fromNotifService: true,
    workoutReminderEnabled: Boolean(normalized.channels.workout?.enabled),
    workoutReminderTime: normalized.channels.workout?.time || "08:00",
    walkingReminderEnabled: profile.includeWalking
      ? Boolean(normalized.channels.walking?.enabled)
      : false,
    walkingReminderTime: normalized.channels.walking?.time || "18:00"
  });

  return normalized;
}

/**
 * Resolve dateIso (YYYY-MM-DD), time (HH:MM), and 3-letter weekday in target timezone.
 */
export function getClockInTimezone(timezone, dateObj = new Date()) {
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || detectDeviceTimezone(),
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
    const parts = Object.fromEntries(fmt.formatToParts(dateObj).map((p) => [p.type, p.value]));
    const hh = parts.hour === "24" ? "00" : parts.hour;
    return {
      dateIso: `${parts.year}-${parts.month}-${parts.day}`,
      timeHHMM: `${hh}:${parts.minute}`,
      weekdayShort: parts.weekday.slice(0, 3)
    };
  } catch (err) {
    logServiceError("notification.getClockInTimezone", err);
    const h = String(dateObj.getHours()).padStart(2, "0");
    const m = String(dateObj.getMinutes()).padStart(2, "0");
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dateObj.getDay()];
    return {
      dateIso: getTodayIsoDate(dateObj),
      timeHHMM: `${h}:${m}`,
      weekdayShort: wd
    };
  }
}

export function doesChannelRunOnDay(channelCfg, weekdayShort) {
  if (!channelCfg || !channelCfg.enabled) return false;
  if (channelCfg.schedule === "daily") return true;
  if (channelCfg.schedule === "weekdays") {
    return ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekdayShort);
  }
  if (channelCfg.schedule === "weekends") {
    return ["Sat", "Sun"].includes(weekdayShort);
  }
  return Array.isArray(channelCfg.days) && channelCfg.days.includes(weekdayShort);
}

/**
 * Return ordered list of upcoming enabled reminders for Dashboard / Settings display.
 */
export function getUpcomingEnabledReminders(settings = getNotificationSettings(), profile = getUserProfile()) {
  const list = [];
  for (const def of NOTIFICATION_CHANNELS) {
    const ch = settings.channels?.[def.id];
    if (!ch || !ch.enabled) continue;
    if (def.id === "walking" && !profile.includeWalking) continue;
    const schedLabel =
      ch.schedule === "daily"
        ? "Daily"
        : ch.schedule === "weekdays"
          ? "Mon–Fri"
          : ch.schedule === "weekends"
            ? "Sat–Sun"
            : ch.days.join(", ");
    list.push({
      id: def.id,
      title: def.title,
      time: ch.time,
      scheduleLabel: schedLabel,
      soundLabel: SOUND_PRESETS.find((s) => s.id === ch.sound)?.label || "Soft Chime",
      timezone: settings.timezone
    });
  }
  return list.sort((a, b) => String(a.time).localeCompare(String(b.time)));
}

class NotificationService {
  constructor() {
    this.intervalId = null;
    this.onInAppReminder = null;
  }

  isSupported() {
    return typeof window !== "undefined" && "Notification" in window;
  }

  hasServiceWorkerNotifications() {
    return (
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator &&
      typeof ServiceWorkerRegistration !== "undefined" &&
      "showNotification" in ServiceWorkerRegistration.prototype
    );
  }

  getPermissionState() {
    if (!this.isSupported()) return "unsupported";
    return window.Notification.permission;
  }

  async requestPermission() {
    if (!this.isSupported()) return "unsupported";
    try {
      return await window.Notification.requestPermission();
    } catch (error) {
      logServiceError("notification.requestPermission", error);
      return this.getPermissionState();
    }
  }

  hasTriggeredSlot(type, dateIso, timeKey = "") {
    const dedupeVal = timeKey ? `${dateIso}@${timeKey}` : dateIso;
    const log = storageService.get(TRIGGER_LOG_KEY, {});
    if (log && log[type] === dedupeVal) return true;
    const legacy = storageService.get(LEGACY_TRIGGER_KEY, {});
    return Boolean(legacy && legacy[type] === dateIso);
  }

  markTriggeredSlot(type, dateIso, timeKey = "") {
    const dedupeVal = timeKey ? `${dateIso}@${timeKey}` : dateIso;
    const log = storageService.get(TRIGGER_LOG_KEY, {});
    const next = log && typeof log === "object" ? { ...log } : {};
    next[type] = dedupeVal;
    storageService.set(TRIGGER_LOG_KEY, next);

    const legacy = storageService.get(LEGACY_TRIGGER_KEY, {});
    const nextLegacy = legacy && typeof legacy === "object" ? { ...legacy } : {};
    nextLegacy[type] = dateIso;
    storageService.set(LEGACY_TRIGGER_KEY, nextLegacy);
  }

  /**
   * Deliver an in-app notification + optional synthesized chime + Service Worker / Notification API alert.
   */
  async fireNotification(type, title, body, { soundPreset = null, playAudio = true, tag = "" } = {}) {
    if (typeof this.onInAppReminder === "function") {
      this.onInAppReminder(`${title}: ${body}`);
    }

    const settings = getNotificationSettings();
    const profile = getUserProfile();
    if (playAudio && settings.soundEnabled && !profile.soundMuted) {
      const chosenSound = soundPreset || settings.channels?.[type]?.sound || "soft_chime";
      soundService.playPreset(chosenSound, {
        volume: profile.soundVolume ?? 70,
        muted: false
      });
    }

    if (this.isSupported() && this.getPermissionState() === "granted") {
      const options = {
        body,
        icon: "./assets/icons/icon-192.png",
        badge: "./assets/icons/icon-192.svg",
        tag: tag || `avero-${type}`,
        renotify: false
      };

      try {
        if (this.hasServiceWorkerNotifications() && navigator.serviceWorker?.ready) {
          const reg = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((resolve) => setTimeout(() => resolve(null), 500))
          ]);
          if (reg && typeof reg.showNotification === "function") {
            await reg.showNotification(title, options);
            return { deliveredSystem: true, channel: "service_worker" };
          }
        }
        new window.Notification(title, options);
        return { deliveredSystem: true, channel: "window_notification" };
      } catch (error) {
        logServiceError("notification.fireSystem", error);
      }
    }

    return { deliveredSystem: false, channel: "in_app" };
  }

  /**
   * Preview any reminder channel immediately inside a user gesture.
   */
  async previewNotification(type = "workout", { soundOverride = null } = {}) {
    const def = NOTIFICATION_CHANNELS.find((c) => c.id === type) || NOTIFICATION_CHANNELS[0];
    const settings = getNotificationSettings();
    const chosenSound = soundOverride || settings.channels?.[type]?.sound || def.defaultSound;
    return await this.fireNotification(
      type,
      `${def.sampleTitle} (Preview)`,
      def.sampleBody,
      {
        soundPreset: chosenSound,
        playAudio: true,
        tag: `avero-preview-${type}-${Date.now()}`
      }
    );
  }

  /**
   * Evaluate all 6 configured notification channels against the user's selected timezone & schedule.
   */
  evaluateReminders(nowDate = new Date()) {
    const profile = getUserProfile();
    const settings = getNotificationSettings();
    const { dateIso, timeHHMM, weekdayShort } = getClockInTimezone(settings.timezone, nowDate);

    for (const def of NOTIFICATION_CHANNELS) {
      const ch = settings.channels?.[def.id];
      if (!ch || !ch.enabled) continue;
      if (def.id === "walking" && !profile.includeWalking) continue;
      if (!doesChannelRunOnDay(ch, weekdayShort)) continue;
      if (timeHHMM < ch.time) continue;
      if (this.hasTriggeredSlot(def.id, dateIso, ch.time)) continue;

      this.markTriggeredSlot(def.id, dateIso, ch.time);

      const dayNum = nowDate.getDate();
      const bodyText =
        def.id === "motivation"
          ? MOTIVATION_MESSAGES[dayNum % MOTIVATION_MESSAGES.length]
          : def.sampleBody;

      this.fireNotification(def.id, def.sampleTitle, bodyText, {
        soundPreset: ch.sound,
        tag: `avero-${def.id}-${dateIso}`
      });
    }

    // Preserve hydration check cleanly
    const nutritionPrefs = getNutritionPreferences();
    if (nutritionPrefs.hydrationReminderEnabled) {
      const intervalMs = (Number(nutritionPrefs.hydrationIntervalMinutes) || 90) * 60 * 1000;
      const lastMs = Number(storageService.get(HYDRATION_LAST_NOTIFY_MS_KEY, 0)) || 0;
      const nowMs = Date.now();
      if (lastMs === 0) {
        storageService.set(HYDRATION_LAST_NOTIFY_MS_KEY, nowMs);
      } else if (nowMs - lastMs >= intervalMs) {
        storageService.set(HYDRATION_LAST_NOTIFY_MS_KEY, nowMs);
        this.fireNotification(
          "hydration",
          "AVERO Hydration Check",
          "Take a comfortable sip of water whenever convenient."
        );
      }
    }
  }

  startScheduler(onInAppReminder) {
    this.stopScheduler();
    this.onInAppReminder = onInAppReminder;
    this.evaluateReminders();
    this.intervalId = window.setInterval(() => {
      this.evaluateReminders();
    }, 30000);
  }

  stopScheduler() {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export const notificationService = new NotificationService();
