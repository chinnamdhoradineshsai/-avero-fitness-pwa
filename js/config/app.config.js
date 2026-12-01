/**
 * AVERO — Application Configuration & Static Metadata
 * By RaynTech
 */

export const APP_CONFIG = Object.freeze({
  name: "AVERO",
  company: "RaynTech",
  tagline: "Move Better. Grow Stronger.",
  version: "1.0.0",
  stage: "Stage 12–14 — Smart Walking, Nutrition & Production Polish",
  storageNamespace: "avero",
  storageSchemaVersion: "v1",
  defaultRoute: "home",
  routes: Object.freeze([
    {
      id: "home",
      label: "Home",
      hash: "#home",
      title: "AVERO — Home"
    },
    {
      id: "workouts",
      label: "Workouts",
      hash: "#workouts",
      title: "AVERO — Workouts"
    },
    {
      id: "edit-plan",
      label: "Edit Plan",
      hash: "#edit-plan",
      title: "AVERO — Edit Plan"
    },
    {
      id: "activity",
      label: "Activity",
      hash: "#activity",
      title: "AVERO — Activity"
    },
    {
      id: "nutrition",
      label: "Nutrition",
      hash: "#nutrition",
      title: "AVERO — Nutrition"
    },
    {
      id: "progress",
      label: "Progress",
      hash: "#progress",
      title: "AVERO — Progress"
    },
    {
      id: "profile",
      label: "Profile",
      hash: "#profile",
      title: "AVERO — Profile"
    }
  ]),
  secondaryRoutes: Object.freeze([
    {
      id: "session",
      title: "AVERO — Workout Session"
    },
    {
      id: "settings",
      title: "AVERO — Settings & Reminders"
    },
    {
      id: "history",
      title: "AVERO — Workout History"
    },
    {
      id: "backup",
      title: "AVERO — Data Backup & Restore"
    },
    {
      id: "appearance",
      title: "AVERO — Appearance & Personalization"
    },
    {
      id: "completion-settings",
      title: "AVERO — Completion Experience"
    },
    {
      id: "library",
      title: "AVERO — Exercise Library"
    },
    {
      id: "exercise-details",
      title: "AVERO — Exercise Demonstration & Details"
    },
    {
      id: "builder",
      title: "AVERO — Custom Workout Builder"
    },
    {
      id: "journal",
      title: "AVERO — Workout Journal"
    },
    {
      id: "recovery",
      title: "AVERO — Recovery & Mobility Centre"
    },
    {
      id: "stretching",
      title: "AVERO — Stretching & Mobility"
    },
    {
      id: "welcome",
      title: "AVERO — Overview"
    }
  ]),
  safetyNotice:
    "AVERO supports healthy movement, strength, mobility, consistency, and recovery. If you experience pain, dizziness, or have an injury or medical condition, consult a qualified healthcare professional before exercising.",
  privacySummary:
    "Your preferences and activity logs stay on your device by default, or sync privately to your own Supabase account when signed in with email or Google."
});

