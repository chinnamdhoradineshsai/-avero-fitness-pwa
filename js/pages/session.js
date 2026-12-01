/**
 * AVERO — Workout Session Screen
 * By RaynTech
 */

import { createEmptyState } from "../components/emptyState.js";
import { triggerCompletionCelebration } from "../components/completion-popup.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { createEnergyCheckinCard } from "../components/energy-checkin.js";
import { createExerciseDemonstration } from "../components/exercise-demonstration.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { openJournalModal } from "../components/journal-modal.js";
import { openModal } from "../components/modal.js";
import { createMusicShortcutsCard } from "../components/music-shortcuts.js";
import { openPerformanceLogModal } from "../components/performance-modal.js";
import { createProgressBar } from "../components/progress.js";
import { createSmartRestTimerWidget } from "../components/rest-timer-widget.js";
import { createErrorBanner } from "../components/statusBanner.js";
import { showToast } from "../components/toast.js";
import { connectivityService } from "../pwa/connectivity.service.js";
import {
  getSavedExerciseVideoUrl,
  recordWorkoutSession,
  saveExerciseVideoPreference
} from "../services/cloud-sync.service.js";
import { pushCloudProfile } from "../services/cloud-sync.service.js";
import { getProfileRecord, getUserProfile } from "../services/profile.service.js";
import { enrichExerciseRecord } from "../data/exercise-details.js";
import { getExerciseTutorialEntry } from "../data/exercise-videos.js";
import { getNutritionWorkoutTip } from "../services/nutrition.service.js";
import { getLatestPerformanceForExercise } from "../services/performance.service.js";
import { getRestTimerSettings } from "../services/rest-timer.service.js";
import {
  getWeekdayName,
  recordDailyStretchCompleted
} from "../services/stretching.service.js";
import {
  clearActiveSession,
  getActiveSession,
  getIntelligentReplacementOptions,
  saveActiveSession
} from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatIsoDate } from "../utils/date.js";
import { buildYouTubeSearchUrl } from "../utils/helpers.js";
import { validateYouTubeUrl } from "../utils/validation.js";

/**
 * Format seconds as MM:SS.
 * @param {number} totalSeconds
 * @returns {string}
 */
function formatTimer(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Render the active Workout Session screen.
 * @returns {HTMLElement}
 */
export function renderSessionPage() {
  let session = getActiveSession();
  const profile = getUserProfile();

  if (!session) {
    return createEmptyState({
      title: "No Active Workout Session",
      description:
        "Choose a day from your weekly workout split to start a tailored session.",
      actionLabel: "Open Workouts",
      onAction: () => {
        window.location.hash = "#workouts";
      }
    });
  }

  const root = createElement("div", { className: "form-stack" });
  let intervalId = null;
  let activeRestWidget = null;
  let activeDemoCtrl = null;

  function stopTicker() {
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    if (activeRestWidget) {
      activeRestWidget.destroy();
      activeRestWidget = null;
    }
    if (activeDemoCtrl) {
      activeDemoCtrl.destroy();
      activeDemoCtrl = null;
    }
  }

  // Ensure timer stops cleanly if user navigates away
  function handleNavAway() {
    if (window.location.hash !== "#session") {
      stopTicker();
      window.removeEventListener("hashchange", handleNavAway);
    }
  }
  window.addEventListener("hashchange", handleNavAway);

  // Sync remaining rest seconds from persisted timestamp on mount/refresh
  if (session.started && !session.paused && session.restEndsAtMs) {
    const remaining = Math.max(
      0,
      Math.ceil((session.restEndsAtMs - Date.now()) / 1000)
    );
    session.restRemainingSec = remaining;
    if (remaining === 0) {
      session.restEndsAtMs = null;
    }
    saveActiveSession(session);
  }

  function render() {
    clearElement(root);
    stopTicker();

    const total = session.exercises.length;
    const completedCount = session.completedIds.length;
    const current = session.exercises[session.currentIndex];

    const header = createElement("section", {
      className: "page-header",
      children: [
        createElement("span", {
          className: "page-eyebrow",
          text: `${session.day} · ${session.durationMinutes} min target`
        }),
        createElement("h1", { text: session.focus }),
        createElement("p", {
          className: "page-subtitle",
          text: `${completedCount} of ${total} exercises completed. Move at your own pace and stop if you feel pain, dizziness, or unwell.`
        }),
        ...(session.breakdown
          ? [
              createElement("p", {
                className: "card-meta",
                text: `Session pacing guide: ${session.breakdown.warmup} min warm-up · ${session.breakdown.main} min main & rest · ${session.breakdown.cooldown} min cool-down`
              })
            ]
          : []),
        createProgressBar({
          value: completedCount,
          max: total,
          ariaLabel: "Workout session progress"
        })
      ]
    });

    root.append(header);

    if (!current) {
      root.append(
        createEmptyState({
          title: "Session Exercises Reviewed",
          description:
            "You have reached the end of this workout. Finish your session to save it to your progress history.",
          actionLabel: "Finish Session",
          onAction: finishSession
        })
      );
      return;
    }

    // ---- Exercise Card ----
    const isCurrentDone = session.completedIds.includes(current.id);
    const customDoneCb = createCustomCheckbox({
      id: `ex-done-${current.id}`,
      label: "Completed",
      checked: isCurrentDone,
      onChange: (checked) => {
        if (checked) {
          handleExerciseCompletion();
        } else {
          session.completedIds = session.completedIds.filter((id) => id !== current.id);
          saveActiveSession(session);
          render();
        }
      }
    });
    const exCheckbox = customDoneCb.input;
    const exCheckboxLabel = customDoneCb.element;

    async function handleExerciseCompletion() {
      if (!session.completedIds.includes(current.id)) {
        session.completedIds.push(current.id);
      }
      session.started = true;
      session.paused = true;
      session.restEndsAtMs = null;
      session.startedAt = session.startedAt || new Date().toISOString();
      saveActiveSession(session);
      stopTicker();

      const hasNext = session.currentIndex < total - 1;
      const nextEx = hasNext ? session.exercises[session.currentIndex + 1] : null;

      await triggerCompletionCelebration({
        eventType: "exercise",
        eventKey: `exercise:${session.id}:${current.id}`,
        taskName: `${current.name} (${current.sets} × ${current.reps})`,
        nextPrompt: nextEx
          ? `Ready for ${nextEx.name}?`
          : "All exercises reviewed! Ready to finish your workout?",
        continueLabel: hasNext
          ? "Continue to Next Activity"
          : "Finish Daily Workout",
        breakLabel: "Take a Break",
        onContinue: () => {
          if (hasNext) {
            const restSettings = getRestTimerSettings();
            session.currentIndex += 1;
            session.paused = false;
            if (restSettings.autoOfferRestTimer) {
              const targetRest = Number(restSettings.defaultRestSeconds || nextEx.restSeconds) || 60;
              session.restRemainingSec = targetRest;
              session.restEndsAtMs = Date.now() + targetRest * 1000;
            } else {
              session.restRemainingSec = 0;
              session.restEndsAtMs = null;
            }
            saveActiveSession(session);
            render();
          } else {
            finishSession();
          }
        },
        onTakeBreak: () => {
          saveActiveSession(session);
          showToast(`${current.name} saved. Take a break whenever you need.`);
          render();
        }
      });
    }

    const instructionList = createElement("ol", {
      className: "instruction-list",
      children: current.instructions.map((step) =>
        createElement("li", { text: step })
      )
    });

    const enrichedCurrent = enrichExerciseRecord(current);
    const prevPerf = getLatestPerformanceForExercise(current.id);
    const guideBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Full Form Guide & Mistakes",
      attrs: { type: "button" }
    });
    guideBtn.addEventListener("click", () => openExerciseGuideModal(enrichedCurrent, profile));

    const logPerfBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Log Sets & Reps",
      attrs: { type: "button" }
    });
    logPerfBtn.addEventListener("click", () => {
      openPerformanceLogModal({
        exercise: enrichedCurrent,
        defaultRestSeconds: getRestTimerSettings().defaultRestSeconds,
        onSaved: () => render()
      });
    });

    const exerciseCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("span", {
                  className: "card-meta",
                  text: `Exercise ${session.currentIndex + 1} of ${total} · ${enrichedCurrent.targetMuscleGroup}`
                }),
                createElement("h2", { className: "card-title", text: enrichedCurrent.name })
              ]
            }),
            createElement("div", {
              className: "btn-group",
              children: [
                createElement("span", {
                  className: "badge badge--muted",
                  text: session.isDailyStretchSession
                    ? "Daily Stretch"
                    : current.sessionSlot || "Main"
                }),
                createElement("span", {
                  className: "badge",
                  text: `${current.sets} sets × ${current.reps}`
                }),
                exCheckboxLabel
              ]
            })
          ]
        }),
        (() => {
          activeDemoCtrl = createExerciseDemonstration(enrichedCurrent, { variant: "compact" });
          return activeDemoCtrl.element;
        })(),
        createElement("div", {
          className: "badge-row",
          children: [
            createElement("span", { className: "badge badge--muted", text: enrichedCurrent.difficulty }),
            createElement("span", {
              className: "badge badge--muted",
              text: enrichedCurrent.requiredEquipmentLabel
            }),
            guideBtn,
            createElement("a", {
              className: "btn btn--ghost btn--sm",
              text: "3D Detail View",
              attrs: { href: `#exercise-details/${encodeURIComponent(enrichedCurrent.id)}` }
            }),
            logPerfBtn
          ]
        }),
        ...(prevPerf
          ? [
              createElement("div", {
                className: "notice-banner",
                children: [
                  createElement("span", {
                    className: "notice-title",
                    text: `Previous Performance (${formatIsoDate(prevPerf.logDate)})`
                  }),
                  createElement("p", {
                    className: "notice-text",
                    text: `${prevPerf.completedSets} sets · ${prevPerf.completedReps ? `${prevPerf.completedReps} reps` : `${prevPerf.timedDurationSeconds}s timed`} · ${prevPerf.restDurationSeconds}s rest${prevPerf.difficultyFeeling ? ` · ${prevPerf.difficultyFeeling}` : ""}${prevPerf.notes ? ` — "${prevPerf.notes}"` : ""}`
                  })
                ]
              })
            ]
          : []),
        createElement("p", {
          className: "card-meta",
          text: `Starting position: ${enrichedCurrent.startingPosition}`
        }),
        instructionList,
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", { className: "notice-title", text: "Breathing, Safety & Easier Option" }),
            createElement("p", {
              className: "notice-text",
              text: `Breathing: ${enrichedCurrent.breathingGuidance}`
            }),
            createElement("p", { className: "notice-text", text: enrichedCurrent.safetyGuidance }),
            createElement("p", {
              className: "notice-text",
              text: `Easier alternative: ${enrichedCurrent.easierAlternative}`
            })
          ]
        })
      ]
    });

    // ---- Smart Rest Timer & Session Actions Column ----
    const restSettings = getRestTimerSettings();
    const initialRestState = session.restEndsAtMs
      ? {
          totalSeconds: Math.max(
            Number(session.restRemainingSec) || current.restSeconds,
            Number(restSettings.defaultRestSeconds) || 60
          ),
          remainingSeconds: Math.max(0, Math.ceil((session.restEndsAtMs - Date.now()) / 1000)),
          running: true,
          paused: false,
          completed: false,
          endsAtMs: session.restEndsAtMs
        }
      : session.restRemainingSec > 0
        ? {
            totalSeconds: Math.max(
              Number(session.restRemainingSec),
              Number(restSettings.defaultRestSeconds) || 60
            ),
            remainingSeconds: session.restRemainingSec,
            running: false,
            paused: Boolean(session.paused && session.started),
            completed: false,
            endsAtMs: null
          }
        : null;

    activeRestWidget = createSmartRestTimerWidget({
      exerciseRestSeconds: current.restSeconds,
      initialTimerState: initialRestState,
      onStateChange: (nextState) => {
        session.started = true;
        session.paused = Boolean(nextState.paused);
        session.startedAt = session.startedAt || new Date().toISOString();
        session.restRemainingSec = nextState.remainingSeconds;
        session.restEndsAtMs = nextState.endsAtMs;
        saveActiveSession(session);
      }
    });

    const completeExBtn = createElement("button", {
      className: "btn btn--primary",
      text: isCurrentDone ? "Completed" : "Mark as Completed",
      attrs: { type: "button" }
    });
    completeExBtn.addEventListener("click", handleExerciseCompletion);

    const skipBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Skip",
      attrs: { type: "button" }
    });
    skipBtn.addEventListener("click", () => {
      if (!session.skippedIds.includes(current.id)) {
        session.skippedIds.push(current.id);
      }
      session.restRemainingSec = 0;
      session.restEndsAtMs = null;
      if (session.currentIndex < total - 1) {
        session.currentIndex += 1;
      }
      saveActiveSession(session);
      showToast(`Skipped ${current.name}.`);
      render();
    });

    const replaceBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Replace Exercise",
      attrs: { type: "button" }
    });
    replaceBtn.addEventListener("click", () => openReplaceModal(current));

    const finishBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Finish Session",
      attrs: { type: "button" }
    });
    finishBtn.addEventListener("click", finishSession);

    const actionsCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h3", { className: "card-title", text: "Session Controls" }),
            createElement("span", {
              className: isCurrentDone ? "badge" : "badge badge--muted",
              text: isCurrentDone ? "Completed" : `Exercise ${session.currentIndex + 1}/${total}`
            })
          ]
        }),
        createElement("p", {
          className: "card-meta",
          text: "Move at your own comfortable pace. Mark complete, adjust rest, swap an exercise, or end whenever you choose."
        }),
        createElement("div", {
          className: "btn-group",
          children: [completeExBtn, skipBtn, replaceBtn, finishBtn]
        }),
        createElement("p", {
          className: "card-meta",
          text: `${getNutritionWorkoutTip("post")} ${getNutritionWorkoutTip("hydration")}`
        })
      ]
    });

    const rightColumn = createElement("div", {
      className: "form-stack",
      children: [activeRestWidget.element, actionsCard]
    });

    // ---- YouTube Demonstration Card ----
    const videoCard = buildVideoCard(current);
    const musicCard = createMusicShortcutsCard();
    const energyCheckinCard = createEnergyCheckinCard({
      showHistoryToggle: false,
      onRestSettingUpdated: () => render()
    });

    root.append(
      energyCheckinCard,
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [exerciseCard, rightColumn]
      }),
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [videoCard, musicCard]
      })
    );
  }

  function buildVideoCard(exercise) {
    const curated = getExerciseTutorialEntry(exercise.id, exercise.name);
    const savedUrl = getSavedExerciseVideoUrl(exercise.id);
    const effectiveRaw = savedUrl || curated.videoUrl || "";
    const parsedSaved = effectiveRaw ? validateYouTubeUrl(effectiveRaw) : { valid: false };
    const searchUrl = curated.youtubeSearchUrl || buildYouTubeSearchUrl(exercise.name);
    const isOnline = connectivityService.getState().isOnline;

    const videoContent = [];
    if (!isOnline) {
      videoContent.push(
        createErrorBanner({
          title: "Offline — Video Unavailable",
          message:
            "YouTube video playback and external links require an internet connection. Your exercise instructions and rest timer continue working offline."
        })
      );
    } else if (parsedSaved.valid && curated.embedAllowed !== false) {
      const iframe = createElement("iframe", {
        attrs: {
          src: parsedSaved.embedUrl,
          title: `${exercise.name} demonstration video`,
          allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: "true",
          loading: "lazy"
        }
      });
      videoContent.push(
        createElement("div", { className: "video-frame-wrap", children: [iframe] })
      );
    } else {
      videoContent.push(
        createElement("p", {
          className: "card-meta",
          text: "Tutorial not available yet — use Search on YouTube or save a trusted link below."
        })
      );
    }

    const linkField = createFormField({
      id: `video-url-${exercise.id}`,
      label: "Save Preferred YouTube Link",
      type: "text",
      value: savedUrl,
      placeholder: "https://www.youtube.com/watch?v=...",
      hint: "Paste a YouTube demonstration link you trust to embed it here."
    });

    const saveVideoBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Save Video Link",
      attrs: { type: "submit" }
    });

    const openYtLink = createElement("a", {
      className: "btn btn--ghost btn--sm",
      text: parsedSaved.valid ? "Open on YouTube" : "Search on YouTube",
      attrs: {
        href: parsedSaved.valid ? parsedSaved.watchUrl : searchUrl,
        target: "_blank",
        rel: "noopener noreferrer"
      }
    });

    const searchFallbackLink = createElement("a", {
      className: "btn btn--ghost btn--sm",
      text: "YouTube Search Fallback",
      attrs: {
        href: searchUrl,
        target: "_blank",
        rel: "noopener noreferrer"
      }
    });

    const videoForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        linkField.group,
        createElement("div", {
          className: "btn-group",
          children: [
            saveVideoBtn,
            openYtLink,
            ...(parsedSaved.valid ? [searchFallbackLink] : [])
          ]
        })
      ]
    });

    videoForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const raw = linkField.input.value.trim();
      if (!raw) {
        setFieldError(linkField.input, linkField.errorEl, "");
        await saveExerciseVideoPreference(exercise.id, "");
        showToast("Cleared saved video link.");
        render();
        return;
      }

      const check = validateYouTubeUrl(raw);
      if (!check.valid) {
        setFieldError(linkField.input, linkField.errorEl, check.error);
        return;
      }

      setFieldError(linkField.input, linkField.errorEl, "");
      await saveExerciseVideoPreference(exercise.id, check.watchUrl);
      showToast("Saved preferred YouTube video.");
      render();
    });

    return createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h3", { className: "card-title", text: "Video Demonstration" }),
            createElement("span", { className: "badge badge--muted", text: "Internet Required" })
          ]
        }),
        createElement("p", {
          className: "card-meta",
          text: parsedSaved.valid
            ? "Playing your saved YouTube demonstration. Video playback requires internet access."
            : "No custom video saved yet. Use YouTube Search below or save a preferred YouTube URL (internet required)."
        }),
        ...videoContent,
        videoForm
      ]
    });
  }

  function openReplaceModal(currentExercise) {
    const existingIds = session.exercises.map((e) => e.id);
    const suggestions = getIntelligentReplacementOptions(
      currentExercise,
      profile,
      existingIds
    );

    if (suggestions.length === 0) {
      showToast("No additional equipment-compatible replacements available.", "error");
      return;
    }

    const modalBody = createElement("div", { className: "form-stack" });
    let modalHandle = null;

    function showSuggestionList() {
      clearElement(modalBody);
      const list = createElement("div", { className: "option-list" });
      for (const suggestion of suggestions) {
        const alt = suggestion.exercise;
        const btn = createElement("button", {
          className: "option-card",
          attrs: { type: "button" },
          children: [
            createElement("div", {
              className: "option-card__content",
              children: [
                createElement("span", { className: "option-card__title", text: alt.name }),
                createElement("span", {
                  className: "option-card__desc",
                  text: suggestion.reasonSummary
                })
              ]
            })
          ]
        });
        btn.addEventListener("click", () => showPreview(suggestion));
        list.append(btn);
      }
      modalBody.append(list);
    }

    function showPreview(suggestion) {
      clearElement(modalBody);
      const alt = suggestion.exercise;

      const confirmBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: "Confirm Replacement",
        attrs: { type: "button" }
      });
      confirmBtn.addEventListener("click", () => {
        session.exercises[session.currentIndex] = {
          ...alt,
          sets: currentExercise.sets
        };
        saveActiveSession(session);
        modalHandle.close();
        showToast(`Replaced with ${alt.name}.`);
        render();
      });

      const backBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Back to Suggestions",
        attrs: { type: "button" }
      });
      backBtn.addEventListener("click", showSuggestionList);

      modalBody.append(
        createElement("div", {
          className: "form-stack",
          children: [
            createElement("div", {
              className: "exercise-illustration-wrap",
              children: [
                createExerciseIllustration(alt.illustrationKey, `${alt.name} preview`)
              ]
            }),
            createElement("div", {
              className: "notice-banner",
              children: [
                createElement("span", { className: "notice-title", text: "Why This Alternative Fits" }),
                createElement("p", { className: "notice-text", text: suggestion.reasonSummary })
              ]
            }),
            createElement("p", {
              className: "card-meta",
              text: `${alt.difficulty} · ${alt.requiredEquipmentLabel} · ${alt.targetMuscleGroup}`
            }),
            createElement("p", {
              className: "card-meta",
              text: `Starting position: ${alt.startingPosition}`
            }),
            createElement("p", {
              className: "card-meta",
              text: `Safety: ${alt.safetyGuidance}`
            }),
            createElement("div", {
              className: "btn-group",
              children: [confirmBtn, backBtn]
            })
          ]
        })
      );
    }

    showSuggestionList();

    const cancelBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel",
      attrs: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => modalHandle?.close());

    modalHandle = openModal({
      title: `Replace ${currentExercise.name}`,
      subtitle: `Rule-based alternatives for ${profile.equipment} (${profile.trainingEnvironment === "gym" ? "Gym Mode" : "Home Mode"})`,
      body: [modalBody],
      footerActions: [cancelBtn]
    });
  }

  async function finishSession() {
    if (session.completedIds.length === 0) {
      const discardBtn = createElement("button", {
        className: "btn btn--ghost",
        text: "Discard Session",
        attrs: { type: "button" }
      });
      const keepGoingBtn = createElement("button", {
        className: "btn btn--primary",
        text: "Keep Exercising",
        attrs: { type: "button" }
      });

      const modal = openModal({
        title: "No Exercises Completed Yet",
        subtitle: "AVERO only records sessions with completed exercises.",
        body: [
          createElement("p", {
            text: "Mark at least one exercise as completed before saving, or discard this session without recording it."
          })
        ],
        footerActions: [discardBtn, keepGoingBtn]
      });

      discardBtn.addEventListener("click", () => {
        stopTicker();
        clearActiveSession();
        modal.close();
        showToast("Unfinished session discarded.");
        window.location.hash = "#workouts";
      });
      keepGoingBtn.addEventListener("click", () => modal.close());
      return;
    }

    stopTicker();
    const exerciseDetails = session.exercises.map((ex) => ({
      id: ex.id,
      name: ex.name,
      sets: ex.sets,
      reps: ex.reps,
      completed: session.completedIds.includes(ex.id)
    }));
    const completionStatus =
      session.completedIds.length >= session.exercises.length
        ? "Completed"
        : "Partial";

    if (session.isDailyStretchSession) {
      recordDailyStretchCompleted({
        day: session.day || getWeekdayName(),
        routineTitle: session.routineTitle || session.focus,
        completedStretchIds: [...session.completedIds],
        skippedIds: [...(session.skippedIds || [])],
        durationMinutes: session.durationMinutes
      });
      await pushCloudProfile(getProfileRecord(), { skipQueueOnFail: true });
      clearActiveSession();
      showToast("Daily stretching session saved separately from workouts!");
      await triggerCompletionCelebration({
        eventType: "exercise",
        eventKey: `stretch:${session.id}`,
        taskName: `${session.day} — ${session.routineTitle || "Daily Stretching"}`,
        nextPrompt: "Nice gentle mobility work! Your stretch log has been updated.",
        continueLabel: "View Progress",
        breakLabel: "Back to Stretching",
        onContinue: () => {
          window.location.hash = "#progress";
        },
        onTakeBreak: () => {
          window.location.hash = "#stretching";
        }
      });
      return;
    }

    const syncResult = await recordWorkoutSession({
      id: session.id,
      day: session.day,
      focus: session.focus,
      durationMinutes: session.durationMinutes,
      completedExercises: session.completedIds.length,
      totalExercises: session.exercises.length,
      exercises: exerciseDetails,
      completionStatus,
      completedAt: new Date().toISOString()
    });
    clearActiveSession();
    if (syncResult.error) {
      showToast(`Saved locally (${syncResult.error})`, "error");
    } else {
      showToast("Workout session saved!");
    }

    await triggerCompletionCelebration({
      eventType: "workout",
      eventKey: `workout:${session.id}`,
      taskName: `${session.day} — ${session.focus} workout`,
      nextPrompt: "Great consistency today! Would you like to record an optional journal reflection?",
      continueLabel: "Reflect in Journal",
      breakLabel: "Done for Now",
      onContinue: () => {
        openJournalModal({
          defaultFocus: `${session.day} — ${session.focus}`,
          onSaved: () => {
            window.location.hash = "#journal";
          },
          onClose: () => {
            window.location.hash = "#progress";
          }
        });
      },
      onTakeBreak: () => {
        window.location.hash = "#progress";
      }
    });
  }

  root._dispose = stopTicker;
  render();
  return root;
}

