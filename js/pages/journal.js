/**
 * AVERO — Private Workout Journal Page (#journal)
 * By RaynTech
 */

import { createEmptyState } from "../components/emptyState.js";
import { openJournalModal } from "../components/journal-modal.js";
import { showToast } from "../components/toast.js";
import {
  deleteJournalEntry,
  getJournalDatesSet,
  getJournalEntries,
  getJournalEntriesByDate
} from "../services/journal.service.js";
import { formatIsoDate, getTodayIsoDate } from "../utils/date.js";
import { clearElement, createElement } from "../utils/dom.js";

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Render the Workout Journal & Calendar Reflection History page.
 * @returns {HTMLElement}
 */
export function renderJournalPage() {
  const root = createElement("div", { className: "form-stack" });
  const now = new Date();
  let calYear = now.getFullYear();
  let calMonth = now.getMonth();
  let selectedDateIso = null; // null shows all dates chronologically

  const calendarCard = createElement("article", { className: "card" });
  const entriesContainer = createElement("section", {
    className: "form-stack",
    attrs: { "aria-label": "Journal reflections" }
  });

  function renderCalendar() {
    clearElement(calendarCard);
    const firstOfMonth = new Date(calYear, calMonth, 1);
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const jsStart = firstOfMonth.getDay();
    const leadingBlanks = jsStart === 0 ? 6 : jsStart - 1;
    const todayIso = getTodayIsoDate();
    const datesWithNotes = getJournalDatesSet();

    const prevBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Prev",
      attrs: { type: "button", "aria-label": "Previous month" }
    });
    prevBtn.addEventListener("click", () => {
      calMonth -= 1;
      if (calMonth < 0) {
        calMonth = 11;
        calYear -= 1;
      }
      renderCalendar();
    });

    const nextBtn = createElement("button", {
      className: "btn btn--ghost btn--sm",
      text: "Next",
      attrs: { type: "button", "aria-label": "Next month" }
    });
    nextBtn.addEventListener("click", () => {
      calMonth += 1;
      if (calMonth > 11) {
        calMonth = 0;
        calYear += 1;
      }
      renderCalendar();
    });

    const showAllBtn = createElement("button", {
      className: selectedDateIso ? "btn btn--secondary btn--sm" : "btn btn--primary btn--sm",
      text: selectedDateIso ? "Show All Dates" : "Showing All Dates",
      attrs: { type: "button" }
    });
    showAllBtn.addEventListener("click", () => {
      selectedDateIso = null;
      renderAll();
    });

    const grid = createElement("div", { className: "calendar-grid" });
    for (let i = 0; i < leadingBlanks; i += 1) {
      grid.append(createElement("div", { className: "calendar-day--outside" }));
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const mm = String(calMonth + 1).padStart(2, "0");
      const dd = String(d).padStart(2, "0");
      const iso = `${calYear}-${mm}-${dd}`;
      const hasNote = datesWithNotes.has(iso);
      const classes = ["calendar-day"];
      if (iso === todayIso) classes.push("calendar-day--today");
      if (iso === selectedDateIso) classes.push("calendar-day--selected");

      const btn = createElement("button", {
        className: classes.join(" "),
        attrs: {
          type: "button",
          "aria-label": `${formatIsoDate(iso)}${hasNote ? ", has journal reflection" : ""}`
        },
        children: [
          createElement("span", { text: String(d) }),
          createElement("span", {
            className: "calendar-dots",
            children: hasNote
              ? [createElement("span", { className: "calendar-dot calendar-dot--workout" })]
              : []
          })
        ]
      });
      btn.addEventListener("click", () => {
        selectedDateIso = iso;
        renderAll();
      });
      grid.append(btn);
    }

    const monthLabel = new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric"
    }).format(firstOfMonth);

    calendarCard.append(
      createElement("div", {
        className: "calendar-toolbar",
        children: [
          createElement("div", {
            className: "calendar-nav-group",
            children: [
              prevBtn,
              createElement("h2", { className: "card-title", text: monthLabel }),
              nextBtn
            ]
          }),
          showAllBtn
        ]
      }),
      createElement("div", {
        className: "calendar-weekdays",
        children: WEEKDAY_HEADERS.map((w) => createElement("span", { text: w }))
      }),
      grid,
      createElement("div", {
        className: "calendar-legend",
        children: [
          createElement("span", {
            className: "calendar-legend__item",
            children: [
              createElement("span", { className: "calendar-dot calendar-dot--workout" }),
              "Date has journal reflection(s)"
            ]
          })
        ]
      })
    );
  }

  function renderEntries() {
    clearElement(entriesContainer);
    const items = selectedDateIso
      ? getJournalEntriesByDate(selectedDateIso)
      : getJournalEntries();

    if (items.length === 0) {
      entriesContainer.append(
        createEmptyState({
          title: selectedDateIso
            ? `No Journal Notes on ${formatIsoDate(selectedDateIso)}`
            : "Your Workout Journal Is Empty",
          description:
            "Reflections are optional and private to you. Note what felt enjoyable, what challenged you, or ideas for next time.",
          actionLabel: "Write Reflection",
          onAction: () => {
            openJournalModal({
              defaultDate: selectedDateIso || getTodayIsoDate(),
              onSaved: () => renderAll()
            });
          }
        })
      );
      return;
    }

    for (const entry of items) {
      const editBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Edit",
        attrs: { type: "button" }
      });
      editBtn.addEventListener("click", () => {
        openJournalModal({
          entry,
          onSaved: () => renderAll()
        });
      });

      const delBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Delete",
        attrs: { type: "button" }
      });
      delBtn.addEventListener("click", async () => {
        await deleteJournalEntry(entry.id);
        showToast("Deleted journal entry.");
        renderAll();
      });

      const noteRows = [];
      if (entry.enjoyedNote) {
        noteRows.push(
          createElement("p", {
            className: "card-meta",
            text: `Enjoyed: ${entry.enjoyedNote}`
          })
        );
      }
      if (entry.difficultNote) {
        noteRows.push(
          createElement("p", {
            className: "card-meta",
            text: `Challenging: ${entry.difficultNote}`
          })
        );
      }
      if (entry.nextTimeNote) {
        noteRows.push(
          createElement("p", {
            className: "card-meta",
            text: `Try next time: ${entry.nextTimeNote}`
          })
        );
      }
      if (entry.generalNote) {
        noteRows.push(
          createElement("p", {
            className: "card-meta",
            text: `Notes: ${entry.generalNote}`
          })
        );
      }

      entriesContainer.append(
        createElement("article", {
          className: "card",
          children: [
            createElement("div", {
              className: "card-header",
              children: [
                createElement("div", {
                  children: [
                    createElement("h3", {
                      className: "card-title",
                      text: entry.activityFocus || "Workout Reflection"
                    }),
                    createElement("span", {
                      className: "card-meta",
                      text: formatIsoDate(entry.date)
                    })
                  ]
                }),
                createElement("div", { className: "btn-group", children: [editBtn, delBtn] })
              ]
            }),
            ...noteRows
          ]
        })
      );
    }
  }

  function renderAll() {
    renderCalendar();
    renderEntries();
  }

  const newEntryBtn = createElement("button", {
    className: "btn btn--primary btn--sm",
    text: "+ Write New Reflection",
    attrs: { type: "button" }
  });
  newEntryBtn.addEventListener("click", () => {
    openJournalModal({
      defaultDate: selectedDateIso || getTodayIsoDate(),
      onSaved: () => renderAll()
    });
  });

  renderAll();

  root.append(
    createElement("section", {
      className: "page-header",
      children: [
        createElement("span", { className: "page-eyebrow", text: "Private Notes" }),
        createElement("h1", { text: "Workout Journal" }),
        createElement("p", {
          className: "page-subtitle",
          text: "Capture optional post-activity thoughts on what felt enjoyable, challenging, or worth trying next time."
        })
      ]
    }),
    createElement("div", {
      className: "btn-group",
      children: [
        newEntryBtn,
        createElement("a", {
          className: "btn btn--ghost btn--sm",
          text: "Back to Progress",
          attrs: { href: "#progress" }
        })
      ]
    }),
    calendarCard,
    entriesContainer
  );

  return root;
}
