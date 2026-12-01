/**
 * AVERO — Input Validation Utilities
 * By RaynTech
 */

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Validate and sanitize a user's preferred name.
 * @param {unknown} rawName
 * @returns {{ valid: boolean, value: string, error: string }}
 */
export function validateName(rawName) {
  const trimmed = typeof rawName === "string" ? rawName.trim() : "";
  if (!trimmed) {
    return { valid: false, value: "", error: "Please enter your first or preferred name." };
  }
  if (trimmed.length > 40) {
    return { valid: false, value: trimmed, error: "Name must be 40 characters or fewer." };
  }
  return { valid: true, value: trimmed, error: "" };
}

/**
 * Validate a manual daily step entry (0 to 100,000).
 * @param {unknown} rawSteps
 * @returns {{ valid: boolean, value: number, error: string }}
 */
export function validateStepCount(rawSteps) {
  const text = String(rawSteps ?? "").trim();
  const parsed = Number(text);
  if (!text || !Number.isInteger(parsed) || parsed < 0 || parsed > 100000) {
    return {
      valid: false,
      value: 0,
      error: "Please enter a whole number between 0 and 100,000."
    };
  }
  return { valid: true, value: parsed, error: "" };
}

/**
 * Validate a comfortable daily step goal (1,000 to 50,000).
 * @param {unknown} rawGoal
 * @returns {{ valid: boolean, value: number, error: string }}
 */
export function validateStepGoal(rawGoal) {
  const text = String(rawGoal ?? "").trim();
  const parsed = Number(text);
  if (!text || !Number.isInteger(parsed) || parsed < 1000 || parsed > 50000) {
    return {
      valid: false,
      value: 8000,
      error: "Enter a comfortable daily goal between 1,000 and 50,000 steps."
    };
  }
  return { valid: true, value: parsed, error: "" };
}

/**
 * Validate a 24-hour reminder time string (HH:MM).
 * @param {unknown} rawTime
 * @returns {{ valid: boolean, value: string, error: string }}
 */
export function validateReminderTime(rawTime) {
  const text = typeof rawTime === "string" ? rawTime.trim() : "";
  if (!TIME_HHMM_REGEX.test(text)) {
    return {
      valid: false,
      value: "08:00",
      error: "Select a valid time in HH:MM format."
    };
  }
  return { valid: true, value: text, error: "" };
}

/**
 * Extract an 11-character YouTube video ID from a valid YouTube URL.
 * @param {string} rawUrl
 * @returns {string|null}
 */
export function extractYouTubeVideoId(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch (err) {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0] || "";
    return YOUTUBE_ID_REGEX.test(id) ? id : null;
  }

  if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "youtube-nocookie.com"
  ) {
    if (parsed.pathname === "/watch") {
      const v = parsed.searchParams.get("v") || "";
      return YOUTUBE_ID_REGEX.test(v) ? v : null;
    }

    const segments = parsed.pathname.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === "embed" || segments[0] === "shorts")
    ) {
      return YOUTUBE_ID_REGEX.test(segments[1]) ? segments[1] : null;
    }
  }

  return null;
}

/**
 * Validate a user-provided YouTube URL and return normalized watch & embed URLs.
 * @param {string} rawUrl
 * @returns {{ valid: boolean, videoId?: string, watchUrl?: string, embedUrl?: string, error?: string }}
 */
export function validateYouTubeUrl(rawUrl) {
  const videoId = extractYouTubeVideoId(rawUrl);
  if (!videoId) {
    return {
      valid: false,
      error:
        "Enter a valid YouTube link (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...)."
    };
  }

  return {
    valid: true,
    videoId,
    watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
  };
}

const YOUTUBE_LIST_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;

/**
 * Validate a user-saved workout music / playlist link and detect optional
 * keyless YouTube video/playlist embed support.
 * @param {string} rawUrl
 */
export function validateMusicUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return { valid: false, error: "Please enter a music or playlist URL." };
  }
  const trimmed = rawUrl.trim();
  if (trimmed.length > 500) {
    return { valid: false, error: "URL must be 500 characters or fewer." };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Please enter a valid web URL starting with https://."
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      valid: false,
      error: "Only standard http:// or https:// music links are permitted."
    };
  }

  const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
  if (!host.includes(".")) {
    return { valid: false, error: "Enter a complete website link (e.g. https://open.spotify.com/...)." };
  }

  let provider = "Music Link";
  let youtubeEmbedUrl = null;

  if (host === "open.spotify.com" || host === "spotify.link") {
    provider = "Spotify";
  } else if (host === "music.youtube.com") {
    provider = "YouTube Music";
  } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
    provider = "YouTube";
  } else if (host === "music.apple.com") {
    provider = "Apple Music";
  } else if (host === "soundcloud.com" || host === "on.soundcloud.com") {
    provider = "SoundCloud";
  }

  const ytVideo = validateYouTubeUrl(trimmed);
  if (ytVideo.valid) {
    youtubeEmbedUrl = ytVideo.embedUrl;
  } else if (
    host === "youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com"
  ) {
    const listId = parsed.searchParams.get("list") || "";
    if (YOUTUBE_LIST_REGEX.test(listId)) {
      youtubeEmbedUrl = `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}`;
    }
  }

  return {
    valid: true,
    url: parsed.href,
    provider,
    youtubeEmbedUrl
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validate an email address for account login or registration.
 * @param {unknown} rawEmail
 * @returns {{ valid: boolean, value: string, error: string }}
 */
export function validateEmail(rawEmail) {
  const trimmed = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!trimmed) {
    return { valid: false, value: "", error: "Please enter your email address." };
  }
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return { valid: false, value: trimmed, error: "Please enter a valid email address." };
  }
  return { valid: true, value: trimmed, error: "" };
}

/**
 * Validate a password for login or new account creation.
 * @param {unknown} rawPassword
 * @param {{ minLength?: number }} [options]
 * @returns {{ valid: boolean, value: string, error: string }}
 */
export function validatePassword(rawPassword, { minLength = 6 } = {}) {
  const pwd = typeof rawPassword === "string" ? rawPassword : "";
  if (!pwd) {
    return { valid: false, value: "", error: "Please enter your password." };
  }
  if (pwd.length < minLength) {
    return {
      valid: false,
      value: pwd,
      error: `Password must be at least ${minLength} characters.`
    };
  }
  if (pwd.length > 128) {
    return { valid: false, value: pwd, error: "Password must be 128 characters or fewer." };
  }
  return { valid: true, value: pwd, error: "" };
}

