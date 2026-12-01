/**
 * AVERO — Smart Weekly & Monthly Calendar Component
 * By RaynTech
 *
 * Interactive weekly and monthly activity calendar with date details,
 * upcoming reminder indicators, non-punitive status badges, and rescheduling.
 */

import { DURATION_OPTIONS, formatDurationLabel } from "../services/profile.service.js";
import {
  getAllScheduleOverrides,
  getEditableActivityOptions,
  getExtendedMonthlyCalendarData,
  getWeeklyCalendarData,
  removeScheduleOverride,
  rescheduleActivityDate,
  saveScheduleOverride
} from "../services/calendar.service.js";
import { formatIsoDate, getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";
import { formatNumber } from "../utils/helpers.js";
import { showToast } from "./toast.js";

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Shift a YYYY-MM-DD date string by deltaDays and return YYYY-MM-DD.
 */
function shiftIsoDate(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getTodayIsoDate(dt);
}

/**
 * Render dot markers for a calendar day cell.
 */
function buildCellDots(cell) {
  const dots = [];
  if (cell.hasWorkout) {
    dots.push(
      createElement("span", {
        className: "calendar-dot calendar-dot--workout",
        attrs: { title: "Completed workout" }
      })
    );
  }
  if (cell.hasWalking) {
    dots.push(
      createElement("span", {
        className: "calendar-dot calendar-dot--walking",
        attrs: { title: "Walking logged" }
      })
    );
  }
  if (cell.isRestDay && !cell.hasWorkout) {
    dots.push(
      createElement("span", {
        className: "calendar-dot calendar-dot--rest",
        attrs: { title: "Planned rest day" }
      })
    );
  } else if (cell.statusInfo?.key === "upcoming" || cell.statusInfo?.key === "today") {
    dots.push(
      createElement("span", {
        className: "calendar-dot calendar-dot--upcoming",
        attrs: { title: "Scheduled workout" }
      })
    );
  } else if (cell.statusInfo?.key === "unlogged") {
    dots.push(
      createElement("span", {
        className: "calendar-dot calendar-dot--unlogged",
        attrs: { title: "Past unlogged (flexible)" }
      })
    );
  }
  return dots;
}

/**
 * Create an interactive Smart Weekly/Monthly Calendar card.
 * @param {Object} options
 * @param {Function} options.getProfile
 * @param {Function} options.getHistory
 * @param {Function} options.getWalkingLogs
 * @param {"week"|"month"} [options.defaultView="month"]
 * @param {Function} [options.getCustomRoutines]
 * @param {Function} [options.onScheduleChanged]
 */
export function createSmartCalendar({
  getProfile,
  getHistory,
  getWalkingLogs,
  defaultView = "month",
  getCustomRoutines = () => [],
  onScheduleChanged = () => {}
}) {
  const now = new Date();
  let viewMode = defaultView;
  let calYear = now.getFullYear();
  let calMonth = now.getMonth();
  let anchorIso = getTodayIsoDate(now);
  let selectedDateIso = getTodayIsoDate(now);
  let editingIso = null;

  const container = createElement("article", { className: "card" });

  function buildDayEditor(cell, profile) {
    const options = getEditableActivityOptions(getCustomRoutines());
    const currentFocus = cell.plan?.focus || "Rest";

    const activitySelect = createElement("select", {
      className: "form-control",
      attrs: { "aria-label": "Choose activity for date" }
    });
    for (const opt of options) {
      const el = createElement("option", {
        text: opt.label,
        attrs: { value: opt.value }
      });
      if (opt.value === currentFocus) el.selected = true;
      activitySelect.append(el);
    }

    const durationSelect = createElement("select", {
      className: "form-control",
      attrs: { "aria-label": "Duration for date" }
    });
    for (const mins of DURATION_OPTIONS) {
      const el = createElement("option", {
        text: formatDurationLabel(mins),
        attrs: { value: String(mins) }
      });
      if (mins === (cell.plan?.durationMinutes || profile.preferredDuration || 30)) {
        el.selected = true;
      }
      durationSelect.append(el);
    }

    const notesInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "text",
        placeholder: "Optional note (e.g., Afternoon stretch or swap day)",
        value: cell.plan?.isOverridden ? cell.plan.notes || "" : "",
        maxlength: "240"
      }
    });

    const moveDateInput = createElement("input", {
      className: "form-control",
      attrs: {
        type: "date",
        value: shiftIsoDate(cell.iso, 1),
        "aria-label": "Target date to reschedule to"
      }
    });

    const swapCheckbox = createElement("input", {
      attrs: { type: "checkbox", id: `cal-swap-${cell.iso}` }
    });

    const saveBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Save Day Changes",
      attrs: { type: "button" }
    });
    saveBtn.addEventListener("click", async () => {
      const chosen =
        options.find((o) => o.value === activitySelect.value) || options[0];
      await saveScheduleOverride({
        date: cell.iso,
        focus: chosen.value,
        isRest: chosen.isRest,
        isWalkingDay: chosen.isWalkingDay,
        durationMinutes: chosen.isRest ? 0 : Number(durationSelect.value) || 30,
        customRoutineId: chosen.customRoutineId || null,
        notes: notesInput.value.trim()
      });
      editingIso = null;
      showToast(`Updated schedule for ${formatIsoDate(cell.iso)}.`);
      render();
      onScheduleChanged();
    });

    const moveBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Move to Target Date",
      attrs: { type: "button" }
    });
    moveBtn.addEventListener("click", async () => {
      const targetIso = moveDateInput.value;
      if (!targetIso || targetIso === cell.iso) {
        showToast("Choose a different target date to reschedule.", "error");
        return;
      }
      const res = await rescheduleActivityDate({
        fromIso: cell.iso,
        toIso: targetIso,
        profile,
        swap: swapCheckbox.checked
      });
      if (!res.ok) {
        showToast(res.error || "Unable to reschedule activity.", "error");
        return;
      }
      selectedDateIso = targetIso;
      anchorIso = targetIso;
      editingIso = null;
      showToast(
        swapCheckbox.checked
          ? `Swapped ${formatIsoDate(cell.iso)} with ${formatIsoDate(targetIso)}.`
          : `Moved activity to ${formatIsoDate(targetIso)}.`
      );
      render();
      onScheduleChanged();
    });

    const cancelBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Cancel",
      attrs: { type: "button" }
    });
    cancelBtn.addEventListener("click", () => {
      editingIso = null;
      render();
    });

    return createElement("div", {
      className: "calendar-edit-panel",
      children: [
        createElement("strong", {
          text: `Edit or Reschedule — ${formatIsoDate(cell.iso)}`
        }),
        createElement("div", {
          className: "card-grid card-grid--two",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", { className: "form-label", text: "Activity" }),
                activitySelect
              ]
            }),
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", { className: "form-label", text: "Planned Duration" }),
                durationSelect
              ]
            })
          ]
        }),
        createElement("div", {
          className: "form-group",
          children: [
            createElement("label", { className: "form-label", text: "Schedule Note (Optional)" }),
            notesInput
          ]
        }),
        createElement("div", {
          className: "btn-group",
          children: [saveBtn, cancelBtn]
        }),
        createElement("div", {
          className: "card-grid card-grid--two",
          children: [
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "form-label",
                  text: "Or Move / Swap With Another Date"
                }),
                moveDateInput
              ]
            }),
            createElement("div", {
              className: "form-group",
              children: [
                createElement("label", {
                  className: "toggle-card",
                  attrs: { for: `cal-swap-${cell.iso}` },
                  children: [
                    createElement("span", {
                      className: "form-label",
                      text: "Swap both dates"
                    }),
                    swapCheckbox
                  ]
                }),
                moveBtn
              ]
            })
          ]
        })
      ]
    });
  }

  function buildDayDetailBox(cell, profile) {
    if (!cell || cell.isEmpty) return createElement("div");

    const items = [];
    const planLabel = cell.plan?.isRest
      ? `${cell.plan.focus} (No workout pressure)`
      : `${cell.plan.focus} · ${cell.plan.durationMinutes} min`;

    items.push(
      createElement("li", {
        className: "info-list-item",
        children: [
          createElement("span", { className: "info-label", text: "Planned Activity" }),
          createElement("span", {
            className: "info-value",
            text: cell.isOverridden ? `${planLabel} (Rescheduled)` : planLabel
          })
        ]
      })
    );

    if (cell.hasUpcomingReminder) {
      items.push(
        createElement("li", {
          className: "info-list-item",
          children: [
            createElement("span", { className: "info-label", text: "Upcoming Reminder" }),
            createElement("span", {
              className: "info-value",
              text: `Scheduled at ${cell.reminderTime}`
            })
          ]
        })
      );
    }

    if (cell.isRestDay) {
      items.push(
        createElement("p", {
          className: "card-meta",
          text: "Planned Rest Day — resting supports sustainable progress and is never marked as missed."
        })
      );
    }

    if (cell.plan?.notes) {
      items.push(
        createElement("p", {
          className: "card-meta",
          text: cell.plan.notes
        })
      );
    }

    for (const w of cell.workouts) {
      items.push(
        createElement("li", {
          className: "info-list-item",
          children: [
            createElement("span", {
              className: "info-label",
              text: `Completed: ${w.focus} (${w.durationMinutes} min)`
            }),
            createElement("span", {
              className: "info-value",
              text: `${w.completedExercises}/${w.totalExercises} exercises`
            })
          ]
        })
      );
    }

    if (cell.walking && cell.walking.steps > 0) {
      items.push(
        createElement("li", {
          className: "info-list-item",
          children: [
            createElement("span", { className: "info-label", text: "Walking Logged" }),
            createElement("span", {
              className: "info-value",
              text: `${formatNumber(cell.walking.steps)} steps`
            })
          ]
        })
      );
    }

    const actionRow = createElement("div", { className: "btn-group" });
    const editBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: editingIso === cell.iso ? "Close Editor" : "Edit / Reschedule Day",
      attrs: { type: "button" }
    });
    editBtn.addEventListener("click", () => {
      editingIso = editingIso === cell.iso ? null : cell.iso;
      render();
    });
    actionRow.append(editBtn);

    if (cell.isOverridden) {
      const resetBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Restore Default",
        attrs: { type: "button" }
      });
      resetBtn.addEventListener("click", async () => {
        await removeScheduleOverride(cell.iso);
        editingIso = null;
        showToast(`Restored default plan for ${formatIsoDate(cell.iso)}.`);
        render();
        onScheduleChanged();
      });
      actionRow.append(resetBtn);
    }

    if (cell.isToday && !cell.isRestDay && !cell.hasWorkout) {
      actionRow.append(
        createElement("a", {
          className: "btn btn--primary btn--sm",
          text: cell.isWalkingDay ? "Go to Walking" : "Go to Workouts",
          attrs: { href: cell.isWalkingDay ? "#activity" : "#workouts" }
        })
      );
    }

    const detailNodes = [
      createElement("div", {
        className: "card-header",
        children: [
          createElement("span", {
            className: "notice-title",
            text: formatIsoDate(cell.iso)
          }),
          createElement("span", {
            className:
              cell.statusInfo?.badgeVariant === "accent"
                ? "badge"
                : "badge badge--muted",
            text: cell.statusInfo?.label || "Scheduled"
          })
        ]
      }),
      ...items,
      actionRow
    ];

    if (editingIso === cell.iso) {
      detailNodes.push(buildDayEditor(cell, profile));
    }

    return createElement("div", {
      className: "notice-banner",
      children: detailNodes
    });
  }

  function render() {
    clearElement(container);
    const profile = getProfile();
    const history = getHistory();
    const walkingLogs = getWalkingLogs();
    const overrides = getAllScheduleOverrides();
    const todayIso = getTodayIsoDate();

    const viewTabs = createElement("div", {
      className: "tab-group",
      attrs: { role: "group", "aria-label": "Calendar view mode" }
    });
    for (const mode of [
      { id: "week", label: "Weekly" },
      { id: "month", label: "Monthly" }
    ]) {
      const tab = createElement("button", {
        className: "tab-btn",
        text: mode.label,
        attrs: { type: "button", "aria-pressed": String(viewMode === mode.id) }
      });
      tab.addEventListener("click", () => {
        viewMode = mode.id;
        if (viewMode === "week") {
          anchorIso = selectedDateIso || todayIso;
        }
        render();
      });
      viewTabs.append(tab);
    }

    const prevBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Prev",
      attrs: {
        type: "button",
        "aria-label": viewMode === "week" ? "Previous week" : "Previous month"
      }
    });
    prevBtn.addEventListener("click", () => {
      if (viewMode === "week") {
        anchorIso = shiftIsoDate(anchorIso, -7);
      } else {
        calMonth -= 1;
        if (calMonth < 0) {
          calMonth = 11;
          calYear -= 1;
        }
      }
      render();
    });

    const todayBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Today",
      attrs: { type: "button" }
    });
    todayBtn.addEventListener("click", () => {
      const current = new Date();
      calYear = current.getFullYear();
      calMonth = current.getMonth();
      anchorIso = getTodayIsoDate(current);
      selectedDateIso = anchorIso;
      render();
    });

    const nextBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Next",
      attrs: {
        type: "button",
        "aria-label": viewMode === "week" ? "Next week" : "Next month"
      }
    });
    nextBtn.addEventListener("click", () => {
      if (viewMode === "week") {
        anchorIso = shiftIsoDate(anchorIso, 7);
      } else {
        calMonth += 1;
        if (calMonth > 11) {
          calMonth = 0;
          calYear += 1;
        }
      }
      render();
    });

    let titleText = "";
    let selectedCellObj = null;
    let bodyElement = null;

    if (viewMode === "week") {
      const weekData = getWeeklyCalendarData(
        anchorIso,
        history,
        walkingLogs,
        profile,
        overrides,
        todayIso
      );
      titleText = weekData.weekLabel;
      const weekGrid = createElement("div", { className: "calendar-week-grid" });

      for (const cell of weekData.days) {
        if (cell.iso === selectedDateIso) {
          selectedCellObj = cell;
        }
        const classes = ["calendar-week-card"];
        if (cell.isRestDay) classes.push("calendar-week-card--rest");
        if (cell.iso === selectedDateIso) classes.push("calendar-week-card--selected");

        const dayBtn = createElement("button", {
          className: classes.join(" "),
          attrs: {
            type: "button",
            "aria-label": `${formatIsoDate(cell.iso)}: ${cell.plan.focus}, ${cell.statusInfo.label}`
          },
          children: [
            createElement("div", {
              className: "calendar-week-card__top",
              children: [
                createElement("span", {
                  className: "calendar-week-card__day",
                  text: `${cell.plan.shortDay} ${cell.dayNum}`
                }),
                createElement("span", {
                  className: "calendar-dots",
                  children: buildCellDots(cell)
                })
              ]
            }),
            createElement("span", {
              className: "calendar-week-card__focus",
              text: cell.plan.focus
            }),
            createElement("span", {
              className: "card-meta",
              text: cell.isRestDay
                ? "Rest Day"
                : `${cell.statusInfo.shortLabel} · ${cell.plan.durationMinutes}m`
            }),
            ...(cell.hasUpcomingReminder
              ? [
                  createElement("span", {
                    className: "calendar-reminder-tag",
                    text: `Reminder ${cell.reminderTime}`
                  })
                ]
              : [])
          ]
        });

        dayBtn.addEventListener("click", () => {
          selectedDateIso = cell.iso;
          render();
        });
        weekGrid.append(dayBtn);
      }

      if (!selectedCellObj) {
        selectedCellObj = weekData.days.find((d) => d.isToday) || weekData.days[0];
        selectedDateIso = selectedCellObj?.iso || selectedDateIso;
      }
      bodyElement = weekGrid;
    } else {
      const calData = getExtendedMonthlyCalendarData(
        calYear,
        calMonth,
        history,
        walkingLogs,
        profile,
        overrides,
        todayIso
      );
      titleText = calData.monthLabel;

      const weekdayRow = createElement("div", {
        className: "calendar-weekdays",
        children: WEEKDAY_HEADERS.map((d) => createElement("span", { text: d }))
      });

      const gridEl = createElement("div", { className: "calendar-grid" });
      for (const cell of calData.cells) {
        if (cell.isEmpty) {
          gridEl.append(createElement("div", { className: "calendar-day--outside" }));
          continue;
        }
        if (cell.iso === selectedDateIso) {
          selectedCellObj = cell;
        }
        const classes = ["calendar-day"];
        if (cell.isToday) classes.push("calendar-day--today");
        if (cell.isRestDay) classes.push("calendar-day--rest");
        if (cell.iso === selectedDateIso) classes.push("calendar-day--selected");

        const dayBtn = createElement("button", {
          className: classes.join(" "),
          attrs: {
            type: "button",
            "aria-label": `${formatIsoDate(cell.iso)}: ${cell.plan.focus}, ${cell.statusInfo.label}${cell.hasUpcomingReminder ? `, reminder at ${cell.reminderTime}` : ""}`
          },
          children: [
            createElement("span", { text: String(cell.dayNum) }),
            createElement("span", {
              className: "calendar-dots",
              children: buildCellDots(cell)
            })
          ]
        });
        dayBtn.addEventListener("click", () => {
          selectedDateIso = cell.iso;
          anchorIso = cell.iso;
          render();
        });
        gridEl.append(dayBtn);
      }

      if (!selectedCellObj) {
        selectedCellObj = calData.cells.find((c) => !c.isEmpty && c.isToday) ||
          calData.cells.find((c) => !c.isEmpty);
      }

      bodyElement = createElement("div", {
        className: "form-stack",
        children: [weekdayRow, gridEl]
      });
    }

    const legend = createElement("div", {
      className: "calendar-legend",
      children: [
        createElement("span", {
          className: "calendar-legend__item",
          children: [
            createElement("span", { className: "calendar-dot calendar-dot--workout" }),
            "Completed"
          ]
        }),
        createElement("span", {
          className: "calendar-legend__item",
          children: [
            createElement("span", { className: "calendar-dot calendar-dot--walking" }),
            "Walking"
          ]
        }),
        createElement("span", {
          className: "calendar-legend__item",
          children: [
            createElement("span", { className: "calendar-dot calendar-dot--upcoming" }),
            "Scheduled"
          ]
        }),
        createElement("span", {
          className: "calendar-legend__item",
          children: [
            createElement("span", { className: "calendar-dot calendar-dot--rest" }),
            "Rest Day"
          ]
        }),
        createElement("span", {
          className: "calendar-legend__item",
          children: [
            createElement("span", { className: "calendar-dot calendar-dot--unlogged" }),
            "Past Flexible"
          ]
        })
      ]
    });

    const toolbar = createElement("div", {
      className: "calendar-toolbar",
      children: [
        createElement("div", {
          className: "calendar-nav-group",
          children: [
            prevBtn,
            createElement("h2", { className: "card-title", text: titleText }),
            nextBtn,
            todayBtn
          ]
        }),
        viewTabs
      ]
    });

    container.append(
      toolbar,
      bodyElement,
      legend,
      buildDayDetailBox(selectedCellObj, profile)
    );
  }

  render();
  return { element: container, refresh: render };
}
