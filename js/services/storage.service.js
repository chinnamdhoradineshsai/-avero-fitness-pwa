/**
 * AVERO — Storage Service
 * By RaynTech
 *
 * Centralized abstraction over client-side persistence (localStorage).
 * Handles JSON serialization, availability checks, and safe error logging
 * without leaking sensitive details.
 */

import { APP_CONFIG } from "../config/app.config.js";
import { logServiceError } from "../utils/helpers.js";

export class StorageService {
  constructor({
    namespace = APP_CONFIG.storageNamespace,
    schemaVersion = APP_CONFIG.storageSchemaVersion,
    backend = typeof window !== "undefined" ? window.localStorage : null
  } = {}) {
    this.namespace = namespace;
    this.schemaVersion = schemaVersion;
    this.prefix = `${this.namespace}:${this.schemaVersion}:`;
    this.backend = backend;
  }

  buildKey(key) {
    return `${this.prefix}${key}`;
  }

  isAvailable() {
    if (!this.backend) return false;
    try {
      const probeKey = this.buildKey("__probe__");
      this.backend.setItem(probeKey, "1");
      this.backend.removeItem(probeKey);
      return true;
    } catch (error) {
      logServiceError("storage.isAvailable", error);
      return false;
    }
  }

  get(key, fallback = null) {
    if (!this.backend) return fallback;
    try {
      const raw = this.backend.getItem(this.buildKey(key));
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      logServiceError(`storage.get(${key})`, error);
      return fallback;
    }
  }

  set(key, value) {
    if (!this.backend) return false;
    try {
      const serialized = JSON.stringify(value);
      this.backend.setItem(this.buildKey(key), serialized);
      return true;
    } catch (error) {
      logServiceError(`storage.set(${key})`, error);
      return false;
    }
  }

  remove(key) {
    if (!this.backend) return false;
    try {
      this.backend.removeItem(this.buildKey(key));
      return true;
    } catch (error) {
      logServiceError(`storage.remove(${key})`, error);
      return false;
    }
  }

  keys() {
    if (!this.backend) return [];
    const result = [];
    for (let i = 0; i < this.backend.length; i += 1) {
      const fullKey = this.backend.key(i);
      if (fullKey && fullKey.startsWith(this.prefix)) {
        result.push(fullKey.slice(this.prefix.length));
      }
    }
    return result;
  }

  exportAll() {
    const snapshot = {};
    for (const key of this.keys()) {
      snapshot[key] = this.get(key, null);
    }
    return snapshot;
  }

  clearNamespace() {
    if (!this.backend) return false;
    try {
      for (const key of this.keys()) {
        this.remove(key);
      }
      return true;
    } catch (error) {
      logServiceError("storage.clearNamespace", error);
      return false;
    }
  }
}

export const storageService = new StorageService();

