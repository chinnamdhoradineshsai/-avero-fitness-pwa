/**
 * AVERO — Form Controls & Validation Helpers
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";

/**
 * Create a labelled form field (text, number, or select).
 * @param {Object} options
 * @param {string} options.id
 * @param {string} options.label
 * @param {"text"|"number"|"select"|"time"} [options.type="text"]
 * @param {string|number} [options.value=""]
 * @param {string} [options.placeholder=""]
 * @param {string} [options.hint=""]
 * @param {string[]} [options.options=[]]
 * @param {number} [options.min]
 * @param {number} [options.max]
 * @returns {{ group: HTMLElement, input: HTMLInputElement|HTMLSelectElement, errorEl: HTMLElement }}
 */
export function createFormField({
  id,
  label,
  type = "text",
  value = "",
  placeholder = "",
  hint = "",
  options = [],
  min,
  max
}) {
  const labelEl = createElement("label", {
    className: "form-label",
    text: label,
    attrs: { for: id }
  });

  let input;
  if (type === "select") {
    input = createElement("select", {
      className: "form-control",
      attrs: { id },
      children: options.map((opt) => {
        const optionEl = createElement("option", { text: opt, attrs: { value: opt } });
        if (opt === value) {
          optionEl.selected = true;
        }
        return optionEl;
      })
    });
  } else {
    const attrs = { id, type, placeholder };
    if (min !== undefined) attrs.min = String(min);
    if (max !== undefined) attrs.max = String(max);
    if (type === "number") attrs.inputmode = "numeric";
    input = createElement("input", { className: "form-control", attrs });
    input.value = value !== undefined && value !== null ? String(value) : "";
  }

  const errorEl = createElement("p", {
    className: "form-error",
    attrs: { id: `${id}-error`, role: "alert" }
  });

  const children = [labelEl, input];
  if (hint) {
    children.push(createElement("p", { className: "form-hint", text: hint }));
  }
  children.push(errorEl);

  const group = createElement("div", {
    className: "form-group",
    children
  });

  return { group, input, errorEl };
}

/**
 * Set or clear an inline validation error on a form field.
 * @param {HTMLInputElement|HTMLSelectElement} input
 * @param {HTMLElement} errorEl
 * @param {string} message
 */
export function setFieldError(input, errorEl, message) {
  if (message) {
    input.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
  } else {
    input.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }
}

