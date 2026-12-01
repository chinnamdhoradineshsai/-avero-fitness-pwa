/**
 * AVERO — Recovery, Stretching & Joint Mobility Routines
 * By RaynTech
 *
 * Offline-first guided mobility, stretching, warm-up, cool-down, and rest-day flows.
 * Zero weight-loss or medical claims.
 */

export const RECOVERY_TYPES = Object.freeze([
  "All",
  "Stretching",
  "Joint Mobility",
  "Rest-Day Activity",
  "Warm-Up Flow",
  "Cool-Down Flow"
]);

export const RECOVERY_EDUCATION_CARDS = Object.freeze([
  {
    id: "edu-warmup",
    title: "Why Gentle Warm-Ups Matter",
    summary:
      "Spend 3–5 minutes moving shoulders, spine, hips, and knees through easy ranges before heavier sets. A gradual temperature rise improves comfort and awareness without tiring you out."
  },
  {
    id: "edu-cooldown",
    title: "Calm Cool-Down & Breathing",
    summary:
      "Slowing your breathing for 2–4 minutes after effort signals your nervous system to wind down. Pair relaxed nasal inhales with unhurried exhales while stretching lightly."
  },
  {
    id: "edu-pacing",
    title: "Listening to Discomfort vs Effort",
    summary:
      "Muscular effort feels steady and manageable; sharp joint pinching or dizziness is a clear signal to pause, switch to an easier variation, or pick a planned rest day."
  }
]);

export const RECOVERY_ROUTINES = Object.freeze([
  {
    id: "rec-spine-hip-flow",
    title: "Daily Spine & Hip Unwind",
    type: "Joint Mobility",
    durationMinutes: 10,
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    description:
      "Gentle quadruped spinal waves, thoracic rotations, and 90/90 hip switches to relieve stiffness cleanly.",
    exerciseIds: ["cat-cow-mobility", "thoracic-rotation", "hip-90-90"]
  },
  {
    id: "rec-desk-shoulder-release",
    title: "Upper Body & Posture Stretch Flow",
    type: "Stretching",
    durationMinutes: 10,
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    description:
      "Opens the upper back, chest, and shoulders smoothly after long sitting or pressing sessions.",
    exerciseIds: ["cat-cow-mobility", "prone-ytw", "thoracic-rotation"]
  },
  {
    id: "rec-rest-day-walk-stretch",
    title: "Rest-Day Easy Walk & Core Stability",
    type: "Rest-Day Activity",
    durationMinutes: 20,
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    description:
      "Low-pressure movement pairing comfortable conversational walking with controlled Bird-Dog and hip mobility.",
    exerciseIds: ["brisk-walk", "bird-dog", "hip-90-90"]
  },
  {
    id: "rec-dynamic-warmup",
    title: "All-Purpose Dynamic Warm-Up",
    type: "Warm-Up Flow",
    durationMinutes: 10,
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Beginner",
    description:
      "Prepares hips, ankles, core, and shoulders before any Home or Gym workout session.",
    exerciseIds: ["cat-cow-mobility", "inchworm-walkout", "bodyweight-squat"]
  },
  {
    id: "rec-mat-cooldown",
    title: "Evening Mat Recovery & Cool-Down",
    type: "Cool-Down Flow",
    durationMinutes: 15,
    equipmentTier: "Basic equipment",
    requiredEquipment: ["Mat"],
    difficulty: "Beginner",
    description:
      "Unhurried floor sequence on a comfortable mat for spine, glutes, and calm post-session recovery.",
    exerciseIds: ["dead-bug", "glute-bridge", "thoracic-rotation", "hip-90-90"]
  },
  {
    id: "rec-athletic-mobility",
    title: "Full-Body Control & Balance Flow",
    type: "Joint Mobility",
    durationMinutes: 20,
    equipmentTier: "No equipment",
    requiredEquipment: [],
    difficulty: "Intermediate",
    description:
      "Controlled bodyweight coordination linking walkouts, anti-rotation plank taps, lunges, and hip switches.",
    exerciseIds: ["inchworm-walkout", "pike-shoulder-tap", "reverse-lunge", "hip-90-90"]
  }
]);
