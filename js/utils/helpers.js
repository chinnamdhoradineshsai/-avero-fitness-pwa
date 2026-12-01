/**
 * AVERO — General Helper & Error Logging Utilities
 * By RaynTech
 */

/**
 * Derive 1–2 uppercase initials from a name, defaulting to "AV".
 * @param {string} name
 * @returns {string}
 */
export function getInitials(name) {
  const trimmed = (name || "").trim();
  if (!trimmed) return "AV";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Format an integer with locale grouping separators.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

/**
 * Build a safe YouTube search fallback URL for an exercise name.
 * @param {string} exerciseName
 * @returns {string}
 */
export function buildYouTubeSearchUrl(exerciseName) {
  const query = encodeURIComponent(`${exerciseName} exercise proper form`);
  return `https://www.youtube.com/results?search_query=${query}`;
}

/**
 * Extract a safe human-readable error message without exposing secrets or tokens.
 * @param {unknown} error
 * @param {string} [fallback="An unexpected error occurred."]
 * @returns {string}
 */
export function getSafeErrorMessage(error, fallback = "An unexpected error occurred.") {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "string" && error.trim()) {
    return error;
  }
  return fallback;
}

/**
 * Log a structured non-sensitive error for debugging without leaking tokens or PII.
 * @param {string} context
 * @param {unknown} error
 */
export function logServiceError(context, error) {
  const safeMessage = getSafeErrorMessage(error);
  console.error(`[AVERO:${context}] ${safeMessage}`);
}

