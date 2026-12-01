/**
 * AVERO — Optional Fitness Device Integration Service
 * By RaynTech
 *
 * Provides transparent browser capability detection, explicit user opt-in consent,
 * selectable sync scopes, disconnect controls, and an optional Web Bluetooth check.
 * NEVER simulates or fabricates step counts or sensor data.
 */

import { authService } from "../auth/auth.service.js";
import { logServiceError } from "../utils/helpers.js";
import { storageService } from "./storage.service.js";

export const DEVICE_INTEGRATION_KEY = "device_integration_prefs";

export const DEFAULT_DEVICE_PREFS = Object.freeze({
  enabled: false,
  consentAccepted: false,
  platformId: "none",
  deviceName: "",
  connectedAt: null,
  syncTypes: {
    steps: true,
    walks: true,
    activeMinutes: false
  },
  lastStatusMessage: "Manual activity logging active (no device connected)."
});

export function normalizeDevicePrefs(raw = {}) {
  const syncTypes = raw.syncTypes && typeof raw.syncTypes === "object" ? raw.syncTypes : {};
  return {
    enabled: Boolean(raw.enabled),
    consentAccepted: Boolean(raw.consentAccepted),
    platformId:
      typeof raw.platformId === "string" ? raw.platformId : "none",
    deviceName: typeof raw.deviceName === "string" ? raw.deviceName.slice(0, 80) : "",
    connectedAt: raw.connectedAt || null,
    syncTypes: {
      steps: syncTypes.steps === undefined ? true : Boolean(syncTypes.steps),
      walks: syncTypes.walks === undefined ? true : Boolean(syncTypes.walks),
      activeMinutes: Boolean(syncTypes.activeMinutes)
    },
    lastStatusMessage:
      typeof raw.lastStatusMessage === "string" && raw.lastStatusMessage
        ? raw.lastStatusMessage
        : DEFAULT_DEVICE_PREFS.lastStatusMessage
  };
}

export function getDeviceIntegrationPrefs() {
  const saved = storageService.get(DEVICE_INTEGRATION_KEY, {});
  return normalizeDevicePrefs(saved);
}

export async function saveDeviceIntegrationPrefs(partial = {}) {
  const current = getDeviceIntegrationPrefs();
  const next = normalizeDevicePrefs({
    ...current,
    ...partial,
    syncTypes: {
      ...current.syncTypes,
      ...(partial.syncTypes || {})
    }
  });

  storageService.set(DEVICE_INTEGRATION_KEY, next);

  const client = authService.getClient();
  const { user } = authService.getState();
  if (client && user) {
    try {
      const { error } = await client
        .from("user_preferences")
        .update({
          device_integration_prefs: next,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", user.id);
      if (error && !/column|does not exist/i.test(String(error.message || ""))) {
        logServiceError("deviceIntegration.saveCloud", error);
      }
    } catch (error) {
      logServiceError("deviceIntegration.saveCloud", error);
    }
  }
  return next;
}

/**
 * Inspect genuine browser/platform capability flags cleanly.
 * Never pretends unsupported native Health APIs exist in a web browser.
 */
export function detectDeviceCapabilities() {
  const hasNavigator = typeof navigator !== "undefined";
  const webBluetoothAvailable = Boolean(
    hasNavigator &&
      navigator.bluetooth &&
      typeof navigator.bluetooth.requestDevice === "function"
  );
  const healthConnectBridgeAvailable = Boolean(
    typeof window !== "undefined" &&
      window.AndroidHealthConnect &&
      typeof window.AndroidHealthConnect.isAvailable === "function"
  );

  return {
    webBluetoothAvailable,
    healthConnectAvailable: healthConnectBridgeAvailable,
    appleHealthAvailable: false,
    summaryMessage: healthConnectBridgeAvailable
      ? "Native Health Connect bridge detected."
      : webBluetoothAvailable
        ? "Web Bluetooth is supported in this browser for compatible heart-rate monitors. Google Health Connect and background step counting require an Android native app wrapper."
        : "Automatic device step syncing is unavailable in this web browser. Google Health Connect & Apple Health require a native mobile build and user OS permissions. Your manual walking logs stay active and accurate."
  };
}

/**
 * Explicit opt-in consent step (does not fabricate any synced records).
 */
export async function optInDeviceIntegration(syncTypes = null) {
  const caps = detectDeviceCapabilities();
  const statusMsg = caps.healthConnectAvailable
    ? "Opted in for native Health Connect sync."
    : caps.webBluetoothAvailable
      ? "Opted in for optional Web Bluetooth check. OS step sync awaits a native mobile wrapper."
      : "Preferences saved. Manual entry stays primary while browser hardware sync is unavailable.";

  return saveDeviceIntegrationPrefs({
    enabled: true,
    consentAccepted: true,
    platformId: caps.healthConnectAvailable ? "google_health_connect" : "browser_pref",
    syncTypes: syncTypes || getDeviceIntegrationPrefs().syncTypes,
    lastStatusMessage: statusMsg
  });
}

/**
 * Attempt genuine Web Bluetooth heart-rate device pairing only when explicitly triggered
 * by user gesture after consent. Never generates fake readings or errors silently.
 */
export async function requestOptionalBluetoothSensor() {
  const caps = detectDeviceCapabilities();
  if (!caps.webBluetoothAvailable) {
    return {
      ok: false,
      unavailable: true,
      error: "Web Bluetooth is unavailable in this browser."
    };
  }

  try {
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: ["heart_rate"] }]
    });
    const deviceName = device?.name || "Bluetooth Heart-Rate Sensor";
    const prefs = await saveDeviceIntegrationPrefs({
      enabled: true,
      consentAccepted: true,
      platformId: "web_bluetooth_hr",
      deviceName,
      connectedAt: new Date().toISOString(),
      lastStatusMessage: `Paired optional sensor metadata: ${deviceName}.`
    });
    return { ok: true, deviceName, prefs };
  } catch (error) {
    logServiceError("deviceIntegration.requestBluetooth", error);
    return {
      ok: false,
      cancelled: error?.name === "NotFoundError",
      error:
        error?.name === "NotFoundError"
          ? "No Bluetooth sensor selected."
          : "Unable to access Bluetooth device in this browser."
    };
  }
}

/**
 * Attempt genuine step reading ONLY from an exposed native device bridge (never fakes steps).
 * Requires explicit opt-in consent and native bridge availability.
 */
export async function readTodayStepsFromSupportedSource() {
  const prefs = getDeviceIntegrationPrefs();
  if (!prefs.enabled || !prefs.consentAccepted) {
    return {
      ok: false,
      permissionRequired: true,
      error: "Please opt in to device permissions before refreshing automatic steps."
    };
  }
  const caps = detectDeviceCapabilities();
  if (!caps.healthConnectAvailable) {
    return {
      ok: false,
      unavailable: true,
      error:
        "Automatic OS step sync is unavailable in this web browser. Google Health Connect requires an Android native wrapper."
    };
  }

  try {
    const rawSteps = await window.AndroidHealthConnect.readTodaySteps();
    const cleanSteps = Math.max(0, Math.min(100000, Math.round(Number(rawSteps) || 0)));
    const updatedPrefs = await saveDeviceIntegrationPrefs({
      lastStatusMessage: `Synced ${cleanSteps.toLocaleString()} steps at ${new Date().toLocaleTimeString()}.`
    });
    return { ok: true, steps: cleanSteps, syncedAt: new Date().toISOString(), prefs: updatedPrefs };
  } catch (error) {
    logServiceError("deviceIntegration.readTodaySteps", error);
    return {
      ok: false,
      error: "Permission denied or unable to read step count from Health Connect."
    };
  }
}

/**
 * Disconnect any optional integration & reset consent flags cleanly.
 */
export async function disconnectDeviceIntegration() {
  return saveDeviceIntegrationPrefs({
    enabled: false,
    consentAccepted: false,
    platformId: "none",
    deviceName: "",
    connectedAt: null,
    lastStatusMessage: "Disconnected. Manual walking & workout tracking remain active."
  });
}
