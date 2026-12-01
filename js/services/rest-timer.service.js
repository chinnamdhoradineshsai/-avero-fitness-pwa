/**
 * AVERO — Smart Rest Timer Service
 * By RaynTech
 *
 * Offline-first rest timer preferences and timestamp-based countdown helpers.
 * Respects browser audio/vibration constraints and never forces continuation.
 */

import { storageService } from "./storage.service.js";

export const REST_TIMER_SETTINGS_KEY = "rest_timer_settings";

export const DEFAULT_REST_TIMER_SETTINGS = Object.freeze({
  defaultRestSeconds: 60,
  autoOfferRestTimer: true,
  soundEnabled: true,
  vibrationEnabled: true
});

export const REST_DURATION_PRESETS = Object.freeze([30, 45, 60, 90, 120]);

/**
 * Normalize and clamp rest timer settings.
 */
export function normalizeRestTimerSettings(raw = {}) {
  const sec = Number(raw.defaultRestSeconds);
  return {
    defaultRestSeconds:
      Number.isFinite(sec) && sec >= 15 && sec <= 300 ? Math.round(sec) : 60,
    autoOfferRestTimer:
      raw.autoOfferRestTimer === undefined ? true : Boolean(raw.autoOfferRestTimer),
    soundEnabled:
      raw.soundEnabled === undefined ? true : Boolean(raw.soundEnabled),
    vibrationEnabled:
      raw.vibrationEnabled === undefined ? true : Boolean(raw.vibrationEnabled)
  };
}

/**
 * Load rest timer preferences from storageService.
 */
export function getRestTimerSettings() {
  const saved = storageService.get(REST_TIMER_SETTINGS_KEY, {});
  return normalizeRestTimerSettings(saved);
}

/**
 * Save partial or complete rest timer preferences.
 */
export function saveRestTimerSettings(partial) {
  const current = getRestTimerSettings();
  const next = normalizeRestTimerSettings({ ...current, ...partial });
  storageService.set(REST_TIMER_SETTINGS_KEY, next);
  return next;
}

/**
 * Format seconds cleanly as M:SS (e.g., 75 -> "1:15").
 */
export function formatRestSeconds(totalSeconds) {
  const clamped = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Create a new running rest timer state object using wall-clock timestamps.
 */
export function createRestTimerState(durationSeconds = 60, nowMs = Date.now()) {
  const duration = Math.max(5, Math.min(300, Math.round(Number(durationSeconds) || 60)));
  return {
    totalSeconds: duration,
    remainingSeconds: duration,
    running: true,
    paused: false,
    completed: false,
    endsAtMs: nowMs + duration * 1000
  };
}

/**
 * Compute remaining seconds accurately even if browser tab throttles intervals.
 */
export function computeRemainingSeconds(state, nowMs = Date.now()) {
  if (!state) return 0;
  if (!state.running || state.paused || !state.endsAtMs) {
    return Math.max(0, Math.round(Number(state.remainingSeconds) || 0));
  }
  const diffSec = Math.ceil((state.endsAtMs - nowMs) / 1000);
  return Math.max(0, diffSec);
}

/**
 * Pause an active rest timer preserving remaining seconds.
 */
export function pauseRestTimerState(state, nowMs = Date.now()) {
  if (!state) return null;
  const remaining = computeRemainingSeconds(state, nowMs);
  return {
    ...state,
    running: false,
    paused: true,
    remainingSeconds: remaining,
    endsAtMs: null
  };
}

/**
 * Resume a paused rest timer from its saved remaining seconds.
 */
export function resumeRestTimerState(state, nowMs = Date.now()) {
  if (!state) return null;
  const remaining = Math.max(1, Math.round(Number(state.remainingSeconds) || 0));
  return {
    ...state,
    running: true,
    paused: false,
    completed: false,
    remainingSeconds: remaining,
    endsAtMs: nowMs + remaining * 1000
  };
}

/**
 * Adjust active or paused rest timer by deltaSeconds (e.g. +15, +30, -15).
 */
export function adjustRestTimerState(state, deltaSeconds, nowMs = Date.now()) {
  if (!state) return null;
  const currentRem = computeRemainingSeconds(state, nowMs);
  const nextRem = Math.max(5, Math.min(300, currentRem + Number(deltaSeconds || 0)));
  const nextTotal = Math.max(state.totalSeconds || nextRem, nextRem);
  if (state.running && !state.paused) {
    return {
      ...state,
      totalSeconds: nextTotal,
      remainingSeconds: nextRem,
      completed: false,
      endsAtMs: nowMs + nextRem * 1000
    };
  }
  return {
    ...state,
    totalSeconds: nextTotal,
    remainingSeconds: nextRem,
    completed: false
  };
}

/**
 * Optionally vibrate device cleanly when timer finishes (if supported & allowed).
 */
export function triggerRestCompleteVibration(settings = getRestTimerSettings()) {
  if (!settings.vibrationEnabled) return false;
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      return Boolean(navigator.vibrate([160, 80, 160]));
    } catch {
      return false;
    }
  }
  return false;
}
