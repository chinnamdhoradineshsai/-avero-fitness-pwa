/**
 * AVERO — Exercise Library Route Alias
 * Re-exports renderExerciseLibraryPage cleanly so existing imports stay compatible.
 */

import { renderExerciseLibraryPage } from "./exercise-library.js";

export function renderLibraryPage() {
  return renderExerciseLibraryPage();
}

export { renderExerciseLibraryPage };
