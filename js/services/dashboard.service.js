/**
 * AVERO — Customizable Dashboard Layout Service
 * By RaynTech
 *
 * Manages dashboard card ordering, show/hide visibility preferences,
 * default layout restoration, and Supabase sync on user_preferences.
 */

import { authService } from "../auth/auth.service.js";
import { logServiceError } from "../utils/helpers.js";
import { storageService } from "./storage.service.js";

export const DASHBOARD_LAYOUT_KEY = "dashboard_layout_prefs";

export const DASHBOARD_CARD_CATALOG = Object.freeze([
  { id: "quick_actions", title: "Quick Actions", description: "Fast navigation shortcuts." },
  { id: "todays_dual_goals", title: "Today's Dual Daily Goals", description: "Daily workout goal plus live walking step entry." },
  { id: "activity_metrics", title: "Daily Summary Metrics", description: "Steps, next session, and reminder status." },
  { id: "upcoming_reminders", title: "Upcoming Reminders", description: "Enabled daily schedules in your local timezone." },
  { id: "todays_workout", title: "Today's Planned Workout", description: "Today's scheduled training or rest day card." },
  { id: "weekly_activity", title: "Weekly Activity Overview", description: "7-day workout completion split." },
  { id: "walking_progress", title: "Walking Progress Summary", description: "Weekly step goal progress and active days." },
  { id: "upcoming_workouts", title: "Upcoming Workouts", description: "Next active sessions from your smart calendar." },
  { id: "progress_charts", title: "Progress Charts", description: "7-day workout and walking visual bar chart." },
  { id: "achievements", title: "Achievements", description: "Milestones earned from genuine recorded sessions." },
  { id: "plan_and_recent", title: "Plan Timeline & Recent History", description: "Consistency plan horizon and recent activities." }
]);

export const DEFAULT_DASHBOARD_ORDER = Object.freeze(
  DASHBOARD_CARD_CATALOG.map((c) => c.id)
);

const VALID_IDS = new Set(DEFAULT_DASHBOARD_ORDER);

/**
 * Normalize a saved dashboard layout against the catalog so new cards appear
 * cleanly and unknown IDs are filtered out.
 */
export function normalizeDashboardLayout(raw = {}) {
  const inputOrder = Array.isArray(raw.order) ? raw.order : [];
  const seen = new Set();
  const order = [];

  for (const id of inputOrder) {
    if (VALID_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }
  for (const id of DEFAULT_DASHBOARD_ORDER) {
    if (!seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }

  const hiddenIds = Array.isArray(raw.hiddenIds)
    ? Array.from(new Set(raw.hiddenIds.filter((id) => VALID_IDS.has(id))))
    : [];

  return { order, hiddenIds };
}

/**
 * Load current dashboard layout preferences.
 */
export function getDashboardLayout() {
  const raw = storageService.get(DASHBOARD_LAYOUT_KEY, {});
  return normalizeDashboardLayout(raw);
}

/**
 * Save dashboard card order and hidden cards locally and sync to Supabase if signed in.
 */
export async function saveDashboardLayout(layout) {
  const normalized = normalizeDashboardLayout(layout);
  storageService.set(DASHBOARD_LAYOUT_KEY, normalized);

  const client = authService.getClient();
  const { user } = authService.getState();
  if (client && user) {
    try {
      const { error } = await client
        .from("user_preferences")
        .update({
          dashboard_card_order: normalized.order,
          dashboard_hidden_cards: normalized.hiddenIds,
          updated_at: new Date().toISOString()
        })
        .eq("user_id", user.id);
      if (error && !/column|does not exist/i.test(String(error.message || ""))) {
        logServiceError("dashboard.saveCloudLayout", error);
      }
    } catch (error) {
      logServiceError("dashboard.saveCloudLayout", error);
    }
  }

  return normalized;
}

/**
 * Reorder a card cleanly by direction (-1 up, +1 down).
 */
export function reorderDashboardCard(order, cardId, direction) {
  const list = [...order];
  const idx = list.indexOf(cardId);
  const nextIdx = idx + direction;
  if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return list;
  const [item] = list.splice(idx, 1);
  list.splice(nextIdx, 0, item);
  return list;
}

/**
 * Move a card from `fromId` to the position of `targetId` (for drag-and-drop).
 */
export function moveDashboardCardToTarget(order, fromId, targetId) {
  if (!fromId || !targetId || fromId === targetId) return [...order];
  const list = [...order];
  const fromIdx = list.indexOf(fromId);
  const toIdx = list.indexOf(targetId);
  if (fromIdx < 0 || toIdx < 0) return list;
  const [moved] = list.splice(fromIdx, 1);
  list.splice(toIdx, 0, moved);
  return list;
}

/**
 * Toggle visibility for one dashboard card ID.
 */
export function toggleDashboardCardHidden(hiddenIds, cardId) {
  const set = new Set(hiddenIds);
  if (set.has(cardId)) set.delete(cardId);
  else set.add(cardId);
  return Array.from(set);
}

/**
 * Reset dashboard card order and visibility back to defaults.
 */
export async function restoreDefaultDashboardLayout() {
  return saveDashboardLayout({
    order: [...DEFAULT_DASHBOARD_ORDER],
    hiddenIds: []
  });
}

/**
 * Sync dashboard layout preferences from Supabase user_preferences when signed in.
 */
export async function syncDashboardLayoutFromCloud() {
  const client = authService.getClient();
  const { user } = authService.getState();
  if (!client || !user) return { ok: false };

  try {
    const { data, error } = await client
      .from("user_preferences")
      .select("dashboard_card_order, dashboard_hidden_cards")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error || !data) return { ok: false };
    if (
      Array.isArray(data.dashboard_card_order) &&
      data.dashboard_card_order.length > 0
    ) {
      const normalized = normalizeDashboardLayout({
        order: data.dashboard_card_order,
        hiddenIds: data.dashboard_hidden_cards || []
      });
      storageService.set(DASHBOARD_LAYOUT_KEY, normalized);
      return { ok: true, layout: normalized };
    }
    return { ok: true };
  } catch (error) {
    logServiceError("dashboard.syncFromCloud", error);
    return { ok: false };
  }
}
