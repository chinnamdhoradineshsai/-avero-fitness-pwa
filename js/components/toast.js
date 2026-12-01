/**
 * AVERO — Toast Notification Component
 * By RaynTech
 */

import { createElement, qs } from "../utils/dom.js";

/**
 * Display a temporary status toast message.
 * @param {string} message
 * @param {"info"|"error"} [variant="info"]
 */
export function showToast(message, variant = "info") {
  const region = qs("#toast-region");
  if (!region) return;

  const toast = createElement("div", {
    className: variant === "error" ? "toast toast--error" : "toast",
    text: message,
    attrs: { role: "status" }
  });

  region.append(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3200);
}

