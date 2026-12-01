/**
 * AVERO — Daily Workout Experience Page
 * By RaynTech
 *
 * Shows ONLY today's scheduled workout based on the user's local calendar date
 * (or a single inspected day opened from the Weekly Schedule modal), paired with
 * visual exercise cards, click-to-play 3D motion, per-date completion checkboxes,
 * a dedicated Weekly Schedule modal, and quick access to Edit Today's Workout.
 */

import { triggerCompletionCelebration } from "../components/completion-popup.js";
import { createCustomCheckbox } from "../components/custom-checkbox.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { createMilestoneReviewBanners, openExperienceReviewModal } from "../components/experience-review-modal.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getScheduledPlanForDate } from "../services/calendar.service.js";
import { getAgeSafetyGuidance } from "../services/character-selection.service.js";
import { getLocalWorkoutHistory } from "../services/cloud-sync.service.js";
import { completionService } from "../services/completion.service.js";
import { getExercisePreviewImage } from "../services/exercise-visual.service.js";
import { getEditablePlan, resolveDayExercises } from "../services/plan-editor.service.js";
import {
  DURATION_OPTIONS,
  getUserProfile,
  saveUserProfile
} from "../services/profile.service.js";
import { getDailyStretchRoutine, getStretchingStatusForDate } from "../services/stretching.service.js";
import {
  buildWorkoutSession,
  getActiveSession,
  getDailyCompletedExerciseIds,
  getDurationBreakdown,
  getLocalWeekdayName,
  getTrainingEnvironment,
  saveActiveSession,
  setDailyExerciseCompleted,
  setTrainingEnvironment
} from "../services/workout.service.js";
import { formatDisplayDate, getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";

function resolveTargetDay(param) {
  const clean = String(param || "").trim().toLowerCase();
  if (!clean) return null;
  const match = WEEKLY_SPLIT.find((s) => s.day.toLowerCase() === clean);
  return match ? match.day : null;
}

function buildDailyExerciseCard(ex, {
  profile,
  isViewingToday,
  completedSet,
  onToggleComplete
}) {
  const preview = getExercisePreviewImage(ex);
  const isCompleted = isViewingToday && completedSet.has(ex.id);

  const slotLabel =
    ex.sessionSlot ||
    (ex.slotRole === "warmup" ? "Warm-Up" : ex.slotRole === "cooldown" ? "Cool-Down" : "Main");

  const mediaEl = createElement("div", { className: "daily-ex-card__media" });
  if (preview?.src) {
    mediaEl.append(
      createElement("img", {
        className: "daily-ex-card__img",
        attrs: {
          src: preview.src,
          alt: preview.label || `${ex.name} exercise posture preview`,
          loading: "lazy"
        }
      })
    );
  } else {
    mediaEl.append(
      createElement("div", {
        className: "daily-ex-card__fallback",
        text: `${ex.name} · Preview available in 3D Motion`
      })
    );
  }

  mediaEl.append(
    createElement("span", {
      className: "daily-ex-card__slot-badge",
      text: slotLabel
    })
  );

  const prescription =
    ex.sets && ex.reps ? `${ex.sets} sets × ${ex.reps}` : ex.reps || "Guided Form";
  const cueText =
    (Array.isArray(ex.instructions) && ex.instructions[0]) ||
    ex.guidance ||
    "Maintain steady breathing and controlled tempo throughout.";

  const motionBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "View 3D Motion",
    attrs: { type: "button", "data-view-3d": ex.id },
    bind: { click: () => openExerciseGuideModal(ex, profile) }
  });

  const detailsLink = createElement("a", {
    className: "btn btn--secondary btn--sm",
    text: "Details",
    attrs: { href: `#exercise-details/${ex.id}` }
  });

  const cardEl = createElement("article", {
    className: isCompleted ? "daily-ex-card daily-ex-card--completed" : "daily-ex-card",
    attrs: { "data-exercise-id": ex.id }
  });

  let checkBarEl = null;
  if (isViewingToday) {
    const labelSpan = createElement("span", {
      className: "card-meta",
      text: isCompleted ? "Completed" : "Mark Complete"
    });
    let cbCtrl = null;
    const undoBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Undo",
      attrs: {
        type: "button",
        "data-daily-undo": ex.id,
        "aria-label": `Undo completion for ${ex.name}`
      }
    });
    undoBtn.hidden = !isCompleted;

    const cardControls = {
      syncVisual(doneNow) {
        cardEl.classList.toggle("daily-ex-card--completed", doneNow);
        if (cbCtrl) cbCtrl.setChecked(doneNow);
        labelSpan.textContent = doneNow ? "Completed" : "Mark Complete";
        undoBtn.hidden = !doneNow;
        cbCtrl?.input.setAttribute(
          "aria-label",
          doneNow
            ? `Completed ${ex.name} today — click to undo`
            : `Mark ${ex.name} as completed today`
        );
      }
    };

    cbCtrl = createCustomCheckbox({
      id: `daily-ex-cb-${ex.id}`,
      label: "",
      checked: isCompleted,
      variant: profile.checkboxStyle === "minimal_square" ? "minimal" : null,
      onChange: (checkedNow) => {
        onToggleComplete(ex, checkedNow, cardControls);
      }
    });
    cbCtrl.input.setAttribute("data-daily-check", ex.id);
    cbCtrl.input.setAttribute(
      "aria-label",
      isCompleted
        ? `Completed ${ex.name} today — click to undo`
        : `Mark ${ex.name} as completed today`
    );

    undoBtn.addEventListener("click", () => {
      onToggleComplete(ex, false, cardControls);
    });

    checkBarEl = createElement("div", {
      className: "daily-ex-card__check-bar",
      children: [
        createElement("div", {
          className: "cluster",
          children: [cbCtrl.element, labelSpan]
        }),
        undoBtn
      ]
    });
  }

  cardEl.append(
    mediaEl,
    createElement("div", {
      className: "daily-ex-card__body",
      children: [
        createElement("h3", { className: "daily-ex-card__title", text: ex.name }),
        createElement("div", {
          className: "daily-ex-card__meta-row",
          children: [
            createElement("span", {
              className: "badge badge--accent",
              text: ex.targetMuscleGroup || ex.category || "Full Body"
            }),
            createElement("span", {
              className: "badge",
              text: ex.equipmentLabel || ex.equipmentTier || "No equipment"
            }),
            createElement("span", {
              className: "badge",
              text: ex.difficulty || "Beginner"
            })
          ]
        }),
        createElement("div", {
          className: "daily-ex-card__prescription",
          text: `${prescription} · ${ex.rest || "45s rest"}`
        }),
        createElement("p", {
          className: "daily-ex-card__desc",
          text: cueText
        })
      ]
    }),
    ...(checkBarEl ? [checkBarEl] : []),
    createElement("div", {
      className: "daily-ex-card__actions",
      children: [motionBtn, detailsLink]
    })
  );

  return cardEl;
}

function openWeeklyScheduleModal(todayWeekday) {
  const profile = getUserProfile();
  const editablePlan = getEditablePlan(profile);

  const cardsHost = createElement("div", { className: "weekly-modal-grid" });
  const closeBtn = createElement("button", {
    className: "btn btn--secondary",
    text: "Close",
    attrs: { type: "button" }
  });

  const modal = openModal({
    title: "Weekly Workout Schedule",
    subtitle: "7-day balanced split. Open any day cleanly or customize its exercises.",
    body: [cardsHost],
    footerActions: [closeBtn]
  });
  closeBtn.addEventListener("click", () => modal.close());

  for (const split of WEEKLY_SPLIT) {
    const dayPlan = editablePlan.days?.[split.day] || {
      day: split.day,
      focus: split.focus,
      isRest: Boolean(split.isRest)
    };
    const isToday = split.day === todayWeekday;
    const isRest = Boolean(dayPlan.isRest);
    const resolved = resolveDayExercises(dayPlan);
    const exCount =
      resolved.warmup.length + resolved.main.length + resolved.cooldown.length;

    const cardClasses = ["weekly-day-card"];
    if (isToday) cardClasses.push("weekly-day-card--today");
    if (isRest) cardClasses.push("weekly-day-card--rest");

    const viewBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: isToday ? "Today's View" : "View Day",
      attrs: { type: "button", "data-schedule-view-day": split.day },
      bind: {
        click: () => {
          modal.close();
          window.location.hash = isToday ? "#workouts" : `#workouts/${split.day}`;
        }
      }
    });

    const editLink = createElement("a", {
      className: "btn btn--secondary btn--sm",
      text: "Edit Day",
      attrs: { href: `#edit-plan/${split.day}` },
      bind: { click: () => modal.close() }
    });

    cardsHost.append(
      createElement("article", {
        className: cardClasses.join(" "),
        children: [
          createElement("div", {
            className: "form-stack",
            children: [
              createElement("div", {
                className: "cluster-between",
                children: [
                  createElement("strong", { text: split.day }),
                  isToday
                    ? createElement("span", { className: "badge badge--accent", text: "Today" })
                    : isRest
                      ? createElement("span", { className: "badge", text: "Rest Day" })
                      : createElement("span", {
                          className: "badge",
                          text: `${exCount} moves`
                        })
                ]
              }),
              createElement("span", {
                className: "card-meta",
                text: dayPlan.focus || split.focus
              })
            ]
          }),
          createElement("div", {
            className: "btn-group",
            children: [viewBtn, editLink]
          })
        ]
      })
    );
  }
}

/**
 * Render the clean Daily Workout page showing only Today's Workout (or requested day).
 * @param {{ param?: string }} [context]
 * @returns {HTMLElement}
 */
export function renderWorkoutsPage({ param = "" } = {}) {
  const root = createElement("div", { className: "form-stack" });
  let currentDateIso = getTodayIsoDate();
  let todayWeekday = getLocalWeekdayName(new Date());
  const requestedDay = resolveTargetDay(param);

  function renderDailyView() {
    clearElement(root);
    const profile = getUserProfile();
    const history = getLocalWorkoutHistory();
    const activeDay = requestedDay || todayWeekday;
    const isViewingToday = activeDay === todayWeekday;
    const envMode = getTrainingEnvironment(profile);
    const effectiveEquipment =
      envMode === "gym" ? "Full gym equipment" : profile.equipment;
    const currentDuration = profile.preferredDuration || 30;

    const editablePlan = getEditablePlan(profile);
    const editableDayPlan = editablePlan.days?.[activeDay] || null;
    const splitEntry =
      WEEKLY_SPLIT.find((s) => s.day === activeDay) || WEEKLY_SPLIT[0];

    const overrideToday = isViewingToday
      ? getScheduledPlanForDate(currentDateIso, profile)
      : null;

    const effectiveFocus =
      (isViewingToday && overrideToday?.isOverride && overrideToday.focus) ||
      editableDayPlan?.focus ||
      splitEntry.focus;

    const isRestDay = Boolean(
      (isViewingToday && overrideToday?.isRest) ||
        (!overrideToday?.isOverride && (editableDayPlan?.isRest ?? splitEntry.isRest))
    );

    const sessionData = isRestDay
      ? { exercises: [] }
      : buildWorkoutSession({
          day: activeDay,
          focus: effectiveFocus,
          durationMinutes: currentDuration,
          experience: profile.experience,
          equipment: effectiveEquipment,
          ownedBasicEquipment: profile.ownedBasicEquipment,
          trainingEnvironment: envMode,
          customDayPlan: editableDayPlan,
          mobilityComfort: profile.mobilityComfort,
          ageRange: profile.ageRange
        });

    const exercises = sessionData.exercises || [];
    const completedSet = new Set(
      isViewingToday ? getDailyCompletedExerciseIds(currentDateIso) : []
    );
    const completedCount = isViewingToday
      ? exercises.filter((ex) => completedSet.has(ex.id)).length
      : 0;

    const activeSession = getActiveSession();
    const ageSafety = getAgeSafetyGuidance(profile.ageRange);
    const breakdown = getDurationBreakdown(currentDuration);

    // 1. Focused Daily Workout Hero
    const heroActions = createElement("div", { className: "daily-workout-hero__actions" });
    if (!isRestDay && exercises.length > 0) {
      const startBtn = createElement("button", {
        className: "btn btn--primary",
        text: activeSession ? "Resume Workout" : "Start Today's Workout",
        attrs: { type: "button", id: "start-today-workout-btn" },
        bind: {
          click: () => {
            if (activeSession) {
              window.location.hash = "#session";
              return;
            }
            const built = buildWorkoutSession({
              day: activeDay,
              focus: effectiveFocus,
              durationMinutes: currentDuration,
              experience: profile.experience,
              equipment: effectiveEquipment,
              ownedBasicEquipment: profile.ownedBasicEquipment,
              trainingEnvironment: envMode,
              customDayPlan: editableDayPlan,
              mobilityComfort: profile.mobilityComfort,
              ageRange: profile.ageRange
            });
            built.started = true;
            saveActiveSession(built);
            window.location.hash = "#session";
          }
        }
      });
      heroActions.append(startBtn);
    }

    heroActions.append(
      createElement("a", {
        className: "btn btn--secondary",
        text: `Edit ${isViewingToday ? "Today's" : `${activeDay}'s`} Workout`,
        attrs: { href: `#edit-plan/${activeDay}`, id: "edit-today-workout-link" }
      }),
      createElement("button", {
        className: "btn btn--ghost",
        text: "Weekly Schedule",
        attrs: { type: "button", id: "open-weekly-schedule-btn" },
        bind: { click: () => openWeeklyScheduleModal(todayWeekday) }
      })
    );

    if (!isViewingToday) {
      heroActions.append(
        createElement("a", {
          className: "btn btn--ghost",
          text: `Return to Today (${todayWeekday})`,
          attrs: { href: "#workouts", id: "return-today-workout-link" }
        })
      );
    }

    const statsRow = createElement("div", {
      className: "daily-workout-hero__stats",
      children: [
        createElement("span", {
          className: "daily-stat-pill",
          text: isRestDay ? "Recovery Focus" : `${exercises.length} Exercises`
        }),
        createElement("span", {
          className: "daily-stat-pill",
          text: `${isRestDay ? "10–20" : currentDuration} min est.`
        }),
        createElement("span", {
          className: "daily-stat-pill",
          text: `${profile.experience || "Beginner"} · ${
            envMode === "gym" ? "Gym Mode" : "Home Mode"
          }`
        })
      ]
    });

    const mainCount = exercises.filter((e) => e.slotRole === "main").length || breakdown.maxExercises || exercises.length;

    const heroChildren = [
      createElement("div", {
        className: "daily-workout-hero__top",
        children: [
          createElement("div", {
            children: [
              createElement("span", {
                className: "daily-workout-hero__eyebrow",
                text: isViewingToday
                  ? `Today · ${formatDisplayDate(new Date())}`
                  : `Schedule Preview · Today is ${todayWeekday}`
              }),
              createElement("h1", {
                className: "daily-workout-hero__title",
                text: `${activeDay.toUpperCase()}'S WORKOUT`
              }),
              createElement("p", {
                className: "daily-workout-hero__subtitle",
                text: isRestDay
                  ? `${effectiveFocus} · Rest day for steady recovery and light mobility.`
                  : `${effectiveFocus} · ${mainCount} core movements (${breakdown.warmup}m warm-up · ${breakdown.main}m main · ${breakdown.cooldown}m cool-down).`
              })
            ]
          }),
          statsRow
        ]
      })
    ];

    let progressTextEl = null;
    let progressPctEl = null;
    let progressFillEl = null;
    if (isViewingToday && !isRestDay && exercises.length > 0) {
      const pct = Math.round((completedCount / exercises.length) * 100);
      progressTextEl = createElement("span", {
        attrs: { id: "daily-progress-text" },
        text: `Today's Progress: ${completedCount} / ${exercises.length} exercises checked off`
      });
      progressPctEl = createElement("strong", {
        attrs: { id: "daily-progress-pct" },
        text: `${pct}%`
      });
      progressFillEl = createElement("div", {
        className: "progress-fill",
        attrs: { id: "daily-progress-fill" }
      });
      progressFillEl.style.width = `${pct}%`;

      heroChildren.push(
        createElement("div", {
          className: "daily-workout-progress",
          children: [
            createElement("div", {
              className: "daily-workout-progress__head",
              children: [progressTextEl, progressPctEl]
            }),
            createElement("div", {
              className: "progress-track",
              children: [progressFillEl]
            })
          ]
        })
      );
    }

    heroChildren.push(heroActions);
    root.append(
      createElement("section", {
        className: "daily-workout-hero",
        attrs: { id: "daily-workout-hero", "data-active-day": activeDay },
        children: heroChildren
      })
    );

    if (profile.safetyStatus === "Yes, I have a concern") {
      root.append(
        createElement("div", {
          className: "notice",
          children: [
            createElement("span", { className: "notice-title", text: "Safety Check Active" }),
            createElement("p", {
              className: "notice-text",
              text: "Focus on pain-free range of motion and skip any movement that causes discomfort."
            })
          ]
        })
      );
    } else if (ageSafety.isSensitiveGroup) {
      root.append(
        createElement("div", {
          className: "notice",
          children: [
            createElement("span", { className: "notice-title", text: ageSafety.title }),
            createElement("p", { className: "notice-text", text: ageSafety.message })
          ]
        })
      );
    }

    const reviewBanner = createMilestoneReviewBanners(profile.experience);
    if (reviewBanner) {
      root.append(reviewBanner);
    }

    // 2. Today's Scheduled Exercises OR Calm Rest Day View
    if (isRestDay) {
      root.append(
        createElement("section", {
          className: "daily-rest-card",
          attrs: { id: "daily-rest-state" },
          children: [
            createElement("h2", { className: "card-title", text: "Rest & Recovery Day" }),
            createElement("p", {
              className: "card-meta",
              text: "Taking scheduled recovery allows muscles, joints, and energy levels to rebuild consistently."
            }),
            createElement("div", {
              className: "btn-group",
              children: [
                createElement("a", {
                  className: "btn btn--primary btn--sm",
                  text: "Open Daily Stretching",
                  attrs: { href: "#stretching" }
                }),
                createElement("a", {
                  className: "btn btn--secondary btn--sm",
                  text: "Open Recovery Centre",
                  attrs: { href: "#recovery" }
                }),
                createElement("a", {
                  className: "btn btn--ghost btn--sm",
                  text: "Customize This Day",
                  attrs: { href: `#edit-plan/${activeDay}` }
                })
              ]
            })
          ]
        })
      );
    } else {
      const grid = createElement("section", {
        className: "daily-ex-grid",
        attrs: { id: "daily-workout-exercises", "aria-label": `${activeDay} exercises` }
      });

      const busyExerciseIds = new Set();

      for (const ex of exercises) {
        grid.append(
          buildDailyExerciseCard(ex, {
            profile,
            isViewingToday,
            completedSet,
            onToggleComplete: async (exercise, nextDone, cardControls) => {
              if (busyExerciseIds.has(exercise.id)) return;
              busyExerciseIds.add(exercise.id);
              try {
                const eventKey = `daily-ex:${currentDateIso}:${exercise.id}`;
                const res = setDailyExerciseCompleted(
                  currentDateIso,
                  exercise.id,
                  nextDone,
                  {
                    day: activeDay,
                    focus: effectiveFocus,
                    exerciseName: exercise.name
                  }
                );

                cardControls?.syncVisual(Boolean(nextDone));

                if (res.changed) {
                  if (nextDone) completedSet.add(exercise.id);
                  else completedSet.delete(exercise.id);

                  const doneNowCount = exercises.filter((e) => completedSet.has(e.id)).length;
                  const nextPct = exercises.length
                    ? Math.round((doneNowCount / exercises.length) * 100)
                    : 0;
                  if (progressTextEl) {
                    progressTextEl.textContent = `Today's Progress: ${doneNowCount} / ${exercises.length} exercises checked off`;
                  }
                  if (progressPctEl) progressPctEl.textContent = `${nextPct}%`;
                  if (progressFillEl) progressFillEl.style.width = `${nextPct}%`;

                  if (nextDone) {
                    const popupShown = await triggerCompletionCelebration({
                      eventType: "exercise",
                      eventKey,
                      taskName: exercise.name,
                      taskLabel: `You completed ${exercise.name}.`,
                      nextPrompt: "Great momentum! Continue at your own steady pace.",
                      continueLabel: "Continue",
                      breakLabel: "Close"
                    });
                    if (!popupShown) {
                      showToast(`Great work! You completed ${exercise.name}.`);
                    }
                  } else {
                    completionService.clearTriggeredEventKey(eventKey);
                    showToast(`Removed today's completion for ${exercise.name}.`);
                  }
                }
              } finally {
                busyExerciseIds.delete(exercise.id);
              }
            }
          })
        );
      }
      root.append(grid);
    }

    // 3. Compact Quick Tools (Duration, Home/Gym Switch, Smart Calendar/Check-in Modals, Stretching & Builder Links)
    const durationSelect = createElement("select", {
      className: "form-control",
      attrs: { id: "daily-duration-select", "aria-label": "Workout duration" },
      children: DURATION_OPTIONS.map((mins) => {
        const opt = createElement("option", {
          attrs: { value: String(mins) },
          text: `${mins} min`
        });
        if (currentDuration === mins) opt.selected = true;
        return opt;
      })
    });
    durationSelect.addEventListener("change", () => {
      const mins = Number(durationSelect.value);
      saveUserProfile({ preferredDuration: mins });
      showToast(`Workout duration updated to ${mins} minutes.`);
      renderDailyView();
    });

    const homeEnvBtn = createElement("button", {
      className: envMode === "home" ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
      text: "Home Mode",
      attrs: { type: "button", id: "daily-env-home-btn" },
      bind: {
        click: async () => {
          await setTrainingEnvironment("home");
          showToast("Switched to Home Workout Mode.");
          renderDailyView();
        }
      }
    });

    const gymEnvBtn = createElement("button", {
      className: envMode === "gym" ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
      text: "Gym Mode",
      attrs: { type: "button", id: "daily-env-gym-btn" },
      bind: {
        click: async () => {
          await setTrainingEnvironment("gym");
          showToast("Switched to Gym Workout Mode.");
          renderDailyView();
        }
      }
    });

    const smartCalModalBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Smart Calendar",
      attrs: { type: "button", id: "open-smart-calendar-modal-btn" },
      bind: {
        click: async () => {
          const [
            { createSmartCalendar },
            { getAllWalkingLogs },
            { getCustomRoutines }
          ] = await Promise.all([
            import("../components/smart-calendar.js"),
            import("../services/walking.service.js"),
            import("../services/routine.service.js")
          ]);
          const smartCal = createSmartCalendar({
            getProfile: () => getUserProfile(),
            getHistory: () => getLocalWorkoutHistory(),
            getWalkingLogs: () => getAllWalkingLogs(),
            defaultView: "week",
            getCustomRoutines,
            onScheduleChanged: () => renderDailyView()
          });
          const doneBtn = createElement("button", {
            className: "btn btn--primary",
            text: "Done",
            attrs: { type: "button" }
          });
          const modal = openModal({
            title: "Smart Weekly Calendar",
            subtitle: "Adjust specific dates or inspect completed sessions.",
            body: [smartCal.element],
            footerActions: [doneBtn]
          });
          doneBtn.addEventListener("click", () => modal.close());
        }
      }
    });

    const energyCheckinBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Daily Energy Check-In",
      attrs: { type: "button", id: "open-energy-checkin-modal-btn" },
      bind: {
        click: async () => {
          const { createEnergyCheckinCard } = await import("../components/energy-checkin.js");
          const closeBtn = createElement("button", {
            className: "btn btn--ghost",
            text: "Close",
            attrs: { type: "button" }
          });
          let modal = null;
          const card = createEnergyCheckinCard({
            onRestMarked: () => {
              modal?.close();
              renderDailyView();
            }
          });
          modal = openModal({
            title: "Pre-Workout Energy Check-In",
            subtitle: "Optional mood check to tailor today's intensity.",
            body: [card],
            footerActions: [closeBtn]
          });
          closeBtn.addEventListener("click", () => modal.close());
        }
      }
    });

    const experienceBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Experience Check",
      attrs: { type: "button" },
      bind: { click: () => openExperienceReviewModal(profile.experience) }
    });

    const stretchToday = getDailyStretchRoutine(todayWeekday, profile);
    const stretchDone = getStretchingStatusForDate(currentDateIso)?.completed;

    root.append(
      createElement("section", {
        className: "card",
        children: [
          createElement("div", {
            className: "cluster-between",
            children: [
              createElement("div", {
                className: "cluster",
                children: [
                  createElement("strong", { text: "Session Controls" }),
                  durationSelect,
                  homeEnvBtn,
                  gymEnvBtn
                ]
              }),
              createElement("div", {
                className: "btn-group",
                children: [smartCalModalBtn, energyCheckinBtn, experienceBtn]
              })
            ]
          })
        ]
      }),
      createElement("section", {
        className: "card-grid card-grid--two",
        attrs: { "aria-label": "Supporting workout resources" },
        children: [
          createElement("article", {
            className: "card",
            children: [
              createElement("h3", {
                className: "card-title",
                text: `Daily Stretching (${stretchToday?.focusLabel || "Mobility"})`
              }),
              createElement("p", {
                className: "card-meta",
                text: stretchDone
                  ? "Today's mobility routine is marked completed."
                  : `${stretchToday?.stretches?.length || 6} calm stretches available separately.`
              }),
              createElement("a", {
                className: "btn btn--secondary btn--sm",
                text: "Open Daily Stretching",
                attrs: { href: "#stretching" }
              })
            ]
          }),
          createElement("article", {
            className: "card",
            children: [
              createElement("h3", {
                className: "card-title",
                text: "Custom Routine & 3D Library"
              }),
              createElement("p", {
                className: "card-meta",
                text: `History entries saved: ${history.length} · Build custom workouts or browse all 105 exercises.`
              }),
              createElement("div", {
                className: "btn-group",
                children: [
                  createElement("a", {
                    className: "btn btn--secondary btn--sm",
                    text: "Custom Workout Builder",
                    attrs: { href: "#builder" }
                  }),
                  createElement("a", {
                    className: "btn btn--ghost btn--sm",
                    text: "3D Exercise Library",
                    attrs: { href: "#library" }
                  })
                ]
              })
            ]
          })
        ]
      })
    );
  }

  renderDailyView();

  // Auto-update when the user's local calendar date flips (midnight rollover or resume from sleep)
  function checkLocalDateRollover() {
    const nextIso = getTodayIsoDate();
    const nextDay = getLocalWeekdayName(new Date());
    if (nextIso !== currentDateIso || nextDay !== todayWeekday) {
      currentDateIso = nextIso;
      todayWeekday = nextDay;
      renderDailyView();
    }
  }

  const visibilityHandler = () => {
    if (document.visibilityState === "visible") {
      checkLocalDateRollover();
    }
  };
  document.addEventListener("visibilitychange", visibilityHandler);
  const timerId = window.setInterval(checkLocalDateRollover, 30000);

  root._dispose = () => {
    document.removeEventListener("visibilitychange", visibilityHandler);
    window.clearInterval(timerId);
  };

  return root;
}
