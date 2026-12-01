/**
 * AVERO — Connectivity Detection Service
 * By RaynTech
 *
 * Tracks browser online/offline signals AND real network request failures,
 * so an online browser without working internet is handled honestly.
 */

class ConnectivityService {
  constructor() {
    this.browserOnline =
      typeof navigator !== "undefined" ? Boolean(navigator.onLine) : true;
    this.requestFailed = false;
    this.reconnecting = false;
    this.pendingCount = 0;
    this.listeners = new Set();
    this.initialized = false;
  }

  init() {
    if (this.initialized || typeof window === "undefined") return;
    this.initialized = true;

    window.addEventListener("online", () => {
      this.browserOnline = true;
      this.reconnecting = true;
      this.requestFailed = false;
      this.notify();
    });

    window.addEventListener("offline", () => {
      this.browserOnline = false;
      this.reconnecting = false;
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

  markNetworkFailure() {
    this.requestFailed = true;
    this.reconnecting = false;
    this.notify();
  }

  markNetworkRecovered() {
    this.requestFailed = false;
    this.reconnecting = false;
    this.notify();
  }

  setReconnecting(flag) {
    this.reconnecting = Boolean(flag);
    this.notify();
  }

  setPendingCount(count) {
    this.pendingCount = Math.max(0, Number(count) || 0);
    this.notify();
  }

  /**
   * Determine effective status: "offline" | "reconnecting" | "sync_pending" | "online"
   */
  getState() {
    let status = "online";
    if (!this.browserOnline || this.requestFailed) {
      status = "offline";
    } else if (this.reconnecting) {
      status = "reconnecting";
    } else if (this.pendingCount > 0) {
      status = "sync_pending";
    }

    return {
      status,
      browserOnline: this.browserOnline,
      requestFailed: this.requestFailed,
      reconnecting: this.reconnecting,
      pendingCount: this.pendingCount,
      isOnline: this.browserOnline && !this.requestFailed
    };
  }
}

export const connectivityService = new ConnectivityService();

