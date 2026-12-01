/**
 * AVERO — Optional Daily Energy Check-In Component
 * By RaynTech
 *
 * Allows users to share pre-workout energy levels, skip anytime, receive calm
 * non-medical activity adjustments, and delete check-in history.
 */

import { saveScheduleOverride } from "../services/calendar.service.js";
import {
  clearAllEnergyCheckins,
  deleteEnergyCheckin,
  ENERGY_CHECKIN_OPTIONS,
  getEnergyCheckins,
  getTodayEnergyCheckin,
  isCheckinSkippedForDate,
  recordEnergyCheckin,
  skipCheckinForDate
} from "../services/checkin.service.js";
import { getRestTimerSettings, saveRestTimerSettings } from "../services/rest-timer.service.js";
import { formatIsoDate, getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";
import { showToast } from "./toast.js";

/**
 * Render an optional pre-workout energy check-in & history card.
 * @param {Object} [options]
 * @param {Function} [options.onRestMarked]
 * @param {Function} [options.onRestSettingUpdated]
 * @param {boolean} [options.showHistoryToggle=true]
 */
export function createEnergyCheckinCard({
  onRestMarked = () => {},
  onRestSettingUpdated = () => {},
  showHistoryToggle = true
} = {}) {
  const card = createElement("article", {
    className: "card mb-space-4",
    attrs: { "aria-label": "Daily energy check-in" }
  });
  let showHistory = false;

  function render() {
    clearElement(card);
    const todayIso = getTodayIsoDate();
    const todayEntry = getTodayEnergyCheckin(todayIso);
    const skippedToday = isCheckinSkippedForDate(todayIso);
    const historyList = getEnergyCheckins();

    const headerActions = [];
    if (showHistoryToggle) {
      const histBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: showHistory ? "Hide History" : `History (${historyList.length})`,
        attrs: { type: "button" }
      });
      histBtn.addEventListener("click", () => {
        showHistory = !showHistory;
        render();
      });
      headerActions.push(histBtn);
    }

    if (!todayEntry && !skippedToday) {
      const skipBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Skip Check-In",
        attrs: { type: "button" }
      });
      skipBtn.addEventListener("click", () => {
        skipCheckinForDate(todayIso);
        showToast("Check-in skipped for today.");
        render();
      });
      headerActions.push(skipBtn);
    }

    const header = createElement("div", {
      className: "card-header",
      children: [
        createElement("div", {
          children: [
            createElement("h3", {
              className: "card-title",
              text: "Daily Energy Check-In (Optional)"
            }),
            createElement("p", {
              className: "card-meta",
              text: "How are you feeling today? Adjusts pacing calmly without pressure."
            })
          ]
        }),
        createElement("div", { className: "btn-group", children: headerActions })
      ]
    });

    const nodes = [header];

    if (skippedToday && !todayEntry) {
      const reopenBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Answer Check-In Anyway",
        attrs: { type: "button" }
      });
      reopenBtn.addEventListener("click", async () => {
        await recordEnergyCheckin("Feeling normal", todayIso);
        render();
      });
      nodes.push(
        createElement("div", {
          className: "btn-group",
          children: [
            createElement("span", {
              className: "card-meta",
              text: "Check-in skipped for today — proceed comfortably at your own pace."
            }),
            reopenBtn
          ]
        })
      );
    } else {
      const chips = createElement("div", {
        className: "tab-group",
        attrs: { role: "group", "aria-label": "Energy check-in options" }
      });
      for (const opt of ENERGY_CHECKIN_OPTIONS) {
        const isSelected = todayEntry?.moodLevel === opt.id;
        const btn = createElement("button", {
          className: "tab-btn",
          text: opt.label,
          attrs: { type: "button", "aria-pressed": String(isSelected) }
        });
        btn.addEventListener("click", async () => {
          await recordEnergyCheckin(opt.id, todayIso);
          showToast(`Check-in recorded: ${opt.label}`);
          render();
        });
        chips.append(btn);
      }
      nodes.push(chips);

      if (todayEntry) {
        const actionButtons = [];
        if (todayEntry.recommendedAction === "gentle_rest") {
          const restBoostBtn = createElement("button", {
            className: "btn btn--secondary btn--sm",
            text: "Use Longer Rest (+30s)",
            attrs: { type: "button" }
          });
          restBoostBtn.addEventListener("click", () => {
            const curr = getRestTimerSettings().defaultRestSeconds || 60;
            const nextSec = Math.min(180, curr + 30);
            saveRestTimerSettings({ defaultRestSeconds: nextSec });
            showToast(`Default rest timer increased to ${nextSec}s.`);
            onRestSettingUpdated(nextSec);
          });
          actionButtons.push(restBoostBtn);
        } else if (todayEntry.recommendedAction === "lighter") {
          actionButtons.push(
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Explore Recovery & Mobility",
              attrs: { href: "#recovery" }
            })
          );
        } else if (todayEntry.recommendedAction === "rest") {
          const markRestBtn = createElement("button", {
            className: "btn btn--secondary btn--sm",
            text: "Mark Today as Planned Rest Day",
            attrs: { type: "button" }
          });
          markRestBtn.addEventListener("click", async () => {
            await saveScheduleOverride({
              date: todayIso,
              focus: "Rest Day",
              isRest: true,
              durationMinutes: 0,
              notes: "Chosen after energy check-in"
            });
            showToast("Today is now marked as a supportive rest day.");
            onRestMarked();
          });
          actionButtons.push(markRestBtn);
        }

        nodes.push(
          createElement("div", {
            className: "notice-banner",
            children: [
              createElement("span", {
                className: "notice-title",
                text: `Suggestion for "${todayEntry.moodLevel}"`
              }),
              createElement("p", {
                className: "notice-text",
                text: todayEntry.suggestion
              }),
              ...(actionButtons.length > 0
                ? [createElement("div", { className: "btn-group", children: actionButtons })]
                : [])
            ]
          })
        );
      }
    }

    if (showHistory) {
      const historyChildren = [];
      if (historyList.length === 0) {
        historyChildren.push(
          createElement("p", {
            className: "card-meta",
            text: "No energy check-in history saved yet."
          })
        );
      } else {
        const clearAllBtn = createElement("button", {
          className: "btn btn--ghost btn--sm",
          text: "Delete All Check-In History",
          attrs: { type: "button" }
        });
        clearAllBtn.addEventListener("click", async () => {
          await clearAllEnergyCheckins();
          showToast("Energy check-in history deleted.");
          render();
        });
        historyChildren.push(clearAllBtn);

        const list = createElement("ul", { className: "info-list" });
        for (const item of historyList.slice(0, 20)) {
          const delBtn = createElement("button", {
            className: "btn btn--ghost btn--sm",
            text: "Delete",
            attrs: { type: "button", "aria-label": `Delete check-in from ${item.date}` }
          });
          delBtn.addEventListener("click", async () => {
            await deleteEnergyCheckin(item.id);
            showToast("Deleted energy check-in entry.");
            render();
          });
          list.append(
            createElement("li", {
              className: "info-list-item",
              children: [
                createElement("span", {
                  className: "info-label",
                  text: `${formatIsoDate(item.date)} — ${item.moodLevel}`
                }),
                delBtn
              ]
            })
          );
        }
        historyChildren.push(list);
      }

      nodes.push(
        createElement("div", {
          className: "calendar-edit-panel",
          children: historyChildren
        })
      );
    }

    card.append(...nodes);
  }

  render();
  return card;
}
