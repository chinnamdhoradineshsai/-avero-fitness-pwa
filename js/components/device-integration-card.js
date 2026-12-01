/**
 * AVERO — Optional Fitness Device Integration Card Component
 * By RaynTech
 *
 * Displays genuine browser/platform support, explicit opt-in consent,
 * sync scope preferences, optional Web Bluetooth check, and disconnect control.
 */

import {
  detectDeviceCapabilities,
  disconnectDeviceIntegration,
  getDeviceIntegrationPrefs,
  optInDeviceIntegration,
  requestOptionalBluetoothSensor,
  saveDeviceIntegrationPrefs
} from "../services/device-integration.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { showToast } from "./toast.js";

/**
 * Create the Optional Fitness Device Integration card.
 * @returns {HTMLElement}
 */
export function createDeviceIntegrationCard() {
  const card = createElement("article", {
    className: "card",
    attrs: { "aria-label": "Optional fitness device integration" }
  });

  function render() {
    clearElement(card);
    const prefs = getDeviceIntegrationPrefs();
    const caps = detectDeviceCapabilities();

    const badgeText = prefs.deviceName
      ? `Paired: ${prefs.deviceName}`
      : prefs.enabled
        ? caps.healthConnectAvailable
          ? "Opted In"
          : "Web Mode"
        : "Manual Mode";

    const stepsCheck = createElement("input", {
      attrs: { type: "checkbox", id: "device-sync-steps" }
    });
    stepsCheck.checked = prefs.syncTypes.steps;

    const walksCheck = createElement("input", {
      attrs: { type: "checkbox", id: "device-sync-walks" }
    });
    walksCheck.checked = prefs.syncTypes.walks;

    const activeMinCheck = createElement("input", {
      attrs: { type: "checkbox", id: "device-sync-active-min" }
    });
    activeMinCheck.checked = prefs.syncTypes.activeMinutes;

    const handleScopeChange = async () => {
      await saveDeviceIntegrationPrefs({
        syncTypes: {
          steps: stepsCheck.checked,
          walks: walksCheck.checked,
          activeMinutes: activeMinCheck.checked
        }
      });
      showToast("Updated device sync data preferences.");
    };

    stepsCheck.addEventListener("change", handleScopeChange);
    walksCheck.addEventListener("change", handleScopeChange);
    activeMinCheck.addEventListener("change", handleScopeChange);

    const actions = [];

    if (!prefs.enabled) {
      const optInBtn = createElement("button", {
        className: "btn btn--secondary btn--sm",
        text: "Enable Optional Device Sync (Opt-In)",
        attrs: { type: "button" }
      });
      optInBtn.addEventListener("click", async () => {
        await optInDeviceIntegration({
          steps: stepsCheck.checked,
          walks: walksCheck.checked,
          activeMinutes: activeMinCheck.checked
        });
        showToast("Device integration opt-in preferences saved.");
        render();
      });
      actions.push(optInBtn);
    } else {
      if (caps.webBluetoothAvailable) {
        const btBtn = createElement("button", {
          className: "btn btn--secondary btn--sm",
          text: "Check Web Bluetooth HR Sensor",
          attrs: { type: "button" }
        });
        btBtn.addEventListener("click", async () => {
          const res = await requestOptionalBluetoothSensor();
          if (res.ok) {
            showToast(`Paired ${res.deviceName}.`);
          } else {
            showToast(res.error || "Bluetooth check cancelled.");
          }
          render();
        });
        actions.push(btBtn);
      }

      const disconnectBtn = createElement("button", {
        className: "btn btn--ghost btn--sm",
        text: "Disconnect Device",
        attrs: { type: "button" }
      });
      disconnectBtn.addEventListener("click", async () => {
        await disconnectDeviceIntegration();
        showToast("Disconnected optional fitness device preferences.");
        render();
      });
      actions.push(disconnectBtn);
    }

    card.append(
      createElement("div", {
        className: "card-header",
        children: [
          createElement("div", {
            children: [
              createElement("h3", {
                className: "card-title",
                text: "Fitness Device Integration (Optional)"
              }),
              createElement("p", {
                className: "card-meta",
                text: "Opt-in only. Manual walking logs always stay primary with zero fabricated sensor data."
              })
            ]
          }),
          createElement("span", {
            className: prefs.enabled ? "badge" : "badge badge--muted",
            text: badgeText
          })
        ]
      }),
      createElement("div", {
        className: "notice-banner",
        children: [
          createElement("span", {
            className: "notice-title",
            text: caps.healthConnectAvailable
              ? "Native Health Connect Available"
              : "Browser Capability Status"
          }),
          createElement("p", { className: "notice-text", text: caps.summaryMessage }),
          createElement("p", {
            className: "card-meta",
            text: `Current status: ${prefs.lastStatusMessage}`
          })
        ]
      }),
      createElement("div", {
        className: "form-stack",
        children: [
          createElement("strong", {
            className: "card-meta",
            text: "Choose What Data You Permit (When Native / Device Bridge Is Connected):"
          }),
          createElement("div", {
            className: "card-grid card-grid--three",
            children: [
              createElement("label", {
                className: "toggle-card",
                attrs: { for: "device-sync-steps" },
                children: [createElement("span", { className: "form-label", text: "Daily Steps" }), stepsCheck]
              }),
              createElement("label", {
                className: "toggle-card",
                attrs: { for: "device-sync-walks" },
                children: [createElement("span", { className: "form-label", text: "Walking Workouts" }), walksCheck]
              }),
              createElement("label", {
                className: "toggle-card",
                attrs: { for: "device-sync-active-min" },
                children: [createElement("span", { className: "form-label", text: "Active Minutes" }), activeMinCheck]
              })
            ]
          })
        ]
      }),
      createElement("div", { className: "btn-group", children: actions })
    );
  }

  render();
  return card;
}
