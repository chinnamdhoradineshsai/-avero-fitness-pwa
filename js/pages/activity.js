/**
 * AVERO — Smart Walking & Activity Dashboard Page (#activity)
 * By RaynTech
 */

import { createSectionHeading } from "../components/card.js";
import { triggerCompletionCelebration } from "../components/completion-popup.js";
import { createEmptyState } from "../components/emptyState.js";
import { createFormField, setFieldError } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { createProgressRing, createWeeklyBarChart } from "../components/progress.js";
import { showToast } from "../components/toast.js";
import { SUGGESTED_STEP_GOALS } from "../data/workout-plans.js";
import {
  detectDeviceCapabilities,
  disconnectDeviceIntegration,
  getDeviceIntegrationPrefs,
  optInDeviceIntegration,
  readTodayStepsFromSupportedSource
} from "../services/device-integration.service.js";
import { getUserProfile } from "../services/profile.service.js";
import {
  addWalkingSession,
  getAllWalkingLogs,
  getMonthlyWalkingSeries,
  getTodayWalkingRecord,
  getWalkingMilestones,
  getWeeklyWalkingSeries,
  getWeeklyWalkingSummary,
  isStepGoalDisabled,
  reconcileAutomaticSteps,
  recordDailySteps,
  setDailyStepGoal,
  setStepGoalDisabled,
  setWalkingPreference
} from "../services/walking.service.js";
import { formatIsoDate, getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatNumber } from "../utils/helpers.js";
import { validateStepCount, validateStepGoal } from "../utils/validation.js";

/**
 * Render the Stage 13 Smart Walking & Activity Page.
 * @returns {HTMLElement}
 */
export function renderActivityPage() {
  const root = createElement("div", { className: "form-stack" });
  let historyPeriod = "week";

  function openEditWalkModal(entry) {
    const stepsInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "number",
        min: "0",
        max: "100000",
        value: String(entry.steps || 0)
      }
    });
    const durInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "number",
        min: "0",
        max: "1440",
        value: String(entry.durationMinutes || 0)
      }
    });
    const distInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "number",
        min: "0",
        max: "300",
        step: "0.1",
        value: String(entry.distanceKm || 0)
      }
    });
    const errEl = createElement("p", { className: "form-error" });
    let modalHandle = null;

    const saveBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Update Record",
      attrs: { type: "button" }
    });
    saveBtn.addEventListener("click", () => {
      const check = validateStepCount(stepsInput.value);
      if (!check.valid) {
        errEl.textContent = check.error;
        return;
      }
      recordDailySteps(check.value, entry.date, {
        source: "manual",
        durationMinutes: Number(durInput.value) || 0,
        distanceKm: Number(distInput.value) || 0
      });
      modalHandle?.close();
      showToast(`Updated walking entry for ${formatIsoDate(entry.date)}.`);
      render();
    });

    const cancelBtn = createElement("button", {
      className: "btn btn--ghost",
      text: "Cancel",
      attrs: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => modalHandle?.close());

    modalHandle = openModal({
      title: `Edit Walking Log — ${formatIsoDate(entry.date)}`,
      subtitle: "Correct steps, walking duration, or distance.",
      body: [
        createElement("div", {
          className: "form-stack",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", { className: "form-label", text: "Steps" }),
                stepsInput
              ]
            }),
            createElement("div", {
              className: "card-grid card-grid--two",
              children: [
                createElement("div", {
                  className: "form-group",
                  children: [
                    createElement("label", { className: "form-label", text: "Duration (minutes)" }),
                    durInput
                  ]
                }),
                createElement("div", {
                  className: "form-group",
                  children: [
                    createElement("label", { className: "form-label", text: "Distance (km)" }),
                    distInput
                  ]
                })
              ]
            }),
            errEl
          ]
        })
      ],
      footerActions: [cancelBtn, saveBtn]
    });
  }

  function render() {
    clearElement(root);
    const profile = getUserProfile();
    const todayRecord = getTodayWalkingRecord();
    const currentSteps = todayRecord ? todayRecord.steps : 0;
    const goalDisabled = isStepGoalDisabled();
    const caps = detectDeviceCapabilities();
    const devicePrefs = getDeviceIntegrationPrefs();

    const header = createElement("section", {
      className: "studio-banner grid-12",
      children: [
        createElement("div", {
          className: "col-span-7 page-header mb-0",
          children: [
            createElement("span", { className: "page-eyebrow", text: "Smart Walking Tracker" }),
            createElement("h1", { text: "Walking & Daily Steps" }),
            createElement("p", {
              className: "page-subtitle",
              text: caps.healthConnectAvailable
                ? "Connected to native step source or manual step logs with duplicate prevention."
                : "Manual step & session tracking active. Automatic OS step sensors are unavailable in web browsers without an Android Health Connect native build."
            })
          ]
        }),
        createElement("div", {
          className: "col-span-5 studio-banner__media",
          children: [
            createElement("img", {
              attrs: {
                src: "./assets/images/walking-outdoor.jpg",
                alt: "Outdoor brisk walking path scene",
                loading: "eager"
              }
            }),
            createElement("span", {
              className: "photo-chip",
              text: goalDisabled
                ? "STEP GOAL PAUSED"
                : `TARGET · ${formatNumber(profile.dailyStepTarget)} STEPS/DAY`
            })
          ]
        })
      ]
    });

    root.append(header);

    if (!profile.includeWalking) {
      root.append(
        createEmptyState({
          title: "Walking Is Currently Skipped in Settings",
          description:
            "Re-enable daily walking anytime to track steps, walking sessions, and walking milestones alongside your workouts.",
          actionLabel: "Include Walking in Plan",
          onAction: () => {
            setWalkingPreference(true);
            showToast("Walking included in your daily plan.");
            render();
          }
        })
      );
      return;
    }

    // ---- Automatic Device Step Sync Banner / Card ----
    const autoSyncActions = [];
    if (!devicePrefs.enabled) {
      const optBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Grant / Opt In Device Sync",
        attrs: { type: "button" }
      });
      optBtn.addEventListener("click", async () => {
        await optInDeviceIntegration({ steps: true, walks: true, activeMinutes: false });
        showToast("Saved device sync permission preference.");
        render();
      });
      autoSyncActions.push(optBtn);
    } else {
      const refreshBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Refresh Automatic Steps",
        attrs: { type: "button" }
      });
      refreshBtn.addEventListener("click", async () => {
        const res = await readTodayStepsFromSupportedSource();
        if (!res.ok) {
          showToast(res.error || "Automatic step sync unavailable.", "error");
        } else {
          reconcileAutomaticSteps(res.steps);
          showToast(`Synced ${formatNumber(res.steps)} automatic steps (no double counting).`);
          render();
        }
      });
      const disconnectBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Disconnect Source",
        attrs: { type: "button" }
      });
      disconnectBtn.addEventListener("click", async () => {
        await disconnectDeviceIntegration();
        showToast("Disconnected automatic step integration.");
        render();
      });
      autoSyncActions.push(refreshBtn, disconnectBtn);
    }

    const syncBanner = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("h2", { className: "card-title", text: "Automatic Step Source" }),
                createElement("p", { className: "card-meta", text: caps.summaryMessage })
              ]
            }),
            createElement("span", {
              className: caps.healthConnectAvailable && devicePrefs.enabled ? "badge" : "badge badge--muted",
              text: caps.healthConnectAvailable
                ? devicePrefs.enabled
                  ? "Connected"
                  : "Permission Needed"
                : "Manual Mode"
            })
          ]
        }),
        createElement("p", {
          className: "card-meta",
          text: todayRecord?.lastSyncedAt
            ? `Last automatic sync: ${new Date(todayRecord.lastSyncedAt).toLocaleString()}`
            : `Last automatic sync: Not connected (${devicePrefs.lastStatusMessage})`
        }),
        createElement("div", { className: "btn-group", children: autoSyncActions })
      ]
    });

    // ---- Daily Step Progress Card ----
    const targetVal = goalDisabled ? Math.max(currentSteps, 1) : profile.dailyStepTarget;
    const remaining = goalDisabled ? 0 : Math.max(0, profile.dailyStepTarget - currentSteps);
    const sourceBadgeText =
      todayRecord?.source === "automatic" ? "Source: Automatic" : "Source: Manual";

    const progressCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h2", { className: "card-title", text: "Today's Walking Progress" }),
            createElement("span", {
              className: todayRecord ? "badge" : "badge badge--muted",
              text: todayRecord ? sourceBadgeText : "Not Logged Yet"
            })
          ]
        }),
        createElement("div", {
          className: "progress-ring-wrap",
          children: [
            createProgressRing({
              value: currentSteps,
              max: targetVal,
              label: goalDisabled ? "steps today" : "of daily goal"
            }),
            createElement("div", {
              className: "progress-ring-stats",
              children: [
                createElement("ul", {
                  className: "info-list",
                  children: [
                    createElement("li", {
                      className: "info-list-item",
                      children: [
                        createElement("span", { className: "info-label", text: "Today's Steps" }),
                        createElement("span", {
                          className: "info-value",
                          text: `${formatNumber(currentSteps)} steps`
                        })
                      ]
                    }),
                    createElement("li", {
                      className: "info-list-item",
                      children: [
                        createElement("span", { className: "info-label", text: "Daily Target" }),
                        createElement("span", {
                          className: "info-value",
                          text: goalDisabled
                            ? "Disabled (Free walking)"
                            : `${formatNumber(profile.dailyStepTarget)} steps`
                        })
                      ]
                    }),
                    createElement("li", {
                      className: "info-list-item",
                      children: [
                        createElement("span", { className: "info-label", text: "Remaining" }),
                        createElement("span", {
                          className: "info-value",
                          text: goalDisabled
                            ? "Flexible"
                            : remaining === 0
                              ? "Goal Reached!"
                              : `${formatNumber(remaining)} steps`
                        })
                      ]
                    }),
                    ...(todayRecord && (todayRecord.durationMinutes > 0 || todayRecord.distanceKm > 0)
                      ? [
                          createElement("li", {
                            className: "info-list-item",
                            children: [
                              createElement("span", { className: "info-label", text: "Duration / Distance" }),
                              createElement("span", {
                                className: "info-value",
                                text: `${todayRecord.durationMinutes || 0} min · ${todayRecord.distanceKm || 0} km`
                              })
                            ]
                          })
                        ]
                      : [])
                  ]
                })
              ]
            })
          ]
        })
      ]
    });

    // ---- Manual Step Entry + Add Walking Session Card ----
    const stepField = createFormField({
      id: "manual-steps-input",
      label: "Update Today's Total Steps",
      type: "number",
      value: currentSteps > 0 ? currentSteps : "",
      placeholder: `e.g. ${profile.dailyStepTarget}`,
      hint: "Enter daily step total (0 to 100,000).",
      min: 0,
      max: 100000
    });
    const saveStepsBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Save Today's Steps",
      attrs: { type: "submit" }
    });
    const stepForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [stepField.group, saveStepsBtn]
    });

    stepForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const check = validateStepCount(stepField.input.value);
      if (!check.valid) {
        setFieldError(stepField.input, stepField.errorEl, check.error);
        return;
      }
      setFieldError(stepField.input, stepField.errorEl, "");
      const savedEntry = recordDailySteps(check.value, getTodayIsoDate(), { source: "manual" });
      showToast(`Saved ${formatNumber(check.value)} steps for today.`);
      render();

      if (!goalDisabled && check.value >= profile.dailyStepTarget) {
        await triggerCompletionCelebration({
          eventType: "daily_goal",
          eventKey: `daily_goal:${savedEntry.date}:${profile.dailyStepTarget}`,
          taskName: `Daily Walking Goal (${formatNumber(profile.dailyStepTarget)} steps)`,
          nextPrompt: "You reached your comfortable daily walking goal!",
          continueLabel: "View Progress",
          breakLabel: "Take a Break",
          onContinue: () => {
            window.location.hash = "#progress";
          },
          onTakeBreak: () => {
            showToast("Walking goal logged and saved.");
          }
        });
      }
    });

    // Add Walking Session subform
    const sessStepsEl = createElement("input", {
      className: "form-control",
      attrs: { type: "number", min: "0", max: "100000", placeholder: "e.g. 2500", "aria-label": "Session steps" }
    });
    const sessDurEl = createElement("input", {
      className: "form-control",
      attrs: { type: "number", min: "0", max: "1440", placeholder: "Minutes (e.g. 25)", "aria-label": "Session duration minutes" }
    });
    const sessDistEl = createElement("input", {
      className: "form-control",
      attrs: { type: "number", min: "0", max: "300", step: "0.1", placeholder: "Distance km (e.g. 1.8)", "aria-label": "Session distance km" }
    });
    const addSessBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "+ Add Walking Session",
      attrs: { type: "button" }
    });
    addSessBtn.addEventListener("click", () => {
      const stepsVal = Number(sessStepsEl.value) || 0;
      const durVal = Number(sessDurEl.value) || 0;
      const distVal = Number(sessDistEl.value) || 0;
      if (stepsVal <= 0 && durVal <= 0 && distVal <= 0) {
        showToast("Enter steps, duration, or distance for the walking session.", "error");
        return;
      }
      addWalkingSession({
        steps: stepsVal,
        durationMinutes: durVal,
        distanceKm: distVal
      });
      showToast("Added walking session cleanly without double-counting.");
      render();
    });

    const entryCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Manual Step & Session Entry" }),
        stepForm,
        createElement("div", {
          className: "calendar-edit-panel",
          children: [
            createElement("strong", { text: "Add Walking Session (Duration & Distance)" }),
            createElement("div", {
              className: "library-filters",
              children: [sessStepsEl, sessDurEl, sessDistEl]
            }),
            addSessBtn
          ]
        })
      ]
    });

    // ---- Flexible Daily Step Goal Settings ----
    const goalField = createFormField({
      id: "daily-step-goal-input",
      label: "Customize Daily Step Target",
      type: "number",
      value: profile.dailyStepTarget,
      placeholder: "6000",
      hint: "Suggested: 3,000, 6,000, or 10,000 steps — optional and pressure-free.",
      min: 1000,
      max: 50000
    });

    const presetButtons = SUGGESTED_STEP_GOALS.map((preset) => {
      const btn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: preset.label,
        attrs: { type: "button" }
      });
      btn.addEventListener("click", () => {
        setStepGoalDisabled(false);
        setDailyStepGoal(preset.value);
        showToast(`Daily step target set to ${formatNumber(preset.value)} steps.`);
        render();
      });
      return btn;
    });

    const saveGoalBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Save Target",
      attrs: { type: "submit" }
    });

    const toggleGoalBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: goalDisabled ? "Re-Enable Step Goal" : "Disable Step Goal",
      attrs: { type: "button" }
    });
    toggleGoalBtn.addEventListener("click", () => {
      setStepGoalDisabled(!goalDisabled);
      showToast(goalDisabled ? "Step goal enabled." : "Step goal disabled — log walks freely anytime.");
      render();
    });

    const goalForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        goalField.group,
        createElement("div", { className: "btn-group", children: presetButtons }),
        createElement("div", {
          className: "btn-group",
          children: [saveGoalBtn, toggleGoalBtn]
        })
      ]
    });

    goalForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const check = validateStepGoal(goalField.input.value);
      if (!check.valid) {
        setFieldError(goalField.input, goalField.errorEl, check.error);
        return;
      }
      setFieldError(goalField.input, goalField.errorEl, "");
      setStepGoalDisabled(false);
      setDailyStepGoal(check.value);
      showToast(`Daily step goal set to ${formatNumber(check.value)}.`);
      render();
    });

    const goalCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Flexible Daily Target" }),
        goalForm
      ]
    });

    // ---- Weekly / Monthly Walking History & Editable Logs ----
    const periodTabs = createElement("div", { className: "tab-group" });
    for (const p of [
      { id: "week", label: "Weekly" },
      { id: "month", label: "Monthly" }
    ]) {
      const btn = createElement("button", {
        className: "tab-btn",
        text: p.label,
        attrs: { type: "button", "aria-pressed": String(historyPeriod === p.id) }
      });
      btn.addEventListener("click", () => {
        historyPeriod = p.id;
        render();
      });
      periodTabs.append(btn);
    }

    const chartSeries =
      historyPeriod === "month" ? getMonthlyWalkingSeries() : getWeeklyWalkingSeries();
    const weeklySummary = getWeeklyWalkingSummary();
    const chartMax = Math.max(
      profile.dailyStepTarget,
      ...chartSeries.map((d) => d.steps),
      1000
    );

    const allLogs = Object.values(getAllWalkingLogs())
      .filter((l) => l && typeof l.date === "string")
      .sort((a, b) => b.date.localeCompare(a.date));

    const recentLogsList =
      allLogs.length > 0
        ? createElement("ul", {
            className: "info-list",
            children: allLogs.slice(0, 10).map((entry) => {
              const editBtn = createElement("button", {
                className: "btn btn--ghost btn--sm",
                text: "Edit",
                attrs: { type: "button" }
              });
              editBtn.addEventListener("click", () => openEditWalkModal(entry));
              return createElement("li", {
                className: "info-list-item",
                children: [
                  createElement("span", {
                    className: "info-label",
                    text: `${formatIsoDate(entry.date)} · ${formatNumber(entry.steps)} steps (${entry.source === "automatic" ? "Automatic" : "Manual"})`
                  }),
                  editBtn
                ]
              });
            })
          })
        : createElement("p", {
            className: "card-meta",
            text: "No walking history recorded yet."
          });

    const historyCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("h2", { className: "card-title", text: "Walking History" }),
                createElement("p", {
                  className: "card-meta",
                  text: `7-day total: ${formatNumber(weeklySummary.totalSteps)} steps · ${weeklySummary.daysLogged} active day(s)`
                })
              ]
            }),
            periodTabs
          ]
        }),
        createWeeklyBarChart({ items: chartSeries, maxValue: chartMax }),
        recentLogsList
      ]
    });

    // ---- Walking Milestones Card ----
    const milestones = getWalkingMilestones();
    const milestonesCard = createElement("article", {
      className: "card",
      children: [
        createElement("h2", { className: "card-title", text: "Personal Walking Milestones" }),
        createElement("div", {
          className: "card-grid card-grid--two",
          children: milestones.map((m) =>
            createElement("div", {
              className: m.unlocked
                ? "achievement-card"
                : "achievement-card achievement-card--locked",
              children: [
                createElement("div", {
                  className: "card-header",
                  children: [
                    createElement("strong", { text: m.title }),
                    createElement("span", {
                      className: m.unlocked ? "badge" : "badge badge--muted",
                      text: m.unlocked ? "Unlocked" : "In Progress"
                    })
                  ]
                }),
                createElement("p", { className: "metric-sub", text: m.description })
              ]
            })
          )
        })
      ]
    });

    root.append(
      syncBanner,
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [progressCard, entryCard]
      }),
      createSectionHeading("Goal, History & Milestones"),
      createElement("section", {
        className: "card-grid card-grid--two",
        children: [goalCard, historyCard]
      }),
      milestonesCard
    );
  }

  render();
  return root;
}
