/**
 * AVERO — Workout History Page
 * By RaynTech
 */

import { createSectionHeading } from "../components/card.js";
import { createEmptyState } from "../components/emptyState.js";
import { openModal } from "../components/modal.js";
import { openPerformanceLogModal } from "../components/performance-modal.js";
import { showToast } from "../components/toast.js";
import { filterWorkoutHistory } from "../services/analytics.service.js";
import { loadWorkoutHistory } from "../services/cloud-sync.service.js";
import {
  deletePerformanceLog,
  getPerformanceLogs
} from "../services/performance.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatIsoDate } from "../utils/date.js";

const FILTERS = [
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "all", label: "All Time" }
];

/**
 * Open a detailed session modal for a historical workout record.
 * @param {Object} entry
 */
function openHistoryDetailModal(entry) {
  const closeBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Close",
    attrs: { type: "button" }
  });

  const dateStr =
    typeof entry.completedAt === "string"
      ? formatIsoDate(entry.completedAt.slice(0, 10))
      : "Unknown date";

  const summaryList = createElement("ul", {
    className: "info-list",
    children: [
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Date" }),
          createElement("span", { className: "info-value", text: dateStr })
        ]
      }),
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Category" }),
          createElement("span", { className: "info-value", text: entry.focus })
        ]
      }),
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Planned Duration" }),
          createElement("span", {
            className: "info-value",
            text: `${entry.durationMinutes} min`
          })
        ]
      }),
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Exercises Completed" }),
          createElement("span", {
            className: "info-value",
            text: `${entry.completedExercises} of ${entry.totalExercises}`
          })
        ]
      }),
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Status" }),
          createElement("span", {
            className: "info-value",
            text: entry.completionStatus || "Completed"
          })
        ]
      })
    ]
  });

  const bodyNodes = [summaryList];

  if (Array.isArray(entry.exercises) && entry.exercises.length > 0) {
    bodyNodes.push(
      createElement("h3", { className: "card-title", text: "Exercise Breakdown" }),
      createElement("ul", {
        className: "info-list",
        children: entry.exercises.map((ex) =>
          createElement("li", {
            className: "info-list-item",
            children: [
              createElement("span", {
                className: "info-label",
                text: `${ex.name} (${ex.sets} × ${ex.reps})`
              }),
              createElement("span", {
                className: ex.completed ? "badge" : "badge badge--muted",
                text: ex.completed ? "Completed" : "Skipped"
              })
            ]
          })
        )
      })
    );
  }

  const modal = openModal({
    title: `${entry.day} — ${entry.focus}`,
    subtitle: `${dateStr} · ${entry.completionStatus || "Completed"}`,
    body: bodyNodes,
    footerActions: [closeBtn]
  });

  closeBtn.addEventListener("click", () => modal.close());
}

/**
 * Render the Workout History Page with timeframe filters and session detail modals.
 * @returns {HTMLElement}
 */
export function renderHistoryPage() {
  const root = createElement("div", { className: "form-stack" });
  const HISTORY_PAGE_SIZE = 20;
  const PERF_PAGE_SIZE = 20;
  let activeFilter = "all";
  let visibleHistoryCount = HISTORY_PAGE_SIZE;
  let visiblePerfCount = PERF_PAGE_SIZE;
  let allHistory = [];

  const header = createElement("section", {
    className: "page-header",
    children: [
      createElement("span", { className: "page-eyebrow", text: "Activity Log" }),
      createElement("h1", { text: "Workout History" }),
      createElement("p", {
        className: "page-subtitle",
        text: "Review your completed workout sessions. Select any session to inspect exercise details."
      })
    ]
  });

  const filterGroup = createElement("div", {
    className: "tab-group",
    attrs: { role: "group", "aria-label": "Filter workout history" }
  });

  const listContainer = createElement("div", { className: "card-grid card-grid--two" });
  const loadMoreHistoryRow = createElement("div", { className: "center-actions btn-group" });

  function renderFilterButtons() {
    clearElement(filterGroup);
    for (const f of FILTERS) {
      const btn = createElement("button", {
        className: "tab-btn",
        text: f.label,
        attrs: {
          type: "button",
          "aria-pressed": String(activeFilter === f.id)
        }
      });
      btn.addEventListener("click", () => {
        activeFilter = f.id;
        visibleHistoryCount = HISTORY_PAGE_SIZE;
        renderFilterButtons();
        renderFilteredList();
      });
      filterGroup.append(btn);
    }
  }

  function renderFilteredList() {
    clearElement(listContainer);
    clearElement(loadMoreHistoryRow);
    const filtered = filterWorkoutHistory(allHistory, activeFilter);

    if (allHistory.length === 0) {
      listContainer.className = "";
      listContainer.append(
        createEmptyState({
          title: "No Completed Workouts Yet",
          description:
            "When you finish a workout session with completed exercises, your history will be stored here.",
          actionLabel: "Open Workouts",
          onAction: () => {
            window.location.hash = "#workouts";
          }
        })
      );
      return;
    }

    if (filtered.length === 0) {
      listContainer.className = "";
      listContainer.append(
        createEmptyState({
          title: "No Sessions in This Timeframe",
          description: "Try selecting All Time or start a new session from Workouts.",
          actionLabel: "Show All Time",
          onAction: () => {
            activeFilter = "all";
            renderFilterButtons();
            renderFilteredList();
          }
        })
      );
      return;
    }

    listContainer.className = "card-grid card-grid--two";

    const visibleItems = filtered.slice(0, visibleHistoryCount);
    for (const entry of visibleItems) {
      const dateStr =
        typeof entry.completedAt === "string"
          ? formatIsoDate(entry.completedAt.slice(0, 10))
          : "Unknown date";
      const status = entry.completionStatus || "Completed";

      const card = createElement("button", {
        className: "card card--interactive",
        attrs: { type: "button" },
        children: [
          createElement("div", {
            className: "card-header",
            children: [
              createElement("div", {
                children: [
                  createElement("span", { className: "card-meta", text: `${dateStr} · ${entry.day}` }),
                  createElement("h2", { className: "card-title", text: entry.focus })
                ]
              }),
              createElement("span", {
                className: status === "Completed" ? "badge" : "badge badge--muted",
                text: status
              })
            ]
          }),
          createElement("div", {
            className: "badge-row",
            children: [
              createElement("span", {
                className: "badge badge--muted",
                text: `${entry.durationMinutes} min`
              }),
              createElement("span", {
                className: "badge badge--muted",
                text: `${entry.completedExercises}/${entry.totalExercises} exercises`
              })
            ]
          })
        ]
      });

      card.addEventListener("click", () => openHistoryDetailModal(entry));
      listContainer.append(card);
    }

    if (filtered.length > visibleItems.length) {
      const rem = filtered.length - visibleItems.length;
      const moreBtn = createElement("button", {
        className: "btn btn--secondary",
        text: `Show Older Sessions (${rem} remaining)`,
        attrs: { type: "button" }
      });
      moreBtn.addEventListener("click", () => {
        visibleHistoryCount += HISTORY_PAGE_SIZE;
        renderFilteredList();
      });
      loadMoreHistoryRow.append(moreBtn);
    }
  }

  const performanceContainer = createElement("section", {
    className: "form-stack",
    attrs: { "aria-label": "Recorded exercise performance logs" }
  });

  function renderPerformanceLogs() {
    clearElement(performanceContainer);
    const logs = getPerformanceLogs();
    if (logs.length === 0) {
      performanceContainer.append(
        createElement("p", {
          className: "card-meta",
          text: "No set/rep performance entries logged yet. Inside any active session, tap 'Log Sets & Reps' to record your details."
        })
      );
      return;
    }

    const visibleLogs = logs.slice(0, visiblePerfCount);
    for (const log of visibleLogs) {
      const editBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Edit",
        attrs: { type: "button" }
      });
      editBtn.addEventListener("click", () => {
        openPerformanceLogModal({
          existingLog: log,
          onSaved: () => renderPerformanceLogs()
        });
      });

      const delBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Delete",
        attrs: { type: "button" }
      });
      delBtn.addEventListener("click", async () => {
        await deletePerformanceLog(log.id);
        showToast("Deleted performance log.");
        renderPerformanceLogs();
      });

      performanceContainer.append(
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", { className: "card-title", text: log.exerciseName }),
                    createElement("span", {
                      className: "card-meta",
                      text: formatIsoDate(log.logDate)
                    })
                  ]
                }),
                createElement("div", { className: "btn-group", children: [editBtn, delBtn] })
              ]
            }),
            createElement("p", {
              className: "card-meta",
              text: `${log.completedSets} sets · ${log.completedReps ? `${log.completedReps} reps` : `${log.timedDurationSeconds}s timed`} · ${log.restDurationSeconds}s rest${log.difficultyFeeling ? ` · Felt: ${log.difficultyFeeling}` : ""}`
            }),
            ...(log.notes
              ? [createElement("p", { className: "card-meta", text: `Notes: ${log.notes}` })]
              : [])
          ]
        })
      );
    }

    if (logs.length > visibleLogs.length) {
      const rem = logs.length - visibleLogs.length;
      const morePerfBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: `Show Older Performance Logs (${rem} remaining)`,
        attrs: { type: "button" }
      });
      morePerfBtn.addEventListener("click", () => {
        visiblePerfCount += PERF_PAGE_SIZE;
        renderPerformanceLogs();
      });
      performanceContainer.append(
        createElement("div", { className: "center-actions btn-group", children: [morePerfBtn] })
      );
    }
  }

  async function init() {
    renderFilterButtons();
    listContainer.append(
      createElement("div", { className: "card skeleton-card", attrs: { "aria-hidden": "true" } }),
      createElement("div", { className: "card skeleton-card", attrs: { "aria-hidden": "true" } })
    );
    allHistory = await loadWorkoutHistory();
    renderFilteredList();
    renderPerformanceLogs();
  }

  root.append(
    header,
    createSectionHeading("Completed Sessions", filterGroup),
    listContainer,
    loadMoreHistoryRow,
    createSectionHeading("Exercise Performance Logs"),
    performanceContainer,
    createElement("div", {
      className: "btn-group",
      children: [
        createElement("a", {
          className: "btn btn--ghost btn--sm",
          text: "Back to Progress Analytics",
          attrs: { href: "#progress" }
        })
      ]
    })
  );

  init();
  return root;
}

