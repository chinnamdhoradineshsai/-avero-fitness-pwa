/**
 * AVERO — Progress Analytics, Activity Calendar & Achievements Page
 * By RaynTech
 */

import { createMetricCard, createSectionHeading } from "../components/card.js";
import { createEmptyState } from "../components/emptyState.js";
import {
  createMilestoneReviewBanners,
  openExperienceReviewModal
} from "../components/experience-review-modal.js";
import { createProgressBar, createWeeklyBarChart } from "../components/progress.js";
import { createSmartCalendar } from "../components/smart-calendar.js";
import {
  evaluateAchievements,
  getAchievementNotificationsEnabled,
  setAchievementNotificationsEnabled
} from "../services/achievement.service.js";
import { showToast } from "../components/toast.js";
import {
  getAnalyticsOverview,
  getPersonalProgressInsights
} from "../services/analytics.service.js";
import { loadWorkoutHistory } from "../services/cloud-sync.service.js";
import {
  getExperienceProgressSummary,
  getReviewHistory,
  syncPlanReviewsFromCloud
} from "../services/experience-review.service.js";
import { getUserProfile } from "../services/profile.service.js";
import { getCustomRoutines } from "../services/routine.service.js";
import { getAllStretchingLogs } from "../services/stretching.service.js";
import { getAllWalkingLogs } from "../services/walking.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatIsoDate } from "../utils/date.js";
import { formatNumber } from "../utils/helpers.js";

/**
 * Render the Stage 6 & Stage 10 Progress Analytics Dashboard.
 * @returns {HTMLElement}
 */
export function renderProgressPage() {
  const root = createElement("div", { className: "form-stack" });
  const profile = getUserProfile();

  let period = "week";
  let history = [];
  let walkingLogs = {};
  let stretchLogs = {};
  let reviewHistory = [];

  const header = createElement("section", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Analytics & Milestones" }),
      createElement("h1", { text: "Progress & Consistency" }),
      createElement("p", {
        className: "page-subtitle",
        text: "Genuine workout records, walking consistency, monthly activity calendar, and milestones. Rest days never break your progress."
      })
    ]
  });

  const periodTabs = createElement("div", {
    className: "tab-group",
    attrs: { role: "group", "aria-label": "Analytics timeframe" }
  });

  const experienceContainer = createElement("section", {
    className: "form-stack",
    attrs: { "aria-label": "Experience progress and plan review dashboard" }
  });
  const analyticsContainer = createElement("div", { className: "form-stack" });
  const calendarContainer = createElement("div", { className: "form-stack" });
  const achievementsContainer = createElement("div", { className: "form-stack" });

  function renderExperienceDashboard() {
    clearElement(experienceContainer);
    const liveProfile = getUserProfile();
    const summary = getExperienceProgressSummary(
      liveProfile,
      history,
      stretchLogs,
      reviewHistory
    );

    const dueBanners = createMilestoneReviewBanners(liveProfile, {
      onUpdated: async () => {
        reviewHistory = getReviewHistory();
        renderExperienceDashboard();
      }
    });

    const openReviewBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Review Experience & Preview Next Level",
      attrs: { type: "button", id: "btn-progress-experience-review" }
    });
    openReviewBtn.addEventListener("click", () => {
      const dueType = summary.dueReviews[0]?.type || "manual";
      openExperienceReviewModal({
        reviewType: dueType,
        onPlanUpdated: () => {
          reviewHistory = getReviewHistory();
          renderExperienceDashboard();
        }
      });
    });

    const planStatusCard = createElement("article", {
      className: "card card--spotlight",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("div", {
              children: [
                createElement("span", { className: "page-eyebrow", text: "Experience & Progression" }),
                createElement("h2", { className: "card-title", text: `Level: ${summary.experienceLevel}` })
              ]
            }),
            createElement("span", { className: "badge", text: summary.planDurationLabel })
          ]
        }),
        createElement("ul", {
          className: "info-list",
          children: [
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Plan Start Date" }),
                createElement("span", {
                  className: "info-value",
                  text: summary.planStartDate ? formatIsoDate(summary.planStartDate) : "Not set"
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Next Review Checkpoint" }),
                createElement("span", {
                  className: "info-value",
                  text: summary.nextReviewDateIso
                    ? `${summary.nextReviewLabel} (${formatIsoDate(summary.nextReviewDateIso)})`
                    : summary.nextReviewLabel
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Completed Workouts" }),
                createElement("span", {
                  className: "info-value",
                  text: String(summary.completedWorkoutsCount)
                })
              ]
            }),
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", { className: "info-label", text: "Completed Stretching Sessions" }),
                createElement("span", {
                  className: "info-value",
                  text: `${summary.completedStretchingCount}${summary.skippedStretchingCount > 0 ? ` (${summary.skippedStretchingCount} skipped gently)` : ""}`
                })
              ]
            })
          ]
        }),
        createElement("div", {
          className: "btn-group mt-space-3",
          children: [
            openReviewBtn,
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Edit Plan",
              attrs: { href: "#edit-plan" }
            }),
            createElement("a", {
              className: "btn btn--ghost btn--sm",
              text: "Daily Stretching",
              attrs: { href: "#stretching" }
            })
          ]
        })
      ]
    });

    const recentAndFeedbackCard = createElement("article", {
      className: "card form-stack",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h2", { className: "card-title", text: "Recent Activity & Feedback" }),
            createElement("span", {
              className: "badge badge--muted",
              text: `${summary.recentActivity.length} recent`
            })
          ]
        }),
        summary.recentActivity.length > 0
          ? createElement("ul", {
              className: "info-list",
              children: summary.recentActivity.map((item) =>
                createElement("li", {
                  className: "info-list-item",
                  children: [
                    createElement("span", { className: "info-label", text: item.label }),
                    createElement("span", { className: "info-value", text: item.detail })
                  ]
                })
              )
            })
          : createElement("p", {
              className: "card-meta",
              text: "No completed workouts or stretching sessions yet. Real logged sessions will appear here automatically."
            }),
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", { className: "notice-title", text: "Latest User Feedback & Plan Review" }),
            createElement("p", {
              className: "notice-text",
              text: summary.latestReview
                ? `${summary.latestReview.reviewType.toUpperCase()} review (${formatIsoDate((summary.latestReview.createdAt || "").slice(0, 10))}): ${summary.latestReview.previousLevel} → ${summary.latestReview.selectedLevel}${summary.latestReview.notes ? ` — "${summary.latestReview.notes}"` : ""}`
                : "No plan reviews recorded yet. Use Review Experience anytime to preview next-level exercises or leave feedback."
            })
          ]
        })
      ]
    });

    experienceContainer.append(
      ...dueBanners,
      createElement("div", {
        className: "grid-12",
        children: [
          Object.assign(planStatusCard, { className: `${planStatusCard.className} col-span-6` }),
          Object.assign(recentAndFeedbackCard, {
            className: `${recentAndFeedbackCard.className} col-span-6`
          })
        ]
      })
    );
  }

  function renderPeriodTabs() {
    clearElement(periodTabs);
    for (const opt of [
      { id: "week", label: "Weekly" },
      { id: "month", label: "Monthly" },
      { id: "year", label: "Yearly" }
    ]) {
      const btn = createElement("button", {
        className: "tab-btn",
        text: opt.label,
        attrs: {
          type: "button",
          "aria-pressed": String(period === opt.id)
        }
      });
      btn.addEventListener("click", () => {
        period = opt.id;
        renderPeriodTabs();
        renderAnalytics();
      });
      periodTabs.append(btn);
    }
  }

  function renderAnalytics() {
    clearElement(analyticsContainer);
    const analytics = getAnalyticsOverview(history, walkingLogs, profile, period);
    const periodLabel =
      period === "year"
        ? "Past 12 Months"
        : period === "month"
          ? "Past 30 Days"
          : "Past 7 Days";

    const metricsGrid = createElement("section", {
      className: "card-grid card-grid--two",
      attrs: { "aria-label": "Analytics metrics" },
      children: [
        createMetricCard({
          title: "Total Completed Workouts",
          value: String(analytics.totalCompletedSessions),
          subtitle: `${analytics.periodSessionsCount} session(s) · ${analytics.totalMinutesInPeriod} min in ${periodLabel.toLowerCase()}`,
          badgeText: analytics.totalCompletedSessions > 0 ? "All Time" : "Ready",
          badgeVariant: analytics.totalCompletedSessions > 0 ? "accent" : "muted"
        }),
        createMetricCard({
          title: `Activity Consistency (${periodLabel})`,
          value: `${analytics.consistencyPercent}%`,
          subtitle: `${analytics.activeDaysCompleted} active day(s) out of ${analytics.plannedActiveDays} planned (rest days excluded)`,
          badgeText: periodLabel,
          badgeVariant: "muted",
          extra: [
            createProgressBar({
              value: analytics.consistencyPercent,
              max: 100,
              ariaLabel: "Activity consistency"
            })
          ]
        }),
        createMetricCard({
          title: `Walking Total (${periodLabel})`,
          value: profile.includeWalking
            ? `${formatNumber(analytics.totalStepsInPeriod)} steps`
            : "Walking Skipped",
          subtitle: profile.includeWalking
            ? "Sum of manually recorded steps"
            : "Walking is disabled in your plan settings",
          badgeText: profile.includeWalking ? "Manual Logs" : "Optional",
          badgeVariant: "muted"
        }),
        createMetricCard({
          title: "Recent Workouts",
          value: String(analytics.periodSessionsCount),
          subtitle:
            history.length > 0
              ? `Latest: ${history[0].day} — ${history[0].focus}`
              : "Complete a session to start building history",
          badgeText: periodLabel,
          badgeVariant: "muted"
        })
      ]
    });

    analyticsContainer.append(metricsGrid);

    if (!analytics.hasAnyData) {
      analyticsContainer.append(
        createEmptyState({
          title: "No Activity Recorded Yet",
          description:
            "Complete a workout session or record your daily walking steps to see your real weekly and monthly charts.",
          actionLabel: "Start a Workout",
          onAction: () => {
            window.location.hash = "#workouts";
          }
        })
      );
      return;
    }

    const workoutChartMax = Math.max(
      1,
      ...analytics.workoutChartBuckets.map((b) => b.steps)
    );
    const workoutChartCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h3", {
              className: "card-title",
              text: `Workout Activity (${periodLabel})`
            }),
            createElement("span", { className: "badge", text: "Sessions" })
          ]
        }),
        createWeeklyBarChart({
          items: analytics.workoutChartBuckets,
          maxValue: workoutChartMax,
          unit: "sessions"
        })
      ]
    });

    const chartCards = [workoutChartCard];

    if (profile.includeWalking) {
      const walkingMax = Math.max(
        profile.dailyStepTarget || 6000,
        ...analytics.walkingChartBuckets.map((b) => b.steps),
        1000
      );
      chartCards.push(
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("h3", {
                  className: "card-title",
                  text: `Walking Activity (${periodLabel})`
                }),
                createElement("span", { className: "badge badge--muted", text: "Steps" })
              ]
            }),
            createWeeklyBarChart({
              items: analytics.walkingChartBuckets,
              maxValue: walkingMax
            })
          ]
        })
      );
    }

    analyticsContainer.append(
      createElement("section", {
        className: "card-grid card-grid--two",
        children: chartCards
      })
    );

    const insights = getPersonalProgressInsights(history, walkingLogs, profile);
    const topCategoryItems =
      insights.topCategories.length > 0
        ? insights.topCategories.map((c) =>
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: c.name }),
              createElement("span", {
                className: "info-value",
                text: `${c.count} session${c.count === 1 ? "" : "s"}`
              })
            ]
          })
        )
        : [createElement("p", { className: "card-meta", text: "Complete sessions to build category insights." })];

    const topExerciseItems =
      insights.topExercises.length > 0
        ? insights.topExercises.map((ex) =>
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", { className: "info-label", text: ex.name }),
              createElement("span", {
                className: "info-value",
                text: `${ex.count}× completed`
              })
            ]
          })
        )
        : [createElement("p", { className: "card-meta", text: "Completed exercises will appear here automatically." })];

    analyticsContainer.append(
      createElement("section", {
        className: "card-grid card-grid--two",
        attrs: { "aria-label": "Personal progress insights" },
        children: [
          createElement("article", {
            className: "card",
            children: [
              createElement("div", {
                className: "card-header",
                children: [
                  createElement("h3", { className: "card-title", text: "Consistency & Walking Insights" }),
                  createElement("span", { className: "badge", text: insights.trendLabel })
                ]
              }),
              createElement("ul", {
                className: "info-list",
                children: [
                  createElement("li", {
                    className: "info-list-item",
                    children: [
                      createElement("span", { className: "info-label", text: "Recent 7-Day Active Days" }),
                      createElement("span", {
                        className: "info-value",
                        text: `${insights.current7Active} day(s) (prev week: ${insights.previous7Active})`
                      })
                    ]
                  }),
                  createElement("li", {
                    className: "info-list-item",
                    children: [
                      createElement("span", { className: "info-label", text: "Average Session Duration" }),
                      createElement("span", {
                        className: "info-value",
                        text: `${insights.avgSessionMinutes} min (${insights.totalDurationMinutes} min total)`
                      })
                    ]
                  }),
                  createElement("li", {
                    className: "info-list-item",
                    children: [
                      createElement("span", { className: "info-label", text: "Exercises Completed" }),
                      createElement("span", {
                        className: "info-value",
                        text: String(insights.totalExercisesDone)
                      })
                    ]
                  }),
                  createElement("li", {
                    className: "info-list-item",
                    children: [
                      createElement("span", { className: "info-label", text: "Lifetime Logged Steps" }),
                      createElement("span", {
                        className: "info-value",
                        text: `${formatNumber(insights.lifetimeSteps)} steps (${insights.walkingDaysCount} day${insights.walkingDaysCount === 1 ? "" : "s"})`
                      })
                    ]
                  })
                ]
              })
            ]
          }),
          createElement("article", {
            className: "card",
            children: [
              createElement("div", {
                className: "card-header",
                children: [
                  createElement("h3", { className: "card-title", text: "Exercise Completion History" }),
                  createElement("span", { className: "badge badge--muted", text: "Verified Logs" })
                ]
              }),
              createElement("strong", { className: "card-meta", text: "Top Workout Categories" }),
              createElement("ul", { className: "info-list", children: topCategoryItems }),
              createElement("strong", { className: "card-meta", text: "Most Completed Exercises" }),
              createElement("ul", { className: "info-list", children: topExerciseItems })
            ]
          })
        ]
      })
    );
  }

  function renderCalendar() {
    clearElement(calendarContainer);
    const smartCal = createSmartCalendar({
      getProfile: getUserProfile,
      getHistory: () => history,
      getWalkingLogs: () => walkingLogs,
      defaultView: "month",
      getCustomRoutines,
      onScheduleChanged: () => {
        renderAnalytics();
      }
    });
    calendarContainer.append(smartCal.element);
  }

  function renderAchievements() {
    clearElement(achievementsContainer);
    const list = evaluateAchievements(history, walkingLogs, profile);
    const unlockedItems = list
      .filter((item) => item.unlocked)
      .sort((a, b) => String(b.unlockedAt || "").localeCompare(String(a.unlockedAt || "")));

    const justUnlocked = list.filter((item) => item.justUnlocked);
    if (justUnlocked.length > 0 && getAchievementNotificationsEnabled()) {
      showToast(`Milestone unlocked: ${justUnlocked.map((i) => i.title).join(", ")}!`);
    }

    const notifyCheck = createElement("input", {
      attrs: { type: "checkbox", id: "achievement-notify-toggle" }
    });
    notifyCheck.checked = getAchievementNotificationsEnabled();
    notifyCheck.addEventListener("change", () => {
      setAchievementNotificationsEnabled(notifyCheck.checked);
      showToast(
        notifyCheck.checked
          ? "Milestone unlock notifications enabled."
          : "Milestone unlock notifications silenced."
      );
    });

    const summaryBar = createElement("div", {
      className: "card achievement-summary-row",
      children: [
        createElement("div", {
          children: [
            createElement("strong", {
              text: `${unlockedItems.length} of ${list.length} Achievements Earned`
            }),
            createElement("p", {
              className: "card-meta",
              text: "Achievements unlock automatically from real saved workouts, walking logs, and routines."
            })
          ]
        }),
        createElement("label", {
          className: "toggle-card",
          attrs: { for: "achievement-notify-toggle" },
          children: [
            createElement("span", { className: "form-label", text: "Unlock Notifications" }),
            notifyCheck
          ]
        })
      ]
    });

    const grid = createElement("section", {
      className: "card-grid card-grid--two",
      attrs: { "aria-label": "Achievements" },
      children: list.map((item) => {
        const classes = [
          "achievement-card",
          item.unlocked ? "card--spotlight" : "achievement-card--locked",
          item.justUnlocked ? "achievement-card--just-unlocked" : ""
        ]
          .filter(Boolean)
          .join(" ");

        return createElement("article", {
          className: classes,
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  className: "achievement-header-left",
                  children: [
                    createElement("span", {
                      className: "achievement-icon-badge",
                      text: item.icon || "🏅",
                      attrs: { "aria-hidden": "true" }
                    }),
                    createElement("h3", { className: "card-title", text: item.title })
                  ]
                }),
                createElement("span", {
                  className: item.unlocked ? "badge" : "badge badge--muted",
                  text: item.unlocked ? "Unlocked" : "Locked"
                })
              ]
            }),
            createElement("p", { className: "metric-sub", text: item.description }),
            createElement("span", {
              className: "card-meta",
              text:
                item.unlocked && item.unlockedAt
                  ? `Earned ${formatIsoDate(item.unlockedAt.slice(0, 10))}`
                  : `Progress: ${item.progressText}`
            })
          ]
        });
      })
    });

    const historyCard = createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h3", { className: "card-title", text: "Achievement History" }),
            createElement("span", {
              className: "badge badge--muted",
              text: `${unlockedItems.length} Earned`
            })
          ]
        }),
        unlockedItems.length > 0
          ? createElement("ul", {
            className: "info-list",
            children: unlockedItems.map((item) =>
              createElement("li", {
                className: "info-list-item",
                children: [
                  createElement("span", {
                    className: "info-label",
                    text: `${item.icon || "🏅"} ${item.title}`
                  }),
                  createElement("span", {
                    className: "info-value",
                    text: item.unlockedAt
                      ? formatIsoDate(item.unlockedAt.slice(0, 10))
                      : "Earned"
                  })
                ]
              })
            )
          })
          : createElement("p", {
            className: "card-meta",
            text: "Complete your first workout or walking day to record your first milestone."
          })
      ]
    });

    achievementsContainer.append(summaryBar, grid, historyCard);
  }

  async function init() {
    renderPeriodTabs();
    history = await loadWorkoutHistory();
    walkingLogs = getAllWalkingLogs();
    stretchLogs = getAllStretchingLogs();
    reviewHistory = await syncPlanReviewsFromCloud();
    if (!Array.isArray(reviewHistory) || reviewHistory.length === 0) {
      reviewHistory = getReviewHistory();
    }
    renderExperienceDashboard();
    renderAnalytics();
    renderCalendar();
    renderAchievements();
  }

  const quickNav = createElement("div", {
    className: "btn-group",
    children: [
      createElement("a", {
        className: "btn btn--secondary btn--sm",
        text: "Full Workout History",
        attrs: { href: "#history" }
      }),
      createElement("a", {
        className: "btn btn--secondary btn--sm",
        text: "Workout Journal",
        attrs: { href: "#journal" }
      }),
      createElement("a", {
        className: "btn btn--ghost btn--sm",
        text: "Backup & Restore",
        attrs: { href: "#backup" }
      })
    ]
  });

  root.append(
    header,
    quickNav,
    createSectionHeading("Experience & Plan Progress"),
    experienceContainer,
    createSectionHeading("Analytics Overview", periodTabs),
    analyticsContainer,
    createSectionHeading("Smart Activity Calendar (Weekly & Monthly)"),
    calendarContainer,
    createSectionHeading("Milestones & Achievements"),
    achievementsContainer
  );

  init();
  return root;
}
