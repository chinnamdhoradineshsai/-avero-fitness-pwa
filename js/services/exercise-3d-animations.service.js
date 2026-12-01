/**
 * AVERO — Skeletal 3D Animation Clip Builder (Three.js AnimationClip Engine)
 * By RaynTech
 *
 * Generates continuous 5-stage QuaternionKeyframeTrack + VectorKeyframeTrack
 * animations for our 22-bone Mixamo-compatible humanoid .glb rigs across all
 * AVERO exercises, with automated forward-kinematics floor/prop grounding.
 */

import * as THREE from "../vendor/three/three.module.min.js";

export const MOVEMENT_STAGES = Object.freeze([
  { index: 0, number: 1, title: "Starting position", normalizedTime: 0.0 },
  { index: 1, number: 2, title: "Movement preparation", normalizedTime: 0.22 },
  { index: 2, number: 3, title: "Main movement", normalizedTime: 0.48 },
  { index: 3, number: 4, title: "Ending position", normalizedTime: 0.72 },
  { index: 4, number: 5, title: "Return to starting position", normalizedTime: 1.0 }
]);

const BONE_OFFSETS = Object.freeze([
  { name: "Hips", parent: null, pos: [0, 0.96, 0] },
  { name: "Spine", parent: "Hips", pos: [0, 0.11, 0] },
  { name: "Spine1", parent: "Spine", pos: [0, 0.13, 0] },
  { name: "Chest", parent: "Spine1", pos: [0, 0.14, 0] },
  { name: "Neck", parent: "Chest", pos: [0, 0.15, 0] },
  { name: "Head", parent: "Neck", pos: [0, 0.10, 0] },
  { name: "LeftShoulder", parent: "Chest", pos: [0.06, 0.08, 0] },
  { name: "LeftArm", parent: "LeftShoulder", pos: [0.135, 0, 0] },
  { name: "LeftForeArm", parent: "LeftArm", pos: [0.27, 0, 0] },
  { name: "LeftHand", parent: "LeftForeArm", pos: [0.24, 0, 0] },
  { name: "RightShoulder", parent: "Chest", pos: [-0.06, 0.08, 0] },
  { name: "RightArm", parent: "RightShoulder", pos: [-0.135, 0, 0] },
  { name: "RightForeArm", parent: "RightArm", pos: [-0.27, 0, 0] },
  { name: "RightHand", parent: "RightForeArm", pos: [-0.24, 0, 0] },
  { name: "LeftUpLeg", parent: "Hips", pos: [0.095, -0.04, 0] },
  { name: "LeftLeg", parent: "LeftUpLeg", pos: [0, -0.43, 0] },
  { name: "LeftFoot", parent: "LeftLeg", pos: [0, -0.415, 0] },
  { name: "LeftToeBase", parent: "LeftFoot", pos: [0, -0.055, 0.13] },
  { name: "RightUpLeg", parent: "Hips", pos: [-0.095, -0.04, 0] },
  { name: "RightLeg", parent: "RightUpLeg", pos: [0, -0.43, 0] },
  { name: "RightFoot", parent: "RightLeg", pos: [0, -0.415, 0] },
  { name: "RightToeBase", parent: "RightFoot", pos: [0, -0.055, 0.13] }
]);

const DEG = Math.PI / 180;
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);

function qEuler(xDeg = 0, yDeg = 0, zDeg = 0, order = "XYZ") {
  return new THREE.Quaternion().setFromEuler(
    new THREE.Euler(xDeg * DEG, yDeg * DEG, zDeg * DEG, order)
  );
}

/**
 * Compute Left or Right Upper Arm quaternion in parent space (Chest/Shoulder frame)
 * using spherical anatomical coordinates + axial roll:
 *   liftDeg:   -90 (arm down along body) .. 0 (T-pose out) .. +90 (straight overhead)
 *   fwdDeg:     0 (out to side) .. +90 (pointing straight forward in front of chest) .. -45 (behind back)
 *   rollDeg:    axial rotation around upper-arm axis (aligns elbow crease for bicep vs lateral press)
 */
function armQuat(side, { liftDeg = -76, fwdDeg = 8, rollDeg = 0 } = {}) {
  const restDir = new THREE.Vector3(side, 0, 0);
  const el = liftDeg * DEG;
  const az = fwdDeg * DEG;
  // Build desired unit vector cleanly from lift elevation & forward azimuth
  const horiz = Math.max(0.01, Math.cos(el));
  const targetDir = new THREE.Vector3(
    side * horiz * Math.cos(az),
    Math.sin(el),
    horiz * Math.sin(az)
  ).normalize();

  const qAim = new THREE.Quaternion().setFromUnitVectors(restDir, targetDir);
  if (!rollDeg) return qAim;
  const qRoll = new THREE.Quaternion().setFromAxisAngle(restDir, side * rollDeg * DEG);
  return qAim.multiply(qRoll);
}

/**
 * Forearm elbow flexion quaternion (bendDeg >= 0 folds palm anatomically inward/forward).
 */
function foreArmQuat(side, { bendDeg = 8, pronateDeg = 0 } = {}) {
  const qBend = new THREE.Quaternion().setFromAxisAngle(AXIS_Y, -side * bendDeg * DEG);
  if (!pronateDeg) return qBend;
  const qPronate = new THREE.Quaternion().setFromAxisAngle(AXIS_X, side * pronateDeg * DEG);
  return qBend.multiply(qPronate);
}

/**
 * Apply FK on an ephemeral 22-bone skeleton to compute accurate floor/bench contact offset
 * so standing feet stay grounded on y = 0.000 and prone/supine poses rest on floor/mat.
 */
function createVirtualRig() {
  const root = new THREE.Group();
  const byName = new Map();
  for (const def of BONE_OFFSETS) {
    const b = new THREE.Bone();
    b.name = def.name;
    b.position.set(def.pos[0], def.pos[1], def.pos[2]);
    byName.set(def.name, b);
    if (def.parent) byName.get(def.parent).add(b);
    else root.add(b);
  }
  return { root, byName };
}

const VIRTUAL_RIG = createVirtualRig();

function solveGroundedHipsOffset(poseBones, mode = "feet", zShift = 0, yOffset = 0) {
  for (const def of BONE_OFFSETS) {
    const bone = VIRTUAL_RIG.byName.get(def.name);
    bone.position.set(def.pos[0], def.pos[1], def.pos[2]);
    bone.quaternion.copy(poseBones[def.name] || new THREE.Quaternion());
  }
  VIRTUAL_RIG.root.updateMatrixWorld(true);

  const wp = (name) => {
    const v = new THREE.Vector3();
    VIRTUAL_RIG.byName.get(name).getWorldPosition(v);
    return v;
  };

  let targetHipsY = 0.96;
  const lFootY = wp("LeftFoot").y - 0.075;
  const rFootY = wp("RightFoot").y - 0.075;
  const lToeY = wp("LeftToeBase").y - 0.020;
  const rToeY = wp("RightToeBase").y - 0.020;
  const lHandY = wp("LeftHand").y - 0.032;
  const rHandY = wp("RightHand").y - 0.032;

  let finalZShift = zShift;
  if (mode === "feet") {
    const lowestFoot = Math.min(lFootY, rFootY, lToeY, rToeY);
    targetHipsY = 0.96 - lowestFoot + yOffset;
  } else if (mode === "wall_front") {
    const lowestFoot = Math.min(lFootY, rFootY, lToeY, rToeY);
    targetHipsY = 0.96 - lowestFoot + yOffset;
    const handZ = (wp("LeftHand").z + wp("RightHand").z) * 0.5;
    finalZShift = 0.56 - handZ;
  } else if (mode === "incline_bench") {
    const lowestFoot = Math.min(lToeY, rToeY);
    targetHipsY = 0.96 - lowestFoot + yOffset;
    const handZ = (wp("LeftHand").z + wp("RightHand").z) * 0.5;
    finalZShift = 0.34 - handZ;
  } else if (mode === "step_right") {
    const stepTop = 0.215;
    const baseDelta = Math.min(lFootY, lToeY, rFootY - stepTop, rToeY - stepTop);
    targetHipsY = 0.96 - baseDelta + yOffset;
  } else if (mode === "prone_floor") {
    const lKneeY = wp("LeftLeg").y - 0.055;
    const lowest = Math.min(lToeY, rToeY, lHandY, rHandY, lKneeY);
    targetHipsY = 0.96 - lowest + yOffset;
  } else if (mode === "knees_floor") {
    const lKneeY = wp("LeftLeg").y - 0.055;
    const rKneeY = wp("RightLeg").y - 0.055;
    const lowest = Math.min(lKneeY, rKneeY, lHandY, rHandY, lToeY, rToeY);
    targetHipsY = 0.96 - lowest + yOffset;
  } else if (mode === "seated_floor") {
    const hipsBottomY = wp("Hips").y - 0.135;
    const lowestFoot = Math.min(lFootY, rFootY, lToeY, rToeY);
    targetHipsY = 0.96 - Math.min(hipsBottomY, lowestFoot) + 0.01 + yOffset;
  } else if (mode === "supine_floor") {
    const chestBackY = wp("Chest").y - 0.115;
    const hipsBackY = wp("Hips").y - 0.112;
    const lowest = Math.min(hipsBackY, chestBackY, lFootY, rFootY, lToeY, rToeY);
    targetHipsY = 0.96 - lowest + 0.015 + yOffset;
  } else if (mode === "bench_dip") {
    const minY = Math.min(lFootY, rFootY, lToeY, rToeY);
    targetHipsY = 0.96 - minY + yOffset;
  }

  return [0, Math.max(0.08, targetHipsY), finalZShift];
}

function buildPoseMap(cfg = {}) {
  const q = {};
  const pelvisPitch = cfg.pelvisPitch ?? 0;
  const pelvisYaw = cfg.pelvisYaw ?? 0;
  const pelvisRoll = cfg.pelvisRoll ?? 0;
  q.Hips = qEuler(pelvisPitch, pelvisYaw, pelvisRoll, "YXZ");

  const spinePitch = cfg.spinePitch ?? 0;
  const spineYaw = cfg.spineYaw ?? 0;
  const spineRoll = cfg.spineRoll ?? 0;
  q.Spine = qEuler(spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  q.Spine1 = qEuler(spinePitch * 0.35, spineYaw * 0.35, spineRoll * 0.35);
  q.Chest = qEuler(spinePitch * 0.30, spineYaw * 0.30, spineRoll * 0.30);

  const headPitch = cfg.headPitch ?? 0;
  const headYaw = cfg.headYaw ?? 0;
  q.Neck = qEuler(headPitch * 0.45, headYaw * 0.45, 0);
  q.Head = qEuler(headPitch * 0.55, headYaw * 0.55, 0);

  q.LeftShoulder = qEuler(0, cfg.lShoulderFwd ?? 0, cfg.lShoulderLift ?? 0);
  q.RightShoulder = qEuler(0, -(cfg.rShoulderFwd ?? 0), -(cfg.rShoulderLift ?? 0));

  q.LeftArm = armQuat(1, {
    liftDeg: cfg.lArmLift ?? -76,
    fwdDeg: cfg.lArmFwd ?? 8,
    rollDeg: cfg.lArmRoll ?? 0
  });
  q.RightArm = armQuat(-1, {
    liftDeg: cfg.rArmLift ?? -76,
    fwdDeg: cfg.rArmFwd ?? 8,
    rollDeg: cfg.rArmRoll ?? 0
  });

  q.LeftForeArm = foreArmQuat(1, {
    bendDeg: cfg.lElbow ?? 10,
    pronateDeg: cfg.lPronate ?? 0
  });
  q.RightForeArm = foreArmQuat(-1, {
    bendDeg: cfg.rElbow ?? 10,
    pronateDeg: cfg.rPronate ?? 0
  });

  q.LeftHand = qEuler(0, 0, cfg.lWristBend ?? 0);
  q.RightHand = qEuler(0, 0, -(cfg.rWristBend ?? 0));

  const lHipPitch = -(cfg.lHipFlex ?? 0);
  const rHipPitch = -(cfg.rHipFlex ?? 0);
  const lKnee = cfg.lKnee ?? 0;
  const rKnee = cfg.rKnee ?? 0;

  q.LeftUpLeg = qEuler(lHipPitch, cfg.lHipYaw ?? 0, cfg.lHipOut ?? 3, "ZXY");
  q.RightUpLeg = qEuler(rHipPitch, -(cfg.rHipYaw ?? 0), -(cfg.rHipOut ?? 3), "ZXY");

  q.LeftLeg = qEuler(lKnee, 0, 0);
  q.RightLeg = qEuler(rKnee, 0, 0);

  const lAnkle = cfg.lAnkle ?? -(pelvisPitch * 0.25 + lHipPitch + lKnee);
  const rAnkle = cfg.rAnkle ?? -(pelvisPitch * 0.25 + rHipPitch + rKnee);
  q.LeftFoot = qEuler(lAnkle, 0, 0);
  q.RightFoot = qEuler(rAnkle, 0, 0);
  q.LeftToeBase = qEuler(cfg.lToe ?? 0, 0, 0);
  q.RightToeBase = qEuler(cfg.rToe ?? 0, 0, 0);

  const groundMode = cfg.groundMode || "feet";
  const zShift = cfg.zShift ?? 0;
  const yOff = cfg.yOff ?? 0;
  const hipsPos = solveGroundedHipsOffset(q, groundMode, zShift, yOff);

  return { bones: q, hipsPos };
}

function interpolatePoseConfig(a, b, t) {
  const out = {
    groundMode: t < 0.5 ? (a.groundMode || "feet") : (b.groundMode || "feet")
  };
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of keys) {
    if (key === "groundMode") continue;
    const va = a[key];
    const vb = b[key];
    if (typeof va === "number" || typeof vb === "number") {
      const n1 = typeof va === "number" ? va : 0;
      const n2 = typeof vb === "number" ? vb : 0;
      out[key] = n1 + (n2 - n1) * t;
    }
  }
  return out;
}

function makeTrackSequence(fiveConfigs, durationSec = 3.6) {
  const times = MOVEMENT_STAGES.map((s) => Number((s.normalizedTime * durationSec).toFixed(4)));
  const evaluated = fiveConfigs.map((cfg) => buildPoseMap(cfg));

  const tracks = [];
  const hipsPositions = [];
  for (const frame of evaluated) {
    hipsPositions.push(frame.hipsPos[0], frame.hipsPos[1], frame.hipsPos[2]);
  }
  tracks.push(new THREE.VectorKeyframeTrack("Hips.position", times, hipsPositions));

  for (const def of BONE_OFFSETS) {
    const values = [];
    let prevQ = null;
    for (const frame of evaluated) {
      const q = (frame.bones[def.name] || new THREE.Quaternion()).clone();
      // Ensure shortest-path quaternion interpolation across every stage keyframe
      if (prevQ && q.dot(prevQ) < 0) {
        q.set(-q.x, -q.y, -q.z, -q.w);
      }
      prevQ = q;
      values.push(q.x, q.y, q.z, q.w);
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${def.name}.quaternion`, times, values));
  }

  return new THREE.AnimationClip("exercise_demo", durationSec, tracks);
}

/**
 * Per-archetype 5-stage keyframes + exercise-specific custom biomechanic overrides.
 * Every generator returns an object: { stages: [start, prep, main, peak, return], duration, handProp, cameraBias }
 */
const ARCHETYPE_CHOREOGRAPHY = {
  pushup: (id) => {
    const wide = id === "wide-push-up";
    const diamond = id === "diamond-push-up";
    const armOut = wide ? -22 : diamond ? 24 : 8;
    const prepArms = { lArmLift: 8, lArmFwd: 78, lArmRoll: -32, lElbow: 10, rArmLift: 8, rArmFwd: 78, rArmRoll: -32, rElbow: 10 };
    const start = {
      groundMode: "prone_floor",
      pelvisPitch: 76,
      spinePitch: -4,
      headPitch: -42,
      ...prepArms,
      lArmFwd: 76 + armOut * 0.4,
      rArmFwd: 76 + armOut * 0.4,
      lWristBend: -70,
      rWristBend: -70,
      lAnkle: 58,
      rAnkle: 58,
      lToe: -30,
      rToe: -30
    };
    const prep = {
      ...start,
      pelvisPitch: 78,
      lArmLift: -4,
      rArmLift: -4,
      lElbow: 36,
      rElbow: 36,
      yOff: -0.02
    };
    const main = {
      ...start,
      pelvisPitch: 83,
      lArmLift: -18,
      rArmLift: -18,
      lArmFwd: 52 + armOut * 0.2,
      rArmFwd: 52 + armOut * 0.2,
      lArmRoll: -72,
      rArmRoll: -72,
      lElbow: 74,
      rElbow: 74
    };
    const peak = {
      ...start,
      pelvisPitch: 85,
      lArmLift: -16,
      rArmLift: -16,
      lArmFwd: 48 + armOut * 0.2,
      rArmFwd: 48 + armOut * 0.2,
      lArmRoll: -42,
      rArmRoll: -42,
      lElbow: 96,
      rElbow: 96
    };
    return {
      stages: [start, prep, main, peak, start],
      duration: 3.8,
      handProp: null,
      isBespokeMotion: wide || diamond || id === "standard-push-up"
    };
  },

  knee_pushup: () => {
    const start = {
      groundMode: "knees_floor",
      pelvisPitch: 62,
      headPitch: -35,
      lArmLift: 12, lArmFwd: 78, lArmRoll: -32, lElbow: 10, lWristBend: -65,
      rArmLift: 12, rArmFwd: 78, rArmRoll: -32, rElbow: 10, rWristBend: -65,
      lKnee: 82, rKnee: 82, lAnkle: 25, rAnkle: 25
    };
    const prep = { ...start, pelvisPitch: 66, lElbow: 34, rElbow: 34 };
    const main = { ...start, pelvisPitch: 72, lArmLift: -8, rArmLift: -8, lArmFwd: 50, rArmFwd: 50, lArmRoll: -72, rArmRoll: -72, lElbow: 72, rElbow: 72 };
    const peak = { ...start, pelvisPitch: 78, lArmLift: -18, rArmLift: -18, lArmFwd: 32, rArmFwd: 32, lArmRoll: -82, rArmRoll: -82, lElbow: 98, rElbow: 98 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  wall_pushup: () => {
    const start = {
      groundMode: "wall_front",
      pelvisPitch: 14,
      spinePitch: 0,
      headPitch: -8,
      lArmLift: -2, lArmFwd: 88, lArmRoll: -28, lElbow: 8, lWristBend: -72,
      rArmLift: -2, rArmFwd: 88, rArmRoll: -28, rElbow: 8, rWristBend: -72,
      lHipFlex: 0, rHipFlex: 0, lKnee: 0, rKnee: 0,
      lAnkle: 14, rAnkle: 14, lToe: -14, rToe: -14
    };
    const prep = { ...start, pelvisPitch: 18, lElbow: 30, rElbow: 30 };
    const main = { ...start, pelvisPitch: 22, lArmLift: -14, rArmLift: -14, lArmFwd: 56, rArmFwd: 56, lArmRoll: -72, rArmRoll: -72, lElbow: 72, rElbow: 72 };
    const peak = { ...start, pelvisPitch: 26, lArmLift: -24, rArmLift: -24, lArmFwd: 40, rArmFwd: 40, lArmRoll: -82, rArmRoll: -82, lElbow: 96, rElbow: 96 };
    return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: null, isBespokeMotion: true };
  },

  incline_pushup: () => {
    const start = {
      groundMode: "incline_bench",
      pelvisPitch: 46,
      spinePitch: -2,
      headPitch: -26,
      lArmLift: 6, lArmFwd: 84, lArmRoll: -30, lElbow: 8, lWristBend: -68,
      rArmLift: 6, rArmFwd: 84, rArmRoll: -30, rElbow: 8, rWristBend: -68,
      lHipFlex: 0, rHipFlex: 0, lKnee: 0, rKnee: 0,
      lAnkle: 30, rAnkle: 30, lToe: -30, rToe: -30
    };
    const prep = { ...start, pelvisPitch: 50, lArmLift: 0, rArmLift: 0, lArmFwd: 72, rArmFwd: 72, lArmRoll: -28, rArmRoll: -28, lElbow: 34, rElbow: 34 };
    const main = { ...start, pelvisPitch: 55, lArmLift: -8, rArmLift: -8, lArmFwd: 54, rArmFwd: 54, lArmRoll: -36, rArmRoll: -36, lElbow: 68, rElbow: 68 };
    const peak = { ...start, pelvisPitch: 59, lArmLift: -14, rArmLift: -14, lArmFwd: 42, rArmFwd: 42, lArmRoll: -42, rArmRoll: -42, lElbow: 92, rElbow: 92 };
    return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: null, isBespokeMotion: true };
  },

  plank: (id) => {
    const shoulderTap = id.includes("shoulder-tap");
    const side = id.includes("side-plank");
    if (side) {
      const start = {
        groundMode: "prone_floor",
        pelvisPitch: 74,
        pelvisYaw: 0,
        pelvisRoll: 68,
        headPitch: -15,
        lArmLift: 62, lArmFwd: 10, lArmRoll: 0, lElbow: 8,
        rArmLift: -18, rArmFwd: 55, rArmRoll: -45, rElbow: 85,
        lHipOut: 4, rHipOut: 4
      };
      const peak = { ...start, pelvisRoll: 74, lArmLift: 85, lArmFwd: 5 };
      return { stages: [start, start, peak, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
    }
    const base = {
      groundMode: "prone_floor",
      pelvisPitch: 80,
      spinePitch: -2,
      headPitch: -44,
      lArmLift: 4, lArmFwd: 82, lArmRoll: -28, lElbow: 8, lWristBend: -68,
      rArmLift: 4, rArmFwd: 82, rArmRoll: -28, rElbow: 8, rWristBend: -68,
      lAnkle: 55, rAnkle: 55, lToe: -25, rToe: -25
    };
    const brace = { ...base, spinePitch: -4 };
    const tapLeft = shoulderTap
      ? { ...base, lArmLift: -45, lArmFwd: 75, lArmRoll: -60, lElbow: 112 }
      : { ...base, pelvisPitch: 79, lAnkle: 58, rAnkle: 58 };
    const tapRight = shoulderTap
      ? { ...base, rArmLift: -45, rArmFwd: 75, rArmRoll: -60, rElbow: 112 }
      : { ...base, pelvisPitch: 80, headPitch: -40 };
    return { stages: [base, brace, tapLeft, tapRight, base], duration: 3.8, handProp: null, isBespokeMotion: shoulderTap || side };
  },

  squat: (id) => {
    const wide = id.includes("sumo") || id.includes("plie");
    const goblet = id.includes("goblet") || id.includes("dumbbell");
    const outDeg = wide ? 18 : 6;
    const armStart = goblet
      ? { lArmLift: -54, lArmFwd: 48, lArmRoll: -70, lElbow: 95, rArmLift: -54, rArmFwd: 48, rArmRoll: -70, rElbow: 95 }
      : { lArmLift: -75, lArmFwd: 10, lArmRoll: -60, lElbow: 12, rArmLift: -75, rArmFwd: 10, rArmRoll: -60, rElbow: 12 };
    const armDeep = goblet
      ? armStart
      : { lArmLift: 2, lArmFwd: 80, lArmRoll: -50, lElbow: 14, rArmLift: 2, rArmFwd: 80, rArmRoll: -50, rElbow: 14 };

    const start = {
      groundMode: "feet",
      lHipOut: outDeg, rHipOut: outDeg, lHipYaw: wide ? 18 : 4, rHipYaw: wide ? 18 : 4,
      lKnee: 5, rKnee: 5,
      ...armStart
    };
    const prep = {
      ...start,
      pelvisPitch: 10,
      spinePitch: 8,
      lHipFlex: 32, rHipFlex: 32,
      lKnee: 36, rKnee: 36,
      lArmLift: goblet ? -52 : -36, rArmLift: goblet ? -52 : -36,
      lArmFwd: goblet ? 52 : 42, rArmFwd: goblet ? 52 : 42,
      lArmRoll: goblet ? -70 : -55, rArmRoll: goblet ? -70 : -55,
      lElbow: goblet ? 95 : 14, rElbow: goblet ? 95 : 14
    };
    const main = {
      ...start,
      pelvisPitch: 16,
      spinePitch: 14,
      headPitch: -10,
      lHipFlex: 68, rHipFlex: 68,
      lKnee: 76, rKnee: 76,
      ...interpolatePoseConfig(armStart, armDeep, 0.7)
    };
    const peak = {
      ...start,
      pelvisPitch: 20,
      spinePitch: 16,
      headPitch: -12,
      lHipFlex: 94, rHipFlex: 94,
      lKnee: 104, rKnee: 104,
      ...armDeep
    };
    return {
      stages: [start, prep, main, peak, start],
      duration: 3.8,
      handProp: goblet ? "dumbbell_center" : null,
      isBespokeMotion: wide || goblet || id.includes("bodyweight-squat")
    };
  },

  chair_squat: () => {
    const start = { groundMode: "feet", zShift: 0.14, lHipOut: 6, rHipOut: 6, lArmLift: -74, lArmFwd: 12, lArmRoll: -60, rArmLift: -74, rArmFwd: 12, rArmRoll: -60 };
    const prep = { ...start, zShift: 0.10, pelvisPitch: 12, spinePitch: 10, lHipFlex: 36, rHipFlex: 36, lKnee: 38, rKnee: 38, lArmLift: -35, rArmLift: -35, lArmFwd: 48, rArmFwd: 48 };
    const main = { ...start, zShift: 0.04, pelvisPitch: 16, spinePitch: 14, lHipFlex: 68, rHipFlex: 68, lKnee: 72, rKnee: 72, lArmLift: 0, rArmLift: 0, lArmFwd: 78, rArmFwd: 78 };
    const peak = { ...start, zShift: -0.02, pelvisPitch: 14, spinePitch: 10, lHipFlex: 86, rHipFlex: 86, lKnee: 90, rKnee: 90, lArmLift: 5, rArmLift: 5, lArmFwd: 82, rArmFwd: 82 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  step_up: () => {
    const start = { groundMode: "feet", zShift: -0.28, lArmLift: -75, lArmFwd: 8, lArmRoll: -70, rArmLift: -75, rArmFwd: 8, rArmRoll: -70 };
    const prep = { ...start, zShift: -0.22, pelvisPitch: 8, rHipFlex: 58, rKnee: 76, rArmFwd: 24, rElbow: 62, lArmFwd: -10, lElbow: 45 };
    const main = { groundMode: "step_right", zShift: -0.04, pelvisPitch: 10, rHipFlex: 42, rKnee: 46, lHipFlex: -10, lKnee: 16, lArmFwd: 44, lElbow: 86, rArmFwd: -12, rElbow: 56 };
    const peak = { groundMode: "step_right", zShift: 0.05, pelvisPitch: 2, rHipFlex: 4, rKnee: 5, lHipFlex: 36, lKnee: 52, lArmLift: -62, lArmFwd: 38, lArmRoll: -70, lElbow: 82, rArmLift: -70, rArmFwd: -8, rArmRoll: -70, rElbow: 40 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  lunge: (id) => {
    const sideLunge = id.includes("side");
    if (sideLunge) {
      const start = { groundMode: "feet", lHipOut: 4, rHipOut: 4, lArmLift: -75, lArmRoll: -60, rArmLift: -75, rArmRoll: -60 };
      const prep = { ...start, lHipOut: 22, rHipOut: 14, lKnee: 22, lHipFlex: 22, rHipFlex: 12, lArmLift: -32, lArmFwd: 52, rArmLift: -32, rArmFwd: 52 };
      const main = { ...start, pelvisPitch: 18, lHipOut: 36, rHipOut: 22, lHipFlex: 64, lKnee: 72, rHipFlex: 26, rKnee: 6, lArmLift: 0, lArmFwd: 78, rArmLift: 0, rArmFwd: 78 };
      const peak = { ...start, pelvisPitch: 22, lHipOut: 42, rHipOut: 24, lHipFlex: 82, lKnee: 92, rHipFlex: 30, rKnee: 4, lArmLift: 4, lArmFwd: 82, rArmLift: 4, rArmFwd: 82 };
      return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
    }
    const start = {
      groundMode: "feet",
      lArmLift: -75, lArmFwd: 10, lArmRoll: -65, lElbow: 15,
      rArmLift: -75, rArmFwd: 10, rArmRoll: -65, rElbow: 15,
      lHipFlex: 2, rHipFlex: -4
    };
    const prep = {
      ...start,
      pelvisPitch: 6,
      lHipFlex: 32, lKnee: 28,
      rHipFlex: -24, rKnee: 16, rToe: -15,
      lArmFwd: 20, lElbow: 48, rArmFwd: -12, rElbow: 38
    };
    const main = {
      ...start,
      pelvisPitch: 8,
      lHipFlex: 64, lKnee: 68,
      rHipFlex: -30, rKnee: 62, rToe: -35,
      lArmFwd: -14, lElbow: 74, rArmFwd: 38, rElbow: 86
    };
    const peak = {
      ...start,
      pelvisPitch: 8,
      lHipFlex: 84, lKnee: 88,
      rHipFlex: -22, rKnee: 86, rToe: -45,
      lArmFwd: -18, lElbow: 82, rArmFwd: 44, rElbow: 92
    };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: id.includes("dumbbell") ? "dumbbells" : null, isBespokeMotion: true };
  },

  supported_lunge: () => {
    const start = { groundMode: "feet", lArmLift: -68, lArmFwd: 28, lArmRoll: -60, lElbow: 24, rArmLift: -75, rArmFwd: 10, rArmRoll: -60, rElbow: 12 };
    const prep = { ...start, lArmLift: -32, lArmFwd: 62, lElbow: 36, lHipFlex: 26, lKnee: 26, rHipFlex: -18, rKnee: 20 };
    const main = { ...start, lArmLift: -22, lArmFwd: 70, lElbow: 34, lHipFlex: 58, lKnee: 64, rHipFlex: -22, rKnee: 60 };
    const peak = { ...start, lArmLift: -26, lArmFwd: 72, lElbow: 40, lHipFlex: 76, lKnee: 82, rHipFlex: -18, rKnee: 78 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  rdl_hinge: () => {
    const start = {
      groundMode: "feet",
      lArmLift: -78, lArmFwd: 18, lArmRoll: -82, lElbow: 8,
      rArmLift: -78, rArmFwd: 18, rArmRoll: -82, rElbow: 8,
      lKnee: 6, rKnee: 6
    };
    const prep = { ...start, pelvisPitch: 20, spinePitch: 4, lHipFlex: 24, rHipFlex: 24, lKnee: 14, rKnee: 14, lArmLift: -62, rArmLift: -62, lArmFwd: 35, rArmFwd: 35 };
    const main = { ...start, pelvisPitch: 46, spinePitch: 6, headPitch: -24, lHipFlex: 50, rHipFlex: 50, lKnee: 20, rKnee: 20, lArmLift: -36, rArmLift: -36, lArmFwd: 68, rArmFwd: 68 };
    const peak = { ...start, pelvisPitch: 64, spinePitch: 6, headPitch: -34, lHipFlex: 68, rHipFlex: 68, lKnee: 24, rKnee: 24, lArmLift: -20, rArmLift: -20, lArmFwd: 82, rArmFwd: 82 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: "dumbbells", isBespokeMotion: true };
  },

  bridge: () => {
    const start = {
      groundMode: "supine_floor",
      pelvisPitch: -88,
      spinePitch: 0,
      headPitch: 12,
      lArmLift: -72, lArmFwd: -10, lArmRoll: -45, lElbow: 10,
      rArmLift: -72, rArmFwd: -10, rArmRoll: -45, rElbow: 10,
      lHipFlex: 72, rHipFlex: 72,
      lKnee: 94, rKnee: 94,
      lAnkle: 64, rAnkle: 64
    };
    const prep = { ...start, pelvisPitch: -82, lHipFlex: 58, rHipFlex: 58, lKnee: 94, rKnee: 94, lAnkle: 62, rAnkle: 62 };
    const main = { ...start, pelvisPitch: -70, spinePitch: 6, lHipFlex: 28, rHipFlex: 28, lKnee: 88, rKnee: 88, lAnkle: 58, rAnkle: 58 };
    const peak = { ...start, pelvisPitch: -60, spinePitch: 10, lHipFlex: 6, rHipFlex: 6, lKnee: 84, rKnee: 84, lAnkle: 55, rAnkle: 55 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  dead_bug: () => {
    const start = {
      groundMode: "supine_floor",
      pelvisPitch: -90,
      headPitch: 14,
      lArmLift: 0, lArmFwd: 86, lArmRoll: -75, lElbow: 8,
      rArmLift: 0, rArmFwd: 86, rArmRoll: -75, rElbow: 8,
      lHipFlex: 86, rHipFlex: 86,
      lKnee: 90, rKnee: 90,
      lAnkle: 5, rAnkle: 5
    };
    const prep = { ...start, lArmLift: 22, lArmFwd: 68, rHipFlex: 64, rKnee: 56 };
    const main = { ...start, lArmLift: 55, lArmFwd: 38, rHipFlex: 38, rKnee: 26 };
    const peak = { ...start, lArmLift: 78, lArmFwd: 12, rHipFlex: 16, rKnee: 10 };
    return { stages: [start, prep, main, peak, start], duration: 3.8, handProp: null, isBespokeMotion: true };
  },

  bicep_curl: (id) => {
    const hammer = id.includes("hammer");
    const tricepExt = id.includes("tricep") && !id.includes("dip") && !id.includes("pushdown");
    if (tricepExt) {
      const start = {
        groundMode: "feet",
        lArmLift: 80, lArmFwd: 12, lArmRoll: -75, lElbow: 16,
        rArmLift: 80, rArmFwd: 12, rArmRoll: -75, rElbow: 16
      };
      const peak = { ...start, lArmLift: 82, lElbow: 112, rArmLift: 82, rElbow: 112 };
      return {
        stages: [start, interpolatePoseConfig(start, peak, 0.3), interpolatePoseConfig(start, peak, 0.7), peak, start],
        duration: 3.4,
        handProp: "dumbbells",
        isBespokeMotion: true
      };
    }
    const roll = hammer ? 0 : -8;
    const pronate = hammer ? 0 : 88;
    const start = {
      groundMode: "feet",
      lArmLift: -78, lArmFwd: 8, lArmRoll: roll, lElbow: 14, lPronate: pronate,
      rArmLift: -78, rArmFwd: 8, rArmRoll: roll, rElbow: 14, rPronate: pronate
    };
    const prep = { ...start, lArmFwd: 12, rArmFwd: 12, lElbow: 40, rElbow: 40 };
    const main = { ...start, lArmFwd: 16, rArmFwd: 16, lElbow: 88, rElbow: 88 };
    const peak = { ...start, lArmFwd: 18, rArmFwd: 18, lElbow: 124, rElbow: 124 };
    return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: id.includes("band") ? "band_floor" : "dumbbells", isBespokeMotion: true };
  },

  overhead: () => {
    const start = {
      groundMode: "feet",
      lArmLift: 4, lArmFwd: 14, lArmRoll: -25, lElbow: 92,
      rArmLift: 4, rArmFwd: 14, rArmRoll: -25, rElbow: 92
    };
    const prep = { ...start, lArmLift: 24, rArmLift: 24, lElbow: 74, rElbow: 74 };
    const main = { ...start, lArmLift: 58, rArmLift: 58, lArmFwd: 12, rArmFwd: 12, lElbow: 36, rElbow: 36 };
    const peak = { ...start, lArmLift: 84, rArmLift: 84, lArmFwd: 10, rArmFwd: 10, lElbow: 10, rElbow: 10 };
    return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: "dumbbells", isBespokeMotion: true };
  },

  side_raise: (id) => {
    const front = id.includes("front-raise");
    const start = {
      groundMode: "feet",
      lArmLift: -76, lArmFwd: 14, lArmRoll: front ? -70 : -15, lElbow: 14,
      rArmLift: -76, rArmFwd: 14, rArmRoll: front ? -70 : -15, rElbow: 14
    };
    const prep = front
      ? { ...start, lArmLift: -48, lArmFwd: 58, rArmLift: -48, rArmFwd: 58 }
      : { ...start, lArmLift: -45, lArmFwd: 16, rArmLift: -45, rArmFwd: 16 };
    const main = front
      ? { ...start, lArmLift: -12, lArmFwd: 82, rArmLift: -12, rArmFwd: 82 }
      : { ...start, lArmLift: -12, lArmFwd: 16, rArmLift: -12, rArmFwd: 16 };
    const peak = front
      ? { ...start, lArmLift: 6, lArmFwd: 86, rArmLift: 6, rArmFwd: 86 }
      : { ...start, lArmLift: 4, lArmFwd: 16, rArmLift: 4, rArmFwd: 16 };
    return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: "dumbbells", isBespokeMotion: true };
  },

  row: (id) => {
    const cable = id.includes("lat") || id.includes("pulldown");
    if (cable) {
      const start = {
        groundMode: "feet",
        zShift: -0.18,
        pelvisPitch: 8, spinePitch: 4,
        lArmLift: 74, lArmFwd: 24, lArmRoll: -15, lElbow: 14,
        rArmLift: 74, rArmFwd: 24, rArmRoll: -15, rElbow: 14,
        lHipFlex: 16, rHipFlex: 16, lKnee: 20, rKnee: 20
      };
      const prep = { ...start, lArmLift: 46, rArmLift: 46, lElbow: 46, rElbow: 46 };
      const main = { ...start, spinePitch: -4, lArmLift: 8, rArmLift: 8, lArmFwd: 22, rArmFwd: 22, lElbow: 88, rElbow: 88 };
      const peak = { ...start, spinePitch: -8, lArmLift: -22, rArmLift: -22, lArmFwd: 18, rArmFwd: 18, lArmRoll: -45, rArmRoll: -45, lElbow: 110, rElbow: 110 };
      return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: "cable_bar", isBespokeMotion: true };
    }
    if (id.includes("band-row") || id.includes("seated-row")) {
      const start = {
        groundMode: "seated_floor",
        pelvisPitch: 2,
        spinePitch: 6,
        lHipFlex: 86, rHipFlex: 86, lKnee: 8, rKnee: 8, lAnkle: -86, rAnkle: -86,
        lArmLift: -8, lArmFwd: 82, lArmRoll: -12, lElbow: 12,
        rArmLift: -8, rArmFwd: 82, rArmRoll: -12, rElbow: 12
      };
      const prep = { ...start, spinePitch: 2, lArmLift: -20, rArmLift: -20, lArmFwd: 62, rArmFwd: 62, lElbow: 36, rElbow: 36 };
      const main = { ...start, spinePitch: -2, lArmLift: -34, rArmLift: -34, lArmFwd: 34, rArmFwd: 34, lElbow: 74, rElbow: 74 };
      const peak = { ...start, spinePitch: -5, lArmLift: -44, rArmLift: -44, lArmFwd: 10, rArmFwd: 10, lElbow: 102, rElbow: 102 };
      return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: "band_floor", isBespokeMotion: true };
    }
    const hinge = id.includes("bent-over") || id.includes("dumbbell");
    const pitch = hinge ? 44 : 10;
    const start = {
      groundMode: "feet",
      pelvisPitch: pitch,
      spinePitch: 4,
      headPitch: -pitch * 0.5,
      lHipFlex: pitch, rHipFlex: pitch,
      lKnee: 20, rKnee: 20,
      lArmLift: hinge ? -24 : -4,
      lArmFwd: hinge ? 72 : 84,
      lArmRoll: -75,
      lElbow: 12,
      rArmLift: hinge ? -24 : -4,
      rArmFwd: hinge ? 72 : 84,
      rArmRoll: -75,
      rElbow: 12
    };
    const prep = { ...start, lArmFwd: 60, rArmFwd: 60, lElbow: 36, rElbow: 36 };
    const main = { ...start, lArmLift: -32, rArmLift: -32, lArmFwd: 18, rArmFwd: 18, lElbow: 78, rElbow: 78 };
    const peak = { ...start, lArmLift: -46, rArmLift: -46, lArmFwd: -18, rArmFwd: -18, lElbow: 102, rElbow: 102 };
    return {
      stages: [start, prep, main, peak, start],
      duration: 3.6,
      handProp: hinge ? "dumbbells" : "band_wall",
      isBespokeMotion: true
    };
  },

  cable_pushdown: () => {
    const start = {
      groundMode: "feet",
      zShift: -0.22,
      pelvisPitch: 8,
      lArmLift: -70, lArmFwd: 20, lArmRoll: -82, lElbow: 118,
      rArmLift: -70, rArmFwd: 20, rArmRoll: -82, rElbow: 118,
      lHipFlex: 12, rHipFlex: 12, lKnee: 15, rKnee: 15
    };
    const prep = { ...start, lElbow: 92, rElbow: 92 };
    const main = { ...start, lElbow: 48, rElbow: 48 };
    const peak = { ...start, lArmFwd: 10, rArmFwd: 10, lElbow: 12, rElbow: 12 };
    return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: "cable_handle", isBespokeMotion: true };
  },

  bench_dip: () => {
    const start = {
      groundMode: "bench_dip",
      yOff: 0.44,
      zShift: 0.14,
      pelvisPitch: 8,
      lArmLift: -62, lArmFwd: -32, lArmRoll: -80, lElbow: 12,
      rArmLift: -62, rArmFwd: -32, rArmRoll: -80, rElbow: 12,
      lHipFlex: 68, rHipFlex: 68, lKnee: 74, rKnee: 74
    };
    const prep = { ...start, yOff: 0.36, lArmLift: -54, rArmLift: -54, lArmFwd: -42, rArmFwd: -42, lElbow: 38, rElbow: 38 };
    const main = { ...start, yOff: 0.25, lArmLift: -44, rArmLift: -44, lArmFwd: -56, rArmFwd: -56, lElbow: 74, rElbow: 74 };
    const peak = { ...start, yOff: 0.16, lArmLift: -34, rArmLift: -34, lArmFwd: -66, rArmFwd: -66, lElbow: 98, rElbow: 98 };
    return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: null, isBespokeMotion: true };
  },

  supine_press: () => {
    const start = {
      groundMode: "supine_floor",
      pelvisPitch: -88,
      yOff: 0.40,
      lArmLift: -18, lArmFwd: 68, lArmRoll: -20, lElbow: 88,
      rArmLift: -18, rArmFwd: 68, rArmRoll: -20, rElbow: 88,
      lHipFlex: 76, rHipFlex: 76, lKnee: 92, rKnee: 92
    };
    const prep = { ...start, lArmLift: -10, lArmFwd: 78, rArmLift: -10, rArmFwd: 78, lElbow: 58, rElbow: 58 };
    const main = { ...start, lArmLift: -4, lArmFwd: 84, rArmLift: -4, rArmFwd: 84, lElbow: 24, rElbow: 24 };
    const peak = { ...start, lArmLift: 0, lArmFwd: 88, rArmLift: 0, rArmFwd: 88, lElbow: 8, rElbow: 8 };
    return { stages: [start, prep, main, peak, start], duration: 3.6, handProp: "dumbbells", isBespokeMotion: true };
  },

  band_chest_press: () => {
    const start = {
      groundMode: "feet",
      lArmLift: -28, lArmFwd: 18, lArmRoll: -30, lElbow: 94,
      rArmLift: -28, rArmFwd: 18, rArmRoll: -30, rElbow: 94,
      lHipFlex: 18, lKnee: 18, rHipFlex: -16, rKnee: 16
    };
    const prep = { ...start, lArmLift: -14, lArmFwd: 52, lElbow: 64, rArmLift: -14, rArmFwd: 52, rElbow: 64 };
    const main = { ...start, lArmLift: -4, lArmFwd: 78, lElbow: 28, rArmLift: -4, rArmFwd: 78, rElbow: 28 };
    const peak = { ...start, lArmLift: 0, lArmFwd: 88, lElbow: 10, rArmLift: 0, rArmFwd: 88, rElbow: 10 };
    return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: "band_wall", isBespokeMotion: true };
  },

  cardio_march: (id) => {
    const jj = id.includes("jumping-jack");
    const box = id.includes("boxing") || id.includes("punch");
    if (jj) {
      const start = { groundMode: "feet", lArmLift: -78, lArmFwd: 6, rArmLift: -78, rArmFwd: 6, lHipOut: 3, rHipOut: 3 };
      const prep = { ...start, lKnee: 14, rKnee: 14, lArmLift: -32, rArmLift: -32 };
      const main = { ...start, yOff: 0.14, lArmLift: 24, rArmLift: 24, lHipOut: 22, rHipOut: 22, lKnee: 10, rKnee: 10 };
      const peak = { ...start, yOff: 0.18, lArmLift: 74, rArmLift: 74, lHipOut: 28, rHipOut: 28 };
      return { stages: [start, prep, main, peak, start], duration: 2.2, handProp: null, isBespokeMotion: true };
    }
    if (box) {
      const start = { groundMode: "feet", pelvisYaw: -18, lArmLift: -28, lArmFwd: 78, lArmRoll: -65, lElbow: 110, rArmLift: -28, rArmFwd: 78, rArmRoll: -65, rElbow: 110, lHipFlex: 12, lKnee: 16, rHipFlex: -12, rKnee: 16 };
      const jab = { ...start, pelvisYaw: 14, spineYaw: 18, lArmLift: -4, lArmFwd: 88, lElbow: 10 };
      const cross = { ...start, pelvisYaw: -26, spineYaw: -24, rArmLift: -4, rArmFwd: 88, rElbow: 10 };
      return { stages: [start, interpolatePoseConfig(start, jab, 0.5), jab, cross, start], duration: 2.6, handProp: null, isBespokeMotion: true };
    }
    const start = { groundMode: "feet", lArmLift: -74, lArmFwd: 8, lArmRoll: -65, lElbow: 74, rArmLift: -74, rArmFwd: 8, rArmRoll: -65, rElbow: 74 };
    const leftUp = { ...start, lHipFlex: 68, lKnee: 92, lArmFwd: -18, rArmFwd: 44 };
    const rightUp = { ...start, rHipFlex: 68, rKnee: 92, rArmFwd: -18, lArmFwd: 44 };
    return { stages: [start, leftUp, start, rightUp, start], duration: 2.6, handProp: null, isBespokeMotion: id.includes("march") };
  },

  quad_stretch: () => {
    const start = { groundMode: "feet", lArmLift: -72, lArmFwd: 24, lArmRoll: -55, lElbow: 22, rArmLift: -74, rArmFwd: 8, rArmRoll: -55, rElbow: 14 };
    const prep = { ...start, rHipFlex: -6, rKnee: 46, rArmFwd: -22, rElbow: 24 };
    const main = { ...start, rHipFlex: -10, rKnee: 98, rArmFwd: -38, rArmLift: -62, rElbow: 40 };
    const peak = { ...start, pelvisPitch: 4, rHipFlex: -14, rKnee: 126, rAnkle: 32, rArmFwd: -46, rArmLift: -56, rElbow: 52 };
    return { stages: [start, prep, main, peak, start], duration: 4.0, handProp: null, isBespokeMotion: true };
  },

  calf_stretch: (id) => {
    const heelRaise = id.includes("calf-raise");
    if (heelRaise) {
      const start = { groundMode: "feet", lArmLift: -76, lArmFwd: 10, lArmRoll: -50, lElbow: 14, rArmLift: -76, rArmFwd: 10, rArmRoll: -50, rElbow: 14 };
      const prep = { ...start, lAnkle: 14, rAnkle: 14, lToe: -14, rToe: -14 };
      const main = { ...start, lAnkle: 28, rAnkle: 28, lToe: -28, rToe: -28 };
      const peak = { ...start, lAnkle: 38, rAnkle: 38, lToe: -38, rToe: -38 };
      return { stages: [start, prep, main, peak, start], duration: 3.4, handProp: null, isBespokeMotion: true };
    }
    const start = { groundMode: "feet", zShift: -0.25, pelvisPitch: 12, lArmLift: -8, lArmFwd: 86, lArmRoll: -30, lElbow: 14, rArmLift: -8, rArmFwd: 86, rArmRoll: -30, rElbow: 14, lHipFlex: 22, lKnee: 24, rHipFlex: -20, rKnee: 6 };
    const peak = { ...start, pelvisPitch: 18, lHipFlex: 38, lKnee: 42, rHipFlex: -30, rKnee: 4, lElbow: 36, rElbow: 36 };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.35), interpolatePoseConfig(start, peak, 0.72), peak, start],
      duration: 4.0,
      handProp: null,
      isBespokeMotion: true
    };
  },

  wall_angels: () => {
    const start = { groundMode: "feet", zShift: -0.30, lHipFlex: 12, rHipFlex: 12, lKnee: 16, rKnee: 16, lArmLift: -2, lArmFwd: 10, lArmRoll: 80, lElbow: 92, rArmLift: -2, rArmFwd: 10, rArmRoll: 80, rElbow: 92 };
    const prep = { ...start, lArmLift: 24, rArmLift: 24, lElbow: 74, rElbow: 74 };
    const main = { ...start, lArmLift: 52, rArmLift: 52, lElbow: 48, rElbow: 48 };
    const peak = { ...start, lArmLift: 78, rArmLift: 78, lElbow: 16, rElbow: 16 };
    return { stages: [start, prep, main, peak, start], duration: 4.0, handProp: null, isBespokeMotion: true };
  },

  cat_cow: () => {
    const start = {
      groundMode: "knees_floor",
      pelvisPitch: 76,
      spinePitch: 0,
      headPitch: -45,
      lArmLift: -4, lArmFwd: 88, lArmRoll: -32, lElbow: 6, lWristBend: -75,
      rArmLift: -4, rArmFwd: 88, rArmRoll: -32, rElbow: 6, rWristBend: -75,
      lHipFlex: 76, rHipFlex: 76, lKnee: 92, rKnee: 92
    };
    const cat = { ...start, spinePitch: -26, headPitch: 12 };
    const cow = { ...start, spinePitch: 24, headPitch: -62 };
    return { stages: [start, cat, start, cow, start], duration: 4.2, handProp: null, isBespokeMotion: true };
  },

  bird_dog: () => {
    const start = {
      groundMode: "knees_floor",
      pelvisPitch: 78,
      spinePitch: -2,
      headPitch: -46,
      lArmLift: -4, lArmFwd: 88, lArmRoll: -32, lElbow: 6, lWristBend: -75,
      rArmLift: -4, rArmFwd: 88, rArmRoll: -32, rElbow: 6, rWristBend: -75,
      lHipFlex: 78, rHipFlex: 78, lKnee: 92, rKnee: 92
    };
    const prep = { ...start, lArmLift: 22, lArmFwd: 76, rHipFlex: 54, rKnee: 64 };
    const main = { ...start, lArmLift: 56, lArmFwd: 38, rHipFlex: 24, rKnee: 28 };
    const peak = { ...start, lArmLift: 80, lArmFwd: 10, rHipFlex: -6, rKnee: 6 };
    return { stages: [start, prep, main, peak, start], duration: 4.0, handProp: null, isBespokeMotion: true };
  },

  childs_pose: () => {
    const start = { groundMode: "knees_floor", pelvisPitch: 68, lHipFlex: 68, rHipFlex: 68, lKnee: 96, rKnee: 96, lArmLift: -4, lArmFwd: 86, rArmLift: -4, rArmFwd: 86 };
    const peak = { ...start, pelvisPitch: 74, spinePitch: 18, headPitch: -22, lHipFlex: 112, rHipFlex: 112, lKnee: 130, rKnee: 130, lArmLift: 74, lArmFwd: 20, rArmLift: 74, rArmFwd: 20 };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.35), interpolatePoseConfig(start, peak, 0.72), peak, start],
      duration: 4.2,
      handProp: null,
      isBespokeMotion: true
    };
  },

  hamstring_stretch: () => {
    const start = {
      groundMode: "supine_floor",
      pelvisPitch: 6,
      spinePitch: 8,
      lArmLift: -68, lArmFwd: 34, lArmRoll: -65, lElbow: 24,
      rArmLift: -68, rArmFwd: 34, rArmRoll: -65, rElbow: 24,
      lHipFlex: 86, rHipFlex: 86, lKnee: 6, rKnee: 6, lAnkle: -86, rAnkle: -86
    };
    const peak = {
      ...start,
      pelvisPitch: 38,
      spinePitch: 24,
      headPitch: -15,
      lArmLift: 4, lArmFwd: 84, lArmRoll: -65, lElbow: 10,
      rArmLift: 4, rArmFwd: 84, rArmRoll: -65, rElbow: 10
    };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.35), interpolatePoseConfig(start, peak, 0.72), peak, start],
      duration: 4.0,
      handProp: null,
      isBespokeMotion: true
    };
  },

  seated_twist: () => {
    const start = {
      groundMode: "bench_dip",
      yOff: 0.44,
      lArmLift: -62, lArmFwd: 48, lArmRoll: -55, lElbow: 48,
      rArmLift: -62, rArmFwd: 48, rArmRoll: -55, rElbow: 48,
      lHipFlex: 84, rHipFlex: 84, lKnee: 88, rKnee: 88
    };
    const twistL = { ...start, spineYaw: 36, headYaw: 28, lArmFwd: -22, rArmFwd: 68 };
    const twistR = { ...start, spineYaw: -36, headYaw: -28, rArmFwd: -22, lArmFwd: 68 };
    return { stages: [start, twistL, start, twistR, start], duration: 4.0, handProp: null, isBespokeMotion: true };
  },

  hip_90_90: () => {
    const start = {
      groundMode: "supine_floor",
      pelvisPitch: 8,
      lArmLift: -60, lArmFwd: 34, lArmRoll: -45, lElbow: 20,
      rArmLift: -60, rArmFwd: 34, rArmRoll: -45, rElbow: 20,
      lHipFlex: 78, lHipOut: 26, lKnee: 88,
      rHipFlex: 18, rHipOut: 42, rKnee: 88
    };
    const peak = { ...start, pelvisPitch: 28, spinePitch: 16, lArmFwd: 64, rArmFwd: 64 };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.35), interpolatePoseConfig(start, peak, 0.72), peak, start],
      duration: 4.0,
      handProp: null,
      isBespokeMotion: true
    };
  },

  woodchop_rotation: () => {
    const start = {
      groundMode: "feet",
      pelvisYaw: -32, spineYaw: -24,
      lHipFlex: 22, rHipFlex: 22, lKnee: 26, rKnee: 26, lHipOut: 10, rHipOut: 10,
      lArmLift: -42, lArmFwd: 56, lArmRoll: -60, lElbow: 20,
      rArmLift: -42, rArmFwd: 56, rArmRoll: -60, rElbow: 20
    };
    const peak = {
      ...start,
      pelvisYaw: 34, spineYaw: 32,
      lHipFlex: 10, rHipFlex: 10, lKnee: 12, rKnee: 12,
      lArmLift: 46, lArmFwd: 54, lElbow: 12,
      rArmLift: 46, rArmFwd: 54, rElbow: 12
    };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.3), interpolatePoseConfig(start, peak, 0.7), peak, start],
      duration: 3.4,
      handProp: "dumbbell_center",
      isBespokeMotion: true
    };
  },

  seated_leg_curl: () => {
    const start = {
      groundMode: "bench_dip",
      yOff: 0.44,
      lArmLift: -70, lArmFwd: 14, lElbow: 20,
      rArmLift: -70, rArmFwd: 14, rElbow: 20,
      lHipFlex: 86, rHipFlex: 86, lKnee: 16, rKnee: 16
    };
    const peak = { ...start, lKnee: 96, rKnee: 96 };
    return {
      stages: [start, interpolatePoseConfig(start, peak, 0.32), interpolatePoseConfig(start, peak, 0.7), peak, start],
      duration: 3.4,
      handProp: null,
      isBespokeMotion: true
    };
  },

  mobility_stand: (id) => {
    if (id.includes("neck") || id.includes("chin")) {
      const start = { groundMode: "feet" };
      const left = { ...start, headYaw: 32 };
      const right = { ...start, headYaw: -32 };
      return { stages: [start, left, start, right, start], duration: 3.8, handProp: null, isBespokeMotion: true };
    }
    const start = { groundMode: "feet", lArmLift: -72, lArmFwd: 12, rArmLift: -72, rArmFwd: 12 };
    const prep = { ...start, lArmLift: 0, lArmFwd: 24, rArmLift: 0, rArmFwd: 24 };
    const peak = { ...start, lArmLift: 74, lArmFwd: 14, rArmLift: 74, rArmFwd: 14, spinePitch: -6 };
    return { stages: [start, prep, peak, prep, start], duration: 3.8, handProp: null, isBespokeMotion: false };
  }
};

/**
 * Build a Three.js skeletal AnimationClip + stage metadata for any AVERO exercise.
 *
 * @param {object} exercise
 * @param {string} archetypeKey
 * @returns {{ clip: THREE.AnimationClip, duration: number, stageTimes: number[], handProp: string|null, isBespokeMotion: boolean }}
 */
export function buildExerciseAnimationClip(exercise, archetypeKey = "mobility_stand") {
  const id = String(exercise?.id || "").toLowerCase();
  let resolvedKey = archetypeKey;

  if (id.includes("bicep") || id.includes("curl") || id.includes("tricep-ext") || id.includes("overhead-tricep")) {
    if (!id.includes("leg-curl")) resolvedKey = "bicep_curl";
  } else if (id.includes("calf-raise")) {
    resolvedKey = "calf_stretch";
  } else if (id.includes("lat-pull") || id.includes("pulldown")) {
    resolvedKey = "row";
  }

  const builder = ARCHETYPE_CHOREOGRAPHY[resolvedKey] || ARCHETYPE_CHOREOGRAPHY.mobility_stand;
  const spec = builder(id);
  const clip = makeTrackSequence(spec.stages, spec.duration);
  const stageTimes = MOVEMENT_STAGES.map((s) => Number((s.normalizedTime * spec.duration).toFixed(4)));

  return {
    clip,
    archetypeUsed: resolvedKey,
    duration: spec.duration,
    stageTimes,
    handProp: spec.handProp || null,
    isBespokeMotion: Boolean(spec.isBespokeMotion)
  };
}
