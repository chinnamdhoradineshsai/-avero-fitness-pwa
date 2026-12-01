/**
 * AVERO — Pending Sync Queue Service
 * By RaynTech
 *
 * Stores offline or failed cloud mutations safely with duplicate prevention
 * and replays them only when connectivity returns and the user is authenticated.
 * Never silently overwrites newer cloud profile data.
 */

import { storageService } from "../services/storage.service.js";
import { logServiceError } from "../utils/helpers.js";
import { connectivityService } from "./connectivity.service.js";

const QUEUE_KEY = "pending_sync_queue";

class SyncQueueService {
  constructor() {
    this.flushing = false;
    this.conflictMessage = "";
  }

  getQueue() {
    const list = storageService.get(QUEUE_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  saveQueue(items) {
    storageService.set(QUEUE_KEY, items);
    connectivityService.setPendingCount(items.length);
  }

  /**
   * Add or replace a queued sync operation keyed by dedupeKey.
   * @param {{ dedupeKey: string, type: string, payload: Object, createdAt?: string }} item
   */
  enqueue(item) {
    if (!item?.dedupeKey || !item?.type) return;
    const ownerUserId =
      item.userId !== undefined
        ? item.userId
        : storageService.get("active_auth_user_id", null);
    const current = this.getQueue();
    const filtered = current.filter((x) => x.dedupeKey !== item.dedupeKey);
    filtered.push({
      dedupeKey: item.dedupeKey,
      type: item.type,
      payload: item.payload,
      userId: ownerUserId || null,
      queuedAt: item.createdAt || new Date().toISOString()
    });
    this.saveQueue(filtered);
  }

  clearQueue() {
    this.conflictMessage = "";
    storageService.remove(QUEUE_KEY);
    connectivityService.setPendingCount(0);
  }

  getConflictMessage() {
    return this.conflictMessage;
  }

  clearConflict() {
    this.conflictMessage = "";
    connectivityService.notify();
  }

  /**
   * Replay pending items sequentially using injected handlers.
   * Strictly skips or drops mutations owned by a different user ID to prevent cross-account leakage.
   * @param {Object} handlers
   */
  async flush({ isAuthenticated, currentUserId = null, handlers }) {
    if (this.flushing || !isAuthenticated) return { flushed: 0, remaining: this.getQueue().length };
    const queue = this.getQueue();
    if (queue.length === 0) {
      connectivityService.setPendingCount(0);
      connectivityService.setReconnecting(false);
      return { flushed: 0, remaining: 0 };
    }

    this.flushing = true;
    connectivityService.setReconnecting(true);
    let flushed = 0;
    const remaining = [];

    try {
      for (const item of queue) {
        if (item.userId && currentUserId && item.userId !== currentUserId) {
          // Never push Account A's queued mutation under Account B's session
          continue;
        }
        const handler = handlers[item.type];
        if (typeof handler !== "function") continue;

        const res = await handler(item.payload);
        if (res?.conflict) {
          this.conflictMessage =
            res.error ||
            "Cloud data is newer than your offline profile edit. Please review in Profile or Backup.";
          remaining.push(item);
        } else if (res?.ok) {
          flushed += 1;
        } else {
          remaining.push(item);
        }
      }
      this.saveQueue(remaining);
      if (remaining.length === 0) {
        connectivityService.markNetworkRecovered();
      } else {
        connectivityService.setReconnecting(false);
      }
      return { flushed, remaining: remaining.length };
    } catch (error) {
      logServiceError("syncQueue.flush", error);
      connectivityService.markNetworkFailure();
      return { flushed, remaining: this.getQueue().length };
    } finally {
      this.flushing = false;
    }
  }
}

export const syncQueueService = new SyncQueueService();

