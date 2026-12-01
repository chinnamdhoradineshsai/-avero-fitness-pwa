/**
 * AVERO — Daily Energy Check-In Service
 * By RaynTech
 *
 * Optional pre-workout energy check-ins with supportive, non-medical activity
 * adjustments, history management (including individual or full deletion),
 * and RLS-protected Supabase sync.
 */

import { getTodayIsoDate } from "../utils/date.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const ENERGY_CHECKINS_KEY = "energy_checkins";
export const ENERGY_SKIPPED_DATES_KEY = "energy_checkin_skipped_dates";

export const ENERGY_CHECKIN_OPTIONS = Object.freeze([
  {
    id: "Energetic",
    label: "Energetic",
    suggestion:
      "You feel ready to move. Enjoy your planned session at a steady, controlled pace.",
    recommendedAction: "proceed"
  },
  {
    id: "Feeling normal",
    label: "Feeling normal",
    suggestion:
      "A balanced baseline works great. Start with an unhurried warm-up and listen to your body.",
    recommendedAction: "proceed"
  },
  {
    id: "A little tired",
    label: "A little tired",
    suggestion:
      "Ease in gently: take longer rest pauses (+30s) or swap to an easier variation anytime.",
    recommendedAction: "gentle_rest"
  },
  {
    id: "Need a lighter activity",
    label: "Need a lighter activity",
    suggestion:
      "A lighter movement day still builds your habit. Try reducing sets or switching to mobility & walking.",
    recommendedAction: "lighter"
  },
  {
    id: "Prefer to rest",
    label: "Prefer to rest",
    suggestion:
      "Choosing planned rest supports long-term consistency and is never marked as a missed day.",
    recommendedAction: "rest"
  }
]);

export function getEnergyCheckins() {
  const list = storageService.get(ENERGY_CHECKINS_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
  );
}

export function getTodayEnergyCheckin(todayIso = getTodayIsoDate()) {
  return getEnergyCheckins().find((c) => c.date === todayIso) || null;
}

export function isCheckinSkippedForDate(dateIso = getTodayIsoDate()) {
  const skipped = storageService.get(ENERGY_SKIPPED_DATES_KEY, []);
  return Array.isArray(skipped) && skipped.includes(dateIso);
}

export function skipCheckinForDate(dateIso = getTodayIsoDate()) {
  const skipped = new Set(storageService.get(ENERGY_SKIPPED_DATES_KEY, []));
  skipped.add(dateIso);
  storageService.set(ENERGY_SKIPPED_DATES_KEY, Array.from(skipped).slice(-14));
}

export async function recordEnergyCheckin(moodLevel, dateIso = getTodayIsoDate()) {
  const option = ENERGY_CHECKIN_OPTIONS.find((opt) => opt.id === moodLevel);
  if (!option) {
    return { ok: false, error: "Invalid energy option selected." };
  }

  const nowIso = new Date().toISOString();
  const entry = {
    id: `energy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: dateIso,
    moodLevel: option.id,
    suggestion: option.suggestion,
    recommendedAction: option.recommendedAction,
    createdAt: nowIso
  };

  const list = [entry, ...getEnergyCheckins()];
  storageService.set(ENERGY_CHECKINS_KEY, list.slice(0, 180));

  await upsertUserTableRow(
    "energy_checkins",
    {
      checkin_id: entry.id,
      checkin_date: entry.date,
      mood_level: entry.moodLevel,
      suggestion_shown: entry.suggestion,
      created_at: entry.createdAt
    },
    "user_id,checkin_id"
  );

  return { ok: true, entry };
}

export async function deleteEnergyCheckin(id) {
  if (!id) return { ok: false };
  const next = getEnergyCheckins().filter((c) => c.id !== id);
  storageService.set(ENERGY_CHECKINS_KEY, next);
  await deleteUserTableRow("energy_checkins", "checkin_id", id);
  return { ok: true };
}

export async function clearAllEnergyCheckins() {
  const existing = getEnergyCheckins();
  storageService.set(ENERGY_CHECKINS_KEY, []);
  storageService.remove(ENERGY_SKIPPED_DATES_KEY);
  for (const item of existing) {
    await deleteUserTableRow("energy_checkins", "checkin_id", item.id);
  }
  return { ok: true };
}

export async function syncEnergyCheckinsFromCloud() {
  const res = await fetchUserTableRows("energy_checkins", "created_at", false);
  if (!res.ok) return res;

  const byId = new Map();
  for (const item of getEnergyCheckins()) {
    byId.set(item.id, item);
  }

  for (const row of res.rows) {
    if (!row.checkin_id) continue;
    const opt = ENERGY_CHECKIN_OPTIONS.find((o) => o.id === row.mood_level);
    if (!opt) continue;
    if (!byId.has(row.checkin_id)) {
      byId.set(row.checkin_id, {
        id: row.checkin_id,
        date: String(row.checkin_date || "").slice(0, 10),
        moodLevel: opt.id,
        suggestion: row.suggestion_shown || opt.suggestion,
        recommendedAction: opt.recommendedAction,
        createdAt: row.created_at || new Date().toISOString()
      });
    }
  }

  const merged = Array.from(byId.values()).sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
  );
  storageService.set(ENERGY_CHECKINS_KEY, merged.slice(0, 180));
  return { ok: true, count: merged.length };
}
