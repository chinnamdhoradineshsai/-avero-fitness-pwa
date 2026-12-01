/**
 * AVERO — Date & Time Utilities
 * By RaynTech
 */

/**
 * Return today's local date as YYYY-MM-DD.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getTodayIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Add months to a YYYY-MM-DD date string and return YYYY-MM-DD.
 * @param {string} isoDate
 * @param {number} months
 * @returns {string}
 */
export function addMonthsToIso(isoDate, months) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setMonth(dt.getMonth() + months);
  return getTodayIsoDate(dt);
}

/**
 * Return the Monday YYYY-MM-DD for the week containing `date`.
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function getStartOfWeekIso(date = new Date()) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return getTodayIsoDate(copy);
}

/**
 * Return the last N calendar dates (oldest to newest) as YYYY-MM-DD with short weekday label.
 * @param {number} [days=7]
 * @param {Date} [anchor=new Date()]
 * @returns {Array<{ iso: string, shortDay: string }>}
 */
export function getRecentCalendarDays(days = 7, anchor = new Date()) {
  const result = [];
  const fmt = new Intl.DateTimeFormat("en-US", { weekday: "short" });
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const dt = new Date(
      anchor.getFullYear(),
      anchor.getMonth(),
      anchor.getDate() - offset
    );
    result.push({
      iso: getTodayIsoDate(dt),
      shortDay: fmt.format(dt)
    });
  }
  return result;
}

/**
 * Return a polite time-of-day greeting.
 * @param {Date} [now=new Date()]
 * @returns {string}
 */
export function getTimeGreeting(now = new Date()) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Format a Date object into a friendly header string (e.g. "Sunday, Nov 29").
 * @param {Date} [date=new Date()]
 * @returns {string}
 */
export function formatDisplayDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(date);
}

/**
 * Format a YYYY-MM-DD string into a readable short date (e.g. "Nov 29, 2026").
 * @param {string} isoDate
 * @returns {string}
 */
export function formatIsoDate(isoDate) {
  if (!isoDate || typeof isoDate !== "string") return "Not set";
  const parts = isoDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(dt);
}

/**
 * Return current local time in 24-hour HH:MM format.
 * @param {Date} [now=new Date()]
 * @returns {string}
 */
export function getCurrentTimeHHMM(now = new Date()) {
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

