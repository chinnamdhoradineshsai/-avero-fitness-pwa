/**
 * AVERO — Completion Sound Service
 * By RaynTech
 *
 * Synthesizes 7 original lightweight Web Audio tones locally (zero external
 * audio files or copyrighted sounds). Respects autoplay rules, mute/volume,
 * per-event sound selections, and duplicate event prevention.
 */

import { logServiceError } from "../utils/helpers.js";
import { getUserProfile } from "./profile.service.js";

export const SOUND_PRESETS = Object.freeze([
  {
    id: "soft_chime",
    label: "Soft Chime",
    description: "Gentle single chime.",
    waveform: "sine",
    notes: [587.33],
    stepSec: 0.1,
    durationSec: 0.28
  },
  {
    id: "success_bell",
    label: "Success Bell",
    description: "Bright notification bell.",
    waveform: "triangle",
    notes: [783.99, 1174.66],
    stepSec: 0.08,
    durationSec: 0.24
  },
  {
    id: "double_pop",
    label: "Double Pop",
    description: "Two short pop sounds.",
    waveform: "sine",
    notes: [440.0, 659.25],
    stepSec: 0.09,
    durationSec: 0.09
  },
  {
    id: "celebration",
    label: "Celebration",
    description: "Short cheerful original chord sequence.",
    waveform: "sine",
    notes: [523.25, 659.25, 783.99, 1046.5],
    stepSec: 0.095,
    durationSec: 0.22
  },
  {
    id: "digital_success",
    label: "Digital Success",
    description: "Modern electronic confirmation.",
    waveform: "triangle",
    notes: [659.25, 987.77],
    stepSec: 0.075,
    durationSec: 0.14
  },
  {
    id: "gentle_sparkle",
    label: "Gentle Sparkle",
    description: "Soft sparkling ascending tones.",
    waveform: "sine",
    notes: [880.0, 1046.5, 1318.51],
    stepSec: 0.07,
    durationSec: 0.16
  },
  {
    id: "silent",
    label: "Silent",
    description: "No sound.",
    waveform: "sine",
    notes: [],
    stepSec: 0,
    durationSec: 0
  }
]);

const LEGACY_SOUND_MAP = {
  chime: "soft_chime",
  crystal: "success_bell",
  pulse: "double_pop"
};

export function normalizeSoundId(id) {
  const mapped = LEGACY_SOUND_MAP[id] || id;
  return SOUND_PRESETS.some((p) => p.id === mapped) ? mapped : "soft_chime";
}

class SoundService {
  constructor() {
    this.audioCtx = null;
    this.playedEventKeys = new Set();
  }

  isSupported() {
    return (
      typeof window !== "undefined" &&
      (Boolean(window.AudioContext) || Boolean(window.webkitAudioContext))
    );
  }

  getAudioContext() {
    if (!this.isSupported()) return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch((error) => {
        logServiceError("sound.resumeAudioContext", error);
      });
    }
    return this.audioCtx;
  }

  /**
   * Resolve which sound ID should play for an event type based on user settings.
   * @param {"exercise"|"workout"|"walking"|"daily_goal"} eventType
   * @param {Object} profile
   */
  resolveSoundForEvent(eventType, profile) {
    if (profile.soundSameForAll) {
      return normalizeSoundId(profile.soundPreset);
    }
    const map = {
      exercise: profile.soundExercise,
      workout: profile.soundWorkout,
      walking: profile.soundWalking,
      daily_goal: profile.soundDailyGoal
    };
    return normalizeSoundId(map[eventType] || profile.soundPreset);
  }

  /**
   * Play a synthesized sound preset by ID safely inside a user gesture.
   */
  playPreset(presetId, { volume = 70, muted = false } = {}) {
    const resolvedId = normalizeSoundId(presetId);
    if (muted || volume <= 0 || resolvedId === "silent") return false;

    const preset =
      SOUND_PRESETS.find((p) => p.id === resolvedId) || SOUND_PRESETS[0];
    if (!preset.notes || preset.notes.length === 0) return false;

    const ctx = this.getAudioContext();
    if (!ctx) return false;

    const gainLevel = Math.max(0.01, Math.min(0.45, (volume / 100) * 0.35));

    try {
      const now = ctx.currentTime;
      preset.notes.forEach((freq, idx) => {
        const start = now + idx * preset.stepSec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = preset.waveform;
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(gainLevel, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          start + preset.durationSec
        );

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + preset.durationSec + 0.02);
      });
      return true;
    } catch (error) {
      logServiceError("sound.playPreset", error);
      return false;
    }
  }

  /**
   * Play a completion sound once per unique eventKey.
   * @param {"exercise"|"workout"|"walking"|"daily_goal"} eventType
   * @param {string} eventKey
   * @returns {boolean}
   */
  playCompletionSound(eventType, eventKey) {
    if (eventKey && this.playedEventKeys.has(eventKey)) {
      return false;
    }

    const profile = getUserProfile();
    if (profile.soundMuted) {
      return false;
    }

    const soundId = this.resolveSoundForEvent(eventType, profile);
    if (soundId === "silent") {
      return false;
    }

    if (eventKey) {
      this.playedEventKeys.add(eventKey);
    }

    return this.playPreset(soundId, {
      volume: profile.soundVolume,
      muted: profile.soundMuted
    });
  }

  /**
   * Preview a sound immediately for an event type or explicit preset.
   */
  previewSound(eventType, overrideSettings = null) {
    const profile = getUserProfile();
    if (overrideSettings) {
      const presetId =
        overrideSettings.presetId ||
        this.resolveSoundForEvent(eventType, profile);
      return this.playPreset(presetId, {
        volume: overrideSettings.volume ?? profile.soundVolume,
        muted: Boolean(overrideSettings.muted)
      });
    }

    const soundId = this.resolveSoundForEvent(eventType, profile);
    return this.playPreset(soundId, {
      volume: profile.soundVolume,
      muted: false
    });
  }

  previewSoundPreset(presetId, volume = 70) {
    return this.playPreset(presetId, { volume, muted: false });
  }

  clearPlayedEventKey(eventKey) {
    if (eventKey) {
      this.playedEventKeys.delete(eventKey);
    }
  }

  resetPlayedEventsForTesting() {
    this.playedEventKeys.clear();
  }
}

export const soundService = new SoundService();
