/**
 * AVERO — Personalized Home Dashboard
 * By RaynTech
 */

import { createMetricCard, createSectionHeading, createWorkoutCard } from "../components/card.js";
import { triggerCompletionCelebration } from "../components/completion-popup.js";
import { createEmptyState } from "../components/emptyState.js";
import { createMilestoneReviewBanners, openExperienceReviewModal } from "../components/experience-review-modal.js";
import { openModal } from "../components/modal.js";
import {
  createProgressBar,
  createProgressRing,
  createWeeklyBarChart
} from "../components/progress.js";
import { showToast } from "../components/toast.js";
import { PLAN_DURATIONS } from "../data/workout-plans.js";
import { installService } from "../pwa/install.service.js";
import { evaluateAchievements } from "../services/achievement.service.js";
import { getAnalyticsOverview } from "../services/analytics.service.js";
import { getTodayEnergyCheckin } from "../services/checkin.service.js";
import { getLocalWorkoutHistory } from "../services/cloud-sync.service.js";
import {
  getNotificationSettings,
  getUpcomingEnabledReminders
} from "../services/notification.service.js";
import {
  DASHBOARD_CARD_CATALOG,
  getDashboardLayout,
  moveDashboardCardToTarget,
  reorderDashboardCard,
  restoreDefaultDashboardLayout,
  saveDashboardLayout,
  toggleDashboardCardHidden
} from "../services/dashboard.service.js";
import {
  getExperienceProgressSummary,
  getReviewHistory
} from "../services/experience-review.service.js";
import { getStoredImage, IMAGE_SLOTS } from "../services/image-storage.service.js";
import { formatDurationLabel, getUserProfile } from "../services/profile.service.js";
import { getAllStretchingLogs } from "../services/stretching.service.js";
import {
  getAllWalkingLogs,
  getTodayWalkingRecord,
  getWeeklyWalkingSummary,
  recordDailySteps
} from "../services/walking.service.js";
import {
  buildWorkoutSession,
  getDurationBreakdown,
  getTodayAndNextActivity,
  getTrainingEnvironment,
  getWeeklyScheduleWithStatus,
  saveActiveSession
} from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatDisplayDate, formatIsoDate, getTimeGreeting } from "../utils/date.js";
import { formatNumber } from "../utils/helpers.js";
import { validateStepCount } from "../utils/validation.js";

function openTodayWorkoutModal(workout, profile) {
  const closeBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Close",
    attrs: { type: "button" }
  });

  if (workout.isRest) {
    const modal = openModal({
      title: `${workout.day} — ${workout.focus}`,
      subtitle: "Rest & Recovery",
      body: [createElement("p", { text: workout.summary })],
      footerActions: [closeBtn]
    });
    closeBtn.addEventListener("click", () => modal.close());
    return;
  }

  const built = buildWorkoutSession({
    day: workout.day,
    focus: workout.focus,
    durationMinutes: profile.preferredDuration,
    experience: profile.experience,
    equipment: profile.equipment,
    ownedBasicEquipment: profile.ownedBasicEquipment,
    mobilityComfort: profile.mobilityComfort
  });

  const startBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Start Session",
    attrs: { type: "button" }
  });

  const modal = openModal({
    title: `${workout.day} — ${workout.focus}`,
    subtitle: `${built.exercises.length} exercises · ${profile.preferredDuration} min available`,
    body: [
      createElement("p", { text: workout.summary }),
      createElement("p", {
        className: "card-meta",
        text: `Includes ${built.breakdown.warmup} min warm-up, ${built.breakdown.main} min main work & rest, and ${built.breakdown.cooldown} min cool-down.`
      })
    ],
    footerActions: [closeBtn, startBtn]
  });

  closeBtn.addEventListener("click", () => modal.close());
  startBtn.addEventListener("click", () => {
    saveActiveSession(built);
    modal.close();
    window.location.hash = "#session";
  });
}

function openCustomizeDashboardModal(onLayoutUpdated) {
  let layout = getDashboardLayout();
  let draggedId = null;

  const listContainer = createElement("div", { className: "form-stack" });

  function renderList() {
    clearElement(listContainer);
    const catalogById = new Map(DASHBOARD_CARD_CATALOG.map((c) => [c.id, c]));

    layout.order.forEach((cardId, idx) => {
      const meta = catalogById.get(cardId);
      if (!meta) return;
      const isVisible = !layout.hiddenIds.includes(cardId);

      const visCheck = createElement("input", {
        attrs: {
          type: "checkbox",
          id: `dash-vis-${cardId}`,
          "aria-label": `Show ${meta.title}`
        }
      });
      visCheck.checked = isVisible;
      visCheck.addEventListener("change", () => {
        layout.hiddenIds = toggleDashboardCardHidden(layout.hiddenIds, cardId);
      });

      const upBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Up",
        attrs: { type: "button", ...(idx === 0 ? { disabled: "true" } : {}) }
      });
      upBtn.addEventListener("click", () => {
        layout.order = reorderDashboardCard(layout.order, cardId, -1);
        renderList();
      });

      const downBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Down",
        attrs: {
          type: "button",
          ...(idx === layout.order.length - 1 ? { disabled: "true" } : {})
        }
      });
      downBtn.addEventListener("click", () => {
        layout.order = reorderDashboardCard(layout.order, cardId, 1);
        renderList();
      });

      const row = createElement("div", {
        className: "notice-banner",
        attrs: { draggable: "true", "data-card-id": cardId },
        children: [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("label", {
                className: "achievement-header-left",
                attrs: { for: `dash-vis-${cardId}` },
                children: [
                  visCheck,
                  createElement("div", {
                    children: [
                      createElement("strong", { text: `${idx + 1}. ${meta.title}` }),
                      createElement("p", { className: "card-meta", text: meta.description })
                    ]
                  })
                ]
              }),
              createElement("div", { className: "btn-group", children: [upBtn, downBtn] })
            ]
          })
        ]
      });

      row.addEventListener("dragstart", () => {
        draggedId = cardId;
      });
      row.addEventListener("dragover", (e) => {
        e.preventDefault();
      });
      row.addEventListener("drop", (e) => {
        e.preventDefault();
        if (draggedId && draggedId !== cardId) {
          layout.order = moveDashboardCardToTarget(layout.order, draggedId, cardId);
          draggedId = null;
          renderList();
        }
      });

      listContainer.append(row);
    });
  }

  renderList();

  let modalHandle = null;

  const restoreBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Restore Default",
    attrs: { type: "button" }
  });
  restoreBtn.addEventListener("click", async () => {
    layout = await restoreDefaultDashboardLayout();
    showToast("Dashboard restored to default order.");
    onLayoutUpdated();
    modalHandle?.close();
  });

  const saveBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Save Layout",
    attrs: { type: "button" }
  });
  saveBtn.addEventListener("click", async () => {
    await saveDashboardLayout(layout);
    showToast("Dashboard layout saved.");
    onLayoutUpdated();
    modalHandle?.close();
  });

  const cancelBtn = createElement("button", {
    className: "btn btn--secondary",
    text: "Cancel",
    attrs: { type: "button" }
  });
  cancelBtn.addEventListener("click", () => modalHandle?.close());

  modalHandle = openModal({
    title: "Customize Dashboard",
    subtitle: "Reorder with Up/Down or drag cards, and toggle which cards appear on Home.",
    body: [listContainer],
    footerActions: [restoreBtn, cancelBtn, saveBtn]
  });
}

/**
 * Render the personalized Home Dashboard using actual saved user data.
 * @returns {HTMLElement}
 */
export function renderHomePage() {
  const now = new Date();
  const profile = getUserProfile();
  const history = getLocalWorkoutHistory();
  const schedule = getWeeklyScheduleWithStatus(profile, history);
  const { todayEntry, nextEntry } = getTodayAndNextActivity(schedule, now);
  const breakdown = getDurationBreakdown(profile.preferredDuration);
  const todayStepsRecord = getTodayWalkingRecord();
  const todaySteps = todayStepsRecord ? todayStepsRecord.steps : 0;
  const walkingSummary = getWeeklyWalkingSummary();
  const todayEnergy = getTodayEnergyCheckin();
  const notifSettings = getNotificationSettings();
  const upcomingReminders = getUpcomingEnabledReminders(notifSettings, profile);

  const greetingName = profile.name ? `, ${profile.name}` : "";
  const planObj =
    PLAN_DURATIONS.find((p) => p.id === profile.planDuration) || PLAN_DURATIONS[0];

  const heroMediaWrap = createElement("div", {
    className: "col-span-5 studio-banner__media",
    children: [
      createElement("img", {
        attrs: {
          src: "./assets/images/hero-strength.jpg",
          alt: "Strength studio training background",
          loading: "eager"
        }
      }),
      createElement("span", {
        className: "photo-chip",
        text: todayEntry.isRest
          ? "RECOVERY · STAY CONSISTENT"
          : `TODAY · ${todayEntry.focus.toUpperCase()}`
      })
    ]
  });

  const header = createElement("section", {
    className: "dashboard-hero-bg studio-banner",
    children: [
      createElement("div", {
        className: "dashboard-hero-bg__scrim grid-12 mb-0",
        children: [
          createElement("div", {
            className: "col-span-7 page-header mb-0",
            children: [
              createElement("span", {
                className: "page-eyebrow",
                text: formatDisplayDate(now)
              }),
              createElement("h1", { text: `${getTimeGreeting(now)}${greetingName}` }),
              createElement("p", {
                className: "page-subtitle",
                text: `${planObj.label} consistency plan · ${formatDurationLabel(profile.preferredDuration)}/day (${breakdown.warmup} min warm-up, ${breakdown.main} min main, ${breakdown.cooldown} min cool-down).`
              }),
              createElement("div", {
                className: "badge-row mt-space-2",
                children: [
                  createElement("span", {
                    className: "badge",
                    text: `${history.length} Sessions Completed`
                  }),
                  createElement("span", {
                    className: "badge badge--muted",
                    text: getTrainingEnvironment(profile) === "gym" ? "Gym Mode" : "Home Mode"
                  })
                ]
              })
            ]
          }),
          heroMediaWrap
        ]
      })
    ]
  });

  getStoredImage(IMAGE_SLOTS.DASHBOARD_BACKGROUND).then((bgUrl) => {
    if (bgUrl) {
      header.classList.add("dashboard-hero-bg--has-image");
      header.style.backgroundImage = `url("${bgUrl}")`;
      heroMediaWrap.hidden = true;
    }
  });

  const quickActions = createElement("div", {
    className: "btn-group",
    children: [
      createElement("a", {
        className: "btn btn--primary",
        text: "Open Workouts",
        attrs: { href: "#workouts" }
      }),
      createElement("a", {
        className: "btn btn--secondary",
        text: "Edit Plan",
        attrs: { href: "#edit-plan" }
      }),
      ...(profile.includeWalking
        ? [
            createElement("a", {
              className: "btn btn--secondary",
              text: "Log Walking Steps",
              attrs: { href: "#activity" }
            })
          ]
        : []),
      createElement("a", {
        className: "btn btn--ghost",
        text: "Plan & Reminders",
        attrs: { href: "#settings" }
      })
    ]
  });

  // Plan empty state & due Monthly / Halfway review notifications
  const planNoticeNodes = [...createMilestoneReviewBanners(profile)];
  if (profile.planStatus !== "active") {
    planNoticeNodes.push(
      createEmptyState({
        title:
          profile.planStatus === "paused"
            ? "Your Consistency Plan Is Paused"
            : "Start Your Consistency Plan",
        description:
          "Select a 6-month or 1-year activity plan in Settings to set your active start and end horizon.",
        actionLabel: "Open Plan Settings",
        onAction: () => {
          window.location.hash = "#settings";
        }
      })
    );
  }

  // Metric cards based strictly on actual saved info
  const metricCards = [];

  if (profile.includeWalking) {
    const pct = Math.min(
      100,
      Math.round((todaySteps / profile.dailyStepTarget) * 100)
    );
    metricCards.push(
      createMetricCard({
        title: "Walking Progress",
        value: `${formatNumber(todaySteps)} steps`,
        subtitle: `Goal: ${formatNumber(profile.dailyStepTarget)} steps (${pct}%) · 7-day total: ${formatNumber(walkingSummary.totalSteps)}`,
        badgeText: todayStepsRecord ? "Logged Today" : "Manual Entry",
        badgeVariant: todayStepsRecord ? "accent" : "muted",
        extra: [
          createProgressBar({
            value: todaySteps,
            max: profile.dailyStepTarget,
            ariaLabel: "Today's walking progress"
          })
        ]
      })
    );
  } else {
    metricCards.push(
      createMetricCard({
        title: "Walking Plan",
        value: "Skipped",
        subtitle: "Walking is currently excluded from your plan. You can enable it anytime in Settings.",
        badgeText: "Optional",
        badgeVariant: "muted"
      })
    );
  }

  metricCards.push(
    createMetricCard({
      title: "Next Scheduled Activity",
      value: nextEntry ? nextEntry.day : "Flexible",
      subtitle: nextEntry
        ? `${nextEntry.focus} (${nextEntry.plannedDuration} min)`
        : "Update your weekly schedule in Workouts.",
      badgeText: nextEntry ? nextEntry.completionStatus : "Ready",
      badgeVariant: "muted"
    })
  );

  const activeReminders = upcomingReminders.map((r) => `${r.title.replace(" Reminder", "")} (${r.time})`);

  metricCards.push(
    createMetricCard({
      title: "Upcoming Reminders",
      value: activeReminders.length > 0 ? `${activeReminders.length} Active` : "Off",
      subtitle:
        activeReminders.length > 0
          ? `${activeReminders.slice(0, 2).join(" · ")} (${notifSettings.timezone})`
          : "Configure daily workout, walking, stretching, and review reminders in Settings.",
      badgeText: activeReminders.length > 0 ? "Scheduled" : "Disabled",
      badgeVariant: activeReminders.length > 0 ? "accent" : "muted"
    })
  );

  const upcomingRemindersCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("h2", { className: "card-title", text: "Upcoming Reminders" }),
              createElement("p", {
                className: "card-meta",
                text: `Timezone: ${notifSettings.timezone} · Triggers cleanly while AVERO is open.`
              })
            ]
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Notification Settings",
            attrs: { href: "#settings" }
          })
        ]
      }),
      upcomingReminders.length > 0
        ? createElement("ul", {
            className: "info-list",
            children: upcomingReminders.map((rem) =>
              createElement("li", {
                className: "info-list-item",
                children: [
                  createElement("span", {
                    className: "info-label",
                    text: `${rem.title} (${rem.scheduleLabel})`
                  }),
                  createElement("span", {
                    className: "badge",
                    text: `${rem.time} · ${rem.soundLabel}`
                  })
                ]
              })
            )
          })
        : createEmptyState({
            title: "No Active Reminders Scheduled",
            description:
              "Set up optional workout, walking, stretching, weekly review, or motivation reminders in Settings.",
            actionLabel: "Configure Reminders",
            onAction: () => {
              window.location.hash = "#settings";
            }
          })
    ]
  });

  // Plan timeline & Experience progress card
  const stretchLogs = getAllStretchingLogs();
  const expSummary = getExperienceProgressSummary(
    profile,
    history,
    stretchLogs,
    getReviewHistory()
  );
  const homeReviewBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Review Experience Level",
    attrs: { type: "button" }
  });
  homeReviewBtn.addEventListener("click", () => {
    openExperienceReviewModal({
      reviewType: expSummary.dueReviews[0]?.type || "manual",
      onPlanUpdated: () => window.location.reload()
    });
  });

  const planSummaryCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Active Plan & Experience Overview" }),
          createElement("span", {
            className: profile.planStatus === "active" ? "badge" : "badge badge--muted",
            text: profile.planStatus === "active" ? `${expSummary.experienceLevel} · ${planObj.label}` : profile.planStatus
          })
        ]
      }),
      createElement("ul", {
        className: "info-list",
        children: [
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Start Date" }),
              createElement("span", {
                className: "info-value",
                text: formatIsoDate(profile.planStartDate)
              })
            ]
          }),
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Next Plan Review" }),
              createElement("span", {
                className: "info-value",
                text: expSummary.nextReviewDateIso
                  ? `${expSummary.nextReviewLabel} (${formatIsoDate(expSummary.nextReviewDateIso)})`
                  : expSummary.nextReviewLabel
              })
            ]
          }),
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Completed Workouts" }),
              createElement("span", {
                className: "info-value",
                text: String(expSummary.completedWorkoutsCount)
              })
            ]
          }),
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: "Completed Stretching Sessions" }),
              createElement("span", {
                className: "info-value",
                text: String(expSummary.completedStretchingCount)
              })
            ]
          })
        ]
      }),
      createElement("div", {
        className: "btn-group mt-space-3",
        children: [
          homeReviewBtn,
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Full Progress Dashboard",
            attrs: { href: "#progress" }
          })
        ]
      })
    ]
  });

  // Weekly workout overview card (real completion status)
  const weeklyOverviewCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Weekly Workout Overview" }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Full Schedule",
            attrs: { href: "#workouts" }
          })
        ]
      }),
      createElement("ul", {
        className: "info-list",
        children: schedule.map((dayItem) =>
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", {
                className: "info-label",
                text: `${dayItem.shortDay} · ${dayItem.focus}`
              }),
              createElement("span", {
                className: dayItem.isCompleted ? "badge" : "badge badge--muted",
                text: dayItem.completionStatus
              })
            ]
          })
        )
      })
    ]
  });

  // Completed activities section
  const completedSection =
    history.length > 0
      ? createElement("article", {
          className: "card",
          children: [
            createElement("h2", {
              className: "card-title",
              text: "Recent Completed Activities"
            }),
            createElement("ul", {
              className: "info-list",
              children: history.slice(0, 5).map((entry) =>
                createElement("li", {
                  className: "info-list-item",
                  children: [
                    createElement("span", {
                      className: "info-label",
                      text: `${entry.day} — ${entry.focus}`
                    }),
                    createElement("span", {
                      className: "info-value",
                      text: `${entry.completedExercises}/${entry.totalExercises} exercises`
                    })
                  ]
                })
              )
            })
          ]
        })
      : createEmptyState({
          title: "No Completed Workouts Yet",
          description:
            "Start today's workout when you're ready. Your real completed sessions will appear here automatically.",
          actionLabel: "Go to Workouts",
          onAction: () => {
            window.location.hash = "#workouts";
          }
        });

  // Optional dismissible Install AVERO card when browser prompt is available
  const installPromptNodes = [];
  if (installService.shouldShowBanner()) {
    const installBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Install AVERO",
      attrs: { type: "button" }
    });
    const dismissBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Not now",
      attrs: { type: "button" }
    });
    const cardEl = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("h2", { className: "card-title", text: "Install AVERO App" }),
                createElement("p", {
                  className: "card-meta",
                  text: "Launch directly from your home screen with offline access to exercises and timer."
                })
              ]
            }),
            createElement("div", {
              className: "btn-group",
              children: [installBtn, dismissBtn]
            })
          ]
        })
      ]
    });

    installBtn.addEventListener("click", async () => {
      const res = await installService.promptInstall();
      if (res.outcome === "accepted") {
        showToast("AVERO installed.");
      }
      cardEl.remove();
    });

    dismissBtn.addEventListener("click", () => {
      installService.dismissPromptBanner();
      cardEl.remove();
    });

    installPromptNodes.push(cardEl);
  }

  // Build customizable dashboard cards cleanly
  const walkingLogs = getAllWalkingLogs();
  const weeklyAnalytics = getAnalyticsOverview(history, walkingLogs, profile, "week");
  const achievements = evaluateAchievements(history, walkingLogs, profile);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const customizeBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Customize Dashboard",
    attrs: { type: "button" }
  });

  const walkingProgressCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Walking Activity Progress" }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Open Activity",
            attrs: { href: "#activity" }
          })
        ]
      }),
      profile.includeWalking
        ? createElement("div", {
            className: "form-stack",
            children: [
              createElement("p", {
                className: "card-meta",
                text: `7-day manual total: ${formatNumber(walkingSummary.totalSteps)} steps across ${walkingSummary.daysLogged} active day(s). Daily target: ${formatNumber(profile.dailyStepTarget)} steps.`
              }),
              createProgressBar({
                value: todaySteps,
                max: profile.dailyStepTarget,
                ariaLabel: "Today's step goal progress"
              })
            ]
          })
        : createElement("p", {
            className: "card-meta",
            text: "Walking tracking is currently excluded. Enable walking anytime in Settings."
          })
    ]
  });

  const upcomingWorkoutsCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Upcoming Workouts" }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Smart Calendar",
            attrs: { href: "#progress" }
          })
        ]
      }),
      createElement("ul", {
        className: "info-list",
        children: schedule
          .filter((d) => !d.isRest && !d.isCompleted)
          .slice(0, 4)
          .map((d) =>
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", {
                  className: "info-label",
                  text: `${d.day} — ${d.focus}`
                }),
                createElement("span", {
                  className: "info-value",
                  text: `${d.plannedDuration} min`
                })
              ]
            })
          )
      })
    ]
  });

  const workoutChartMax = Math.max(
    1,
    ...weeklyAnalytics.workoutChartBuckets.map((b) => b.steps)
  );
  const progressChartsCard = createElement("article", {
    className: "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Weekly Activity Chart" }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Full Insights",
            attrs: { href: "#progress" }
          })
        ]
      }),
      createWeeklyBarChart({
        items: weeklyAnalytics.workoutChartBuckets,
        maxValue: workoutChartMax,
        unit: "sessions"
      })
    ]
  });

  const achievementsSummaryCard = createElement("article", {
    className: unlockedCount > 0 ? "card card--spotlight" : "card",
    children: [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("h2", { className: "card-title", text: "Milestones & Achievements" }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: `${unlockedCount}/${achievements.length} Earned`,
            attrs: { href: "#progress" }
          })
        ]
      }),
      createElement("div", {
        className: "tag-list",
        children: achievements.slice(0, 5).map((ach) =>
          createElement("span", {
            className: ach.unlocked ? "badge" : "badge badge--muted",
            text: `${ach.icon || "🏅"} ${ach.title}`
          })
        )
      })
    ]
  });

  // Build Today's Dual Daily Goals spotlight (Daily Workout + Daily Walking + Inline Step Entry)
  const dualGoalsMount = createElement("section", {
    className: "form-stack",
    attrs: { "aria-label": "Today's dual daily goals" }
  });

  function renderDualGoalsSection() {
    clearElement(dualGoalsMount);
    const liveProfile = getUserProfile();
    const liveWalkRec = getTodayWalkingRecord();
    const liveSteps = liveWalkRec ? liveWalkRec.steps : 0;
    const stepTarget = liveProfile.dailyStepTarget || 6000;
    const stepsRemaining = Math.max(0, stepTarget - liveSteps);
    const activeEnv = getTrainingEnvironment(liveProfile);

    // Goal 1: Daily Workout Goal
    const openWorkoutBtn = createElement("button", {
      className: todayEntry.isCompleted ? "btn btn--secondary btn--sm" : "btn btn--primary btn--sm",
      text: todayEntry.isRest
        ? "Explore Rest & Recovery"
        : todayEntry.isCompleted
          ? "View Completed Details"
          : "Start Daily Workout",
      attrs: { type: "button" }
    });
    openWorkoutBtn.addEventListener("click", () => {
      if (todayEntry.isRest) {
        window.location.hash = "#recovery";
      } else {
        openTodayWorkoutModal(todayEntry, liveProfile);
      }
    });

    const dailyWorkoutGoalCard = createElement("article", {
      className: "card card--spotlight",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("span", { className: "page-eyebrow", text: "Daily Goal 1 · Workout" }),
                createElement("h2", { className: "card-title", text: todayEntry.focus })
              ]
            }),
            createElement("span", {
              className: todayEntry.isCompleted ? "badge" : "badge badge--muted",
              text: todayEntry.completionStatus
            })
          ]
        }),
        createElement("p", {
          className: "metric-sub",
          text: todayEntry.isRest
            ? "Planned rest day — light stretching or walking keeps momentum gently."
            : `${formatDurationLabel(liveProfile.preferredDuration)} target · ${activeEnv === "gym" ? "Gym Workout Mode" : "Home Workout Mode"}`
        }),
          createElement("div", {
            className: "tag-list",
            children: [
              createElement("span", {
                className: "badge badge--muted",
                text: activeEnv === "gym" ? "Gym Mode" : "Home Mode"
              }),
              ...(!todayEntry.isRest
                ? [
                    createElement("span", {
                      className: "badge badge--muted",
                      text: `${todayEntry.exerciseCount} exercises`
                    })
                  ]
                : []),
              ...(todayEnergy
                ? [
                    createElement("span", {
                      className: "badge",
                      text: `Energy: ${todayEnergy.moodLevel}`
                    })
                  ]
                : [])
            ]
          }),
          ...(todayEnergy
            ? [
                createElement("p", {
                  className: "card-meta",
                  text: `Recovery feedback: ${todayEnergy.suggestion}`
                })
              ]
            : []),
        createElement("div", { className: "btn-group", children: [openWorkoutBtn] })
      ]
    });

    // Goal 2: Daily Walking Goal + Inline Quick Entry
    const dashStepsInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "number",
        id: "dashboard-steps-input",
        min: "0",
        max: "100000",
        placeholder: `e.g. ${stepTarget}`,
        value: liveSteps > 0 ? String(liveSteps) : "",
        "aria-label": "How many steps did you walk today?"
      }
    });
    const dashStepErr = createElement("p", { className: "form-error", attrs: { role: "alert" } });

    const dashSaveStepsBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Record Steps",
      attrs: { type: "submit" }
    });

    const inlineStepForm = createElement("form", {
      className: "form-stack",
      attrs: { novalidate: "true" },
      children: [
        createElement("div", {
          className: "form-row",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  attrs: { for: "dashboard-steps-input" },
                  text: "Steps Actually Walked Today"
                }),
                dashStepsInput
              ]
            }),
            dashSaveStepsBtn
          ]
        }),
        dashStepErr
      ]
    });

    inlineStepForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const check = validateStepCount(dashStepsInput.value);
      if (!check.valid) {
        dashStepErr.textContent = check.error;
        return;
      }
      dashStepErr.textContent = "";
      const savedEntry = recordDailySteps(check.value);
      showToast(`Saved ${formatNumber(check.value)} steps for today!`);
      renderDualGoalsSection();

      if (check.value >= stepTarget) {
        await triggerCompletionCelebration({
          eventType: "daily_goal",
          eventKey: `daily_goal:${savedEntry.date}:${stepTarget}`,
          taskName: `Daily Walking Goal (${formatNumber(stepTarget)} steps)`,
          nextPrompt: "Great stride! You reached today's walking goal.",
          continueLabel: "View Walking Dashboard",
          breakLabel: "Stay on Home",
          onContinue: () => {
            window.location.hash = "#activity";
          },
          onTakeBreak: () => {
            renderDualGoalsSection();
          }
        });
      }
    });

    const dailyWalkingGoalCard = createElement("article", {
      className: "card card--spotlight",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("span", { className: "page-eyebrow", text: "Daily Goal 2 · Walking" }),
                createElement("h2", {
                  className: "card-title",
                  text: `${formatNumber(liveSteps)} / ${formatNumber(stepTarget)} steps`
                })
              ]
            }),
            createElement("span", {
              className: liveSteps >= stepTarget ? "badge" : "badge badge--muted",
              text: liveSteps >= stepTarget ? "Goal Reached" : `${formatNumber(stepsRemaining)} left`
            })
          ]
        }),
        createElement("div", {
          className: "progress-ring-wrap",
          children: [
            createProgressRing({
              value: liveSteps,
              max: stepTarget,
              label: "of step goal"
            }),
            createElement("div", {
              className: "progress-ring-stats",
              children: [
                createElement("p", {
                  className: "card-meta",
                  text:
                    liveWalkRec?.source === "automatic"
                      ? "Source: Automatic device sync"
                      : "Manual entry (browser does not count steps automatically without hardware)"
                }),
                inlineStepForm
              ]
            })
          ]
        })
      ]
    });

    dualGoalsMount.append(
      createSectionHeading("Today's Two Daily Goals", createElement("a", {
        className: "btn btn--ghost btn--sm",
        text: "Walking Dashboard",
        attrs: { href: "#activity" }
      })),
      createElement("div", {
        className: "grid-12 mb-0",
        children: [
          Object.assign(dailyWorkoutGoalCard, {
            className: `${dailyWorkoutGoalCard.className} col-span-6`
          }),
          Object.assign(dailyWalkingGoalCard, {
            className: `${dailyWalkingGoalCard.className} col-span-6`
          })
        ]
      })
    );
  }

  renderDualGoalsSection();

  const sectionsById = {
    quick_actions: () =>
      createElement("section", {
        className: "card-grid",
        children: [quickActions]
      }),
    todays_dual_goals: () => dualGoalsMount,
    activity_metrics: () =>
      createElement("section", {
        className: "card-grid card-grid--three",
        attrs: { "aria-label": "Today's activity summary" },
        children: metricCards
      }),
    todays_workout: () =>
      createElement("div", {
        className: "form-stack",
        children: [
          createSectionHeading(
            todayEntry.isRest ? "Today: Rest & Recovery" : "Today's Planned Workout",
            createElement("span", {
              className: "badge badge--muted",
              text: todayEntry.isRest
                ? "Rest Day"
                : `${formatDurationLabel(profile.preferredDuration)} available`
            })
          ),
          createElement("div", {
            className: "card-grid",
            children: [
              createWorkoutCard(todayEntry, (w) => openTodayWorkoutModal(w, profile))
            ]
          })
        ]
      }),
    weekly_activity: () => weeklyOverviewCard,
    walking_progress: () => walkingProgressCard,
    upcoming_reminders: () => upcomingRemindersCard,
    upcoming_workouts: () => upcomingWorkoutsCard,
    progress_charts: () => progressChartsCard,
    achievements: () => achievementsSummaryCard,
    plan_and_recent: () =>
      createElement("section", {
        className: "grid-12",
        children: [
          Object.assign(planSummaryCard, { className: `${planSummaryCard.className} col-span-5` }),
          Object.assign(completedSection, { className: `${completedSection.className} col-span-7` })
        ]
      })
  };

  const dynamicBodyMount = createElement("div", { className: "form-stack" });

  function renderCustomizableSections() {
    clearElement(dynamicBodyMount);
    const layout = getDashboardLayout();
    const hidden = new Set(layout.hiddenIds);

    for (const cardId of layout.order) {
      if (hidden.has(cardId)) continue;
      const builder = sectionsById[cardId];
      if (builder) {
        dynamicBodyMount.append(builder());
      }
    }

    if (dynamicBodyMount.children.length === 0) {
      dynamicBodyMount.append(
        createEmptyState({
          title: "All Dashboard Cards Are Hidden",
          description: "Click Customize Dashboard above to show cards or restore the default layout.",
          actionLabel: "Customize Dashboard",
          onAction: () => openCustomizeDashboardModal(renderCustomizableSections)
        })
      );
    }
  }

  customizeBtn.addEventListener("click", () => {
    openCustomizeDashboardModal(renderCustomizableSections);
  });

  renderCustomizableSections();

  return createElement("div", {
    className: "form-stack",
    children: [
      header,
      createElement("div", {
        className: "btn-group",
        children: [
          customizeBtn,
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "Stretching & Mobility Hub",
            attrs: { href: "#stretching" }
          }),
          createElement("a", {
            className: "btn btn--ghost btn--sm",
            text: "3D Exercise Library",
            attrs: { href: "#library" }
          })
        ]
      }),
      ...installPromptNodes,
      ...planNoticeNodes,
      dynamicBodyMount
    ]
  });
}
