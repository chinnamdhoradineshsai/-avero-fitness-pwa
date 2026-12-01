/**
 * AVERO — Empty State Component
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";

/**
 * Create a reusable empty state block.
 * @param {Object} options
 * @param {string} options.title
 * @param {string} options.description
 * @param {string} [options.actionLabel]
 * @param {() => void} [options.onAction]
 * @returns {HTMLElement}
 */
export function createEmptyState({ title, description, actionLabel, onAction }) {
  const children = [
    createElement("h3", { className: "empty-state__title", text: title }),
    createElement("p", { className: "empty-state__desc", text: description })
  ];

  if (actionLabel && typeof onAction === "function") {
    const btn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: actionLabel,
      attrs: { type: "button" }
    });
    btn.addEventListener("click", onAction);
    children.push(btn);
  }

  return createElement("div", {
    className: "empty-state",
    children
  });
}

