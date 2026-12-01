/**
 * AVERO — Task Completion Celebration Service
 * By RaynTech
 *
 * Manages positive rotating encouragement messages, built-in popup visual styles,
 * duplicate completion event prevention, and coordination between sound and popup.
 */

import { getUserProfile, saveUserProfile } from "./profile.service.js";
import { soundService } from "./sound.service.js";
import { storageService } from "./storage.service.js";

const MESSAGE_INDEX_KEY = "completion_message_index";

export const POPUP_STYLES = Object.freeze([
  {
    id: "emerald_celebration",
    label: "Emerald Celebration",
    description: "Vibrant dark emerald glow with celebratory check emblem."
  },
  {
    id: "minimal_success",
    label: "Minimal Success",
    description: "Clean, distraction-free card with crisp check badge."
  },
  {
    id: "fitness_illustration",
    label: "Fitness Illustration",
    description: "Built-in geometric strength & movement artwork."
  },
  {
    id: "nature_motivation",
    label: "Nature Motivation",
    description: "Built-in mountain horizon & calm sunrise artwork."
  },
  {
    id: "custom_image",
    label: "Custom Image",
    description: "Uses your private local uploaded image with adjustable readability."
  }
]);

export const ENCOURAGEMENT_MESSAGES = Object.freeze([
  "One step at a time. You're building consistency!",
  "Great work! Keep building your consistency.",
  "Another activity completed. Well done!",
  "You're making steady progress!",
  "Every small step counts.",
  "Nice work! Take a moment to recover before continuing.",
  "Progress comes from consistency, not perfection."
]);

export const COMPLETION_EVENTS = Object.freeze([
  { id: "exercise", label: "Individual exercise completed" },
  { id: "workout", label: "Entire daily workout completed" },
  { id: "walking", label: "Walking activity completed" },
  { id: "daily_goal", label: "Daily activity goal completed" }
]);

class CompletionService {
  constructor() {
    this.triggeredPopupKeys = new Set();
  }

  /**
   * Return the next positive message in sequence without repeating the last one.
   */
  getNextEncouragementMessage() {
    const rawIdx = storageService.get(MESSAGE_INDEX_KEY, 0);
    const index =
      typeof rawIdx === "number" && rawIdx >= 0
        ? rawIdx % ENCOURAGEMENT_MESSAGES.length
        : 0;
    const message = ENCOURAGEMENT_MESSAGES[index];
    storageService.set(
      MESSAGE_INDEX_KEY,
      (index + 1) % ENCOURAGEMENT_MESSAGES.length
    );
    return message;
  }

  getPreferences() {
    const p = getUserProfile();
    return {
      popupStyle: p.popupStyle,
      popupReadability: p.popupReadability,
      popupAccentColor: p.popupAccentColor || "",
      popupEnabledEvents: p.popupEnabledEvents || {
        exercise: true,
        workout: true,
        walking: true,
        daily_goal: true
      },
      soundSameForAll: p.soundSameForAll,
      soundPreset: p.soundPreset,
      soundMuted: p.soundMuted,
      soundVolume: p.soundVolume,
      soundExercise: p.soundExercise,
      soundWorkout: p.soundWorkout,
      soundWalking: p.soundWalking,
      soundDailyGoal: p.soundDailyGoal
    };
  }

  savePreferences(updates) {
    return saveUserProfile(updates);
  }

  resetPreferences() {
    return saveUserProfile({
      popupStyle: "emerald_celebration",
      popupReadability: 75,
      popupAccentColor: "",
      popupEnabledEvents: {
        exercise: true,
        workout: true,
        walking: true,
        daily_goal: true
      },
      soundSameForAll: false,
      soundPreset: "soft_chime",
      soundMuted: false,
      soundVolume: 70,
      soundExercise: "soft_chime",
      soundWorkout: "celebration",
      soundWalking: "double_pop",
      soundDailyGoal: "success_bell"
    });
  }

  /**
   * Check whether a completion event key has already fired a popup/sound,
   * preventing duplicate popups and sounds for the same completion event.
   */
  shouldTriggerEvent(eventKey) {
    if (!eventKey) return true;
    if (this.triggeredPopupKeys.has(eventKey)) {
      return false;
    }
    this.triggeredPopupKeys.add(eventKey);
    return true;
  }

  /**
   * Trigger sound + prepare celebration popup data safely once per eventKey.
   * Returns null if suppressed as a duplicate event.
   */
  prepareCompletionCelebration({
    eventType,
    eventKey,
    taskName,
    taskLabel = "",
    nextPrompt = "Ready for your next activity?"
  }) {
    if (!this.shouldTriggerEvent(eventKey)) {
      return null;
    }

    const soundPlayed = soundService.playCompletionSound(eventType, eventKey);
    const message = this.getNextEncouragementMessage();
    const prefs = this.getPreferences();
    const showPopup = prefs.popupEnabledEvents?.[eventType] !== false;

    return {
      eventType,
      eventKey,
      showPopup,
      headline: "Great work!",
      taskLabel: taskLabel || `${taskName} completed!`,
      message,
      nextPrompt,
      soundPlayed,
      prefs
    };
  }

  clearTriggeredEventKey(eventKey) {
    if (eventKey) {
      this.triggeredPopupKeys.delete(eventKey);
    }
    soundService.clearPlayedEventKey(eventKey);
  }

  resetForTesting() {
    this.triggeredPopupKeys.clear();
    soundService.resetPlayedEventsForTesting();
  }
}

export const completionService = new CompletionService();

