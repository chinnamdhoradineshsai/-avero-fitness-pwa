/**
 * AVERO — Accessible Modal Dialog Component
 * By RaynTech
 */

import { createElement } from "../utils/dom.js";

/**
 * Open a modal dialog with keyboard (Escape) and backdrop dismissal.
 * @param {Object} options
 * @param {string} options.title
 * @param {string} [options.subtitle]
 * @param {Node|Node[]} options.body
 * @param {HTMLElement[]} [options.footerActions]
 * @param {Function} [options.onClose] Optional cleanup handler called once when modal closes
 * @returns {{ close: () => void }}
 */
export function openModal({ title, subtitle, body, footerActions = [], onClose = null }) {
  const previousFocus = document.activeElement;
  let closed = false;

  const closeBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Close",
    attrs: { type: "button", "aria-label": `Close ${title}` }
  });

  const headerText = [createElement("h2", { className: "card-title", text: title })];
  if (subtitle) {
    headerText.push(createElement("p", { className: "card-meta", text: subtitle }));
  }

  const header = createElement("div", {
    className: "modal-header",
    children: [
      createElement("div", { children: headerText }),
      closeBtn
    ]
  });

  const bodyEl = createElement("div", {
    className: "modal-body",
    children: Array.isArray(body) ? body : [body]
  });

  const children = [header, bodyEl];

  if (footerActions.length > 0) {
    children.push(
      createElement("div", {
        className: "modal-footer",
        children: footerActions
      })
    );
  }

  const dialog = createElement("div", {
    className: "modal",
    attrs: {
      role: "dialog",
      "aria-modal": "true",
      "aria-label": title
    },
    children
  });

  const backdrop = createElement("div", {
    className: "modal-backdrop",
    children: [dialog]
  });

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", handleKeyDown);
    if (typeof onClose === "function") {
      try {
        onClose();
      } catch (err) {
        console.warn("[AVERO:modal.onClose]", err);
      }
    }
    backdrop.remove();
    if (previousFocus && typeof previousFocus.focus === "function") {
      previousFocus.focus();
    }
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      close();
    }
  }

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) {
      close();
    }
  });
  document.addEventListener("keydown", handleKeyDown);

  document.body.append(backdrop);
  closeBtn.focus();

  return { close };
}

