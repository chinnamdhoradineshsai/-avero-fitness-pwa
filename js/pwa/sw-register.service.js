/**
 * AVERO — Service Worker Registration & Update Service
 * By RaynTech
 *
 * Registers sw.js safely, detects waiting updates, avoids mid-workout
 * disruption, and prevents infinite reload loops.
 */

import { logServiceError } from "../utils/helpers.js";

class SwRegisterService {
  constructor() {
    this.registration = null;
    this.updateWaiting = false;
    this.reloading = false;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      listener({ updateAvailable: this.updateWaiting });
    }
  }

  isSupported() {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return false;
    }
    return (
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    );
  }

  async register() {
    if (!this.isSupported()) return null;

    const hadController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      if (this.reloading) return;
      if (typeof window !== "undefined" && window.location.hash === "#session") {
        this.updateWaiting = true;
        this.notify();
        return;
      }
      this.reloading = true;
      window.location.reload();
    });

    try {
      const reg = await navigator.serviceWorker.register("./sw.js", {
        scope: "./"
      });
      this.registration = reg;

      if (reg.waiting && navigator.serviceWorker.controller) {
        this.updateWaiting = true;
        this.notify();
      }

      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (
            installing.state === "installed" &&
            navigator.serviceWorker.controller
          ) {
            this.updateWaiting = true;
            this.notify();
          }
        });
      });

      return reg;
    } catch (error) {
      logServiceError("swRegister.register", error);
      return null;
    }
  }

  /**
   * Apply a waiting service worker update cleanly when the user confirms.
   */
  applyUpdate() {
    if (this.registration?.waiting) {
      this.registration.waiting.postMessage({ type: "SKIP_WAITING" });
      return true;
    }
    return false;
  }
}

export const swRegisterService = new SwRegisterService();

