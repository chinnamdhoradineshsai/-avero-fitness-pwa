/**
 * AVERO — Central Exercise-to-Preview Image Registry
 * By RaynTech
 *
 * Maintains an explicit entry for every exercise in EXERCISE_LIBRARY:
 * - "verified": Genuine 1:1 matching exercise photograph or studio render on disk
 *   showing the exact exercise posture and required equipment.
 * - "needs_attention": Exercise currently awaiting a dedicated verified photograph
 *   (strictly returns null for `getExercisePreviewImage` so no unrelated photo is reused).
 */

import { EXERCISE_LIBRARY } from "./exercises.js";

const STUDIO_3D_BASE = "./assets/images/3d";
const PREVIEW_IMG_BASE = "./assets/images/previews";

/**
 * Strictly 1:1 verified preview image assets by exact exercise ID.
 * Reusing generic or mismatched-equipment renders for unrelated variations is forbidden.
 */
export const EXERCISE_PREVIEW_IMAGES = Object.freeze({
  "wall-pushup": {
    src: `${PREVIEW_IMG_BASE}/wall-pushup-preview.jpg`,
    label: "Wall Push-Up preview"
  },
  "incline-pushup": {
    src: `${PREVIEW_IMG_BASE}/incline-pushup-preview.jpg`,
    label: "Incline Push-Up preview"
  },
  "knee-pushup": {
    src: `${PREVIEW_IMG_BASE}/knee-pushup-preview.jpg`,
    label: "Knee Push-Up preview"
  },
  "triceps-bench-dip": {
    src: `${PREVIEW_IMG_BASE}/bench-dip-preview.jpg`,
    label: "Bench Triceps Dip preview"
  },
  "chair-squat": {
    src: `${PREVIEW_IMG_BASE}/chair-squat-preview.jpg`,
    label: "Chair Squat preview"
  },
  "step-up": {
    src: `${PREVIEW_IMG_BASE}/step-up-preview.jpg`,
    label: "Controlled Step-Up preview"
  },
  "calf-raise": {
    src: `${PREVIEW_IMG_BASE}/calf-raise-preview.jpg`,
    label: "Standing Calf Raise preview"
  },
  "band-row": {
    src: `${PREVIEW_IMG_BASE}/band-row-preview.jpg`,
    label: "Seated Resistance Band Row preview"
  },
  "bird-dog": {
    src: `${PREVIEW_IMG_BASE}/bird-dog-preview.jpg`,
    label: "Bird-Dog preview"
  },
  "cat-cow-mobility": {
    src: `${PREVIEW_IMG_BASE}/cat-cow-preview.jpg`,
    label: "Cat-Cow Mobility preview"
  },
  "childs-pose": {
    src: `${PREVIEW_IMG_BASE}/childs-pose-preview.jpg`,
    label: "Child's Pose preview"
  },
  "brisk-walk": {
    src: `${PREVIEW_IMG_BASE}/brisk-walk-preview.jpg`,
    label: "Conversational Walk preview"
  },
  "dead-bug": {
    src: `${PREVIEW_IMG_BASE}/dead-bug-preview.jpg`,
    label: "Dead Bug preview"
  },
  "standing-quad-stretch": {
    src: `${PREVIEW_IMG_BASE}/standing-quad-stretch-preview.jpg`,
    label: "Supported Standing Quadriceps Stretch preview"
  },
  "standard-pushup": {
    src: `${STUDIO_3D_BASE}/pushup-3d.jpg`,
    label: "Standard Push-Up preview"
  },
  "forearm-plank": {
    src: `${STUDIO_3D_BASE}/plank-core-3d.jpg`,
    label: "Forearm Plank preview"
  },
  "bodyweight-squat": {
    src: `${STUDIO_3D_BASE}/squat-3d.jpg`,
    label: "Bodyweight Squat preview"
  },
  "reverse-lunge": {
    src: `${STUDIO_3D_BASE}/lunge-3d.jpg`,
    label: "Reverse Lunge preview"
  },
  "glute-bridge": {
    src: `${STUDIO_3D_BASE}/glute-bridge-3d.jpg`,
    label: "Glute Bridge preview"
  },
  "db-bent-row": {
    src: `${STUDIO_3D_BASE}/row-pull-3d.jpg`,
    label: "Dumbbell Bent-Over Row preview"
  },
  "db-shoulder-press": {
    src: `${STUDIO_3D_BASE}/overhead-press-3d.jpg`,
    label: "Dumbbell Shoulder Press preview"
  },
  "hamstring-stretch": {
    src: `${STUDIO_3D_BASE}/hamstring-stretch-3d.jpg`,
    label: "Hamstring Stretch preview"
  },
  "march-in-place": {
    src: `${STUDIO_3D_BASE}/cardio-march-3d.jpg`,
    label: "Marching in Place preview"
  }
});

/**
 * Full central audit map covering every exercise in EXERCISE_LIBRARY.
 * Exercises without a 1:1 verified asset are explicitly flagged "needs_attention".
 */
export const EXERCISE_PREVIEW_REGISTRY = Object.freeze(
  Object.fromEntries(
    EXERCISE_LIBRARY.map((ex) => {
      const verified = EXERCISE_PREVIEW_IMAGES[ex.id] || null;
      if (verified) {
        return [
          ex.id,
          Object.freeze({
            exerciseId: ex.id,
            exerciseName: ex.name,
            src: verified.src,
            label: verified.label,
            status: "verified",
            verified: true,
            reason: "Matched 1:1 to verified posture and equipment preview image."
          })
        ];
      }
      return [
        ex.id,
        Object.freeze({
          exerciseId: ex.id,
          exerciseName: ex.name,
          src: null,
          label: `${ex.name} preview pending`,
          status: "needs_attention",
          verified: false,
          reason:
            "Needs dedicated verified photograph matching exact posture and equipment."
        })
      ];
    })
  )
);

/**
 * Return the full audit record (verified or needs_attention) for an exercise.
 * @param {string|Object} exerciseOrId
 * @returns {Object|null}
 */
export function getExercisePreviewRecord(exerciseOrId) {
  const id = typeof exerciseOrId === "string" ? exerciseOrId : exerciseOrId?.id || "";
  return EXERCISE_PREVIEW_REGISTRY[id] || null;
}

/**
 * Look up strictly posture-verified preview image for an exercise, or null if none is verified.
 * @param {string|Object} exerciseOrId
 * @returns {{ src: string, label: string } | null}
 */
export function getExercisePreviewImage(exerciseOrId) {
  const id = typeof exerciseOrId === "string" ? exerciseOrId : exerciseOrId?.id || "";
  return EXERCISE_PREVIEW_IMAGES[id] || null;
}

/**
 * Summarize preview coverage across the entire library.
 * @returns {{ total: number, verifiedCount: number, missingCount: number, verifiedIds: string[], missingIds: string[] }}
 */
export function getExercisePreviewAuditSummary() {
  const records = Object.values(EXERCISE_PREVIEW_REGISTRY);
  const verifiedIds = records.filter((r) => r.verified).map((r) => r.exerciseId);
  const missingIds = records.filter((r) => !r.verified).map((r) => r.exerciseId);
  return {
    total: records.length,
    verifiedCount: verifiedIds.length,
    missingCount: missingIds.length,
    verifiedIds,
    missingIds
  };
}
