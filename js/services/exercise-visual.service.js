/**
 * AVERO — 3D Exercise Demonstration & Visual Service
 * By RaynTech
 *
 * Maps every exercise in the 105-exercise catalog to:
 * 1) Accurate multi-phase 3D humanoid keyframes (Starting, Movement, Controlled Peak, Return)
 *    with matching required 3D support objects (wall, chair, incline bench, step platform,
 *    balance rail, resistance band, dumbbells, exercise mat, or gym cable machine).
 * 2) Verified studio 3D render plates in `./assets/images/3d/` ONLY when biomechanics match.
 */

const STUDIO_3D_BASE = "./assets/images/3d";
import {
  EXERCISE_PREVIEW_IMAGES,
  EXERCISE_PREVIEW_REGISTRY,
  getExercisePreviewAuditSummary,
  getExercisePreviewImage,
  getExercisePreviewRecord
} from "../data/exercise-previews.js";
import {
  getActiveCharacterId,
  getCharacterMetadata,
  getCharacterModelAsset
} from "./character-selection.service.js";

export {
  EXERCISE_PREVIEW_IMAGES,
  EXERCISE_PREVIEW_REGISTRY,
  getExercisePreviewAuditSummary,
  getExercisePreviewImage,
  getExercisePreviewRecord
};

/**
 * Only compressed, visually verified 3D character studio renders in assets/images/3d/.
 * Matched strictly by exercise archetype to prevent displaying wrong movements.
 */
export const STUDIO_3D_RENDERS = Object.freeze({
  pushup: {
    src: `${STUDIO_3D_BASE}/pushup-3d.jpg`,
    label: "3D Studio Push-Up Render",
    exercises: ["standard-pushup", "close-grip-pushup", "knee-pushup", "incline-pushup"]
  },
  plank: {
    src: `${STUDIO_3D_BASE}/plank-core-3d.jpg`,
    label: "3D Studio Plank Render",
    exercises: ["forearm-plank", "modified-plank", "pike-shoulder-tap"]
  },
  squat: {
    src: `${STUDIO_3D_BASE}/squat-3d.jpg`,
    label: "3D Studio Squat Render",
    exercises: ["bodyweight-squat", "chair-squat", "goblet-squat", "db-thruster"]
  },
  lunge: {
    src: `${STUDIO_3D_BASE}/lunge-3d.jpg`,
    label: "3D Studio Split Lunge Render",
    exercises: ["reverse-lunge", "supported-lunge", "step-up"]
  },
  bridge: {
    src: `${STUDIO_3D_BASE}/glute-bridge-3d.jpg`,
    label: "3D Studio Glute Bridge Render",
    exercises: ["glute-bridge"]
  },
  row: {
    src: `${STUDIO_3D_BASE}/row-pull-3d.jpg`,
    label: "3D Studio Bent-Over Row Render",
    exercises: ["db-bent-row"]
  },
  overhead: {
    src: `${STUDIO_3D_BASE}/overhead-press-3d.jpg`,
    label: "3D Studio Shoulder Press Render",
    exercises: ["db-shoulder-press", "machine-shoulder-press"]
  },
  cardio: {
    src: `${STUDIO_3D_BASE}/cardio-march-3d.jpg`,
    label: "3D Studio Cardio Movement Render",
    exercises: [
      "march-in-place",
      "step-touches",
      "beginner-aerobic-flow",
      "dance-movement",
      "step-back-jack",
      "standing-knee-raise"
    ]
  },
  hamstring_stretch: {
    src: `${STUDIO_3D_BASE}/hamstring-stretch-3d.jpg`,
    label: "3D Studio Hamstring Stretch Render",
    exercises: ["hamstring-stretch", "gentle-full-body-stretch"]
  }
});

/**
 * 3D joint coordinate skeleton builders in normalized studio space:
 * x: [-1..1] horizontal, y: [0 (floor) .. 1.8 (head)], z: [-0.8..0.8] depth.
 */
function buildStandPose({
  torsoLean = 0,
  hipY = 0.92,
  kneeBend = 0,
  lungeSplit = 0,
  armL = [0.22, 1.0, 0.05],
  armR = [-0.22, 1.0, -0.05],
  kneeRaiseL = 0,
  legSideR = 0,
  stepHeightL = 0,
  quadTuckR = 0,
  shoulderTwist = 0
} = {}) {
  const shoulderY = hipY + 0.45 * Math.cos(torsoLean);
  const shoulderZ = 0.45 * Math.sin(torsoLean);
  const headY = shoulderY + 0.24 * Math.cos(torsoLean * 0.7);
  const headZ = shoulderZ + 0.1 * Math.sin(torsoLean);

  const lFootZ = stepHeightL > 0 ? 0.34 : lungeSplit > 0 ? lungeSplit : 0.05;
  const rFootZ = lungeSplit > 0 ? -lungeSplit : quadTuckR > 0 ? -0.34 : -0.05;
  const lFootY =
    stepHeightL > 0
      ? stepHeightL
      : kneeRaiseL > 0
        ? Math.max(0.08, hipY * 0.48 * kneeRaiseL)
        : 0.06;
  const lKneeY =
    stepHeightL > 0
      ? stepHeightL + 0.38
      : kneeRaiseL > 0
        ? hipY + 0.16 * kneeRaiseL
        : hipY * 0.52 - kneeBend * 0.08;
  const lKneeZ =
    stepHeightL > 0
      ? 0.34
      : kneeRaiseL > 0
        ? 0.34 * kneeRaiseL
        : kneeBend * 0.24 + lFootZ * 0.5;

  return {
    head: [0, headY, headZ],
    neck: [0, shoulderY + 0.06, shoulderZ],
    pelvis: [0, hipY, 0],
    shoulderL: [0.19, shoulderY, shoulderZ + 0.04 + shoulderTwist],
    shoulderR: [-0.19, shoulderY, shoulderZ - 0.04 - shoulderTwist],
    elbowL: [armL[0] * 0.92, (shoulderY + armL[1]) * 0.52, armL[2] * 0.65],
    elbowR: [armR[0] * 0.92, (shoulderY + armR[1]) * 0.52, armR[2] * 0.65],
    handL: armL,
    handR: armR,
    hipL: [0.11, hipY, 0.02],
    hipR: [-0.11, hipY, -0.02],
    kneeL: [0.12, lKneeY, lKneeZ],
    kneeR: [
      -0.12 - legSideR * 0.22,
      hipY * 0.52 - kneeBend * 0.08 + legSideR * 0.12,
      quadTuckR > 0 ? 0.02 : rFootZ * 0.5 + kneeBend * 0.14
    ],
    footL: [0.12, lFootY, lFootZ],
    footR: [
      -0.12 - legSideR * 0.42,
      quadTuckR > 0 ? 0.46 * quadTuckR + 0.06 : 0.06 + legSideR * 0.34,
      rFootZ
    ]
  };
}

function buildSeatedChairPose({ twist = 0, legExtend = 0 } = {}) {
  return {
    head: [0, 1.18, -0.22],
    neck: [0, 1.0, -0.26],
    pelvis: [0, 0.5, -0.28],
    shoulderL: [0.19, 0.96, -0.24 + twist],
    shoulderR: [-0.19, 0.96, -0.24 - twist],
    elbowL: [0.22, 0.72, -0.14 + twist * 1.4],
    elbowR: [-0.22, 0.72, -0.14 - twist * 1.4],
    handL: [0.18, 0.66, 0.02 + twist * 1.8],
    handR: [-0.18, 0.66, 0.02 - twist * 1.8],
    hipL: [0.11, 0.48, -0.24],
    hipR: [-0.11, 0.48, -0.24],
    kneeL: [0.12, 0.48, 0.16],
    kneeR: [-0.12, 0.48, 0.16],
    footL: [0.12, 0.06 + legExtend * 0.34, 0.18 + legExtend * 0.28],
    footR: [-0.12, 0.06 + legExtend * 0.34, 0.18 + legExtend * 0.28]
  };
}

function buildInclinePronePose({ elbowBend = 0 } = {}) {
  // Hands planted squarely on bench top (y=0.50, z=0.38), torso angled cleanly clear of bench
  const chestY = 0.9 - elbowBend * 0.24;
  return {
    head: [0, chestY + 0.14, 0.48],
    neck: [0, chestY + 0.04, 0.36],
    pelvis: [0, 0.48 - elbowBend * 0.1, -0.18],
    shoulderL: [0.2, chestY, 0.32],
    shoulderR: [-0.2, chestY, 0.32],
    elbowL: [0.25 + elbowBend * 0.06, 0.68 - elbowBend * 0.08, 0.3],
    elbowR: [-0.25 - elbowBend * 0.06, 0.68 - elbowBend * 0.08, 0.3],
    handL: [0.22, 0.5, 0.38],
    handR: [-0.22, 0.5, 0.38],
    hipL: [0.1, 0.48 - elbowBend * 0.1, -0.18],
    hipR: [-0.1, 0.48 - elbowBend * 0.1, -0.18],
    kneeL: [0.11, 0.27, -0.44],
    kneeR: [-0.11, 0.27, -0.44],
    footL: [0.11, 0.06, -0.7],
    footR: [-0.11, 0.06, -0.7]
  };
}

function buildBenchDipPose({ dipDepth = 0 } = {}) {
  const pelvisY = 0.48 - dipDepth * 0.2;
  const shoulderY = pelvisY + 0.42;
  return {
    head: [0, shoulderY + 0.22, 0.18],
    neck: [0, shoulderY + 0.05, 0.18],
    pelvis: [0, pelvisY, 0.14],
    shoulderL: [0.19, shoulderY, 0.18],
    shoulderR: [-0.19, shoulderY, 0.18],
    elbowL: [0.24, shoulderY - 0.18 - dipDepth * 0.04, 0.28],
    elbowR: [-0.24, shoulderY - 0.18 - dipDepth * 0.04, 0.28],
    handL: [0.22, 0.5, 0.34],
    handR: [-0.22, 0.5, 0.34],
    hipL: [0.1, pelvisY, 0.12],
    hipR: [-0.1, pelvisY, 0.12],
    kneeL: [0.11, 0.38 - dipDepth * 0.08, -0.26],
    kneeR: [-0.11, 0.38 - dipDepth * 0.08, -0.26],
    footL: [0.11, 0.07, -0.34],
    footR: [-0.11, 0.07, -0.34]
  };
}

function buildSupinePressPose({ armReach = 0 } = {}) {
  return {
    head: [0, 0.15, -0.62],
    neck: [0, 0.12, -0.46],
    pelvis: [0, 0.11, -0.05],
    shoulderL: [0.18, 0.13, -0.38],
    shoulderR: [-0.18, 0.13, -0.38],
    elbowL: [0.34 - armReach * 0.14, 0.12 + armReach * 0.24, -0.38],
    elbowR: [-0.34 + armReach * 0.14, 0.12 + armReach * 0.24, -0.38],
    handL: [0.26 - armReach * 0.1, 0.32 + armReach * 0.38, -0.38],
    handR: [-0.26 + armReach * 0.1, 0.32 + armReach * 0.38, -0.38],
    hipL: [0.1, 0.11, -0.02],
    hipR: [-0.1, 0.11, -0.02],
    kneeL: [0.11, 0.44, 0.34],
    kneeR: [-0.11, 0.44, 0.34],
    footL: [0.11, 0.07, 0.54],
    footR: [-0.11, 0.07, 0.54]
  };
}

function buildFloorPronePose({
  chestY = 0.5,
  kneesDown = false,
  armSpread = 0.22,
  forearmOnFloor = false
} = {}) {
  const hipY = kneesDown ? 0.38 : chestY * 0.68;
  const shoulderZ = 0.42;
  const pelvisZ = -0.18;
  const kneeZ = kneesDown ? -0.34 : -0.46;
  const footZ = kneesDown ? -0.58 : -0.78;
  const footY = kneesDown ? 0.24 : 0.07;

  return {
    head: [0, chestY + 0.12, shoulderZ + 0.2],
    neck: [0, chestY + 0.03, shoulderZ + 0.06],
    pelvis: [0, hipY, pelvisZ],
    shoulderL: [armSpread, chestY, shoulderZ + 0.02],
    shoulderR: [-armSpread, chestY, shoulderZ - 0.02],
    elbowL: [
      armSpread + (forearmOnFloor ? 0 : 0.09),
      forearmOnFloor ? 0.09 : chestY * 0.55,
      shoulderZ - (forearmOnFloor ? 0.02 : 0.08)
    ],
    elbowR: [
      -armSpread - (forearmOnFloor ? 0 : 0.09),
      forearmOnFloor ? 0.09 : chestY * 0.55,
      shoulderZ - (forearmOnFloor ? 0.02 : 0.08)
    ],
    handL: [armSpread, 0.06, shoulderZ + (forearmOnFloor ? 0.22 : 0.04)],
    handR: [-armSpread, 0.06, shoulderZ + (forearmOnFloor ? 0.22 : 0.04)],
    hipL: [0.1, hipY, pelvisZ],
    hipR: [-0.1, hipY, pelvisZ],
    kneeL: [0.11, kneesDown ? 0.08 : hipY * 0.55, kneeZ],
    kneeR: [-0.11, kneesDown ? 0.08 : hipY * 0.55, kneeZ],
    footL: [0.11, footY, footZ],
    footR: [-0.11, footY, footZ]
  };
}

function buildSupinePose({ pelvisY = 0.1, legLiftL = 0, armLiftR = 0, kneesBent = true } = {}) {
  const kneeY = kneesBent ? 0.44 : 0.1 + legLiftL * 0.4;
  const kneeZ = kneesBent ? 0.34 : 0.45;
  const footY = kneesBent ? 0.07 : 0.1 + legLiftL * 0.6;
  const footZ = kneesBent ? 0.54 : 0.78;

  return {
    head: [0, 0.15, -0.62],
    neck: [0, 0.12, -0.46],
    pelvis: [0, pelvisY, -0.05],
    shoulderL: [0.18, 0.12, -0.38],
    shoulderR: [-0.18, 0.12, -0.38],
    elbowL: [0.22, 0.1 + armLiftR * 0.35, -0.32],
    elbowR: [-0.22, 0.1 + armLiftR * 0.35, -0.32],
    handL: [0.24, 0.08 + armLiftR * 0.65, -0.18 - armLiftR * 0.16],
    handR: [-0.24, 0.08 + armLiftR * 0.65, -0.18 - armLiftR * 0.16],
    hipL: [0.1, pelvisY, -0.02],
    hipR: [-0.1, pelvisY, -0.02],
    kneeL: [0.11, kneeY, kneeZ],
    kneeR: [-0.11, kneesBent ? 0.44 : 0.1, kneeZ],
    footL: [0.11, footY, footZ],
    footR: [-0.11, kneesBent ? 0.07 : 0.08, footZ]
  };
}

function buildSeatedStretchPose({ fold = 0.25 } = {}) {
  const shoulderY = 0.58 - fold * 0.28;
  const shoulderZ = 0.08 + fold * 0.32;
  return {
    head: [0, shoulderY + 0.2 - fold * 0.06, shoulderZ + 0.12],
    neck: [0, shoulderY + 0.05, shoulderZ + 0.02],
    pelvis: [0, 0.11, -0.16],
    shoulderL: [0.17, shoulderY, shoulderZ],
    shoulderR: [-0.17, shoulderY, shoulderZ],
    elbowL: [0.15, shoulderY - 0.16, shoulderZ + 0.26],
    elbowR: [-0.15, shoulderY - 0.16, shoulderZ + 0.26],
    handL: [0.11, 0.22, 0.32 + fold * 0.4],
    handR: [-0.11, 0.22, 0.32 + fold * 0.4],
    hipL: [0.1, 0.11, -0.14],
    hipR: [-0.1, 0.11, -0.14],
    kneeL: [0.11, 0.1, 0.32],
    kneeR: [-0.11, 0.1, 0.32],
    footL: [0.11, 0.14, 0.74],
    footR: [-0.11, 0.14, 0.74]
  };
}

function buildQuadrupedPose({ spineArch = 0, reachArm = 0, extendLeg = 0, hipsBack = 0 } = {}) {
  const pelvisZ = -0.25 - hipsBack * 0.26;
  const hipY = 0.58 - hipsBack * 0.34;
  const shoulderY = 0.58 - hipsBack * 0.44 + spineArch * 0.08;
  return {
    head: [0, shoulderY + 0.12 - hipsBack * 0.12, 0.46 - hipsBack * 0.1],
    neck: [0, shoulderY + 0.04, 0.34 - hipsBack * 0.08],
    pelvis: [0, hipY, pelvisZ],
    shoulderL: [0.17, shoulderY, 0.28 - hipsBack * 0.1],
    shoulderR: [-0.17, shoulderY, 0.28 - hipsBack * 0.1],
    elbowL: [0.17, shoulderY * 0.5 + reachArm * 0.32, 0.3 + reachArm * 0.28],
    elbowR: [-0.17, shoulderY * 0.5, 0.28],
    handL: [0.17, 0.07 + reachArm * 0.62, 0.28 + reachArm * 0.48],
    handR: [-0.17, 0.07, 0.28 + hipsBack * 0.2],
    hipL: [0.1, hipY, pelvisZ],
    hipR: [-0.1, hipY, pelvisZ],
    kneeL: [0.11, 0.08, pelvisZ - 0.05],
    kneeR: [-0.11, 0.08 + extendLeg * 0.44, pelvisZ - 0.05 - extendLeg * 0.35],
    footL: [0.11, 0.07, pelvisZ - 0.36],
    footR: [-0.11, 0.07 + extendLeg * 0.52, pelvisZ - 0.36 - extendLeg * 0.44]
  };
}

const ARCHETYPE_SEQUENCES = {
  pushup: {
    archetype: "pushup",
    defaultAngle: "threeQuarter",
    directionLabel: "Lower chest down cleanly, then press back up",
    arrowType: "vertical",
    postureReminder: "Keep head, hips, and heels in one steady line with elbows angled ~45° back.",
    frames: [
      { label: "1. Starting Position", caption: "Plank support with palms under shoulders and core braced.", pose: buildFloorPronePose({ chestY: 0.56 }) },
      { label: "2. Movement Phase", caption: "Bend elbows steadily while keeping torso straight.", pose: buildFloorPronePose({ chestY: 0.36 }) },
      { label: "3. Controlled End Position", caption: "Pause briefly cleanly above the mat without hip sag.", pose: buildFloorPronePose({ chestY: 0.22 }) },
      { label: "4. Return Movement", caption: "Exhale and press evenly back to full arm extension.", pose: buildFloorPronePose({ chestY: 0.56 }) }
    ]
  },
  knee_pushup: {
    archetype: "knee_pushup",
    defaultAngle: "threeQuarter",
    directionLabel: "Lower smoothly from knees, press through palms",
    arrowType: "vertical",
    postureReminder: "Keep a straight diagonal line from knees through hips to crown of head.",
    frames: [
      { label: "1. Starting Position", caption: "Knees cushioned on mat, hands slightly wider than shoulders.", pose: buildFloorPronePose({ chestY: 0.54, kneesDown: true }) },
      { label: "2. Movement Phase", caption: "Bend elbows back comfortably at ~45 degrees.", pose: buildFloorPronePose({ chestY: 0.36, kneesDown: true }) },
      { label: "3. Controlled End Position", caption: "Chest approaches floor steadily without neck strain.", pose: buildFloorPronePose({ chestY: 0.22, kneesDown: true }) },
      { label: "4. Return Movement", caption: "Press palms evenly to return cleanly.", pose: buildFloorPronePose({ chestY: 0.54, kneesDown: true }) }
    ]
  },
  incline_pushup: {
    archetype: "incline_pushup",
    defaultAngle: "side",
    directionLabel: "Lower chest toward elevated bench, then press away smoothly",
    arrowType: "vertical",
    postureReminder: "Ensure bench or elevated counter is completely stable before leaning weight.",
    frames: [
      { label: "1. Starting Position", caption: "Hands resting securely on the sturdy elevated bench.", pose: buildInclinePronePose({ elbowBend: 0 }) },
      { label: "2. Movement Phase", caption: "Bend elbows softly keeping straight body plank angle.", pose: buildInclinePronePose({ elbowBend: 0.5 }) },
      { label: "3. Controlled End Position", caption: "Chest lowers comfortably toward bench edge with core braced.", pose: buildInclinePronePose({ elbowBend: 0.9 }) },
      { label: "4. Return Movement", caption: "Press evenly through hands back to elevated plank.", pose: buildInclinePronePose({ elbowBend: 0 }) }
    ]
  },
  wall_pushup: {
    archetype: "wall_pushup",
    defaultAngle: "side",
    directionLabel: "Lean smoothly forward against the wall, then press tall",
    arrowType: "horizontal",
    postureReminder: "Keep heels grounded and avoid shrugging shoulders toward ears.",
    frames: [
      { label: "1. Starting Position", caption: "Arms extended comfortably against the sturdy studio wall.", pose: buildStandPose({ torsoLean: 0.16, armL: [0.22, 1.32, 0.62], armR: [-0.22, 1.32, 0.62] }) },
      { label: "2. Movement Phase", caption: "Bend elbows steadily lowering nose/chest toward wall.", pose: buildStandPose({ torsoLean: 0.32, armL: [0.24, 1.24, 0.62], armR: [-0.24, 1.24, 0.62] }) },
      { label: "3. Controlled End Position", caption: "Brief balanced pause near wall with flat body line.", pose: buildStandPose({ torsoLean: 0.42, armL: [0.26, 1.18, 0.62], armR: [-0.26, 1.18, 0.62] }) },
      { label: "4. Return Movement", caption: "Push evenly through palms back to start position.", pose: buildStandPose({ torsoLean: 0.16, armL: [0.22, 1.32, 0.62], armR: [-0.22, 1.32, 0.62] }) }
    ]
  },
  wall_angels: {
    archetype: "wall_angels",
    defaultAngle: "threeQuarter",
    directionLabel: "Slide arms smoothly upward along the studio wall behind you",
    arrowType: "upward",
    postureReminder: "Keep ribs softly tucked and back supported comfortably near the wall.",
    frames: [
      { label: "1. Starting Position", caption: "Stand with back close to studio wall, elbows tucked low.", pose: buildStandPose({ armL: [0.28, 1.18, -0.22], armR: [-0.28, 1.18, -0.22] }) },
      { label: "2. Movement Phase", caption: "Glide forearms slowly upward past head height.", pose: buildStandPose({ armL: [0.32, 1.46, -0.22], armR: [-0.32, 1.46, -0.22] }) },
      { label: "3. Controlled End Position", caption: "Reach comfortable Y-shape overhead without rib arch.", pose: buildStandPose({ armL: [0.26, 1.72, -0.22], armR: [-0.26, 1.72, -0.22] }) },
      { label: "4. Return Movement", caption: "Lower shoulders and elbows gently back down wall.", pose: buildStandPose({ armL: [0.28, 1.18, -0.22], armR: [-0.28, 1.18, -0.22] }) }
    ]
  },
  plank: {
    archetype: "plank",
    defaultAngle: "threeQuarter",
    directionLabel: "Hold steady alignment with calm even breaths",
    arrowType: "hold",
    postureReminder: "Draw ribs gently down and keep gaze calmly between forearms.",
    frames: [
      { label: "1. Starting Position", caption: "Place elbows cleanly directly below shoulders on mat.", pose: buildFloorPronePose({ chestY: 0.38, forearmOnFloor: true }) },
      { label: "2. Movement Phase", caption: "Lift knees/hips smoothly into a level trunk line.", pose: buildFloorPronePose({ chestY: 0.36, forearmOnFloor: true }) },
      { label: "3. Controlled End Position", caption: "Maintain calm steady breathing without hip sag.", pose: buildFloorPronePose({ chestY: 0.36, forearmOnFloor: true }) },
      { label: "4. Return Movement", caption: "Gently lower knees down cleanly to rest.", pose: buildFloorPronePose({ chestY: 0.34, kneesDown: true, forearmOnFloor: true }) }
    ]
  },
  squat: {
    archetype: "squat",
    defaultAngle: "threeQuarter",
    directionLabel: "Sit hips smoothly back and down, then drive upright",
    arrowType: "vertical",
    postureReminder: "Keep chest lifted and heels grounded; knees track cleanly over midfoot.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall feet shoulder-width apart with relaxed posture.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.14], armR: [-0.22, 0.96, 0.14] }) },
      { label: "2. Movement Phase", caption: "Initiate by shifting hips smoothly back and bending knees.", pose: buildStandPose({ hipY: 0.74, kneeBend: 0.45, torsoLean: 0.22, armL: [0.16, 1.08, 0.34], armR: [-0.16, 1.08, 0.34] }) },
      { label: "3. Controlled End Position", caption: "Pause smoothly at comfortable depth with balanced heels.", pose: buildStandPose({ hipY: 0.54, kneeBend: 0.85, torsoLean: 0.32, armL: [0.12, 1.1, 0.38], armR: [-0.12, 1.1, 0.38] }) },
      { label: "4. Return Movement", caption: "Exhale and push evenly through feet to standing posture.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.14], armR: [-0.22, 0.96, 0.14] }) }
    ]
  },
  chair_squat: {
    archetype: "chair_squat",
    defaultAngle: "threeQuarter",
    directionLabel: "Lower hips softly toward chair seat, tap lightly, stand tall",
    arrowType: "vertical",
    postureReminder: "Reach hips cleanly back toward the chair seat without plopping down fast.",
    frames: [
      { label: "1. Starting Position", caption: "Stand cleanly just in front of a sturdy chair.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.14], armR: [-0.22, 0.96, 0.14] }) },
      { label: "2. Movement Phase", caption: "Hinge hips back smoothly reaching arms ahead for balance.", pose: buildStandPose({ hipY: 0.72, kneeBend: 0.48, torsoLean: 0.24, armL: [0.16, 1.1, 0.36], armR: [-0.16, 1.1, 0.36] }) },
      { label: "3. Controlled End Position", caption: "Lightly tap the chair seat keeping torso upright.", pose: buildStandPose({ hipY: 0.52, kneeBend: 0.82, torsoLean: 0.26, armL: [0.14, 1.08, 0.38], armR: [-0.14, 1.08, 0.38] }) },
      { label: "4. Return Movement", caption: "Drive evenly through heels back to upright standing.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.14], armR: [-0.22, 0.96, 0.14] }) }
    ]
  },
  step_up: {
    archetype: "step_up",
    defaultAngle: "threeQuarter",
    directionLabel: "Place lead foot firmly onto platform, step tall, lower with control",
    arrowType: "upward",
    postureReminder: "Use the full flat foot on the step platform without pushing off hard.",
    frames: [
      { label: "1. Starting Position", caption: "Stand upright facing the stable step platform.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.06], armR: [-0.22, 0.96, -0.06] }) },
      { label: "2. Movement Phase", caption: "Plant lead foot flat onto the center of the step.", pose: buildStandPose({ hipY: 0.98, stepHeightL: 0.25, armL: [0.22, 1.0, -0.04], armR: [-0.22, 1.04, 0.12] }) },
      { label: "3. Controlled End Position", caption: "Drive through lead leg to balance tall on platform.", pose: buildStandPose({ hipY: 1.16, stepHeightL: 0.25, armL: [0.22, 1.18, 0.04], armR: [-0.22, 1.18, 0.04] }) },
      { label: "4. Return Movement", caption: "Step softly down backward to starting stance.", pose: buildStandPose({ hipY: 0.94, armL: [0.22, 0.96, 0.06], armR: [-0.22, 0.96, -0.06] }) }
    ]
  },
  supported_lunge: {
    archetype: "supported_lunge",
    defaultAngle: "threeQuarter",
    directionLabel: "Hold balance rail lightly and lower vertically in split stance",
    arrowType: "vertical",
    postureReminder: "Rest hand gently on rail/chair for steadiness; lower comfortably.",
    frames: [
      { label: "1. Starting Position", caption: "Split stance upright beside stable support rail.", pose: buildStandPose({ hipY: 0.94, lungeSplit: 0.18, armL: [0.38, 0.94, 0.1], armR: [-0.22, 0.94, -0.04] }) },
      { label: "2. Movement Phase", caption: "Lower hips evenly straight downward with hand resting lightly.", pose: buildStandPose({ hipY: 0.74, lungeSplit: 0.36, kneeBend: 0.44, armL: [0.38, 0.92, 0.1], armR: [-0.22, 0.86, 0.02] }) },
      { label: "3. Controlled End Position", caption: "Brief steady hold at comfortable split lunge depth.", pose: buildStandPose({ hipY: 0.62, lungeSplit: 0.4, kneeBend: 0.66, armL: [0.38, 0.9, 0.1], armR: [-0.22, 0.84, 0.04] }) },
      { label: "4. Return Movement", caption: "Press cleanly through front foot back up.", pose: buildStandPose({ hipY: 0.94, lungeSplit: 0.18, armL: [0.38, 0.94, 0.1], armR: [-0.22, 0.94, -0.04] }) }
    ]
  },
  lunge: {
    archetype: "lunge",
    defaultAngle: "threeQuarter",
    directionLabel: "Step cleanly back and lower hips vertically",
    arrowType: "vertical",
    postureReminder: "Keep torso upright over hips with front knee aligned above front heel.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall facing forward with steady core.", pose: buildStandPose({ hipY: 0.94, lungeSplit: 0.14, armL: [0.22, 0.94, 0], armR: [-0.22, 0.94, 0] }) },
      { label: "2. Movement Phase", caption: "Lower hips straight downward bending both knees softly.", pose: buildStandPose({ hipY: 0.72, lungeSplit: 0.38, kneeBend: 0.45, armL: [0.22, 0.88, 0.04], armR: [-0.22, 0.88, -0.04] }) },
      { label: "3. Controlled End Position", caption: "Rear knee hovers comfortably without banging floor.", pose: buildStandPose({ hipY: 0.58, lungeSplit: 0.42, kneeBend: 0.72, armL: [0.22, 0.86, 0.04], armR: [-0.22, 0.86, -0.04] }) },
      { label: "4. Return Movement", caption: "Drive smoothly through lead leg to return upright.", pose: buildStandPose({ hipY: 0.94, lungeSplit: 0.14, armL: [0.22, 0.94, 0], armR: [-0.22, 0.94, 0] }) }
    ]
  },
  bridge: {
    archetype: "bridge",
    defaultAngle: "threeQuarter",
    directionLabel: "Press heels down to lift hips cleanly, then lower slowly",
    arrowType: "upward",
    postureReminder: "Keep ribs soft rather than over-arching the lower back at top height.",
    frames: [
      { label: "1. Starting Position", caption: "Lie comfortably on mat with knees bent and feet flat.", pose: buildSupinePose({ pelvisY: 0.1, kneesBent: true }) },
      { label: "2. Movement Phase", caption: "Drive cleanly through heels raising hips smoothly.", pose: buildSupinePose({ pelvisY: 0.24, kneesBent: true }) },
      { label: "3. Controlled End Position", caption: "Hold clean line from knees through hips to shoulders.", pose: buildSupinePose({ pelvisY: 0.36, kneesBent: true }) },
      { label: "4. Return Movement", caption: "Unroll spine cleanly back to mat with control.", pose: buildSupinePose({ pelvisY: 0.1, kneesBent: true }) }
    ]
  },
  dead_bug: {
    archetype: "dead_bug",
    defaultAngle: "threeQuarter",
    directionLabel: "Extend opposite heel softly while keeping lower back steady",
    arrowType: "horizontal",
    postureReminder: "Move slowly so lower back stays resting gently against the mat.",
    frames: [
      { label: "1. Starting Position", caption: "Lie on mat with knees gently raised above hips.", pose: buildSupinePose({ pelvisY: 0.1, legLiftL: 0.45, armLiftR: 0.7, kneesBent: true }) },
      { label: "2. Movement Phase", caption: "Exhale softly while lowering heel lightly toward mat.", pose: buildSupinePose({ pelvisY: 0.1, legLiftL: 0.22, armLiftR: 0.85, kneesBent: false }) },
      { label: "3. Controlled End Position", caption: "Hover cleanly without rib flare or lumbar arch.", pose: buildSupinePose({ pelvisY: 0.1, legLiftL: 0.1, armLiftR: 0.92, kneesBent: false }) },
      { label: "4. Return Movement", caption: "Draw calmly back to tabletop and switch sides.", pose: buildSupinePose({ pelvisY: 0.1, legLiftL: 0.45, armLiftR: 0.7, kneesBent: true }) }
    ]
  },
  row: {
    archetype: "row",
    defaultAngle: "threeQuarter",
    directionLabel: "Draw elbows smoothly back past ribs, squeeze shoulder blades",
    arrowType: "horizontal",
    postureReminder: "Keep shoulders relaxed down away from ears and spine long.",
    frames: [
      { label: "1. Starting Position", caption: "Neutral spine with arms extended forward evenly.", pose: buildStandPose({ torsoLean: 0.32, kneeBend: 0.18, armL: [0.22, 1.04, 0.46], armR: [-0.22, 1.04, 0.46] }) },
      { label: "2. Movement Phase", caption: "Lead smoothly with elbows pulling gently back.", pose: buildStandPose({ torsoLean: 0.32, kneeBend: 0.18, armL: [0.24, 1.04, 0.25], armR: [-0.24, 1.04, 0.25] }) },
      { label: "3. Controlled End Position", caption: "Pause briefly with hands near lower ribs.", pose: buildStandPose({ torsoLean: 0.32, kneeBend: 0.18, armL: [0.24, 1.04, 0.08], armR: [-0.24, 1.04, 0.08] }) },
      { label: "4. Return Movement", caption: "Extend arms smoothly forward back to start.", pose: buildStandPose({ torsoLean: 0.32, kneeBend: 0.18, armL: [0.22, 1.04, 0.46], armR: [-0.22, 1.04, 0.46] }) }
    ]
  },
  bicep_curl: {
    archetype: "bicep_curl",
    defaultAngle: "threeQuarter",
    directionLabel: "Bend elbows steadily curling weights or bands toward shoulders",
    arrowType: "upward",
    postureReminder: "Keep upper arms tucked quietly near ribs without swinging torso.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall holding dumbbells/band calmly at sides.", pose: buildStandPose({ armL: [0.24, 0.92, 0.08], armR: [-0.24, 0.92, 0.08] }) },
      { label: "2. Movement Phase", caption: "Curl forearms smoothly upward with steady wrists.", pose: buildStandPose({ armL: [0.23, 1.15, 0.2], armR: [-0.23, 1.15, 0.2] }) },
      { label: "3. Controlled End Position", caption: "Brief squeeze near upper chest without elbow drift.", pose: buildStandPose({ armL: [0.22, 1.32, 0.14], armR: [-0.22, 1.32, 0.14] }) },
      { label: "4. Return Movement", caption: "Lower weight smoothly back to long arm start.", pose: buildStandPose({ armL: [0.24, 0.92, 0.08], armR: [-0.24, 0.92, 0.08] }) }
    ]
  },
  supine_press: {
    archetype: "supine_press",
    defaultAngle: "side",
    directionLabel: "Press dumbbells upward over chest, lower elbows smoothly to mat",
    arrowType: "upward",
    postureReminder: "Rest upper arms gently onto the mat before pressing calmly upward.",
    frames: [
      { label: "1. Starting Position", caption: "Lie on mat knees bent, elbows resting evenly beside ribs.", pose: buildSupinePressPose({ armReach: 0 }) },
      { label: "2. Movement Phase", caption: "Exhale and guide dumbbells smoothly upward above chest.", pose: buildSupinePressPose({ armReach: 0.55 }) },
      { label: "3. Controlled End Position", caption: "Hold briefly with soft elbows and steady wrists.", pose: buildSupinePressPose({ armReach: 0.95 }) },
      { label: "4. Return Movement", caption: "Lower upper arms slowly back to tap the mat.", pose: buildSupinePressPose({ armReach: 0 }) }
    ]
  },
  bench_dip: {
    archetype: "bench_dip",
    defaultAngle: "threeQuarter",
    directionLabel: "Lower hips gently beside bench edge, then press back up smoothly",
    arrowType: "vertical",
    postureReminder: "Keep back close to the bench and shoulders pressed gently downward.",
    frames: [
      { label: "1. Starting Position", caption: "Hands gripped securely on sturdy bench edge, feet flat ahead.", pose: buildBenchDipPose({ dipDepth: 0 }) },
      { label: "2. Movement Phase", caption: "Bend elbows softly straight back lowering hips along bench.", pose: buildBenchDipPose({ dipDepth: 0.5 }) },
      { label: "3. Controlled End Position", caption: "Pause smoothly once shoulders reach comfortable depth.", pose: buildBenchDipPose({ dipDepth: 0.9 }) },
      { label: "4. Return Movement", caption: "Press palms firmly into bench back to start.", pose: buildBenchDipPose({ dipDepth: 0 }) }
    ]
  },
  band_chest_press: {
    archetype: "band_chest_press",
    defaultAngle: "threeQuarter",
    directionLabel: "Press hands forward evenly against the anchored resistance band",
    arrowType: "horizontal",
    postureReminder: "Keep shoulders back and stagger feet slightly for solid balance.",
    frames: [
      { label: "1. Starting Position", caption: "Band anchored behind you, hands held comfortably near chest.", pose: buildStandPose({ lungeSplit: 0.14, armL: [0.22, 1.24, 0.16], armR: [-0.22, 1.24, 0.16] }) },
      { label: "2. Movement Phase", caption: "Extend arms forward evenly in front of chest.", pose: buildStandPose({ lungeSplit: 0.14, armL: [0.18, 1.24, 0.36], armR: [-0.18, 1.24, 0.36] }) },
      { label: "3. Controlled End Position", caption: "Pause calmly with soft elbows at full comfortable reach.", pose: buildStandPose({ lungeSplit: 0.14, armL: [0.14, 1.24, 0.56], armR: [-0.14, 1.24, 0.56] }) },
      { label: "4. Return Movement", caption: "Guide hands smoothly back to chest level without band snapping.", pose: buildStandPose({ lungeSplit: 0.14, armL: [0.22, 1.24, 0.16], armR: [-0.22, 1.24, 0.16] }) }
    ]
  },
  overhead: {
    archetype: "overhead",
    defaultAngle: "threeQuarter",
    directionLabel: "Lift arms steadily upward without leaning back",
    arrowType: "upward",
    postureReminder: "Keep core braced and lower ribs stacked cleanly over hips.",
    frames: [
      { label: "1. Starting Position", caption: "Hold weights/bands evenly at shoulder height.", pose: buildStandPose({ armL: [0.26, 1.36, 0.08], armR: [-0.26, 1.36, 0.08] }) },
      { label: "2. Movement Phase", caption: "Exhale and guide hands upward cleanly.", pose: buildStandPose({ armL: [0.24, 1.56, 0.06], armR: [-0.24, 1.56, 0.06] }) },
      { label: "3. Controlled End Position", caption: "Reach tall smoothly without locking elbows hard.", pose: buildStandPose({ armL: [0.2, 1.78, 0.04], armR: [-0.2, 1.78, 0.04] }) },
      { label: "4. Return Movement", caption: "Lower weights steadily back to shoulder level.", pose: buildStandPose({ armL: [0.26, 1.36, 0.08], armR: [-0.26, 1.36, 0.08] }) }
    ]
  },
  cardio_march: {
    archetype: "cardio_march",
    defaultAngle: "threeQuarter",
    directionLabel: "Lift alternating knees smoothly with relaxed arm swing",
    arrowType: "upward",
    postureReminder: "Land softly on flat midfoot and keep breathing conversational.",
    frames: [
      { label: "1. Starting Position", caption: "Feet hip-width apart with relaxed shoulders.", pose: buildStandPose({ armL: [0.22, 0.96, 0.12], armR: [-0.22, 0.96, -0.12] }) },
      { label: "2. Movement Phase", caption: "Raise one knee gently while opposite arm swings forward.", pose: buildStandPose({ kneeRaiseL: 0.7, armL: [0.22, 0.96, -0.16], armR: [-0.22, 1.18, 0.22] }) },
      { label: "3. Controlled End Position", caption: "Balanced peak stride with upright chest.", pose: buildStandPose({ kneeRaiseL: 0.85, armL: [0.22, 1.1, -0.2], armR: [-0.22, 1.24, 0.24] }) },
      { label: "4. Return Movement", caption: "Plant softly and alternate rhythm continuously.", pose: buildStandPose({ armL: [0.22, 0.96, 0.08], armR: [-0.22, 0.96, 0.08] }) }
    ]
  },
  side_raise: {
    archetype: "side_raise",
    defaultAngle: "front",
    directionLabel: "Hold support lightly and lift/balance leg steadily",
    arrowType: "horizontal",
    postureReminder: "Avoid tipping your upper body sideways; keep standing knee soft.",
    frames: [
      { label: "1. Starting Position", caption: "Hold balance rail lightly for steady alignment.", pose: buildStandPose({ legSideR: 0, armL: [0.38, 0.92, 0.08] }) },
      { label: "2. Movement Phase", caption: "Lift straight leg gently to comfortable outer range.", pose: buildStandPose({ legSideR: 0.45, armL: [0.38, 0.92, 0.08] }) },
      { label: "3. Controlled End Position", caption: "Pause calmly with toes facing straight ahead.", pose: buildStandPose({ legSideR: 0.8, armL: [0.38, 0.92, 0.08] }) },
      { label: "4. Return Movement", caption: "Lower foot lightly back to grounded stance.", pose: buildStandPose({ legSideR: 0, armL: [0.38, 0.92, 0.08] }) }
    ]
  },
  quad_stretch: {
    archetype: "quad_stretch",
    defaultAngle: "side",
    directionLabel: "Hold rail lightly and tuck heel softly behind for thigh stretch",
    arrowType: "hold",
    postureReminder: "Keep knees close together and avoid pinching the lower back.",
    frames: [
      { label: "1. Starting Position", caption: "Stand beside support rail resting one hand lightly.", pose: buildStandPose({ quadTuckR: 0, armL: [0.38, 0.92, 0.08] }) },
      { label: "2. Movement Phase", caption: "Bend right knee slowly raising ankle gently behind.", pose: buildStandPose({ quadTuckR: 0.5, armL: [0.38, 0.92, 0.08], armR: [-0.2, 0.72, -0.28] }) },
      { label: "3. Controlled End Position", caption: "Hold comfortable front-thigh stretch breathing steadily.", pose: buildStandPose({ quadTuckR: 0.92, armL: [0.38, 0.92, 0.08], armR: [-0.16, 0.56, -0.34] }) },
      { label: "4. Return Movement", caption: "Release foot smoothly down onto studio floor.", pose: buildStandPose({ quadTuckR: 0, armL: [0.38, 0.92, 0.08] }) }
    ]
  },
  calf_stretch: {
    archetype: "calf_stretch",
    defaultAngle: "side",
    directionLabel: "Press hands lightly on wall and sink rear heel toward floor",
    arrowType: "horizontal",
    postureReminder: "Keep both feet pointing straight toward the wall cleanly.",
    frames: [
      { label: "1. Starting Position", caption: "Palms flat on wall at chest height in split stance.", pose: buildStandPose({ lungeSplit: 0.2, armL: [0.22, 1.32, 0.62], armR: [-0.22, 1.32, 0.62] }) },
      { label: "2. Movement Phase", caption: "Bend front knee gradually keeping back heel grounded.", pose: buildStandPose({ lungeSplit: 0.34, torsoLean: 0.22, armL: [0.22, 1.32, 0.62], armR: [-0.22, 1.32, 0.62] }) },
      { label: "3. Controlled End Position", caption: "Hold calm gentle stretch down rear calf 20–30s.", pose: buildStandPose({ lungeSplit: 0.42, torsoLean: 0.3, armL: [0.22, 1.3, 0.62], armR: [-0.22, 1.3, 0.62] }) },
      { label: "4. Return Movement", caption: "Step back evenly upright and switch sides.", pose: buildStandPose({ lungeSplit: 0.16, armL: [0.22, 1.32, 0.62], armR: [-0.22, 1.32, 0.62] }) }
    ]
  },
  seated_twist: {
    archetype: "seated_twist",
    defaultAngle: "threeQuarter",
    directionLabel: "Sit tall in chair and gently rotate upper torso calmly",
    arrowType: "horizontal",
    postureReminder: "Lengthen spine upward first before twisting slowly.",
    frames: [
      { label: "1. Starting Position", caption: "Sit tall toward front of sturdy chair with feet flat.", pose: buildSeatedChairPose({ twist: 0 }) },
      { label: "2. Movement Phase", caption: "Turn shoulders smoothly to one side without forcing.", pose: buildSeatedChairPose({ twist: 0.12 }) },
      { label: "3. Controlled End Position", caption: "Pause for 3 calm breaths looking over shoulder.", pose: buildSeatedChairPose({ twist: 0.22 }) },
      { label: "4. Return Movement", caption: "Return evenly to center before repeating opposite side.", pose: buildSeatedChairPose({ twist: -0.14 }) }
    ]
  },
  hamstring_stretch: {
    archetype: "hamstring_stretch",
    defaultAngle: "threeQuarter",
    directionLabel: "Hinge gently forward from hips breathing evenly",
    arrowType: "horizontal",
    postureReminder: "Keep knees softly unlocked if tight; stop cleanly before any sharp pull.",
    frames: [
      { label: "1. Starting Position", caption: "Sit tall on mat with legs extended comfortably ahead.", pose: buildSeatedStretchPose({ fold: 0 }) },
      { label: "2. Movement Phase", caption: "Exhale slowly leaning chest slightly toward thighs.", pose: buildSeatedStretchPose({ fold: 0.45 }) },
      { label: "3. Controlled End Position", caption: "Hold calmly 20–30 seconds reaching toward shins.", pose: buildSeatedStretchPose({ fold: 0.85 }) },
      { label: "4. Return Movement", caption: "Sit gradually tall again to release tension.", pose: buildSeatedStretchPose({ fold: 0 }) }
    ]
  },
  cat_cow: {
    archetype: "cat_cow",
    defaultAngle: "threeQuarter",
    directionLabel: "Flow slowly between gentle spinal arch and soft curve",
    arrowType: "vertical",
    postureReminder: "Sync movement smoothly with calm inhales and unhurried exhales.",
    frames: [
      { label: "1. Starting Position", caption: "Hands under shoulders, knees comfortably on mat.", pose: buildQuadrupedPose({ spineArch: 0 }) },
      { label: "2. Movement Phase", caption: "Inhale letting chest lift gently forward.", pose: buildQuadrupedPose({ spineArch: -0.6 }) },
      { label: "3. Controlled End Position", caption: "Exhale softly rounding mid-back smoothly upward.", pose: buildQuadrupedPose({ spineArch: 0.9 }) },
      { label: "4. Return Movement", caption: "Return evenly to relaxed tabletop posture.", pose: buildQuadrupedPose({ spineArch: 0 }) }
    ]
  },
  bird_dog: {
    archetype: "bird_dog",
    defaultAngle: "threeQuarter",
    directionLabel: "Reach opposite hand forward and heel softly back",
    arrowType: "horizontal",
    postureReminder: "Keep hips square on mat and avoid arching lower back upward.",
    frames: [
      { label: "1. Starting Position", caption: "Hands under shoulders, knees aligned under hips.", pose: buildQuadrupedPose({}) },
      { label: "2. Movement Phase", caption: "Slide opposite hand forward and foot gently backward.", pose: buildQuadrupedPose({ reachArm: 0.55, extendLeg: 0.55 }) },
      { label: "3. Controlled End Position", caption: "Hold steadily for 2–3 calm breaths without wobbling.", pose: buildQuadrupedPose({ reachArm: 0.95, extendLeg: 0.95 }) },
      { label: "4. Return Movement", caption: "Bring palm and knee softly down and switch sides.", pose: buildQuadrupedPose({}) }
    ]
  },
  childs_pose: {
    archetype: "childs_pose",
    defaultAngle: "threeQuarter",
    directionLabel: "Sit hips gently back toward heels and breathe wide",
    arrowType: "horizontal",
    postureReminder: "Widen knees or rest forehead on folded towel for complete comfort.",
    frames: [
      { label: "1. Starting Position", caption: "Start gently from comfortable all-fours stance on mat.", pose: buildQuadrupedPose({ hipsBack: 0 }) },
      { label: "2. Movement Phase", caption: "Shift hips slowly backward toward heels.", pose: buildQuadrupedPose({ hipsBack: 0.5 }) },
      { label: "3. Controlled End Position", caption: "Allow shoulders and back to lengthen cleanly.", pose: buildQuadrupedPose({ hipsBack: 0.95 }) },
      { label: "4. Return Movement", caption: "Walk hands smoothly back in to sit up comfortably.", pose: buildQuadrupedPose({ hipsBack: 0.1 }) }
    ]
  },
  mobility_stand: {
    archetype: "mobility_stand",
    defaultAngle: "threeQuarter",
    directionLabel: "Move slowly through comfortable pain-free range",
    arrowType: "hold",
    postureReminder: "Never force range or bounce; keep shoulders and breath relaxed.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall with relaxed jaw and shoulders.", pose: buildStandPose({ armL: [0.24, 1.0, 0.1], armR: [-0.24, 1.0, 0.1] }) },
      { label: "2. Movement Phase", caption: "Begin gradual mobility transition smoothly.", pose: buildStandPose({ armL: [0.34, 1.24, 0.18], armR: [-0.34, 1.24, 0.18] }) },
      { label: "3. Controlled End Position", caption: "Pause calmly where stretch feels light and steady.", pose: buildStandPose({ armL: [0.28, 1.48, 0.24], armR: [-0.28, 1.48, 0.24] }) },
      { label: "4. Return Movement", caption: "Return evenly back to neutral alignment.", pose: buildStandPose({ armL: [0.24, 1.0, 0.1], armR: [-0.24, 1.0, 0.1] }) }
    ]
  },
  rdl_hinge: {
    archetype: "rdl_hinge",
    defaultAngle: "side",
    directionLabel: "Hinge hips smoothly back keeping a long neutral spine",
    arrowType: "vertical",
    postureReminder: "Keep knees softly unlocked and slide weights smoothly down close to thighs.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall holding weights calmly in front of thighs.", pose: buildStandPose({ hipY: 0.94, torsoLean: 0.04, armL: [0.2, 0.9, 0.14], armR: [-0.2, 0.9, 0.14] }) },
      { label: "2. Movement Phase", caption: "Send hips back cleanly while torso hinges forward ~35 degrees.", pose: buildStandPose({ hipY: 0.88, kneeBend: 0.14, torsoLean: 0.56, armL: [0.2, 0.72, 0.26], armR: [-0.2, 0.72, 0.26] }) },
      { label: "3. Controlled End Position", caption: "Lower calmly to mid-shin level feeling gentle hamstring stretch.", pose: buildStandPose({ hipY: 0.84, kneeBend: 0.18, torsoLean: 0.82, armL: [0.19, 0.54, 0.3], armR: [-0.19, 0.54, 0.3] }) },
      { label: "4. Return Movement", caption: "Drive hips gently forward returning upright to stand tall.", pose: buildStandPose({ hipY: 0.94, torsoLean: 0.04, armL: [0.2, 0.9, 0.14], armR: [-0.2, 0.9, 0.14] }) }
    ]
  },
  cable_pushdown: {
    archetype: "cable_pushdown",
    defaultAngle: "threeQuarter",
    directionLabel: "Keep elbows tucked near sides and press cable bar smoothly downward",
    arrowType: "vertical",
    postureReminder: "Move strictly through forearms without leaning torso over the handle.",
    frames: [
      { label: "1. Starting Position", caption: "Grip attachment cleanly at chest height with elbows tucked.", pose: buildStandPose({ armL: [0.18, 1.24, 0.24], armR: [-0.18, 1.24, 0.24] }) },
      { label: "2. Movement Phase", caption: "Press forearms steadily downward along front of body.", pose: buildStandPose({ armL: [0.18, 1.04, 0.24], armR: [-0.18, 1.04, 0.24] }) },
      { label: "3. Controlled End Position", caption: "Pause calmly with soft elbows pressed near thighs.", pose: buildStandPose({ armL: [0.18, 0.84, 0.2], armR: [-0.18, 0.84, 0.2] }) },
      { label: "4. Return Movement", caption: "Guide attachment steadily upward back toward chest level.", pose: buildStandPose({ armL: [0.18, 1.24, 0.24], armR: [-0.18, 1.24, 0.24] }) }
    ]
  },
  seated_leg_curl: {
    archetype: "seated_leg_curl",
    defaultAngle: "side",
    directionLabel: "Curl heels smoothly underneath machine seat, pause, return gently",
    arrowType: "vertical",
    postureReminder: "Keep hips anchored against seat back cleanly throughout every rep.",
    frames: [
      { label: "1. Starting Position", caption: "Sit tall with shins resting evenly forward against roller pad.", pose: buildSeatedChairPose({ legExtend: 0.95 }) },
      { label: "2. Movement Phase", caption: "Draw heels calmly backward bending knees smoothly.", pose: buildSeatedChairPose({ legExtend: 0.45 }) },
      { label: "3. Controlled End Position", caption: "Hold balanced squeeze with heels comfortably below seat.", pose: buildSeatedChairPose({ legExtend: 0 }) },
      { label: "4. Return Movement", caption: "Allow roller pad to glide calmly back up under control.", pose: buildSeatedChairPose({ legExtend: 0.95 }) }
    ]
  },
  hip_90_90: {
    archetype: "hip_90_90",
    defaultAngle: "threeQuarter",
    directionLabel: "Sit tall on mat and rotate knees calmly side to side",
    arrowType: "horizontal",
    postureReminder: "Support hands lightly behind hips if upright sitting feels stiff.",
    frames: [
      { label: "1. Starting Position", caption: "Sit comfortably on mat with knees bent evenly ahead.", pose: buildSeatedStretchPose({ fold: 0 }) },
      { label: "2. Movement Phase", caption: "Sweep both knees slowly across toward one side.", pose: buildSeatedStretchPose({ fold: 0.16 }) },
      { label: "3. Controlled End Position", caption: "Hold balanced 90/90 floor switch with tall chest.", pose: buildSeatedStretchPose({ fold: 0.28 }) },
      { label: "4. Return Movement", caption: "Glide smoothly across center to repeat opposite side.", pose: buildSeatedStretchPose({ fold: 0 }) }
    ]
  },
  woodchop_rotation: {
    archetype: "woodchop_rotation",
    defaultAngle: "threeQuarter",
    directionLabel: "Rotate chest and hands diagonally across torso calmly",
    arrowType: "horizontal",
    postureReminder: "Rotate gently through upper torso while keeping hips squared and steady.",
    frames: [
      { label: "1. Starting Position", caption: "Stand tall in athletic stance holding cable/band to high side.", pose: buildStandPose({ shoulderTwist: 0.2, armL: [0.32, 1.38, 0.24], armR: [0.16, 1.36, 0.28] }) },
      { label: "2. Movement Phase", caption: "Sweep arms smoothly downward across midline.", pose: buildStandPose({ shoulderTwist: 0, armL: [0.06, 1.1, 0.3], armR: [-0.06, 1.1, 0.3] }) },
      { label: "3. Controlled End Position", caption: "Finish comfortably beside opposite hip without twisting knees.", pose: buildStandPose({ shoulderTwist: -0.22, kneeBend: 0.12, armL: [-0.22, 0.88, 0.24], armR: [-0.36, 0.9, 0.2] }) },
      { label: "4. Return Movement", caption: "Control cable gently back diagonally to start position.", pose: buildStandPose({ shoulderTwist: 0.2, armL: [0.32, 1.38, 0.24], armR: [0.16, 1.36, 0.28] }) }
    ]
  }
};

function resolveArchetypeKey(exercise) {
  const id = String(exercise?.id || "").toLowerCase();
  const pattern = String(exercise?.movementPattern || "").toLowerCase();

  if (id === "wall-pushup" || id === "standing-shoulder-taps") return "wall_pushup";
  if (id === "wall-angels") return "wall_angels";
  if (id === "incline-pushup" || id === "pike-pushup") return "incline_pushup";
  if (id === "triceps-bench-dip") return "bench_dip";
  if (id === "db-floor-press" || id === "alternating-db-floor-press") return "supine_press";
  if (id === "band-chest-press" || id === "cable-chest-fly") return "band_chest_press";
  if (id === "knee-pushup") return "knee_pushup";
  if (id.includes("pushup") || id === "inchworm-walkout") return "pushup";
  if (id.includes("plank") || id === "pike-shoulder-tap" || id === "bear-crawl-hold") return "plank";
  if (id === "bird-dog") return "bird_dog";
  if (id === "childs-pose") return "childs_pose";
  if (id === "cat-cow-mobility" || id === "thoracic-rotation") return "cat_cow";
  if (id === "seated-spinal-rotation") return "seated_twist";
  if (id === "seated-leg-curl") return "seated_leg_curl";
  if (id === "hip-90-90") return "hip_90_90";
  if (id === "db-rdl") return "rdl_hinge";
  if (id === "cable-triceps-pushdown") return "cable_pushdown";
  if (id === "cable-woodchop") return "woodchop_rotation";
  if (id === "standing-quad-stretch") return "quad_stretch";
  if (id === "calf-stretch") return "calf_stretch";
  if (id === "hamstring-stretch" || id === "gentle-full-body-stretch") return "hamstring_stretch";
  if (id === "glute-bridge" || id === "single-leg-glute-bridge") return "bridge";
  if (id === "dead-bug" || id === "slow-contralateral-dead-bug" || id === "heel-taps") return "dead_bug";
  if (
    id === "side-leg-raise" ||
    id === "tandem-balance" ||
    id === "standing-weight-shift" ||
    id === "single-leg-balance" ||
    id === "single-leg-balance-reach" ||
    id === "single-leg-rdl-reach"
  ) {
    return "side_raise";
  }
  if (id === "chair-squat") return "chair_squat";
  if (id === "step-up") return "step_up";
  if (id === "supported-lunge") return "supported_lunge";
  if (id.includes("lunge") || id === "split-squat" || id === "bulgarian-split-squat") return "lunge";
  if (
    id.includes("squat") ||
    id === "leg-press-machine" ||
    id === "db-thruster" ||
    id === "cable-squat-row" ||
    id === "calf-raise" ||
    id === "single-leg-calf-raise"
  ) {
    return "squat";
  }
  if (id.includes("bicep-curl") || id === "hammer-curl") return "bicep_curl";
  if (
    id.includes("row") ||
    id === "prone-ytw" ||
    id === "reverse-snow-angel" ||
    id === "prone-swimmer" ||
    id === "band-pull-apart" ||
    id === "pull-up-assisted" ||
    id === "lat-pulldown" ||
    id === "cable-face-pull"
  ) {
    return "row";
  }
  if (
    id.includes("press") ||
    id.includes("raise") ||
    id.includes("extension") ||
    id.includes("triceps-ext") ||
    id === "arm-circles"
  ) {
    return "overhead";
  }
  if (
    id === "march-in-place" ||
    id === "step-touches" ||
    id === "step-back-jack" ||
    id === "dance-movement" ||
    id === "beginner-aerobic-flow" ||
    id === "standing-knee-raise" ||
    id === "brisk-walk" ||
    id === "cardio-boxing-jabs"
  ) {
    return "cardio_march";
  }

  if (pattern === "push") return "pushup";
  if (pattern === "pull") return "row";
  if (pattern === "squat") return "squat";
  if (pattern === "core") return "plank";
  if (pattern === "overhead") return "overhead";
  if (pattern === "hinge") return "bridge";
  if (pattern === "cardio") return "cardio_march";
  return "mobility_stand";
}

/**
 * Determine the exact visible 3D support object/equipment prop required by an exercise.
 */
export function resolveSupportObjectSpec(exercise) {
  const id = String(exercise?.id || "").toLowerCase();
  const req = Array.isArray(exercise?.requiredEquipment) ? exercise.requiredEquipment : [];

  if (id === "wall-pushup" || id === "standing-shoulder-taps" || id === "calf-stretch" || id === "single-leg-calf-raise") {
    return { supportType: "wall_front", supportLabel: "Wall Support" };
  }
  if (id === "wall-angels") {
    return { supportType: "wall_back", supportLabel: "Wall Support" };
  }
  if (
    id === "incline-pushup" ||
    id === "triceps-bench-dip" ||
    id === "incline-db-chest-press" ||
    id === "decline-pushup" ||
    id === "bulgarian-split-squat"
  ) {
    return { supportType: "incline_bench", supportLabel: "Elevated Bench / Surface" };
  }
  if (id === "chair-squat" || id === "seated-spinal-rotation") {
    return { supportType: "chair", supportLabel: "Sturdy Chair" };
  }
  if (id === "step-up") {
    return { supportType: "step_platform", supportLabel: "Step Platform" };
  }
  if (
    id === "supported-lunge" ||
    id === "standing-quad-stretch" ||
    id === "single-leg-balance" ||
    id === "single-leg-balance-reach" ||
    id === "single-leg-rdl-reach" ||
    id === "tandem-balance" ||
    id === "standing-weight-shift"
  ) {
    return { supportType: "support_rail", supportLabel: "Chair Back / Support Rail" };
  }
  if (id === "doorframe-row" || id === "towel-iso-row" || id === "chest-stretch") {
    return { supportType: "doorframe", supportLabel: "Sturdy Doorframe" };
  }
  if (id.startsWith("band-") || req.includes("Resistance Bands")) {
    const underFoot = id === "band-bicep-curl" || id === "band-lateral-raise" || id === "band-row";
    return {
      supportType: "resistance_band",
      supportLabel: "Resistance Band",
      bandAnchor: underFoot ? "feet" : "wall"
    };
  }
  if (req.includes("Dumbbells") || id.startsWith("db-") || id === "goblet-squat" || id === "hammer-curl" || id.includes("-db-")) {
    return { supportType: "dumbbells", supportLabel: "Dumbbells" };
  }
  if (exercise?.equipmentTier === "Full gym equipment" || exercise?.environment === "gym") {
    return { supportType: "gym_machine", supportLabel: req[0] || "Gym Machine / Cable" };
  }
  if (
    req.includes("Mat") ||
    id.includes("pushup") ||
    id.includes("plank") ||
    id === "glute-bridge" ||
    id === "single-leg-glute-bridge" ||
    id.includes("dead-bug") ||
    id === "bird-dog" ||
    id === "bear-crawl-hold" ||
    id === "renegade-row-reach" ||
    id === "cat-cow-mobility" ||
    id === "childs-pose" ||
    id === "hamstring-stretch" ||
    id === "gentle-full-body-stretch" ||
    id === "hip-90-90" ||
    id === "prone-ytw" ||
    id === "reverse-snow-angel" ||
    id === "prone-swimmer" ||
    id === "heel-taps" ||
    id === "inchworm-walkout"
  ) {
    return { supportType: "mat", supportLabel: "Exercise Mat" };
  }

  return { supportType: "none", supportLabel: "Floor Space Only" };
}

/**
 * Look up matched studio 3D render ONLY if this exact exercise ID belongs to that render's verified movement list.
 */
export function getMatchedStudio3DRender(exerciseId) {
  for (const [key, item] of Object.entries(STUDIO_3D_RENDERS)) {
    if (item.exercises.includes(exerciseId)) {
      return { key, src: item.src, label: item.label };
    }
  }
  return null;
}

function interpolateKeyPose(poseA, poseB, t) {
  const out = {};
  const keys = new Set([...Object.keys(poseA || {}), ...Object.keys(poseB || {})]);
  for (const key of keys) {
    const a = poseA?.[key];
    const b = poseB?.[key];
    if (Array.isArray(a) && Array.isArray(b)) {
      out[key] = a.map((val, idx) => Number((val + ((b[idx] ?? val) - val) * t).toFixed(4)));
    } else {
      out[key] = a ?? b;
    }
  }
  return out;
}

const FIVE_STAGE_METADATA = Object.freeze([
  { label: "Starting Position", phaseNormalized: 0.0 },
  { label: "Movement Preparation", phaseNormalized: 0.22 },
  { label: "Main Movement", phaseNormalized: 0.48 },
  { label: "Ending Position", phaseNormalized: 0.72 },
  { label: "Return to Starting Position", phaseNormalized: 1.0 }
]);

function expandFramesToFiveStages(rawFrames, exercise, template) {
  const stepInstructions = Array.isArray(exercise?.instructions) ? exercise.instructions : [];
  const f0 = rawFrames[0];
  const f1 = rawFrames[1] || f0;
  const f2 = rawFrames[2] || f1;
  const f3 = rawFrames[3] || f0;

  const prepPose = interpolateKeyPose(f0.pose, f1.pose, 0.35);
  const fPrep = {
    label: "Movement Preparation",
    caption:
      stepInstructions[1] ||
      `Brace your core, keep alignment tall, and prepare for controlled movement.`,
    cue: template?.postureReminder || "Brace softly before initiating motion.",
    pose: prepPose
  };

  const ordered = [f0, fPrep, f1, f2, f3];
  return ordered.map((frame, index) => {
    const meta = FIVE_STAGE_METADATA[index];
    return {
      ...frame,
      label: meta.label,
      phaseNormalized: meta.phaseNormalized,
      stepNumber: index + 1,
      instructionText:
        index === 0
          ? stepInstructions[0] || frame.caption
          : index === 1
            ? fPrep.caption
            : stepInstructions[index - 1] || frame.caption
    };
  });
}

/**
 * Build complete 3D demonstration metadata, required support prop & 5-stage keyframes for any exercise.
 */
export function getExerciseDemonstrationSpec(exercise, { character = null } = {}) {
  const archetypeKey = resolveArchetypeKey(exercise);
  const template = ARCHETYPE_SEQUENCES[archetypeKey] || ARCHETYPE_SEQUENCES.mobility_stand;
  const rawStudioRender = getMatchedStudio3DRender(exercise?.id || "");
  const activeCharacter = character || getActiveCharacterId();
  const characterMeta = getCharacterMetadata(activeCharacter);
  const modelAsset = getCharacterModelAsset(activeCharacter);
  const studioRender = activeCharacter === "female" ? rawStudioRender : null;
  const previewImage = getExercisePreviewImage(exercise);
  const support = resolveSupportObjectSpec(exercise);

  const frames = expandFramesToFiveStages(template.frames, exercise, template);

  return {
    exerciseId: exercise?.id || "",
    exerciseName: exercise?.name || "Exercise",
    archetype: archetypeKey,
    hasInteractive3D: true,
    hasPreviewImage: Boolean(previewImage),
    previewImage,
    character: characterMeta.id,
    characterLabel: characterMeta.label,
    characterBadge: characterMeta.badgeLabel,
    modelAsset,
    supportType: support.supportType,
    supportLabel: support.supportLabel,
    bandAnchor: support.bandAnchor || "wall",
    hasStudioRender: Boolean(studioRender),
    studioRender,
    defaultAngle: template.defaultAngle,
    directionLabel: template.directionLabel,
    arrowType: template.arrowType,
    postureReminder: template.postureReminder,
    commonMistakes: Array.isArray(exercise?.commonMistakes) ? exercise.commonMistakes : [],
    easierVariation: exercise?.easierAlternative || "",
    restGuidance:
      exercise?.restGuidance ||
      `Rest ${exercise?.restSeconds || 45}s between sets cleanly.`,
    frames
  };
}
