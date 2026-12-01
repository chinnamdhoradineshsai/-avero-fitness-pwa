/**
 * AVERO — PWA Installation Service
 * By RaynTech
 *
 * Captures beforeinstallprompt where supported, detects installed standalone
 * mode, avoids repetitive prompts, and provides honest manual steps.
 */

import { storageService } from "../services/storage.service.js";
import { logServiceError } from "../utils/helpers.js";

const DISMISSED_KEY = "install_banner_dismissed_at";
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

class InstallService {
  constructor() {
    this.deferredPrompt = null;
    this.listeners = new Set();
    this.initialized = false;
  }

  init() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      this.deferredPrompt = event;
      this.notify();
    });

    window.addEventListener("appinstalled", () => {
      this.deferredPrompt = null;
      this.notify();
    });
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }

  isInstalled() {
    if (typeof window === "undefined") return false;
    const standaloneMedia =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches;
    const iosStandalone = Boolean(window.navigator?.standalone);
    return standaloneMedia || iosStandalone;
  }

  canPrompt() {
    return Boolean(this.deferredPrompt) && !this.isInstalled();
  }

  isDismissedRecently() {
    const ts = storageService.get(DISMISSED_KEY, 0);
    if (!ts || typeof ts !== "number") return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  }

  dismissPromptBanner() {
    storageService.set(DISMISSED_KEY, Date.now());
    this.notify();
  }

  shouldShowBanner() {
    return this.canPrompt() && !this.isDismissedRecently();
  }

  async promptInstall() {
    if (!this.deferredPrompt) {
      return { outcome: "unavailable" };
    }
    try {
      this.deferredPrompt.prompt();
      const choice = await this.deferredPrompt.userChoice;
      this.deferredPrompt = null;
      this.notify();
      return { outcome: choice?.outcome || "dismissed" };
    } catch (error) {
      logServiceError("install.promptInstall", error);
      return { outcome: "error" };
    }
  }

  getState() {
    return {
      installed: this.isInstalled(),
      canPrompt: this.canPrompt(),
      shouldShowBanner: this.shouldShowBanner()
    };
  }

  getManualInstructions() {
    return {
      androidChrome: [
        "Open AVERO in Chrome.",
        "Open the browser menu (three dots in the top corner).",
        "Select Install app or Add to Home Screen, depending on browser support.",
        "Confirm installation."
      ],
      iphoneSafari: [
        "Open AVERO in Safari.",
        "Tap the Share button at the bottom of the screen.",
        "Scroll down and select Add to Home Screen.",
        "Tap Add to confirm."
      ]
    };
  }
}

export const installService = new InstallService();

