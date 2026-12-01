/**
 * AVERO — Stretching & Mobility Hub (#stretching)
 * By RaynTech
 *
 * Dedicated stretching and mobility directory organized into 4 functional stages:
 * 1. Before-Workout Warm-Ups
 * 2. Between-Activity Mobility
 * 3. After-Workout Cool-Downs
 * 4. Dedicated Flexibility Routines
 */

import { createSectionHeading } from "../components/card.js";
import { createExerciseDemonstration } from "../components/exercise-demonstration.js";
import { openExerciseGuideModal } from "../components/exercise-guide-modal.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import {
  RECOVERY_EDUCATION_CARDS,
  RECOVERY_ROUTINES
} from "../data/recovery-routines.js";
import { WEEKLY_SPLIT } from "../data/workout-plans.js";
import { getActiveCharacterId, getCharacterMetadata } from "../services/character-selection.service.js";
import { pushCloudProfile } from "../services/cloud-sync.service.js";
import { getStretchingAndMobilityExercises } from "../services/exercise-library.service.js";
import { getExercisePreviewImage } from "../services/exercise-visual.service.js";
import {
  addExerciseToDay,
  getEditablePlan,
  saveEditedWorkoutPlan
} from "../services/plan-editor.service.js";
import { getProfileRecord, getUserProfile } from "../services/profile.service.js";
import {
  getCompletedStretchingCount,
  getDailyStretchRoutine,
  getStretchingStatusForDate,
  getWeekdayName,
  recordDailyStretchCompleted,
  skipDailyStretch
} from "../services/stretching.service.js";
import { saveActiveSession } from "../services/workout.service.js";
import { getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";

const TIMING_TABS = Object.freeze([
  {
    id: "warmup",
    label: "Before-Workout Warm-Ups",
    description: "Dynamic movement preparation to warm shoulders, hips, spine, and ankles."
  },
  {
    id: "between",
    label: "Between-Activity Mobility",
    description: "Short, easy resets between exercises or work hours."
  },
  {
    id: "cooldown",
    label: "After-Workout Cool-Downs",
    description: "Gentle breathing and relaxed holds after finishing training."
  },
  {
    id: "flexibility",
    label: "Dedicated Flexibility",
    description: "Unrushed flexibility movements you can schedule on rest or recovery days."
  }
]);

export function renderStretchingPage() {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();
  let activeRole = "warmup";
  let selectedDay = WEEKLY_SPLIT[0].day;
  let dailyStretchDay = getWeekdayName();

  function openStretchMotionModal(ex) {
    let demoCtrl = createExerciseDemonstration(ex, { variant: "compact" });
    const closeBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Close",
      attrs: { type: "button" }
    });
    const fullPageLink = createElement("a", {
      className: "btn btn--secondary",
      text: "Open Full 3D Details",
      attrs: { href: `#exercise-details/${encodeURIComponent(ex.id)}` }
    });

    const modal = openModal({
      title: `${ex.name} — 3D Stretching Guide`,
      subtitle: `${ex.holdLabel || "25–30s comfortable hold"} · ${getCharacterMetadata(getActiveCharacterId()).label}`,
      body: [
        demoCtrl.element,
        createElement("p", { className: "card-meta", text: `Starting position: ${ex.startingPosition}` }),
        createElement("p", { className: "card-meta", text: `Safety: ${ex.safetyGuidance}` }),
        ...(ex.easierAlternative
          ? [
              createElement("p", {
                className: "card-meta",
                text: `Easier alternative: ${ex.easierAlternative.name}`
              })
            ]
          : [])
      ],
      footerActions: [closeBtn, fullPageLink],
      onClose: () => {
        demoCtrl?.destroy();
        demoCtrl = null;
      }
    });
    closeBtn.addEventListener("click", () => modal.close());
    fullPageLink.addEventListener("click", () => modal.close());
  }

  const dailyStretchSection = createElement("section", {
    className: "card card--spotlight form-stack",
    attrs: { "aria-label": "Daily recommended stretching routine" }
  });

  function renderDailyStretchSection() {
    clearElement(dailyStretchSection);
    const routine = getDailyStretchRoutine(dailyStretchDay, profile);
    const todayIso = getTodayIsoDate();
    const todayWeekday = getWeekdayName();
    const isViewingToday = dailyStretchDay === todayWeekday;
    const todayLog = getStretchingStatusForDate(todayIso);
    const totalCompletedStretches = getCompletedStretchingCount();

    const dayPicker = createElement("select", {
      className: "form-control",
      attrs: { id: "daily-stretch-day-select", "aria-label": "Choose daily stretching day" },
      children: WEEKLY_SPLIT.map((d) => {
        const opt = createElement("option", {
          text: d.day === todayWeekday ? `${d.day} (Today)` : d.day,
          attrs: { value: d.day }
        });
        if (d.day === dailyStretchDay) opt.selected = true;
        return opt;
      })
    });
    dayPicker.addEventListener("change", () => {
      dailyStretchDay = dayPicker.value;
      renderDailyStretchSection();
    });

    const statusBadgeText = isViewingToday
      ? todayLog?.status === "completed"
        ? "Completed Today"
        : todayLog?.status === "skipped"
          ? "Skipped Gently Today"
          : `Today · ~${routine.durationMinutes} min`
      : `${routine.day} · ~${routine.durationMinutes} min`;

    const statusBadgeClass =
      isViewingToday && todayLog?.status === "completed"
        ? "badge"
        : "badge badge--muted";

    const startStretchBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: isViewingToday ? "Start Today's Stretch Session" : `Start ${routine.day} Stretch`,
      attrs: { type: "button", id: "btn-start-daily-stretch" }
    });
    startStretchBtn.addEventListener("click", () => {
      if (routine.stretches.length === 0) return;
      saveActiveSession({
        id: `daily-stretch-${routine.day.toLowerCase()}-${Date.now()}`,
        day: routine.day,
        focus: "Daily Stretching & Mobility",
        routineTitle: routine.title,
        isDailyStretchSession: true,
        durationMinutes: routine.durationMinutes,
        trainingEnvironment: "home",
        breakdown: {
          total: routine.durationMinutes,
          warmup: 0,
          main: routine.durationMinutes,
          cooldown: 0,
          maxExercises: routine.stretches.length
        },
        exercises: routine.stretches,
        currentIndex: 0,
        completedIds: [],
        skippedIds: [],
        started: false,
        paused: false,
        restRemainingSec: 0,
        restEndsAtMs: null,
        startedAt: null
      });
      window.location.hash = "#session";
    });

    const markStretchDoneBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: isViewingToday && todayLog?.status === "completed" ? "Stretch Logged Today" : "Mark Today's Stretch Complete",
      attrs: { type: "button", id: "btn-complete-daily-stretch" }
    });
    markStretchDoneBtn.addEventListener("click", async () => {
      recordDailyStretchCompleted({
        day: routine.day,
        dateIso: todayIso,
        routineTitle: routine.title,
        completedStretchIds: routine.stretches.map((s) => s.id),
        durationMinutes: routine.durationMinutes
      });
      await pushCloudProfile(getProfileRecord(), { skipQueueOnFail: true });
      showToast("Daily stretching completed and saved separately from workouts!");
      renderDailyStretchSection();
    });

    const skipStretchBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Skip Today's Stretching",
      attrs: { type: "button", id: "btn-skip-daily-stretch" }
    });
    skipStretchBtn.addEventListener("click", async () => {
      skipDailyStretch({
        day: routine.day,
        dateIso: todayIso,
        routineTitle: routine.title
      });
      await pushCloudProfile(getProfileRecord(), { skipQueueOnFail: true });
      showToast("Skipped today's stretching gently — no penalty and your history is safe.");
      renderDailyStretchSection();
    });

    const routineGrid = createElement("div", {
      className: "card-grid card-grid--two",
      children: routine.stretches.map((ex) => {
        const previewEntry = getExercisePreviewImage(ex.id);
        const previewNode = previewEntry?.src
          ? createElement("img", {
              className: "ex-flip-card__preview-img",
              attrs: {
                src: previewEntry.src,
                alt: previewEntry.label || `${ex.name} posture preview`,
                loading: "lazy"
              }
            })
          : createElement("div", {
              className: "ex-flip-card__preview-placeholder",
              children: [
                createElement("span", {
                  className: "ex-flip-card__preview-placeholder-title",
                  text: "Preview image unavailable"
                }),
                createElement("span", {
                  className: "ex-flip-card__preview-placeholder-sub",
                  text: "Use 3D Motion below for guided demonstration"
                })
              ]
            });

        const view3dBtn = createElement("button", {
          className: "btn btn--primary btn--sm",
          text: "View 3D Motion",
          attrs: { type: "button" }
        });
        view3dBtn.addEventListener("click", () => openStretchMotionModal(ex));

        const guideBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Form Guide",
          attrs: { type: "button" }
        });
        guideBtn.addEventListener("click", () => openExerciseGuideModal(ex, profile));

        const easierChildren = [];
        if (ex.easierAlternative) {
          const easierBtn = createElement("button", {
            className: "btn btn--ghost btn--sm",
            text: `Easier: ${ex.easierAlternative.name}`,
            attrs: { type: "button" }
          });
          easierBtn.addEventListener("click", () => openStretchMotionModal(ex.easierAlternative));
          easierChildren.push(easierBtn);
        }

        return createElement("article", {
          className: "card form-stack",
          children: [
            createElement("div", {
              className: "ex-flip-card__media",
              children: [previewNode]
            }),
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", { className: "card-title", text: ex.name }),
                    createElement("p", {
                      className: "card-meta",
                      text: `${ex.targetMuscleGroup} · ${ex.holdLabel}`
                    })
                  ]
                }),
                createElement("span", { className: "badge badge--muted", text: `${ex.holdSeconds}s` })
              ]
            }),
            createElement("p", { className: "metric-sub", text: ex.formCues }),
            createElement("div", {
              className: "btn-group",
              children: [view3dBtn, guideBtn, ...easierChildren]
            })
          ]
        });
      })
    });

    dailyStretchSection.append(
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("span", {
                className: "page-eyebrow",
                text: `Daily Stretching System · ${totalCompletedStretches} total completed`
              }),
              createElement("h2", { className: "card-title", text: `${routine.day}: ${routine.title}` }),
              createElement("p", {
                className: "card-meta",
                text: `${routine.focusLabel} · ${routine.benefitsNote}`
              })
            ]
          }),
          createElement("div", {
            className: "btn-group",
            children: [
              createElement("span", { className: statusBadgeClass, text: statusBadgeText }),
              dayPicker
            ]
          })
        ]
      }),
      routineGrid,
      createElement("div", {
        className: "btn-group",
        children: [startStretchBtn, markStretchDoneBtn, skipStretchBtn]
      })
    );
  }

  renderDailyStretchSection();

  const daySelect = createElement("select", {
    className: "form-control",
    attrs: { id: "stretching-target-day", "aria-label": "Target day for stretch" },
    children: WEEKLY_SPLIT.map((d) =>
      createElement("option", { text: `${d.day} (${d.focus})`, attrs: { value: d.day } })
    )
  });
  daySelect.addEventListener("change", () => {
    selectedDay = daySelect.value;
  });

  const tabsRow = createElement("div", {
    className: "stretch-role-tabs",
    attrs: { role: "tablist", "aria-label": "Stretching timing categories" }
  });
  const tabDesc = createElement("p", { className: "card-meta" });
  const cardsGrid = createElement("section", {
    className: "card-grid card-grid--two",
    attrs: { "aria-label": "Stretching exercises" }
  });

  function renderTabs() {
    clearElement(tabsRow);
    const activeTabObj = TIMING_TABS.find((t) => t.id === activeRole) || TIMING_TABS[0];
    tabDesc.textContent = activeTabObj.description;

    for (const tab of TIMING_TABS) {
      const btn = createElement("button", {
        className: activeRole === tab.id ? "btn btn--primary btn--sm" : "btn btn--ghost btn--sm",
        text: tab.label,
        attrs: {
          type: "button",
          role: "tab",
          "aria-selected": String(activeRole === tab.id)
        }
      });
      btn.addEventListener("click", () => {
        activeRole = tab.id;
        renderTabs();
        renderStretchCards();
      });
      tabsRow.append(btn);
    }
  }

  function renderStretchCards() {
    clearElement(cardsGrid);
    const stretches = getStretchingAndMobilityExercises(activeRole);

    if (stretches.length === 0) {
      cardsGrid.append(
        createElement("p", {
          className: "card-meta",
          text: "No stretching exercises available for this stage."
        })
      );
      return;
    }

    for (const ex of stretches) {
      const guideBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Details & Tutorial",
        attrs: { type: "button" }
      });
      guideBtn.addEventListener("click", () => openExerciseGuideModal(ex));

      const addSlot = activeRole === "warmup" ? "warmup" : "cooldown";
      const addToPlanBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: `+ Add to ${selectedDay}`,
        attrs: { type: "button" }
      });
      addToPlanBtn.addEventListener("click", async () => {
        let plan = getEditablePlan(profile);
        plan = addExerciseToDay(plan, selectedDay, ex.id, addSlot);
        await saveEditedWorkoutPlan(plan, profile);
        showToast(`Added ${ex.name} to ${selectedDay} (${addSlot}).`);
      });

      cardsGrid.append(
        createElement("article", {
          className: "card form-stack",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", { className: "card-title", text: ex.name }),
                    createElement("p", {
                      className: "card-meta",
                      text: `${ex.targetMuscleGroup} · ${ex.sets} × ${ex.reps} · ${ex.difficulty}`
                    })
                  ]
                }),
                createElement("span", {
                  className: "badge",
                  text: ex.illustrationTag || "Mobility"
                })
              ]
            }),
            createElement("p", { className: "metric-sub", text: ex.formCues }),
            ...(ex.easierVariation
              ? [
                  createElement("p", {
                    className: "card-meta",
                    text: `Gentler option: ${ex.easierVariation}`
                  })
                ]
              : []),
            createElement("div", {
              className: "btn-group",
              children: [guideBtn, addToPlanBtn]
            })
          ]
        })
      );
    }
  }

  const startQuickMobilityBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "Start Current Tab Routine",
    attrs: { type: "button" }
  });
  startQuickMobilityBtn.addEventListener("click", () => {
    const stretches = getStretchingAndMobilityExercises(activeRole).slice(0, 5);
    if (stretches.length === 0) return;
    const activeTabObj = TIMING_TABS.find((t) => t.id === activeRole) || TIMING_TABS[0];
    saveActiveSession({
      id: `stretch-${activeRole}-${Date.now()}`,
      day: activeTabObj.label,
      focus: "Stretching and Mobility",
      durationMinutes: 15,
      trainingEnvironment: "home",
      breakdown: { total: 15, warmup: 3, main: 9, cooldown: 3, maxExercises: stretches.length },
      exercises: stretches,
      currentIndex: 0,
      completedIds: [],
      skippedIds: [],
      started: false,
      paused: false,
      restRemainingSec: 0,
      restEndsAtMs: null,
      startedAt: null
    });
    window.location.hash = "#session";
  });

  renderTabs();
  renderStretchCards();

  const header = createElement("header", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Mobility & Recovery" }),
      createElement("h1", { text: "Stretching & Mobility Centre" }),
      createElement("p", {
        className: "page-subtitle",
        text: "Organized into warm-ups, between-activity resets, cool-downs, and dedicated flexibility — gentle on joints and always optional."
      })
    ]
  });

  root.append(
    header,
    dailyStretchSection,
    createElement("div", {
      className: "notice-banner",
      children: [
        createElement("span", {
          className: "notice-title",
          text: RECOVERY_EDUCATION_CARDS[2]?.title || "Safety & Comfort Guidance"
        }),
        createElement("p", {
          className: "notice-text",
          text:
            RECOVERY_EDUCATION_CARDS[2]?.summary ||
            "Move gently within comfortable ranges. Stop immediately if you feel sharp joint pain or dizziness."
        })
      ]
    }),
    createElement("div", {
      className: "card form-stack",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  attrs: { for: "stretching-target-day" },
                  text: "Quick Add Target Day in Edit Plan"
                }),
                daySelect
              ]
            }),
            createElement("div", {
              className: "btn-group",
              children: [
                startQuickMobilityBtn,
                createElement("a", {
                  className: "btn btn--ghost btn--sm",
                  text: "Open Edit Plan",
                  attrs: { href: "#edit-plan" }
                })
              ]
            })
          ]
        }),
        tabsRow,
        tabDesc
      ]
    }),
    cardsGrid,
    createSectionHeading("Guided Recovery Sequences"),
    createElement("div", {
      className: "card-grid card-grid--two",
      children: RECOVERY_ROUTINES.map((routine) =>
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("h3", { className: "card-title", text: routine.title }),
                createElement("span", {
                  className: "badge badge--muted",
                  text: `${routine.durationMinutes} min`
                })
              ]
            }),
            createElement("p", { className: "metric-sub mt-space-2", text: routine.description })
          ]
        })
      )
    })
  );

  return root;
}
