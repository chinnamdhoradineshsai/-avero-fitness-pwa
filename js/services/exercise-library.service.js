/**
 * AVERO — Exercise Library & Tutorial Catalog Facade
 * By RaynTech
 *
 * Reuses library.service.js and exercise-videos.js without duplication,
 * exposing grouped movement queries, stretching filters, and tutorial metadata.
 */

export * from "./library.service.js";
export {
  CURATED_EXERCISE_VIDEOS,
  getAllExerciseTutorials,
  getExerciseTutorialEntry
} from "../data/exercise-videos.js";

import { getAllLibraryExercises } from "./library.service.js";
import { getExerciseTutorialEntry } from "../data/exercise-videos.js";

/**
 * Return exercises belonging to a high-level functional movement group.
 * @param {string} groupLabel
 */
export function getExercisesByMovementGroup(groupLabel) {
  const all = getAllLibraryExercises();
  if (!groupLabel || groupLabel === "All") return all;
  const target =
    groupLabel === "Stretching and Mobility" ? "Stretching & Mobility" : groupLabel;
  return all.filter((ex) => ex.muscleGroupCategory === target);
}

/**
 * Return Stretching & Mobility exercises optionally filtered by timing role
 * ("warmup" | "between" | "cooldown" | "flexibility").
 * @param {string} [role="All"]
 */
export function getStretchingAndMobilityExercises(role = "All") {
  const stretches = getAllLibraryExercises().filter(
    (ex) =>
      ex.muscleGroupCategory === "Stretching & Mobility" ||
      ex.category === "Stretching and Mobility" ||
      (Array.isArray(ex.stretchRoles) && ex.stretchRoles.length > 0)
  );
  if (!role || role === "All") return stretches;
  return stretches.filter((ex) => Array.isArray(ex.stretchRoles) && ex.stretchRoles.includes(role));
}

/**
 * Combine an exercise with its separate tutorial metadata entry cleanly.
 */
export function getExerciseWithTutorial(exerciseId) {
  const ex = getAllLibraryExercises().find((item) => item.id === exerciseId) || null;
  if (!ex) return null;
  return {
    ...ex,
    tutorial: getExerciseTutorialEntry(ex.id, ex.name)
  };
}
