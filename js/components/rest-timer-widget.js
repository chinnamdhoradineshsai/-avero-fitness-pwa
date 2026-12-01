/**
 * AVERO — Smart Rest Timer Widget Component
 * By RaynTech
 *
 * Interactive offline-first rest timer supporting configurable presets,
 * start/pause/resume/skip/+15s/+30s controls, visual progress countdown,
 * auto-offer toggle, optional sound cue, and vibration feedback.
 * Never forces automatic exercise continuation.
 */

import { getProfileRecord } from "../services/profile.service.js";
import {
  adjustRestTimerState,
  computeRemainingSeconds,
  createRestTimerState,
  formatRestSeconds,
  getRestTimerSettings,
  pauseRestTimerState,
  REST_DURATION_PRESETS,
  resumeRestTimerState,
  saveRestTimerSettings,
  triggerRestCompleteVibration
} from "../services/rest-timer.service.js";
import { soundService } from "../services/sound.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { createProgressBar } from "./progress.js";
import { showToast } from "./toast.js";

/**
 * Create and manage a Smart Rest Timer card for workout sessions.
 * @param {Object} options
 * @param {number} [options.exerciseRestSeconds=60]
 * @param {Object|null} [options.initialTimerState=null]
 * @param {Function} [options.onStateChange]
 * @returns {{ element: HTMLElement, triggerAutoOffer: Function, destroy: Function }}
 */
export function createSmartRestTimerWidget({
  exerciseRestSeconds = 60,
  initialTimerState = null,
  onStateChange = () => {}
}) {
  let settings = getRestTimerSettings();
  const initialDuration = Number(settings.defaultRestSeconds || exerciseRestSeconds) || 60;

  let timerState = initialTimerState
    ? { ...initialTimerState }
    : {
        totalSeconds: initialDuration,
        remainingSeconds: initialDuration,
        running: false,
        paused: false,
        completed: false,
        endsAtMs: null
      };

  let intervalId = null;
  const card = createElement("section", {
    className: "card",
    attrs: { "aria-label": "Smart rest timer" }
  });

  function stopTicker() {
    if (intervalId) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function handleTimerFinished() {
    stopTicker();
    timerState = {
      ...timerState,
      running: false,
      paused: false,
      completed: true,
      remainingSeconds: 0,
      endsAtMs: null
    };
    onStateChange(timerState);

    const prefs = getProfileRecord().preferences || {};
    if (settings.soundEnabled && !prefs.soundMuted) {
      soundService.playPreset(prefs.soundExercise || "soft_chime", {
        volume: prefs.soundVolume ?? 70,
        muted: false
      });
    }
    triggerRestCompleteVibration(settings);
    showToast("Rest complete — continue when you feel ready.");
    render();
  }

  function startTickerIfRunning() {
    stopTicker();
    if (!timerState.running || timerState.paused || !timerState.endsAtMs) return;

    const tick = () => {
      const rem = computeRemainingSeconds(timerState);
      if (rem <= 0) {
        handleTimerFinished();
      } else if (rem !== timerState.remainingSeconds) {
        timerState.remainingSeconds = rem;
        updateLiveReadout();
      }
    };

    tick();
    intervalId = window.setInterval(tick, 400);
  }

  let displayEl = null;
  let statusEl = null;
  let progressMount = null;

  function updateLiveReadout() {
    const rem = computeRemainingSeconds(timerState);
    if (displayEl) {
      displayEl.textContent = formatRestSeconds(rem);
    }
    if (progressMount) {
      clearElement(progressMount);
      const elapsed = Math.max(0, (timerState.totalSeconds || 60) - rem);
      progressMount.append(
        createProgressBar({
          value: timerState.running || timerState.paused ? elapsed : 0,
          max: Math.max(1, timerState.totalSeconds || 60),
          ariaLabel: "Rest timer progress"
        })
      );
    }
  }

  function startRest(seconds = settings.defaultRestSeconds || exerciseRestSeconds || 60) {
    timerState = createRestTimerState(seconds);
    onStateChange(timerState);
    render();
    startTickerIfRunning();
  }

  function pauseRest() {
    stopTicker();
    timerState = pauseRestTimerState(timerState);
    onStateChange(timerState);
    render();
  }

  function resumeRest() {
    timerState = resumeRestTimerState(timerState);
    onStateChange(timerState);
    render();
    startTickerIfRunning();
  }

  function skipRest() {
    stopTicker();
    timerState = {
      ...timerState,
      running: false,
      paused: false,
      completed: false,
      remainingSeconds: 0,
      endsAtMs: null
    };
    onStateChange(timerState);
    if (statusEl) {
      statusEl.textContent = "Rest skipped — take your time and proceed when ready.";
    }
    render();
  }

  function adjustRest(delta) {
    if (!timerState.running && !timerState.paused) {
      const nextDur = Math.max(15, Math.min(300, (settings.defaultRestSeconds || 60) + delta));
      settings = saveRestTimerSettings({ defaultRestSeconds: nextDur });
      timerState = {
        ...timerState,
        totalSeconds: nextDur,
        remainingSeconds: nextDur,
        completed: false
      };
      onStateChange(timerState);
      render();
      return;
    }
    timerState = adjustRestTimerState(timerState, delta);
    onStateChange(timerState);
    render();
    if (timerState.running && !timerState.paused) {
      startTickerIfRunning();
    }
  }

  function render() {
    clearElement(card);
    settings = getRestTimerSettings();
    const rem = computeRemainingSeconds(timerState);

    let statusText = `Ready (${settings.defaultRestSeconds}s default · Suggested for exercise: ${exerciseRestSeconds}s).`;
    if (timerState.running && !timerState.paused) {
      statusText = "Resting now — pause, add time, or skip anytime. Never auto-advances without you.";
    } else if (timerState.paused) {
      statusText = "Rest paused — resume when ready or skip cleanly.";
    } else if (timerState.completed) {
      statusText = "Rest complete — move to your next set or exercise whenever you feel ready.";
    }

    displayEl = createElement("span", {
      className: "timer-display",
      text: formatRestSeconds(rem)
    });

    statusEl = createElement("p", {
      className: "card-meta",
      text: statusText
    });

    progressMount = createElement("div");
    updateLiveReadout();

    // Preset duration buttons
    const presetButtons = REST_DURATION_PRESETS.map((secs) => {
      const btn = createElement("button", {
        className:
          Number(settings.defaultRestSeconds) === secs
            ? "btn btn--primary btn--sm"
            : "btn btn--ghost btn--sm",
        text: `${secs}s`,
        attrs: { type: "button", "aria-label": `Set rest duration ${secs} seconds` }
      });
      btn.addEventListener("click", () => {
        settings = saveRestTimerSettings({ defaultRestSeconds: secs });
        if (!timerState.running && !timerState.paused) {
          timerState.totalSeconds = secs;
          timerState.remainingSeconds = secs;
          timerState.completed = false;
          onStateChange(timerState);
        }
        showToast(`Default rest duration set to ${secs}s.`);
        render();
      });
      return btn;
    });

    const startBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: timerState.running ? "Restart" : `Start (${settings.defaultRestSeconds}s)`,
      attrs: { type: "button" }
    });
    startBtn.addEventListener("click", () => startRest(settings.defaultRestSeconds));

    const pauseResumeBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: timerState.paused ? "Resume" : "Pause",
      attrs: {
        type: "button",
        ...(!timerState.running && !timerState.paused ? { disabled: "true" } : {})
      }
    });
    pauseResumeBtn.addEventListener("click", () => {
      if (timerState.paused) resumeRest();
      else pauseRest();
    });

    const add15Btn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "+15s",
      attrs: { type: "button" }
    });
    add15Btn.addEventListener("click", () => adjustRest(15));

    const add30Btn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "+30s",
      attrs: { type: "button" }
    });
    add30Btn.addEventListener("click", () => adjustRest(30));

    const sub15Btn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "-15s",
      attrs: { type: "button" }
    });
    sub15Btn.addEventListener("click", () => adjustRest(-15));

    const skipBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Skip Rest",
      attrs: { type: "button" }
    });
    skipBtn.addEventListener("click", skipRest);

    // Toggles
    const autoOfferCheck = createElement("input", {
      attrs: { type: "checkbox", id: "rest-auto-offer-toggle" }
    });
    autoOfferCheck.checked = settings.autoOfferRestTimer;
    autoOfferCheck.addEventListener("change", () => {
      settings = saveRestTimerSettings({ autoOfferRestTimer: autoOfferCheck.checked });
      showToast(
        autoOfferCheck.checked
          ? "Rest timer will start automatically after completing an exercise."
          : "Auto rest timer disabled — start manually anytime."
      );
    });

    const soundCheck = createElement("input", {
      attrs: { type: "checkbox", id: "rest-sound-toggle" }
    });
    soundCheck.checked = settings.soundEnabled;
    soundCheck.addEventListener("change", () => {
      settings = saveRestTimerSettings({ soundEnabled: soundCheck.checked });
    });

    const vibCheck = createElement("input", {
      attrs: { type: "checkbox", id: "rest-vib-toggle" }
    });
    vibCheck.checked = settings.vibrationEnabled;
    vibCheck.addEventListener("change", () => {
      settings = saveRestTimerSettings({ vibrationEnabled: vibCheck.checked });
    });

    card.append(
      createElement("div", {
        className: "rest-timer-header",
        children: [
          createElement("div", {
            children: [
              createElement("h3", { className: "card-title", text: "Smart Rest Timer" }),
              statusEl
            ]
          }),
          displayEl
        ]
      }),
      progressMount,
      createElement("div", {
        className: "rest-timer-presets",
        children: [
          createElement("span", { className: "card-meta", text: "Preset:" }),
          ...presetButtons
        ]
      }),
      createElement("div", {
        className: "rest-timer-controls",
        children: [startBtn, pauseResumeBtn, add15Btn, add30Btn, sub15Btn, skipBtn]
      }),
      createElement("div", {
        className: "rest-timer-settings-row",
        children: [
          createElement("label", {
            attrs: { for: "rest-auto-offer-toggle" },
            children: [autoOfferCheck, " Auto-start after exercise"]
          }),
          createElement("label", {
            attrs: { for: "rest-sound-toggle" },
            children: [soundCheck, " Sound chime"]
          }),
          createElement("label", {
            attrs: { for: "rest-vib-toggle" },
            children: [vibCheck, " Vibration (if supported)"]
          })
        ]
      })
    );
  }

  render();
  if (timerState.running && !timerState.paused && timerState.endsAtMs) {
    startTickerIfRunning();
  }

  return {
    element: card,
    triggerAutoOffer(customSeconds) {
      const cur = getRestTimerSettings();
      if (!cur.autoOfferRestTimer) return false;
      startRest(customSeconds || cur.defaultRestSeconds || exerciseRestSeconds || 60);
      return true;
    },
    destroy: stopTicker
  };
}
