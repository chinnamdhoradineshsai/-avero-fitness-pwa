/**
 * AVERO — Connectivity, Update, Loading & Error State UI Components
 * By RaynTech
 */

import { connectivityService } from "../pwa/connectivity.service.js";
import { swRegisterService } from "../pwa/sw-register.service.js";
import { syncQueueService } from "../pwa/sync-queue.service.js";
import { getActiveSession } from "../services/workout.service.js";
import { clearElement, createElement } from "../utils/dom.js";

/**
 * Render a reusable loading indicator card.
 * @param {string} [message="Loading AVERO..."]
 * @returns {HTMLElement}
 */
export function createLoadingState(message = "Loading...") {
  return createElement("div", {
    className: "empty-state",
    attrs: { role: "status", "aria-live": "polite" },
    children: [
      createElement("h2", { className: "empty-state__title", text: message }),
      createElement("p", {
        className: "empty-state__desc",
        text: "Preparing your local and offline-ready workspace."
      })
    ]
  });
}

/**
 * Render a reusable error or offline state banner with recovery action.
 */
export function createErrorBanner({ title, message, actionLabel, onAction }) {
  const children = [
    createElement("span", { className: "notice-title", text: title }),
    createElement("p", { className: "notice-text", text: message })
  ];
  if (actionLabel && typeof onAction === "function") {
    const btn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: actionLabel,
      attrs: { type: "button" }
    });
    btn.addEventListener("click", onAction);
    children.push(createElement("div", { className: "btn-group", children: [btn] }));
  }

  return createElement("aside", {
    className: "notice-banner",
    attrs: { role: "alert" },
    children
  });
}

/**
 * Render a subtle workspace status bar for Offline, Reconnecting,
 * Pending Sync, Sync Conflict, and App Update notifications.
 * @param {HTMLElement} container
 * @param {{ onManualSync: () => Promise<void> }} callbacks
 */
export function mountStatusBanner(container, { onManualSync }) {
  if (!container) return;

  function render() {
    clearElement(container);

    const conn = connectivityService.getState();
    const conflictMsg = syncQueueService.getConflictMessage();
    const updateWaiting = swRegisterService.updateWaiting;

    const pills = [];

    if (conn.status === "offline") {
      pills.push(
        createElement("div", {
          className: "status-bar status-bar--warn",
          attrs: { role: "status" },
          children: [
            createElement("span", {
              text:
                conn.pendingCount > 0
                  ? `Offline mode — ${conn.pendingCount} change(s) queued safely on this device.`
                  : "Offline mode — workouts, timer, and local data remain available."
            })
          ]
        })
      );
    } else if (conn.status === "reconnecting") {
      pills.push(
        createElement("div", {
          className: "status-bar",
          attrs: { role: "status" },
          children: [
            createElement("span", {
              text: "Reconnecting and checking pending synchronization..."
            })
          ]
        })
      );
    } else if (conn.status === "sync_pending") {
      const syncBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Sync Now",
        attrs: { type: "button" }
      });
      syncBtn.addEventListener("click", async () => {
        syncBtn.disabled = true;
        syncBtn.textContent = "Syncing...";
        await onManualSync();
      });

      pills.push(
        createElement("div", {
          className: "status-bar",
          attrs: { role: "status" },
          children: [
            createElement("span", {
              text: `${conn.pendingCount} local change(s) waiting to synchronize.`
            }),
            syncBtn
          ]
        })
      );
    }

    if (conflictMsg) {
      const dismissBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Dismiss",
        attrs: { type: "button" }
      });
      dismissBtn.addEventListener("click", () => syncQueueService.clearConflict());
      pills.push(
        createElement("div", {
          className: "status-bar status-bar--warn",
          attrs: { role: "alert" },
          children: [
            createElement("span", { text: conflictMsg }),
            createElement("a", {
              className: "btn btn--secondary btn--sm",
              text: "Open Backup",
              attrs: { href: "#backup" }
            }),
            dismissBtn
          ]
        })
      );
    }

    if (updateWaiting) {
      const hasSession = Boolean(getActiveSession());
      const updateBtn = createElement("button", {
        className: "btn btn--primary btn--sm",
        text: hasSession ? "Update After Session" : "Reload to Update",
        attrs: { type: "button" }
      });
      updateBtn.addEventListener("click", () => {
        swRegisterService.applyUpdate();
      });

      pills.push(
        createElement("div", {
          className: "status-bar status-bar--accent",
          attrs: { role: "status" },
          children: [
            createElement("span", {
              text: hasSession
                ? "An AVERO update is ready. Finish your active workout session or tap to reload safely."
                : "A new version of AVERO is ready."
            }),
            updateBtn
          ]
        })
      );
    }

    for (const pill of pills) {
      container.append(pill);
    }
  }

  connectivityService.subscribe(render);
  swRegisterService.subscribe(render);
  render();
}

