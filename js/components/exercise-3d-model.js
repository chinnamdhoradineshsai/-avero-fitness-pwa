/**
 * AVERO — Sculpted 3D Humanoid Character & Support Object Engine
 * By RaynTech
 *
 * Renders a depth-sorted, perspective-projected 3D matte-clay athlete model
 * wearing AVERO charcoal activewear (#232623 / #171917), crisp off-white
 * seams (#F5F5F0), neon-lime performance accents (#B7F23B), and white sneakers,
 * paired cleanly with 3D-projected required support objects (wall, incline bench,
 * chair, step platform, balance rail, resistance bands, dumbbells, mat, racks).
 */

import {
  getActiveCharacterId,
  getCharacterRigProfile,
  normalizeCharacterId,
  retargetPoseForCharacter
} from "../services/character-selection.service.js";

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerpPoint3D(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

export function lerpPose3D(poseA, poseB, t) {
  const out = {};
  for (const key of Object.keys(poseA)) {
    const a = poseA[key];
    const b = poseB[key];
    if (!a || !b) continue;
    out[key] = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }
  return out;
}

export function projectPoint3D(pt, yawRad, pitchRad, w, h, centerY = 0.78) {
  const [x, y, z] = pt;
  const centeredY = y - centerY;
  const cy = Math.cos(yawRad);
  const sy = Math.sin(yawRad);
  const cp = Math.cos(pitchRad);
  const sp = Math.sin(pitchRad);

  const rx = x * cy - z * sy;
  const rz1 = x * sy + z * cy;
  const ry = centeredY * cp - rz1 * sp;
  const rz = centeredY * sp + rz1 * cp;

  const cameraDist = 3.35;
  const perspective = cameraDist / Math.max(1.1, cameraDist - rz);
  const scale = Math.min(w, h) * 0.42;
  return {
    sx: w * 0.5 + rx * scale * perspective,
    sy: h * 0.56 - ry * scale * perspective,
    z: rz,
    s: perspective
  };
}

function drawPolygon3D(ctx, pts2d, fillStyle, strokeStyle = null, lineWidth = 1.2) {
  if (!pts2d || pts2d.length < 3) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts2d[0].sx, pts2d[0].sy);
  for (let i = 1; i < pts2d.length; i++) {
    ctx.lineTo(pts2d[i].sx, pts2d[i].sy);
  }
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawShadedLimb(ctx, p1, p2, r1Base, r2Base, palette, stripeColor = null) {
  const dx = p2.sx - p1.sx;
  const dy = p2.sy - p1.sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const r1 = r1Base * p1.s;
  const r2 = r2Base * p2.s;

  const midX = (p1.sx + p2.sx) * 0.5;
  const midY = (p1.sy + p2.sy) * 0.5;
  const grad = ctx.createLinearGradient(
    midX - nx * r1,
    midY - ny * r1,
    midX + nx * r1,
    midY + ny * r1
  );
  grad.addColorStop(0, palette.highlight);
  grad.addColorStop(0.55, palette.mid);
  grad.addColorStop(1, palette.shadow);

  // Tapered sculptural capsule polygon between p1 and p2
  ctx.save();
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p1.sx + nx * r1, p1.sy + ny * r1);
  ctx.lineTo(p2.sx + nx * r2, p2.sy + ny * r2);
  ctx.arc(p2.sx, p2.sy, r2, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
  ctx.lineTo(p1.sx - nx * r1, p1.sy - ny * r1);
  ctx.arc(p1.sx, p1.sy, r1, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
  ctx.closePath();
  ctx.fill();

  if (stripeColor) {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = Math.max(1.5, Math.min(r1, r2) * 0.24);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p1.sx + nx * r1 * 0.5, p1.sy + ny * r1 * 0.5);
    ctx.lineTo(p2.sx + nx * r2 * 0.5, p2.sy + ny * r2 * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawJointSphere(ctx, p, radiusBase, palette) {
  const r = Math.max(1.5, radiusBase * p.s);
  const g = ctx.createRadialGradient(p.sx - r * 0.3, p.sy - r * 0.3, r * 0.1, p.sx, p.sy, r);
  g.addColorStop(0, palette.highlight);
  g.addColorStop(0.65, palette.mid);
  g.addColorStop(1, palette.shadow);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSupportBox(primitives, proj, minX, maxX, minY, maxY, minZ, maxZ, colors) {
  const corners = [
    [minX, minY, minZ],
    [maxX, minY, minZ],
    [maxX, maxY, minZ],
    [minX, maxY, minZ],
    [minX, minY, maxZ],
    [maxX, minY, maxZ],
    [maxX, maxY, maxZ],
    [minX, maxY, maxZ]
  ].map((c) => proj(c));

  const faces = [
    { idx: [0, 1, 2, 3], col: colors.back || colors.side, stroke: colors.edge },
    { idx: [4, 5, 6, 7], col: colors.front || colors.side, stroke: colors.edge },
    { idx: [0, 3, 7, 4], col: colors.side, stroke: colors.edge },
    { idx: [1, 2, 6, 5], col: colors.sideAlt || colors.side, stroke: colors.edge },
    { idx: [3, 2, 6, 7], col: colors.top, stroke: colors.topEdge || colors.edge }
  ];

  for (const f of faces) {
    const pts = f.idx.map((i) => corners[i]);
    const avgZ = pts.reduce((sum, pt) => sum + pt.z, 0) / pts.length;
    primitives.push({
      depth: avgZ,
      draw: (ctx) => drawPolygon3D(ctx, pts, f.col, f.stroke, 1.2)
    });
  }
}

function queueSupportObjects(primitives, supportSpec, pose, proj) {
  const type = supportSpec?.supportType || "none";

  // Studio floor pad / Yoga mat cleanly beneath floor movements
  if (type === "mat") {
    drawSupportBox(primitives, proj, -0.48, 0.48, 0, 0.03, -0.92, 0.92, {
      top: "#363d36",
      front: "#262b26",
      side: "#222622",
      edge: "#4f594f",
      topEdge: "#b7f23b"
    });
  }

  if (type === "wall_front" || type === "wall_back") {
    const wz = type === "wall_back" ? -0.32 : 0.64;
    const thickness = 0.09;
    drawSupportBox(
      primitives,
      proj,
      -0.78,
      0.78,
      0,
      1.78,
      wz,
      wz + thickness,
      {
        front: "#565f56",
        back: "#485048",
        side: "#657065",
        sideAlt: "#3c433c",
        top: "#738073",
        edge: "rgba(245, 245, 240, 0.42)"
      }
    );
    // Horizontal studio architectural course seams on wall
    for (const seamY of [0.58, 1.18]) {
      const sL = proj([-0.78, seamY, wz - 0.005]);
      const sR = proj([0.78, seamY, wz - 0.005]);
      const sS = proj([-0.78, seamY, wz + thickness + 0.005]);
      primitives.push({
        depth: (sL.z + sR.z) * 0.5 + 0.01,
        draw: (c) => {
          c.save();
          c.strokeStyle = "rgba(23, 25, 23, 0.48)";
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(sS.sx, sS.sy);
          c.lineTo(sL.sx, sL.sy);
          c.lineTo(sR.sx, sR.sy);
          c.stroke();
          c.restore();
        }
      });
    }
    // Baseboard accent strip at wall floor line
    drawSupportBox(
      primitives,
      proj,
      -0.78,
      0.78,
      0,
      0.08,
      wz - 0.015,
      wz + thickness + 0.015,
      {
        front: "#b7f23b",
        back: "#8ebf28",
        side: "#d2ff65",
        top: "#d2ff65",
        edge: "#171917"
      }
    );
  }

  if (type === "doorframe") {
    drawSupportBox(primitives, proj, -0.52, -0.4, 0, 1.82, 0.16, 0.28, {
      top: "#6b756b",
      front: "#545d54",
      side: "#414841",
      edge: "rgba(245,245,240,0.4)"
    });
    drawSupportBox(primitives, proj, 0.4, 0.52, 0, 1.82, 0.16, 0.28, {
      top: "#6b756b",
      front: "#545d54",
      side: "#414841",
      edge: "rgba(245,245,240,0.4)"
    });
  }

  if (type === "incline_bench") {
    // Stable padded bench platform at chest-press / incline / dip height
    drawSupportBox(primitives, proj, -0.36, 0.36, 0.4, 0.49, 0.22, 0.68, {
      top: "#4e564e",
      front: "#3a403a",
      side: "#313631",
      topEdge: "#b7f23b",
      edge: "#6e776e"
    });
    // Steel support legs
    for (const [lx, lz] of [
      [-0.32, 0.26],
      [0.24, 0.26],
      [-0.32, 0.58],
      [0.24, 0.58]
    ]) {
      drawSupportBox(primitives, proj, lx, lx + 0.08, 0, 0.4, lz, lz + 0.08, {
        top: "#7c857c",
        front: "#656e65",
        side: "#525a52",
        edge: "#2a2f2a"
      });
    }
  }

  if (type === "chair") {
    // Sturdy studio chair positioned cleanly behind athlete (for squats & seated rotation)
    drawSupportBox(primitives, proj, -0.24, 0.24, 0.42, 0.48, -0.5, -0.08, {
      top: "#535c53",
      front: "#414841",
      side: "#363c36",
      topEdge: "#b7f23b",
      edge: "#768076"
    });
    drawSupportBox(primitives, proj, -0.24, 0.24, 0.48, 0.94, -0.52, -0.45, {
      top: "#616a61",
      front: "#4d554d",
      side: "#404740",
      topEdge: "#b7f23b",
      edge: "#7c857c"
    });
    for (const [lx, lz] of [
      [-0.22, -0.48],
      [0.16, -0.48],
      [-0.22, -0.14],
      [0.16, -0.14]
    ]) {
      drawSupportBox(primitives, proj, lx, lx + 0.05, 0, 0.42, lz, lz + 0.05, {
        top: "#7c857c",
        side: "#5c645c",
        edge: "#252925"
      });
    }
  }

  if (type === "step_platform") {
    drawSupportBox(primitives, proj, -0.34, 0.34, 0.06, 0.24, 0.14, 0.62, {
      top: "#292e29",
      front: "#1f231f",
      side: "#181a18",
      topEdge: "#b7f23b",
      edge: "#3c423c"
    });
    drawSupportBox(primitives, proj, -0.36, -0.2, 0, 0.06, 0.16, 0.6, {
      top: "#b7f23b",
      side: "#7fa826",
      edge: "#171917"
    });
    drawSupportBox(primitives, proj, 0.2, 0.36, 0, 0.06, 0.16, 0.6, {
      top: "#b7f23b",
      side: "#7fa826",
      edge: "#171917"
    });
  }

  if (type === "support_rail") {
    // Support balance barre / chair-back handle held lightly by left hand
    drawSupportBox(primitives, proj, 0.36, 0.42, 0.88, 0.94, -0.32, 0.42, {
      top: "#b7f23b",
      front: "#8cbc27",
      side: "#2c312c",
      edge: "#171917"
    });
    drawSupportBox(primitives, proj, 0.37, 0.41, 0, 0.88, -0.26, -0.2, {
      top: "#383d38",
      side: "#222522",
      edge: "#121412"
    });
    drawSupportBox(primitives, proj, 0.37, 0.41, 0, 0.88, 0.32, 0.38, {
      top: "#383d38",
      side: "#222522",
      edge: "#121412"
    });
  }

  if (type === "gym_machine") {
    // Sleek studio upright cable / pull tower
    drawSupportBox(primitives, proj, -0.14, 0.14, 0, 1.85, 0.66, 0.78, {
      top: "#3c423c",
      front: "#282c28",
      side: "#1c1f1c",
      topEdge: "#b7f23b",
      edge: "#454d45"
    });
    const pulley = proj([0, 1.38, 0.65]);
    const hL = proj(pose.handL);
    const hR = proj(pose.handR);
    primitives.push({
      depth: pulley.z,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = "#b7f23b";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pulley.sx, pulley.sy);
        ctx.lineTo(hL.sx, hL.sy);
        ctx.moveTo(pulley.sx, pulley.sy);
        ctx.lineTo(hR.sx, hR.sy);
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  if (type === "resistance_band") {
    const hL = proj(pose.handL);
    const hR = proj(pose.handR);
    const anchor =
      supportSpec.bandAnchor === "feet"
        ? proj([0, 0.08, (pose.footL[2] + pose.footR[2]) * 0.5])
        : proj([0, 1.05, 0.68]);

    primitives.push({
      depth: (hL.z + hR.z + anchor.z) / 3 + 0.05,
      draw: (ctx) => {
        ctx.save();
        ctx.strokeStyle = "#b7f23b";
        ctx.lineWidth = 3.6 * clamp((hL.s + hR.s) * 0.5, 0.7, 1.5);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(hL.sx, hL.sy);
        ctx.lineTo(anchor.sx, anchor.sy);
        ctx.lineTo(hR.sx, hR.sy);
        ctx.stroke();

        // Anchor puck if anchored ahead
        if (supportSpec.bandAnchor !== "feet") {
          ctx.fillStyle = "#343934";
          ctx.beginPath();
          ctx.arc(anchor.sx, anchor.sy, 6 * anchor.s, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#f5f5f0";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      }
    });
  }

  if (type === "dumbbells") {
    for (const [handKey, elbowKey] of [
      ["handL", "elbowL"],
      ["handR", "elbowR"]
    ]) {
      const hp = proj(pose[handKey]);
      const ep = proj(pose[elbowKey]);
      const dx = hp.sx - ep.sx;
      const dy = hp.sy - ep.sy;
      const angle = Math.atan2(dy, dx) + Math.PI * 0.5;
      primitives.push({
        depth: hp.z + 0.04,
        draw: (ctx) => {
          const s = hp.s;
          ctx.save();
          ctx.translate(hp.sx, hp.sy);
          ctx.rotate(angle);
          // Chrome bar
          ctx.strokeStyle = "#d9ddd7";
          ctx.lineWidth = 3.2 * s;
          ctx.beginPath();
          ctx.moveTo(-11 * s, 0);
          ctx.lineTo(11 * s, 0);
          ctx.stroke();
          // Two chamfered dumbbell weight plates with subtle lime trim
          for (const side of [-11 * s, 11 * s]) {
            ctx.fillStyle = "#222622";
            ctx.strokeStyle = "#b7f23b";
            ctx.lineWidth = 1.4 * s;
            ctx.beginPath();
            ctx.roundRect
              ? ctx.roundRect(side - 3.5 * s, -7 * s, 7 * s, 14 * s, 2.2 * s)
              : ctx.rect(side - 3.5 * s, -7 * s, 7 * s, 14 * s);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      });
    }
  }
}

/**
 * Draw complete perspective-projected 3D Humanoid + Required Support Objects onto a 2D canvas.
 * Supports distinct Male, Female & Neutral character rigs sharing one retargeted skeleton.
 */
export function drawHumanoid3DScene(
  ctx,
  w,
  h,
  rawPose,
  {
    yaw = -0.78,
    pitch = -0.18,
    spec = {},
    animPhase = 0,
    compact = false,
    character = null
  } = {}
) {
  ctx.clearRect(0, 0, w, h);

  const charId = normalizeCharacterId(character || spec?.character || getActiveCharacterId());
  const rig = getCharacterRigProfile(charId);
  const pose = retargetPoseForCharacter(rawPose, charId);

  // Studio vignette background matching AVERO charcoal studio
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 18, w * 0.5, h * 0.54, w * 0.78);
  bg.addColorStop(0, "#2f352f");
  bg.addColorStop(0.58, "#1e221e");
  bg.addColorStop(1, "#121412");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const proj = (pt) => projectPoint3D(pt, yaw, pitch, w, h);

  // Perspective studio floor lines for crisp spatial orientation
  ctx.save();
  ctx.strokeStyle = "rgba(245, 245, 240, 0.06)";
  ctx.lineWidth = 1;
  for (let gx = -0.9; gx <= 0.91; gx += 0.45) {
    const pA = proj([gx, 0, -0.9]);
    const pB = proj([gx, 0, 0.9]);
    ctx.beginPath();
    ctx.moveTo(pA.sx, pA.sy);
    ctx.lineTo(pB.sx, pB.sy);
    ctx.stroke();
  }
  for (let gz = -0.9; gz <= 0.91; gz += 0.45) {
    const pA = proj([-0.9, 0, gz]);
    const pB = proj([0.9, 0, gz]);
    ctx.beginPath();
    ctx.moveTo(pA.sx, pA.sy);
    ctx.lineTo(pB.sx, pB.sy);
    ctx.stroke();
  }
  ctx.restore();

  // Soft studio shadow centered under pelvis X/Z
  const floorShadowPt = proj([pose.pelvis[0], 0.01, pose.pelvis[2]]);
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.48)";
  ctx.beginPath();
  ctx.ellipse(
    floorShadowPt.sx,
    floorShadowPt.sy + 4,
    w * 0.21 * floorShadowPt.s,
    12 * floorShadowPt.s,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  const skin = rig.skinTone;
  const topOutfit = rig.topOutfit;
  const leggings = rig.lowerOutfit;

  const p = {};
  for (const [k, pt] of Object.entries(pose)) {
    p[k] = proj(pt);
  }

  const primitives = [];

  // Queue required 3D support equipment & environment objects (identical across genders)
  queueSupportObjects(primitives, spec, pose, proj);

  // Sculpted Torso Polygon shaped specifically to active character proportions & activewear cut
  const torsoFactor = rig.garmentStyle === "racerback_leggings" ? 0.44 : 0.46;
  const midTorsoY = pose.pelvis[1] + (pose.neck[1] - pose.pelvis[1]) * torsoFactor;
  const midTorsoZ = pose.pelvis[2] + (pose.neck[2] - pose.pelvis[2]) * torsoFactor;
  const waistW = rig.waistHalfWidth;
  const waistL = proj([pose.pelvis[0] + waistW, midTorsoY, midTorsoZ]);
  const waistR = proj([pose.pelvis[0] - waistW, midTorsoY, midTorsoZ]);

  const shInset = rig.garmentStyle === "racerback_leggings" ? 0.72 : 0.88;
  const shMidX = (pose.shoulderL[0] + pose.shoulderR[0]) * 0.5;
  const shInnerL = proj([
    shMidX + (pose.shoulderL[0] - shMidX) * shInset,
    pose.shoulderL[1],
    pose.shoulderL[2]
  ]);
  const shInnerR = proj([
    shMidX + (pose.shoulderR[0] - shMidX) * shInset,
    pose.shoulderR[1],
    pose.shoulderR[2]
  ]);
  const chestLineL = proj(lerpPoint3D(pose.pelvis, pose.shoulderL, 0.72));
  const chestLineR = proj(lerpPoint3D(pose.pelvis, pose.shoulderR, 0.72));

  const pelvisCenterZ = (p.hipL.z + p.hipR.z) * 0.5;
  const torsoDepth = (shInnerL.z + shInnerR.z + pelvisCenterZ) / 3;

  primitives.push({
    depth: torsoDepth,
    draw: (c) => {
      const grad = c.createLinearGradient(shInnerR.sx, shInnerR.sy, shInnerL.sx, p.pelvis.sy);
      grad.addColorStop(0, topOutfit.highlight);
      grad.addColorStop(0.55, topOutfit.mid);
      grad.addColorStop(1, topOutfit.shadow);
      drawPolygon3D(c, [shInnerL, shInnerR, waistR, p.hipR, p.hipL, waistL], grad, rig.seamColor, 1.1);

      c.save();
      c.strokeStyle = rig.trimColor;
      c.lineWidth = Math.max(1.4, 2 * p.pelvis.s);
      c.beginPath();
      if (rig.garmentStyle === "racerback_leggings") {
        // High-waisted contoured belt + clean sports top waist band
        c.moveTo(waistR.sx, waistR.sy);
        c.lineTo(waistL.sx, waistL.sy);
      } else if (rig.garmentStyle === "crew_tee_shorts") {
        // Structured diagonal chest seam + crisp waist trim
        c.moveTo(chestLineR.sx, chestLineR.sy);
        c.lineTo(chestLineL.sx, chestLineL.sy);
        c.moveTo(p.hipR.sx, p.hipR.sy);
        c.lineTo(p.hipL.sx, p.hipL.sy);
      } else {
        // Neutral mock-neck central vertical seam + waist cuff
        c.moveTo(p.neck.sx, p.neck.sy);
        c.lineTo(p.pelvis.sx, p.pelvis.sy);
        c.moveTo(p.hipR.sx, p.hipR.sy);
        c.lineTo(p.hipL.sx, p.hipL.sy);
      }
      c.stroke();
      c.restore();
    }
  });

  // Limbs & Neck cleanly layered with activewear segments (shorts vs leggings vs mock-neck sleeves)
  const limbDefs = [
    { pts: [p.neck, p.head], r1: 6.4, r2: 5.8, mat: skin }
  ];

  // Lower body per rig style
  if (rig.garmentStyle === "crew_tee_shorts") {
    const shortEndR3 = lerpPoint3D(pose.hipR, pose.kneeR, 0.72);
    const shortEndL3 = lerpPoint3D(pose.hipL, pose.kneeL, 0.72);
    const shortEndR = proj(shortEndR3);
    const shortEndL = proj(shortEndL3);
    limbDefs.push(
      { pts: [p.hipR, shortEndR], r1: rig.thighRadius * 1.06, r2: rig.thighRadius * 0.92, mat: leggings, stripe: rig.trimColor },
      { pts: [shortEndR, p.kneeR], r1: rig.thighRadius * 0.78, r2: rig.calfRadius * 0.95, mat: skin },
      { pts: [p.kneeR, p.footR], r1: rig.calfRadius, r2: 6.5, mat: skin },
      { pts: [p.hipL, shortEndL], r1: rig.thighRadius * 1.06, r2: rig.thighRadius * 0.92, mat: leggings, stripe: rig.trimColor },
      { pts: [shortEndL, p.kneeL], r1: rig.thighRadius * 0.78, r2: rig.calfRadius * 0.95, mat: skin },
      { pts: [p.kneeL, p.footL], r1: rig.calfRadius, r2: 6.5, mat: skin }
    );
  } else {
    // Female high-waisted leggings or Neutral studio track pants
    const upperStripe = rig.seamColor;
    const lowerStripe = rig.garmentStyle === "racerback_leggings" ? rig.trimColor : rig.trimColor;
    limbDefs.push(
      { pts: [p.hipR, p.kneeR], r1: rig.thighRadius, r2: rig.calfRadius * 0.98, mat: leggings, stripe: upperStripe },
      { pts: [p.kneeR, p.footR], r1: rig.calfRadius, r2: 6.2, mat: leggings, stripe: lowerStripe },
      { pts: [p.hipL, p.kneeL], r1: rig.thighRadius, r2: rig.calfRadius * 0.98, mat: leggings, stripe: upperStripe },
      { pts: [p.kneeL, p.footL], r1: rig.calfRadius, r2: 6.2, mat: leggings, stripe: lowerStripe }
    );
  }

  // Upper body sleeves per rig style
  if (rig.garmentStyle === "crew_tee_shorts") {
    const slR = proj(lerpPoint3D(pose.shoulderR, pose.elbowR, 0.44));
    const slL = proj(lerpPoint3D(pose.shoulderL, pose.elbowL, 0.44));
    limbDefs.push(
      { pts: [p.shoulderR, slR], r1: rig.upperArmRadius * 1.12, r2: rig.upperArmRadius * 1.0, mat: topOutfit, stripe: rig.seamColor },
      { pts: [slR, p.elbowR], r1: rig.upperArmRadius * 0.88, r2: rig.forearmRadius, mat: skin },
      { pts: [p.elbowR, p.handR], r1: rig.forearmRadius, r2: 5.0, mat: skin },
      { pts: [p.shoulderL, slL], r1: rig.upperArmRadius * 1.12, r2: rig.upperArmRadius * 1.0, mat: topOutfit, stripe: rig.seamColor },
      { pts: [slL, p.elbowL], r1: rig.upperArmRadius * 0.88, r2: rig.forearmRadius, mat: skin },
      { pts: [p.elbowL, p.handL], r1: rig.forearmRadius, r2: 5.0, mat: skin }
    );
  } else if (rig.garmentStyle === "mock_neck_track") {
    limbDefs.push(
      { pts: [p.shoulderR, p.elbowR], r1: rig.upperArmRadius, r2: rig.forearmRadius * 1.05, mat: topOutfit, stripe: rig.trimColor },
      { pts: [p.elbowR, p.handR], r1: rig.forearmRadius, r2: 4.9, mat: topOutfit },
      { pts: [p.shoulderL, p.elbowL], r1: rig.upperArmRadius, r2: rig.forearmRadius * 1.05, mat: topOutfit, stripe: rig.trimColor },
      { pts: [p.elbowL, p.handL], r1: rig.forearmRadius, r2: 4.9, mat: topOutfit }
    );
  } else {
    // Sleeveless contoured racerback tank shoulders (Female)
    limbDefs.push(
      { pts: [p.shoulderR, p.elbowR], r1: rig.upperArmRadius, r2: rig.forearmRadius, mat: skin },
      { pts: [p.elbowR, p.handR], r1: rig.forearmRadius, r2: 4.5, mat: skin },
      { pts: [p.shoulderL, p.elbowL], r1: rig.upperArmRadius, r2: rig.forearmRadius, mat: skin },
      { pts: [p.elbowL, p.handL], r1: rig.forearmRadius, r2: 4.5, mat: skin }
    );
  }

  for (const seg of limbDefs) {
    const z = (seg.pts[0].z + seg.pts[1].z) * 0.5;
    primitives.push({
      depth: z,
      draw: (c) => drawShadedLimb(c, seg.pts[0], seg.pts[1], seg.r1, seg.r2, seg.mat, seg.stripe)
    });
  }

  // Sculpted Knee, Shoulder & Hand Joints matching sleeve/tank/pant finish
  const shoulderCapMat = rig.garmentStyle === "racerback_leggings" ? skin : topOutfit;
  const kneeCapMat = rig.garmentStyle === "crew_tee_shorts" ? skin : leggings;
  for (const [pt, rad, pal] of [
    [p.shoulderL, rig.shoulderJointRadius, shoulderCapMat],
    [p.shoulderR, rig.shoulderJointRadius, shoulderCapMat],
    [p.elbowL, rig.forearmRadius, rig.garmentStyle === "mock_neck_track" ? topOutfit : skin],
    [p.elbowR, rig.forearmRadius, rig.garmentStyle === "mock_neck_track" ? topOutfit : skin],
    [p.kneeL, rig.calfRadius * 0.96, kneeCapMat],
    [p.kneeR, rig.calfRadius * 0.96, kneeCapMat],
    [p.handL, 5.4, skin],
    [p.handR, 5.4, skin]
  ]) {
    primitives.push({
      depth: pt.z + 0.015,
      draw: (c) => drawJointSphere(c, pt, rad, pal)
    });
  }

  // Stylized Directional White Sneakers
  for (const [footKey] of [["footL"], ["footR"]]) {
    const fp = p[footKey];
    const toeWorld = [
      pose[footKey][0] + 0.01,
      pose[footKey][1] - 0.02,
      pose[footKey][2] + 0.12
    ];
    const tp = proj(toeWorld);
    const footDx = tp.sx - fp.sx;
    const footDy = tp.sy - fp.sy;
    const footAngle = Math.atan2(footDy, footDx);

    primitives.push({
      depth: fp.z + 0.03,
      draw: (c) => {
        const s = fp.s;
        c.save();
        c.translate(fp.sx, fp.sy);
        c.rotate(footAngle);
        c.fillStyle = "#f5f5f0";
        c.beginPath();
        c.ellipse(5 * s, 0, 14 * s, 6.8 * s, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = rig.trimColor;
        c.lineWidth = 2.0 * s;
        c.beginPath();
        c.ellipse(5 * s, 1.5 * s, 13.5 * s, 5.5 * s, 0, 0.15, Math.PI - 0.15);
        c.stroke();
        c.restore();
      }
    });
  }

  // Directional 3D Head + Gaze Orientation + Distinct Hair / Sculpted Profile per Character
  const headCenter = p.head;
  const headForward = proj([
    pose.head[0],
    pose.head[1] - 0.01,
    pose.head[2] + 0.12
  ]);
  const lookDx = clamp((headForward.sx - headCenter.sx) * 0.45, -8, 8);
  const lookDy = clamp((headForward.sy - headCenter.sy) * 0.45, -6, 6);

  // Female 3D articulated ponytail rendered in true depth order behind head
  if (rig.hairStyle === "athletic_ponytail") {
    const ponyTie3D = [pose.head[0], pose.head[1] + 0.055, pose.head[2] - 0.115];
    const ponyMid3D = [pose.head[0], pose.head[1] - 0.03, pose.head[2] - 0.21];
    const ponyTip3D = [pose.head[0], pose.head[1] - 0.14, pose.head[2] - 0.245];
    const ptTie = proj(ponyTie3D);
    const ptMid = proj(ponyMid3D);
    const ptTip = proj(ponyTip3D);
    const hairPal = { highlight: "#4a382e", mid: rig.hairColor, shadow: "#16100d" };
    primitives.push({
      depth: (ptTie.z + ptMid.z + ptTip.z) / 3 + 0.045,
      draw: (c) => {
        drawJointSphere(c, ptTie, 5.2, { highlight: rig.trimColor, mid: "#8fbe2c", shadow: "#445c14" });
        drawShadedLimb(c, ptTie, ptMid, 7.2, 6.2, hairPal);
        drawShadedLimb(c, ptMid, ptTip, 6.0, 2.8, hairPal);
      }
    });
  }

  primitives.push({
    depth: headCenter.z + 0.06,
    draw: (c) => {
      const hr = 18.2 * rig.headRadiusScale * headCenter.s;
      c.save();
      const hg = c.createRadialGradient(
        headCenter.sx - hr * 0.28,
        headCenter.sy - hr * 0.28,
        hr * 0.12,
        headCenter.sx,
        headCenter.sy,
        hr * 1.1
      );
      hg.addColorStop(0, skin.highlight);
      hg.addColorStop(0.55, skin.mid);
      hg.addColorStop(1, skin.shadow);
      c.fillStyle = hg;
      c.beginPath();
      c.arc(headCenter.sx, headCenter.sy, hr, 0, Math.PI * 2);
      c.fill();

      // Subtle brow/eye dots when facing toward camera
      if (headForward.z >= headCenter.z - 0.04) {
        c.fillStyle = "#2b211c";
        c.beginPath();
        c.arc(headCenter.sx + lookDx - hr * 0.22, headCenter.sy + lookDy - hr * 0.06, hr * 0.088, 0, Math.PI * 2);
        c.arc(headCenter.sx + lookDx + hr * 0.22, headCenter.sy + lookDy - hr * 0.06, hr * 0.088, 0, Math.PI * 2);
        c.fill();
      }

      // Character-distinct crown hair architecture
      c.fillStyle = rig.hairColor;
      if (rig.hairStyle === "short_crop") {
        // Crisp short athletic fade crop for Male 3D model
        c.beginPath();
        c.arc(headCenter.sx - lookDx * 0.15, headCenter.sy - hr * 0.24, hr * 0.94, Math.PI * 1.06, Math.PI * 1.94);
        c.lineTo(headCenter.sx + hr * 0.85, headCenter.sy - hr * 0.15);
        c.quadraticCurveTo(headCenter.sx, headCenter.sy - hr * 0.62, headCenter.sx - hr * 0.85, headCenter.sy - hr * 0.15);
        c.closePath();
        c.fill();
      } else if (rig.hairStyle === "athletic_ponytail") {
        // Sleek contoured crown hair wrap leading back to ponytail tie
        c.beginPath();
        c.arc(headCenter.sx - lookDx * 0.2, headCenter.sy - hr * 0.1, hr * 1.03, Math.PI * 0.95, Math.PI * 2.05);
        c.quadraticCurveTo(headCenter.sx, headCenter.sy - hr * 0.52, headCenter.sx - hr * 1.0, headCenter.sy - hr * 0.1);
        c.closePath();
        c.fill();
        // Athletic lime headband strip
        c.strokeStyle = rig.trimColor;
        c.lineWidth = Math.max(1.5, 2.1 * headCenter.s);
        c.beginPath();
        c.arc(headCenter.sx - lookDx * 0.12, headCenter.sy - hr * 0.12, hr * 0.99, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else {
        // Neutral clean studio matte cap silhouette
        c.beginPath();
        c.arc(headCenter.sx - lookDx * 0.12, headCenter.sy - hr * 0.18, hr * 0.98, Math.PI * 1.02, Math.PI * 1.98);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
  });

  // Sort back-to-front by Z depth so behind-body limbs, ponytail and furniture occlude truthfully
  primitives.sort((a, b) => a.depth - b.depth);
  for (const item of primitives) {
    item.draw(ctx);
  }

  // Neon-Lime directional movement guide indicator (full view only)
  if (!compact) {
    const arrowCx = w - 38;
    const arrowCy = 38;
    const pulse = Math.sin(animPhase * Math.PI * 2) * 5;
    ctx.save();
    ctx.strokeStyle = "#b7f23b";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (spec.arrowType === "horizontal") {
      ctx.moveTo(arrowCx - 15, arrowCy);
      ctx.lineTo(arrowCx + 15, arrowCy);
      ctx.moveTo(arrowCx + 9, arrowCy - 6);
      ctx.lineTo(arrowCx + 15, arrowCy);
      ctx.lineTo(arrowCx + 9, arrowCy + 6);
    } else if (spec.arrowType === "hold") {
      ctx.arc(arrowCx, arrowCy, 11, 0, Math.PI * 2);
    } else {
      ctx.moveTo(arrowCx, arrowCy - 12 + pulse * 0.35);
      ctx.lineTo(arrowCx, arrowCy + 12 + pulse * 0.35);
      ctx.moveTo(arrowCx - 6, arrowCy + 6 + pulse * 0.35);
      ctx.lineTo(arrowCx, arrowCy + 12 + pulse * 0.35);
      ctx.lineTo(arrowCx + 6, arrowCy + 6 + pulse * 0.35);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Redraw an existing thumbnail canvas safely using active or provided character rig.
 */
export function drawHumanoid3DThumbnailOnCanvas(canvas, spec, { width = 320, height = 200, character = null } = {}) {
  if (!canvas) return;
  const resolvedChar = normalizeCharacterId(character || spec?.character || getActiveCharacterId());
  const ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
  canvas.setAttribute("data-character", resolvedChar);
  canvas.setAttribute(
    "aria-label",
    `${spec.exerciseName} ${spec.characterLabel || "3D Humanoid"} model${spec.supportLabel && spec.supportLabel !== "Floor Space Only" ? ` with ${spec.supportLabel}` : ""}`
  );
  if (ctx) {
    const profileArchetypes = new Set([
      "pushup",
      "knee_pushup",
      "incline_pushup",
      "wall_pushup",
      "bench_dip",
      "plank",
      "bridge",
      "dead_bug",
      "supine_press",
      "cat_cow",
      "bird_dog",
      "childs_pose",
      "hamstring_stretch",
      "calf_stretch",
      "quad_stretch"
    ]);
    const yaw =
      spec.defaultAngle === "front"
        ? 0.22
        : spec.defaultAngle === "side" || profileArchetypes.has(spec.archetype)
          ? -1.24
          : -0.78;
    const poseFrame = spec.frames?.[2] || spec.frames?.[1] || spec.frames?.[0];
    if (poseFrame?.pose) {
      drawHumanoid3DScene(ctx, width, height, poseFrame.pose, {
        yaw,
        pitch: -0.18,
        spec,
        animPhase: 0.5,
        compact: true,
        character: resolvedChar
      });
    }
  }
}

/**
 * Render a compact crisp 3D humanoid preview canvas for Flip Card front faces
 * showing peak or mid-movement posture together with required support equipment.
 */
export function renderHumanoid3DThumbnailCanvas(spec, { width = 320, height = 200, character = null } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "ex-3d-thumb-canvas";
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("role", "img");
  drawHumanoid3DThumbnailOnCanvas(canvas, spec, { width, height, character });
  return canvas;
}
