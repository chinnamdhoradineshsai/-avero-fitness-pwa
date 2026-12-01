/**
 * AVERO — Private Local Image Storage Service (IndexedDB)
 * By RaynTech
 *
 * Stores user-uploaded profile pictures, dashboard backgrounds, and theme
 * images locally in IndexedDB rather than stuffing large base64 strings
 * into localStorage or automatically uploading private photos to Supabase.
 */

import { logServiceError } from "../utils/helpers.js";
import { storageService } from "./storage.service.js";

const DB_NAME = "avero_media_db";
const DB_VERSION = 1;
const STORE_NAME = "user_images";

export const ALLOWED_IMAGE_TYPES = Object.freeze([
  "image/jpeg",
  "image/png",
  "image/webp"
]);

export const MAX_RAW_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB input limit

export const IMAGE_SLOTS = Object.freeze({
  PROFILE_AVATAR: "profile_avatar",
  PROFILE_BACKGROUND: "profile_background",
  DASHBOARD_BACKGROUND: "dashboard_background",
  SECTION_BACKGROUND: "section_background",
  THEME_IMAGE: "theme_image",
  THEME_IMAGE_DARK: "theme_image_dark",
  THEME_IMAGE_LIGHT: "theme_image_light",
  POPUP_CUSTOM_IMAGE: "popup_custom_image",
  POPUP_BACKGROUND: "popup_background"
});

function resolveScopedSlotKey(slot) {
  const uid = storageService.get("active_auth_user_id", null);
  return uid ? `${uid}::${slot}` : slot;
}

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "slot" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Unable to open local image storage."));
  });
}

/**
 * Validate a selected File object before resizing or storing.
 * @param {File} file
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateImageFile(file) {
  if (!file || typeof file !== "object") {
    return { valid: false, error: "Please choose an image file." };
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: "Unsupported image format. Please choose a JPEG, PNG, or WebP file."
    };
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    return {
      valid: false,
      error: "Image file is too large (maximum 8 MB before compression)."
    };
  }
  return { valid: true };
}

/**
 * Resize and compress an uploaded image File using an offscreen canvas.
 * @param {File} file
 * @param {number} maxWidth
 * @param {number} maxHeight
 * @returns {Promise<{ dataUrl: string, width: number, height: number }>}
 */
function compressImageFile(file, maxWidth, maxHeight) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Corrupted or unreadable image file."));
      img.onload = () => {
        const ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const targetW = Math.max(1, Math.round(img.width * ratio));
        const targetH = Math.max(1, Math.round(img.height * ratio));

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas image processing unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const dataUrl = canvas.toDataURL(outputType, 0.82);
        resolve({ dataUrl, width: targetW, height: targetH });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function processAndSaveImage(slot, file) {
  const check = validateImageFile(file);
  if (!check.valid) {
    return { ok: false, error: check.error };
  }

  const maxW = slot === IMAGE_SLOTS.PROFILE_AVATAR ? 320 : 1440;
  const maxH = slot === IMAGE_SLOTS.PROFILE_AVATAR ? 320 : 900;

  const scopedKey = resolveScopedSlotKey(slot);
  try {
    const { dataUrl, width, height } = await compressImageFile(file, maxW, maxH);
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({
        slot: scopedKey,
        rawSlot: slot,
        dataUrl,
        width,
        height,
        updatedAt: new Date().toISOString()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB write failed."));
    });
    db.close();
    return { ok: true, dataUrl, width, height };
  } catch (error) {
    logServiceError(`imageStorage.save(${slot})`, error);
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Unable to save image locally."
    };
  }
}

export async function getStoredImage(slot) {
  const scopedKey = resolveScopedSlotKey(slot);
  try {
    const db = await openMediaDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(scopedKey);
      req.onsuccess = () => {
        if (req.result || scopedKey === slot) {
          resolve(req.result || null);
        } else {
          const fallbackReq = store.get(slot);
          fallbackReq.onsuccess = () => resolve(fallbackReq.result || null);
          fallbackReq.onerror = () => resolve(null);
        }
      };
      req.onerror = () => reject(req.error || new Error("IndexedDB read failed."));
    });
    db.close();
    return record?.dataUrl || "";
  } catch (error) {
    logServiceError(`imageStorage.get(${slot})`, error);
    return "";
  }
}

export async function removeStoredImage(slot) {
  const scopedKey = resolveScopedSlotKey(slot);
  try {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(scopedKey);
      if (scopedKey !== slot) store.delete(slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB delete failed."));
    });
    db.close();
    return true;
  } catch (error) {
    logServiceError(`imageStorage.remove(${slot})`, error);
    return false;
  }
}

export async function clearAllStoredImages() {
  try {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("IndexedDB clear failed."));
    });
    db.close();
    return true;
  } catch (error) {
    logServiceError("imageStorage.clearAll", error);
    return false;
  }
}
