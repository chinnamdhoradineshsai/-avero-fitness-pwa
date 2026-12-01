/**
 * AVERO — Workout Music Shortcuts Service
 * By RaynTech
 *
 * Manages categorized user playlist & music app URLs with validation,
 * offline awareness, optional YouTube embed detection (no API key needed),
 * and RLS-protected Supabase sync.
 */

import { validateMusicUrl } from "../utils/validation.js";
import {
  deleteUserTableRow,
  fetchUserTableRows,
  upsertUserTableRow
} from "./cloud-sync.service.js";
import { storageService } from "./storage.service.js";

export const MUSIC_SHORTCUTS_KEY = "workout_music_shortcuts";

export const MUSIC_CATEGORIES = Object.freeze([
  "Upbeat",
  "Focus",
  "Warm-Up",
  "Recovery",
  "General"
]);

/**
 * Return all saved music shortcuts sorted newest-updated first.
 */
export function getMusicShortcuts() {
  const list = storageService.get(MUSIC_SHORTCUTS_KEY, []);
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) =>
    String(b.updatedAt || b.createdAt || "").localeCompare(
      String(a.updatedAt || a.createdAt || "")
    )
  );
}

/**
 * Create or update a music shortcut after validating title and URL.
 */
export async function saveMusicShortcut({ id, title, category, url }) {
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle || cleanTitle.length > 60) {
    return {
      ok: false,
      error: "Please enter a playlist title (1–60 characters)."
    };
  }

  const check = validateMusicUrl(url);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const cleanCategory = MUSIC_CATEGORIES.includes(category) ? category : "General";
  const nowIso = new Date().toISOString();
  const list = getMusicShortcuts();
  const existingIdx = id ? list.findIndex((item) => item.id === id) : -1;

  const record = {
    id: existingIdx >= 0 ? list[existingIdx].id : `music-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    category: cleanCategory,
    url: check.url,
    provider: check.provider,
    youtubeEmbedUrl: check.youtubeEmbedUrl || null,
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : nowIso,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
  }
  storageService.set(MUSIC_SHORTCUTS_KEY, list);

  await upsertUserTableRow(
    "music_shortcuts",
    {
      shortcut_id: record.id,
      title: record.title,
      category: record.category,
      url: record.url,
      updated_at: record.updatedAt
    },
    "user_id,shortcut_id"
  );

  return { ok: true, shortcut: record };
}

/**
 * Remove a saved music shortcut locally and in Supabase.
 */
export async function deleteMusicShortcut(id) {
  if (!id) return { ok: false };
  const list = getMusicShortcuts().filter((item) => item.id !== id);
  storageService.set(MUSIC_SHORTCUTS_KEY, list);
  await deleteUserTableRow("music_shortcuts", "shortcut_id", id);
  return { ok: true };
}

/**
 * Pull saved music shortcuts from Supabase and merge with local list.
 */
export async function syncMusicShortcutsFromCloud() {
  const res = await fetchUserTableRows("music_shortcuts", "updated_at", false);
  if (!res.ok) return res;

  const byId = new Map();
  for (const item of getMusicShortcuts()) {
    byId.set(item.id, item);
  }

  for (const row of res.rows) {
    const check = validateMusicUrl(row.url);
    if (!check.valid) continue;
    const sid = row.shortcut_id;
    const localUpdated = byId.get(sid)?.updatedAt || "";
    const cloudUpdated = row.updated_at || "";
    if (!localUpdated || cloudUpdated >= localUpdated) {
      byId.set(sid, {
        id: sid,
        title: row.title || "Workout Playlist",
        category: MUSIC_CATEGORIES.includes(row.category) ? row.category : "General",
        url: check.url,
        provider: check.provider,
        youtubeEmbedUrl: check.youtubeEmbedUrl || null,
        createdAt: row.created_at || cloudUpdated || new Date().toISOString(),
        updatedAt: cloudUpdated || new Date().toISOString()
      });
    }
  }

  storageService.set(MUSIC_SHORTCUTS_KEY, Array.from(byId.values()));
  return { ok: true, count: byId.size };
}
