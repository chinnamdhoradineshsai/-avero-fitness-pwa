/**
 * AVERO — Workout Journal Service
 * By RaynTech
 *
 * Manages optional private post-activity reflections, date/calendar filtering,
 * backup serialization support, and RLS-protected Supabase sync.
 */

import { getTodayIsoDate } from "../utils/date.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const WORKOUT_JOURNAL_KEY = "workout_journal_entries";

function sanitizeNote(val, maxLen = 1000) {
  return String(val || "").trim().slice(0, maxLen);
}

/**
 * Return all stored journal entries sorted newest-date & newest-created first.
 */
export function getJournalEntries() {
  const list = storageService.get(WORKOUT_JOURNAL_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const dCmp = String(b.date || "").localeCompare(String(a.date || ""));
    if (dCmp !== 0) return dCmp;
    return String(b.updatedAt || b.createdAt || "").localeCompare(
      String(a.updatedAt || a.createdAt || "")
    );
  });
}

/**
 * Return journal entries matching a specific YYYY-MM-DD date.
 */
export function getJournalEntriesByDate(isoDate) {
  return getJournalEntries().filter((entry) => entry.date === isoDate);
}

/**
 * Return a Set of YYYY-MM-DD dates that contain one or more journal entries.
 */
export function getJournalDatesSet() {
  return new Set(getJournalEntries().map((e) => e.date).filter(Boolean));
}

/**
 * Create or update a journal reflection entry and sync with Supabase.
 */
export async function saveJournalEntry({
  id,
  date = getTodayIsoDate(),
  activityFocus = "Workout",
  enjoyedNote = "",
  difficultNote = "",
  nextTimeNote = "",
  generalNote = ""
}) {
  const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))
    ? date
    : getTodayIsoDate();
  const enjoyed = sanitizeNote(enjoyedNote);
  const difficult = sanitizeNote(difficultNote);
  const nextTime = sanitizeNote(nextTimeNote);
  const general = sanitizeNote(generalNote);

  if (!enjoyed && !difficult && !nextTime && !general) {
    return {
      ok: false,
      error: "Write at least one reflection note before saving."
    };
  }

  const nowIso = new Date().toISOString();
  const list = getJournalEntries();
  const existingIdx = id ? list.findIndex((item) => item.id === id) : -1;

  const entry = {
    id:
      existingIdx >= 0
        ? list[existingIdx].id
        : `journal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: cleanDate,
    activityFocus: sanitizeNote(activityFocus, 80) || "Workout",
    enjoyedNote: enjoyed,
    difficultNote: difficult,
    nextTimeNote: nextTime,
    generalNote: general,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : nowIso,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) {
    list[existingIdx] = entry;
  } else {
    list.unshift(entry);
  }
  storageService.set(WORKOUT_JOURNAL_KEY, list);

  await upsertUserTableRow(
    "workout_journal",
    {
      entry_id: entry.id,
      entry_date: entry.date,
      activity_focus: entry.activityFocus,
      enjoyed_note: entry.enjoyedNote,
      difficult_note: entry.difficultNote,
      next_time_note: entry.nextTimeNote,
      general_note: entry.generalNote,
      updated_at: entry.updatedAt
    },
    "user_id,entry_id"
  );

  return { ok: true, entry };
}

/**
 * Delete a workout journal entry locally and in Supabase.
 */
export async function deleteJournalEntry(entryId) {
  if (!entryId) return { ok: false };
  const next = getJournalEntries().filter((item) => item.id !== entryId);
  storageService.set(WORKOUT_JOURNAL_KEY, next);
  await deleteUserTableRow("workout_journal", "entry_id", entryId);
  return { ok: true };
}

/**
 * Pull workout journal entries from Supabase and merge locally.
 */
export async function syncWorkoutJournalFromCloud() {
  const res = await fetchUserTableRows("workout_journal", "entry_date", false);
  if (!res.ok) return res;

  const byId = new Map();
  for (const item of getJournalEntries()) {
    byId.set(item.id, item);
  }

  for (const row of res.rows) {
    if (!row.entry_id) continue;
    const localUpdated = byId.get(row.entry_id)?.updatedAt || "";
    const cloudUpdated = row.updated_at || "";
    if (!localUpdated || cloudUpdated >= localUpdated) {
      byId.set(row.entry_id, {
        id: row.entry_id,
        date: String(row.entry_date || "").slice(0, 10),
        activityFocus: row.activity_focus || "Workout",
        enjoyedNote: row.enjoyed_note || "",
        difficultNote: row.difficult_note || "",
        nextTimeNote: row.next_time_note || "",
        generalNote: row.general_note || "",
        createdAt: row.created_at || cloudUpdated || new Date().toISOString(),
        updatedAt: cloudUpdated || new Date().toISOString()
      });
    }
  }

  storageService.set(WORKOUT_JOURNAL_KEY, Array.from(byId.values()));
  return { ok: true, count: byId.size };
}
