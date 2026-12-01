/**
 * AVERO — Exercise Tutorial Video Data Registry
 * By RaynTech
 *
 * Kept intentionally separate from the workout engine and exercises.js so verified
 * tutorial URLs can be maintained independently without modifying workout logic.
 *
 * Strict Honesty & Attribution Policy:
 * - Never invent or guess YouTube watch IDs or URLs.
 * - Unverified entries explicitly keep `videoUrl: null` so the UI displays
 *   "Tutorial not available yet" alongside an optional safe YouTube search link
 *   and allows users to save their own trusted tutorial URL per exercise.
 */

import { buildYouTubeSearchUrl } from "../utils/helpers.js";
import { EXERCISE_LIBRARY } from "./exercises.js";

/**
 * Curated verified YouTube tutorial registry keyed by exerciseId.
 * Populate `videoUrl` only when an authentic channel + video ID demonstrating
 * the exact exercise has been manually verified.
 */
export const CURATED_EXERCISE_VIDEOS = Object.freeze({
  // Example schema when populated with manually verified demonstrations:
  // "wall-pushup": {
  //   videoTitle: "How to Do Wall Push-Ups Safely",
  //   channelName: "Verified Fitness Instructor",
  //   videoUrl: "https://www.youtube.com/watch?v=...",
  //   embedAllowed: true
  // }
});

/**
 * Resolve complete tutorial metadata for an exercise ID, combining curated records
 * cleanly with deterministic YouTube search links and no API key requirement.
 * @param {string} exerciseId
 * @param {string} [exerciseName=""]
 * @returns {{
 *   exerciseId: string,
 *   videoTitle: string|null,
 *   channelName: string|null,
 *   videoUrl: string|null,
 *   embedAllowed: boolean,
 *   verified: boolean,
 *   statusLabel: string,
 *   youtubeSearchUrl: string
 * }}
 */
export function getExerciseTutorialEntry(exerciseId, exerciseName = "") {
  const curated = CURATED_EXERCISE_VIDEOS[exerciseId] || null;
  const fallbackName =
    exerciseName ||
    EXERCISE_LIBRARY.find((ex) => ex.id === exerciseId)?.name ||
    exerciseId;
  const youtubeSearchUrl = buildYouTubeSearchUrl(fallbackName);

  if (curated && typeof curated.videoUrl === "string" && curated.videoUrl.startsWith("https://")) {
    return {
      exerciseId,
      videoTitle: curated.videoTitle || `${fallbackName} Tutorial`,
      channelName: curated.channelName || "Verified Fitness Educator",
      videoUrl: curated.videoUrl,
      embedAllowed: curated.embedAllowed !== false,
      verified: true,
      statusLabel: "Verified tutorial ready",
      youtubeSearchUrl
    };
  }

  return {
    exerciseId,
    videoTitle: null,
    channelName: null,
    videoUrl: null,
    embedAllowed: false,
    verified: false,
    statusLabel: "Tutorial not available yet",
    youtubeSearchUrl
  };
}

/**
 * Return full registry map across all current exercises cleanly.
 */
export function getAllExerciseTutorials() {
  return EXERCISE_LIBRARY.map((ex) => getExerciseTutorialEntry(ex.id, ex.name));
}
