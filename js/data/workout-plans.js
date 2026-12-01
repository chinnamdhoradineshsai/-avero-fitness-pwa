/**
 * AVERO — Workout Plans, Weekly Split, Duration & Goal Presets
 * By RaynTech
 */

export const WEEKLY_SPLIT = Object.freeze([
  {
    day: "Monday",
    shortDay: "Mon",
    focus: "Upper Body — Push",
    categoryFocus: "Chest and Triceps",
    muscleGroups: ["Chest", "Front Shoulders", "Triceps"],
    isRest: false,
    isWalkingDay: false,
    summary:
      "Controlled pushing patterns (wall, incline, floor, or dumbbell pressing) paired with triceps stability."
  },
  {
    day: "Tuesday",
    shortDay: "Tue",
    focus: "Lower Body — Legs & Glutes",
    categoryFocus: "Legs",
    muscleGroups: ["Quads", "Glutes", "Hamstrings"],
    isRest: false,
    isWalkingDay: false,
    summary:
      "Squat, hip-hinge, and glute movements separating upper-body days for balanced muscular recovery."
  },
  {
    day: "Wednesday",
    shortDay: "Wed",
    focus: "Core, Stability and Cardio",
    categoryFocus: "Shoulders and Core",
    muscleGroups: ["Core", "Stability", "Cardio", "Active Recovery"],
    isRest: false,
    isWalkingDay: true,
    summary:
      "Trunk stability, comfortable cardio rhythm, and optional brisk walking to stay energized mid-week."
  },
  {
    day: "Thursday",
    shortDay: "Thu",
    focus: "Upper Body — Pull",
    categoryFocus: "Back and Biceps",
    muscleGroups: ["Upper Back", "Lats", "Biceps", "Rear Shoulders"],
    isRest: false,
    isWalkingDay: false,
    summary:
      "Posture-supporting pulling movements and arm control spaced cleanly 72 hours from Monday push work."
  },
  {
    day: "Friday",
    shortDay: "Fri",
    focus: "Lower Body & Balance",
    categoryFocus: "Legs",
    muscleGroups: ["Unilateral Legs", "Calves", "Balance", "Hips"],
    isRest: false,
    isWalkingDay: false,
    summary:
      "Single-leg control, calf strength, and gentle balance stability distinct from Tuesday squats and bridges."
  },
  {
    day: "Saturday",
    shortDay: "Sat",
    focus: "Full-Body & Enjoyable Cardio",
    categoryFocus: "Full Body",
    muscleGroups: ["Full Body", "Cardio", "Coordination"],
    isRest: false,
    isWalkingDay: false,
    summary:
      "Functional full-body flow combining enjoyable rhythmic cardio and coordinated multi-joint movement."
  },
  {
    day: "Sunday",
    shortDay: "Sun",
    focus: "Rest, Recovery & Gentle Mobility",
    categoryFocus: "Rest",
    muscleGroups: ["Recovery", "Mobility"],
    isRest: true,
    isWalkingDay: false,
    summary:
      "Dedicated rest day for sleep, hydration, casual steps, and optional gentle mobility or stretching."
  }
]);

export const PLAN_DURATIONS = Object.freeze([
  {
    id: "6_months",
    label: "6 Months",
    months: 6,
    description:
      "A 6-month consistency horizon to build sustainable movement routines at your own pace."
  },
  {
    id: "1_year",
    label: "1 Year",
    months: 12,
    description:
      "A full-year activity plan focused on steady long-term habits, mobility, and strength."
  }
]);

export const PLAN_DURATION_DISCLAIMER =
  "This represents the duration of your activity and consistency plan, not a guaranteed physical transformation or weight-loss period.";

export const DURATION_BREAKDOWNS = Object.freeze({
  15: { total: 15, warmup: 3, main: 10, cooldown: 2, maxExercises: 2 },
  20: { total: 20, warmup: 4, main: 13, cooldown: 3, maxExercises: 3 },
  30: { total: 30, warmup: 5, main: 20, cooldown: 5, maxExercises: 4 },
  45: { total: 45, warmup: 6, main: 33, cooldown: 6, maxExercises: 5 },
  60: { total: 60, warmup: 8, main: 44, cooldown: 8, maxExercises: 6 },
  90: { total: 90, warmup: 10, main: 70, cooldown: 10, maxExercises: 6 },
  120: { total: 120, warmup: 12, main: 96, cooldown: 12, maxExercises: 7 }
});

export const SUGGESTED_STEP_GOALS = Object.freeze([
  { value: 3000, label: "3,000 steps (Light daily walk)" },
  { value: 6000, label: "6,000 steps (Everyday baseline)" },
  { value: 10000, label: "10,000 steps (Active target)" }
]);
