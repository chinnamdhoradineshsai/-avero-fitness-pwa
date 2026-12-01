/**
 * AVERO — Exercise Performance Log Modal Component
 * By RaynTech
 */

import {
  DIFFICULTY_FEELINGS,
  getLatestPerformanceForExercise,
  savePerformanceLog
} from "../services/performance.service.js";
import { formatIsoDate, getTodayIsoDate } from "../utils/date.js";
import { createElement } from "../utils/dom.js";
import { openModal } from "./modal.js";
import { showToast } from "./toast.js";

/**
 * Open a modal to record or edit exercise performance sets, reps, time, rest, feeling & notes.
 */
export function openPerformanceLogModal({
  exercise,
  existingLog = null,
  defaultRestSeconds = 60,
  onSaved = () => {}
}) {
  const prev = getLatestPerformanceForExercise(
    existingLog?.exerciseId || exercise?.id,
    existingLog?.id || null
  );

  const setsInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "number",
      id: "perf-sets-input",
      min: "1",
      max: "20",
      value: String(existingLog?.completedSets ?? exercise?.sets ?? 3)
    }
  });

  const repsInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "text",
      id: "perf-reps-input",
      placeholder: "e.g., 10, 10, 8 or 12",
      value: existingLog?.completedReps ?? String(exercise?.reps ?? "")
    }
  });

  const timedInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "number",
      id: "perf-timed-input",
      min: "0",
      max: "3600",
      value: String(existingLog?.timedDurationSeconds ?? 0)
    }
  });

  const restInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "number",
      id: "perf-rest-input",
      min: "0",
      max: "600",
      value: String(existingLog?.restDurationSeconds ?? defaultRestSeconds)
    }
  });

  const feelingSelect = createElement("select", {
    className: "form-control",
    attrs: { id: "perf-feeling-select" }
  });
  for (const val of DIFFICULTY_FEELINGS) {
    const opt = createElement("option", {
      text: val || "Optional (Skip)",
      attrs: { value: val }
    });
    if ((existingLog?.difficultyFeeling || "") === val) opt.selected = true;
    feelingSelect.append(opt);
  }

  const dateInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "date",
      id: "perf-date-input",
      value: existingLog?.logDate || getTodayIsoDate()
    }
  });

  const notesInput = createElement("textarea", {
    className: "form-control",
    attrs: {
      id: "perf-notes-input",
      rows: "2",
      placeholder: "Optional notes (e.g., tempo felt smooth, adjusted grip)"
    }
  });
  notesInput.value = existingLog?.notes || "";

  const errorText = createElement("p", { className: "form-error" });

  let modalHandle = null;

  const saveBtn = createElement("button", {
    className: "btn btn--primary",
    text: existingLog ? "Update Entry" : "Save Performance",
    attrs: { type: "button" }
  });
  saveBtn.addEventListener("click", async () => {
    errorText.textContent = "";
    const res = await savePerformanceLog({
      id: existingLog?.id,
      exerciseId: existingLog?.exerciseId || exercise?.id,
      exerciseName: existingLog?.exerciseName || exercise?.name,
      completedSets: Number(setsInput.value),
      completedReps: repsInput.value,
      timedDurationSeconds: Number(timedInput.value) || 0,
      restDurationSeconds: Number(restInput.value) || 0,
      difficultyFeeling: feelingSelect.value,
      logDate: dateInput.value,
      notes: notesInput.value
    });
    if (!res.ok) {
      errorText.textContent = res.error || "Unable to save performance entry.";
      return;
    }
    showToast(existingLog ? "Updated performance record." : "Saved exercise performance.");
    modalHandle?.close();
    onSaved(res.entry);
  });

  const cancelBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Cancel",
    attrs: { type: "button" }
  });
  cancelBtn.addEventListener("click", () => modalHandle?.close());

  const prevBanner = prev
    ? [
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", {
              className: "notice-title",
              text: `Previous Performance (${formatIsoDate(prev.logDate)})`
            }),
            createElement("p", {
              className: "notice-text",
              text: `${prev.completedSets} sets · ${prev.completedReps ? `${prev.completedReps} reps` : `${prev.timedDurationSeconds}s timed`} · ${prev.restDurationSeconds}s rest${prev.difficultyFeeling ? ` · ${prev.difficultyFeeling}` : ""}${prev.notes ? ` — "${prev.notes}"` : ""}`
            })
          ]
        })
      ]
    : [];

  const body = createElement("div", {
    className: "form-stack",
    children: [
      ...prevBanner,
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-sets-input" }, text: "Completed Sets" }),
              setsInput
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-reps-input" }, text: "Completed Reps" }),
              repsInput
            ]
          })
        ]
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-timed-input" }, text: "Timed Duration (sec, if timed)" }),
              timedInput
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-rest-input" }, text: "Rest Duration (sec)" }),
              restInput
            ]
          })
        ]
      }),
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-feeling-select" }, text: "How It Felt (Optional)" }),
              feelingSelect
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", { className: "form-label", attrs: { for: "perf-date-input" }, text: "Date" }),
              dateInput
            ]
          })
        ]
      }),
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", { className: "form-label", attrs: { for: "perf-notes-input" }, text: "Notes (Optional)" }),
          notesInput
        ]
      }),
      errorText
    ]
  });

  modalHandle = openModal({
    title: existingLog
      ? `Edit Performance — ${existingLog.exerciseName}`
      : `Log Performance — ${exercise?.name || "Exercise"}`,
    subtitle: "Record what you completed today at your own comfortable pace.",
    body,
    footerActions: [cancelBtn, saveBtn]
  });
}
