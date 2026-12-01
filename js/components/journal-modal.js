/**
 * AVERO — Optional Workout Journal Reflection Modal
 * By RaynTech
 */

import { saveJournalEntry } from "../services/journal.service.js";
import { getTodayIsoDate } from "../utils/date.js";
import { createElement } from "../utils/dom.js";
import { openModal } from "./modal.js";
import { showToast } from "./toast.js";

/**
 * Open a modal to create or edit a post-workout/activity reflection.
 * @param {Object} [options]
 * @param {Object|null} [options.entry=null]
 * @param {string} [options.defaultDate]
 * @param {string} [options.defaultFocus]
 * @param {Function} [options.onSaved]
 * @param {Function} [options.onClose]
 */
export function openJournalModal({
  entry = null,
  defaultDate = getTodayIsoDate(),
  defaultFocus = "Workout",
  onSaved = () => {},
  onClose = () => {}
} = {}) {
  const dateInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "date",
      id: "journal-modal-date",
      value: entry?.date || defaultDate
    }
  });

  const focusInput = createElement("input", {
    className: "form-control",
    attrs: {
      type: "text",
      id: "journal-modal-focus",
      placeholder: "e.g., Chest and Triceps or Morning Walk",
      value: entry?.activityFocus || defaultFocus,
      maxlength: "80"
    }
  });

  const enjoyedInput = createElement("textarea", {
    className: "form-control",
    attrs: {
      id: "journal-modal-enjoyed",
      rows: "2",
      placeholder: "What felt enjoyable or comfortable?"
    }
  });
  enjoyedInput.value = entry?.enjoyedNote || "";

  const difficultInput = createElement("textarea", {
    className: "form-control",
    attrs: {
      id: "journal-modal-difficult",
      rows: "2",
      placeholder: "What felt challenging or difficult?"
    }
  });
  difficultInput.value = entry?.difficultNote || "";

  const nextTimeInput = createElement("textarea", {
    className: "form-control",
    attrs: {
      id: "journal-modal-next",
      rows: "2",
      placeholder: "What would you like to try next time?"
    }
  });
  nextTimeInput.value = entry?.nextTimeNote || "";

  const generalInput = createElement("textarea", {
    className: "form-control",
    attrs: {
      id: "journal-modal-general",
      rows: "2",
      placeholder: "Any other thoughts or notes (optional)"
    }
  });
  generalInput.value = entry?.generalNote || "";

  const errorBanner = createElement("p", { className: "form-error" });

  let modalHandle = null;

  const saveBtn = createElement("button", {
    className: "btn btn--primary",
    text: entry ? "Update Reflection" : "Save Reflection",
    attrs: { type: "button" }
  });
  saveBtn.addEventListener("click", async () => {
    errorBanner.textContent = "";
    const res = await saveJournalEntry({
      id: entry?.id,
      date: dateInput.value,
      activityFocus: focusInput.value,
      enjoyedNote: enjoyedInput.value,
      difficultNote: difficultInput.value,
      nextTimeNote: nextTimeInput.value,
      generalNote: generalInput.value
    });
    if (!res.ok) {
      errorBanner.textContent = res.error || "Please write a note before saving.";
      return;
    }
    showToast(entry ? "Updated journal reflection." : "Saved reflection to Workout Journal.");
    modalHandle?.close();
    onSaved(res.entry);
  });

  const skipBtn = createElement("button", {
    className: "btn btn--ghost",
    text: entry ? "Cancel" : "Skip / Close",
    attrs: { type: "button" }
  });
  skipBtn.addEventListener("click", () => {
    modalHandle?.close();
    onClose();
  });

  const body = createElement("div", {
    className: "form-stack",
    children: [
      createElement("div", {
        className: "card-grid card-grid--two",
        children: [
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "journal-modal-date" },
                text: "Activity Date"
              }),
              dateInput
            ]
          }),
          createElement("div", {
            className: "form-group",
            children: [
              createElement("label", {
                className: "form-label",
                attrs: { for: "journal-modal-focus" },
                text: "Workout / Activity"
              }),
              focusInput
            ]
          })
        ]
      }),
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", {
            className: "form-label",
            attrs: { for: "journal-modal-enjoyed" },
            text: "What felt enjoyable?"
          }),
          enjoyedInput
        ]
      }),
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", {
            className: "form-label",
            attrs: { for: "journal-modal-difficult" },
            text: "What felt difficult?"
          }),
          difficultInput
        ]
      }),
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", {
            className: "form-label",
            attrs: { for: "journal-modal-next" },
            text: "What would you try next time?"
          }),
          nextTimeInput
        ]
      }),
      createElement("div", {
        className: "form-group",
        children: [
          createElement("label", {
            className: "form-label",
            attrs: { for: "journal-modal-general" },
            text: "Additional Reflection (Optional)"
          }),
          generalInput
        ]
      }),
      errorBanner
    ]
  });

  modalHandle = openModal({
    title: entry ? "Edit Journal Reflection" : "Workout Reflection (Optional)",
    subtitle: "Private notes synced securely only to your account.",
    body,
    footerActions: [skipBtn, saveBtn]
  });
}
