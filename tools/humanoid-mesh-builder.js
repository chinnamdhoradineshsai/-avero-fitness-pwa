/**
 * AVERO — Parametric Vertex-Skinned 3D Humanoid Mesh & Skeleton Builder
 * Built by RaynTech using MIT Three.js (no external non-commercial meshes).
 *
 * Outputs a Mixamo-compatible 22-bone hierarchical Skeleton in clean
 * orthographic T-pose (+Z facing, +Y up, soles flat on y = 0.000m) with
 * smoothly weighted multi-zone BufferGeometry (skin, sportswear, shoes, hair, eyes).
 */

import * as THREE from "../js/vendor/three/three.module.min.js";

export const BONE_DEFS = Object.freeze([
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

const BONE_INDEX = Object.fromEntries(BONE_DEFS.map((b, idx) => [b.name, idx]));

export const CHARACTER_STYLES = Object.freeze({
  male: {
    id: "male",
    name: "AVERO_Male_Athlete",
    skinBase: "#d2a284",
    skinShadow: "#b58264",
    topColor: "#39404b",
    topAccent: "#252b34",
    bottomColor: "#1f252e",
    bottomStripe: "#333d4b",
    shoeUpper: "#2b4f94",
    shoeSole: "#f3f5f8",
    hairColor: "#2d2219",
    eyeColor: "#2b3944",
    lipColor: "#bd8372",
    shouldersRx: 0.210,
    chestRx: 0.172,
    chestRz: 0.120,
    waistRx: 0.140,
    waistRz: 0.102,
    hipRx: 0.149,
    hipRz: 0.109,
    armScale: 1.08,
    legScale: 1.03,
    pectoralPush: 0.020,
    bustPush: 0.0,
    topMinY: 0.985,
    topMaxY: 1.472,
    sleeveMaxX: 0.305,
    bottomMinY: 0.625,
    bottomMaxY: 0.99,
    hasSideStripe: false,
    hairStyle: "shortCrop",
    jawWidth: 1.03
  },
  female: {
    id: "female",
    name: "AVERO_Female_Athlete",
    skinBase: "#dba98d",
    skinShadow: "#bf8c71",
    topColor: "#252b35",
    topAccent: "#e6edf3",
    bottomColor: "#212731",
    bottomStripe: "#f2f5f8",
    shoeUpper: "#f2f5f8",
    shoeSole: "#e2e7ee",
    hairColor: "#36251a",
    eyeColor: "#2d3b46",
    lipColor: "#bf7a6f",
    shouldersRx: 0.184,
    chestRx: 0.148,
    chestRz: 0.105,
    waistRx: 0.118,
    waistRz: 0.088,
    hipRx: 0.154,
    hipRz: 0.112,
    armScale: 0.89,
    legScale: 0.96,
    pectoralPush: 0.008,
    bustPush: 0.030,
    topMinY: 1.195,
    topMaxY: 1.425,
    sleeveMaxX: 0.135,
    bottomMinY: 0.115,
    bottomMaxY: 1.07,
    hasSideStripe: true,
    hairStyle: "ponytail",
    jawWidth: 0.90
  },
  neutral: {
    id: "neutral",
    name: "AVERO_Neutral_Athlete",
    skinBase: "#cca083",
    skinShadow: "#ad7d60",
    topColor: "#1f414d",
    topAccent: "#45c4b0",
    bottomColor: "#222933",
    bottomStripe: "#45c4b0",
    shoeUpper: "#2e3846",
    shoeSole: "#f1f4f7",
    hairColor: "#232226",
    eyeColor: "#2b3944",
    lipColor: "#b57a6a",
    shouldersRx: 0.196,
    chestRx: 0.158,
    chestRz: 0.113,
    waistRx: 0.130,
    waistRz: 0.095,
    hipRx: 0.162,
    hipRz: 0.113,
    armScale: 0.97,
    legScale: 0.99,
    pectoralPush: 0.014,
    bustPush: 0.0,
    topMinY: 0.985,
    topMaxY: 1.472,
    sleeveMaxX: 0.295,
    bottomMinY: 0.155,
    bottomMaxY: 0.99,
    hasSideStripe: true,
    hairStyle: "neutralCrop",
    jawWidth: 0.96
  }
});

function createWovenTexture(baseHex, accentHex, mode = "fabric") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (mode === "skin") {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 130);
    grad.addColorStop(0, "rgba(255,255,255,0.05)");
    grad.addColorStop(1, "rgba(0,0,0,0.05)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 650; i += 1) {
      const x = (i * 97) % 256;
      const y = (i * 53) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,240,230,0.02)" : "rgba(110,60,40,0.02)";
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (mode === "fabric") {
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)";
      ctx.fillRect(x, 0, 3, 256);
    }
  } else if (mode === "hair") {
    for (let x = 0; x < 256; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.065)";
      ctx.fillRect(x, 0, 1, 256);
    }
  } else if (mode === "shoe") {
    for (let y = 0; y < 256; y += 8) {
      for (let x = 0; x < 256; x += 8) {
        ctx.fillStyle = (x + y) % 16 === 0 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.045)";
        ctx.fillRect(x, y, 4, 4);
      }
    }
    ctx.strokeStyle = accentHex || "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(mode === "fabric" ? 3 : 1, mode === "fabric" ? 3 : 1);
  return tex;
}

function createMaterials(style) {
  const skinTex = createWovenTexture(style.skinBase, style.skinShadow, "skin");
  const topTex = createWovenTexture(style.topColor, style.topAccent, "fabric");
  const bottomTex = createWovenTexture(style.bottomColor, style.bottomStripe, "fabric");
  const shoeTex = createWovenTexture(style.shoeUpper, style.shoeSole, "shoe");
  const hairTex = createWovenTexture(style.hairColor, "#111", "hair");

  return [
    new THREE.MeshStandardMaterial({
      name: "mat_skin",
      map: skinTex,
      color: 0xffffff,
      roughness: 0.64,
      metalness: 0.02
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_top",
      map: topTex,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.03
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_bottoms",
      map: bottomTex,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.03
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_accent",
      color: new THREE.Color(style.bottomStripe),
      roughness: 0.56,
      metalness: 0.05
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_shoe_upper",
      map: shoeTex,
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0.06
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_shoe_sole",
      color: new THREE.Color(style.shoeSole),
      roughness: 0.74,
      metalness: 0.02
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_hair",
      map: hairTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.06
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_eye_dark",
      color: new THREE.Color(style.eyeColor),
      roughness: 0.25,
      metalness: 0.08
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_eye_white",
      color: 0xf4f6f8,
      roughness: 0.30,
      metalness: 0.02
    }),
    new THREE.MeshStandardMaterial({
      name: "mat_lips",
      color: new THREE.Color(style.lipColor),
      roughness: 0.58,
      metalness: 0.02
    })
  ];
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Always requires stops sorted in ASCENDING order of stop.y!
function samplePiecewise(stops, y) {
  const ordered = stops[0].y <= stops[stops.length - 1].y ? stops : [...stops].reverse();
  if (y <= ordered[0].y) return ordered[0];
  const last = ordered[ordered.length - 1];
  if (y >= last.y) return last;
  for (let i = 0; i < ordered.length - 1; i += 1) {
    const a = ordered[i];
    const b = ordered[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = smoothstep(a.y, b.y, y);
      return {
        y,
        rx: lerp(a.rx, b.rx, t),
        rz: lerp(a.rz, b.rz, t),
        zOff: lerp(a.zOff || 0, b.zOff || 0, t),
        xOff: lerp(a.xOff || 0, b.xOff || 0, t),
        frontPush: lerp(a.frontPush || 0, b.frontPush || 0, t),
        backPush: lerp(a.backPush || 0, b.backPush || 0, t)
      };
    }
  }
  return last;
}

class MeshAccumulator {
  constructor() {
    this.positions = [];
    this.uvs = [];
    this.skinIndices = [];
    this.skinWeights = [];
    this.matBuckets = Array.from({ length: 10 }, () => []);
  }

  addVertex(x, y, z, u, v, influences) {
    const idx = this.positions.length / 3;
    this.positions.push(x, y, z);
    this.uvs.push(u, v);

    const sorted = [...influences]
      .filter((item) => item && item.w > 0)
      .sort((a, b) => b.w - a.w)
      .slice(0, 4);
    if (!sorted.length) {
      sorted.push({ bone: "Hips", w: 1 });
    }
    const sum = sorted.reduce((acc, item) => acc + item.w, 0) || 1;
    for (let i = 0; i < 4; i += 1) {
      if (i < sorted.length) {
        this.skinIndices.push(BONE_INDEX[sorted[i].bone]);
        this.skinWeights.push(sorted[i].w / sum);
      } else {
        this.skinIndices.push(0);
        this.skinWeights.push(0);
      }
    }
    return idx;
  }

  addTri(a, b, c, matIndex) {
    this.matBuckets[matIndex].push(a, b, c);
  }

  addQuad(a, b, c, d, matIndex) {
    this.matBuckets[matIndex].push(a, b, c, a, c, d);
  }

  toBufferGeometry() {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geom.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(this.skinIndices, 4));
    geom.setAttribute("skinWeight", new THREE.Float32BufferAttribute(this.skinWeights, 4));

    const combinedIndices = [];
    let offset = 0;
    for (let matIdx = 0; matIdx < this.matBuckets.length; matIdx += 1) {
      const bucket = this.matBuckets[matIdx];
      if (!bucket.length) continue;
      geom.addGroup(offset, bucket.length, matIdx);
      for (let i = 0; i < bucket.length; i += 1) {
        combinedIndices.push(bucket[i]);
      }
      offset += bucket.length;
    }

    geom.setIndex(combinedIndices);
    geom.computeVertexNormals();
    return geom;
  }
}

function spineWeightsAtY(y) {
  const nodes = [
    { bone: "Hips", y: 0.96 },
    { bone: "Spine", y: 1.07 },
    { bone: "Spine1", y: 1.20 },
    { bone: "Chest", y: 1.34 },
    { bone: "Neck", y: 1.49 },
    { bone: "Head", y: 1.59 }
  ];
  if (y <= nodes[0].y) return [{ bone: "Hips", w: 1 }];
  if (y >= nodes[nodes.length - 1].y) return [{ bone: "Head", w: 1 }];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const a = nodes[i];
    const b = nodes[i + 1];
    if (y >= a.y && y <= b.y) {
      const t = smoothstep(a.y, b.y, y);
      return [
        { bone: a.bone, w: 1 - t },
        { bone: b.bone, w: t }
      ];
    }
  }
  return [{ bone: "Hips", w: 1 }];
}

function buildTorso(acc, style) {
  // Smooth organic transition: rounded pelvis -> natural hip curve -> waist -> ribs -> pectorals -> sloped trapezius -> neck
  const stops = [
    { y: 0.84, rx: style.hipRx * 0.42, rz: style.hipRz * 0.56, zOff: -0.004 },
    { y: 0.89, rx: style.hipRx * 0.86, rz: style.hipRz * 0.90, zOff: -0.003, backPush: 0.022 },
    { y: 0.96, rx: style.hipRx * 0.98, rz: style.hipRz * 0.98, zOff: 0.0, backPush: 0.024 },
    { y: 1.02, rx: lerp(style.hipRx, style.waistRx, 0.48), rz: lerp(style.hipRz, style.waistRz, 0.48), zOff: 0.008 },
    { y: 1.08, rx: style.waistRx, rz: style.waistRz, zOff: 0.012 },
    { y: 1.18, rx: lerp(style.waistRx, style.chestRx, 0.55), rz: lerp(style.waistRz, style.chestRz, 0.55), zOff: 0.010, frontPush: style.bustPush * 0.35 },
    { y: 1.28, rx: style.chestRx * 0.98, rz: style.chestRz * 0.98, zOff: 0.004, frontPush: style.pectoralPush + style.bustPush },
    { y: 1.38, rx: style.chestRx * 0.95, rz: style.chestRz * 0.90, zOff: -0.003, frontPush: style.pectoralPush * 0.8 + style.bustPush * 0.45 },
    { y: 1.445, rx: style.shouldersRx * 0.60, rz: style.chestRz * 0.68, zOff: -0.005 },
    { y: 1.478, rx: 0.072, rz: 0.062, zOff: 0.002 },
    { y: 1.505, rx: 0.053, rz: 0.052, zOff: 0.007 },
    { y: 1.575, rx: 0.049, rz: 0.049, zOff: 0.012 }
  ];

  const rings = 48;
  const segs = 28;
  const ringGrid = [];
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const y = lerp(0.84, 1.575, v);
    const prof = samplePiecewise(stops, y);
    const weights = spineWeightsAtY(y);
    const row = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      let rx = prof.rx;
      let rz = prof.rz;
      if (y > 1.22 && y < 1.40 && cosT > 0) {
        const chestArch = Math.pow(cosT, 1.4) * (1 - Math.abs(sinT) * 0.32);
        rz += (prof.frontPush || 0) * chestArch;
      }
      if (y > 0.86 && y < 1.01 && cosT < 0) {
        const gluteArch = Math.pow(-cosT, 1.45) * (0.42 + 0.58 * Math.abs(sinT));
        rz += (prof.backPush || 0) * gluteArch;
      }
      const x = sinT * rx;
      const z = cosT * rz + (prof.zOff || 0);
      row.push(acc.addVertex(x, y, z, s / segs, v * 2.0, weights));
    }
    ringGrid.push({ y, row });
  }

  for (let r = 0; r < rings; r += 1) {
    const yMid = (ringGrid[r].y + ringGrid[r + 1].y) * 0.5;
    for (let s = 0; s < segs; s += 1) {
      const next = (s + 1) % segs;
      const thetaMid = ((s + 0.5) / segs) * Math.PI * 2;
      const cosMid = Math.cos(thetaMid);
      const absSinMid = Math.abs(Math.sin(thetaMid));

      let matIdx = 0; // skin
      if (yMid >= style.bottomMinY && yMid <= style.bottomMaxY) {
        matIdx = 2;
        if (style.hasSideStripe && absSinMid > 0.90 && cosMid > -0.25 && cosMid < 0.25) {
          matIdx = 3;
        }
      } else if (yMid >= style.topMinY && yMid <= style.topMaxY) {
        // Rounded athletic crew-neck (male/neutral) vs smooth sports-bra strap silhouette (female)
        if (style.id === "female") {
          const strapOuter = absSinMid > 0.36 && absSinMid < 0.66;
          if (yMid > 1.335 && !strapOuter) {
            matIdx = 0; // graceful scoop neckline & open upper back around twin shoulder straps
          } else {
            matIdx = 1;
          }
        } else {
          // Smooth curved crewneck cutout following clavicle arc
          const neckCurveY = 1.405 + Math.pow(absSinMid, 1.8) * 0.065;
          matIdx = (yMid > neckCurveY && cosMid > 0.15) || (yMid > 1.448 && absSinMid < 0.48) ? 0 : 1;
        }
      }
      const a = ringGrid[r].row[s];
      const b = ringGrid[r].row[next];
      const c = ringGrid[r + 1].row[next];
      const d = ringGrid[r + 1].row[s];
      acc.addQuad(a, b, c, d, matIdx);
    }
  }

  const pelvisCenter = acc.addVertex(0, 0.835, -0.004, 0.5, 0, [{ bone: "Hips", w: 1 }]);
  for (let s = 0; s < segs; s += 1) {
    const next = (s + 1) % segs;
    acc.addTri(pelvisCenter, ringGrid[0].row[next], ringGrid[0].row[s], 2);
  }
}

function armWeightsAtAbsX(absX, side) {
  const prefix = side > 0 ? "Left" : "Right";
  if (absX <= 0.16) {
    const t = smoothstep(0.095, 0.16, absX);
    return [
      { bone: "Chest", w: 1 - t },
      { bone: `${prefix}Shoulder`, w: t }
    ];
  }
  if (absX <= 0.235) {
    const t = smoothstep(0.16, 0.235, absX);
    return [
      { bone: `${prefix}Shoulder`, w: 1 - t },
      { bone: `${prefix}Arm`, w: t }
    ];
  }
  if (absX <= 0.43) {
    return [{ bone: `${prefix}Arm`, w: 1 }];
  }
  if (absX <= 0.50) {
    const t = smoothstep(0.43, 0.50, absX);
    return [
      { bone: `${prefix}Arm`, w: 1 - t },
      { bone: `${prefix}ForeArm`, w: t }
    ];
  }
  if (absX <= 0.675) {
    return [{ bone: `${prefix}ForeArm`, w: 1 }];
  }
  if (absX <= 0.725) {
    const t = smoothstep(0.675, 0.725, absX);
    return [
      { bone: `${prefix}ForeArm`, w: 1 - t },
      { bone: `${prefix}Hand`, w: t }
    ];
  }
  return [{ bone: `${prefix}Hand`, w: 1 }];
}

function buildArm(acc, style, side) {
  const sScale = style.armScale;
  const armStops = [
    { x: 0.105, ry: 0.056 * sScale, rz: 0.056 * sScale, yOff: 1.356 }, // tucked deeply inside upper chest!
    { x: 0.155, ry: 0.055 * sScale, rz: 0.054 * sScale, yOff: 1.392 }, // medial deltoid blend
    { x: 0.198, ry: 0.053 * sScale, rz: 0.053 * sScale, yOff: 1.404 }, // rounded deltoid cap
    { x: 0.315, ry: 0.045 * sScale, rz: 0.045 * sScale, yOff: 1.415 }, // bicep peak
    { x: 0.465, ry: 0.037 * sScale, rz: 0.037 * sScale, yOff: 1.418 }, // elbow
    { x: 0.555, ry: 0.040 * sScale, rz: 0.038 * sScale, yOff: 1.418 }, // forearm belly
    { x: 0.695, ry: 0.027 * sScale, rz: 0.029 * sScale, yOff: 1.418 }, // wrist
    { x: 0.765, ry: 0.021, rz: 0.043, yOff: 1.418 }, // palm middle
    { x: 0.840, ry: 0.016, rz: 0.038, yOff: 1.416 }, // knuckles
    { x: 0.875, ry: 0.008, rz: 0.024, yOff: 1.415 }  // fingertips
  ];

  const rings = 32;
  const segs = 18;
  const ringGrid = [];
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const absX = lerp(0.105, 0.875, v);
    const mapped = samplePiecewise(armStops.map((st) => ({ y: st.x, rx: st.ry, rz: st.rz, zOff: st.yOff })), absX);
    const ry = mapped.rx;
    const rz = mapped.rz;
    const yCenter = mapped.zOff;
    const weights = armWeightsAtAbsX(absX, side);

    const row = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const x = side * absX;
      const y = yCenter + Math.sin(theta) * ry;
      const z = Math.cos(theta) * rz;
      row.push(acc.addVertex(x, y, z, s / segs, v * 2.0, weights));
    }
    ringGrid.push({ absX, row });
  }

  // Cap inner shoulder mouth cleanly inside chest so arm-torso junction is manifold!
  const rootMatIdx = style.sleeveMaxX > 0.14 ? 1 : 0;
  const rootCenter = acc.addVertex(side * 0.100, 1.356, 0, 0.5, 0, [{ bone: "Chest", w: 1 }]);
  for (let s = 0; s < segs; s += 1) {
    const next = (s + 1) % segs;
    if (side > 0) acc.addTri(rootCenter, ringGrid[0].row[s], ringGrid[0].row[next], rootMatIdx);
    else acc.addTri(rootCenter, ringGrid[0].row[next], ringGrid[0].row[s], rootMatIdx);
  }

  for (let r = 0; r < rings; r += 1) {
    const absXMid = (ringGrid[r].absX + ringGrid[r + 1].absX) * 0.5;
    const matIdx = absXMid <= style.sleeveMaxX ? 1 : 0;
    for (let s = 0; s < segs; s += 1) {
      const next = (s + 1) % segs;
      const a = ringGrid[r].row[s];
      const b = ringGrid[r].row[next];
      const c = ringGrid[r + 1].row[next];
      const d = ringGrid[r + 1].row[s];
      if (side > 0) acc.addQuad(a, d, c, b, matIdx);
      else acc.addQuad(a, b, c, d, matIdx);
    }
  }

  const tipIdx = acc.addVertex(side * 0.883, 1.416, 0, 0.5, 1, [{ bone: `${side > 0 ? "Left" : "Right"}Hand`, w: 1 }]);
  for (let s = 0; s < segs; s += 1) {
    const next = (s + 1) % segs;
    if (side > 0) acc.addTri(ringGrid[rings].row[next], ringGrid[rings].row[s], tipIdx, 0);
    else acc.addTri(ringGrid[rings].row[s], ringGrid[rings].row[next], tipIdx, 0);
  }

  // Sculpted Thumb pointing slightly forward (+Z)
  const prefix = side > 0 ? "Left" : "Right";
  const thumbBase = [side * 0.745, 1.406, 0.040];
  const thumbTip = [side * 0.785, 1.390, 0.092];
  const thumbSegs = 10;
  const thumbRings = 4;
  const tGrid = [];
  for (let r = 0; r <= thumbRings; r += 1) {
    const t = r / thumbRings;
    const rad = lerp(0.014, 0.007, t * t);
    const cx = lerp(thumbBase[0], thumbTip[0], t);
    const cy = lerp(thumbBase[1], thumbTip[1], t);
    const cz = lerp(thumbBase[2], thumbTip[2], t);
    const row = [];
    for (let s = 0; s < thumbSegs; s += 1) {
      const th = (s / thumbSegs) * Math.PI * 2;
      row.push(acc.addVertex(
        cx + Math.cos(th) * rad * side,
        cy + Math.sin(th) * rad,
        cz,
        s / thumbSegs,
        t,
        [{ bone: `${prefix}Hand`, w: 1 }]
      ));
    }
    tGrid.push(row);
  }
  for (let r = 0; r < thumbRings; r += 1) {
    for (let s = 0; s < thumbSegs; s += 1) {
      const next = (s + 1) % thumbSegs;
      if (side > 0) acc.addQuad(tGrid[r][s], tGrid[r + 1][s], tGrid[r + 1][next], tGrid[r][next], 0);
      else acc.addQuad(tGrid[r][s], tGrid[r][next], tGrid[r + 1][next], tGrid[r + 1][s], 0);
    }
  }
}

function legWeightsAtY(y, side) {
  const prefix = side > 0 ? "Left" : "Right";
  if (y >= 0.90) {
    const t = smoothstep(0.90, 0.97, y);
    return [
      { bone: `${prefix}UpLeg`, w: 1 - t },
      { bone: "Hips", w: t }
    ];
  }
  if (y >= 0.53) {
    return [{ bone: `${prefix}UpLeg`, w: 1 }];
  }
  if (y >= 0.45) {
    const t = smoothstep(0.45, 0.53, y);
    return [
      { bone: `${prefix}Leg`, w: 1 - t },
      { bone: `${prefix}UpLeg`, w: t }
    ];
  }
  if (y >= 0.105) {
    return [{ bone: `${prefix}Leg`, w: 1 }];
  }
  if (y >= 0.065) {
    const t = smoothstep(0.065, 0.105, y);
    return [
      { bone: `${prefix}Foot`, w: 1 - t },
      { bone: `${prefix}Leg`, w: t }
    ];
  }
  return [{ bone: `${prefix}Foot`, w: 1 }];
}

function buildLegAndShoe(acc, style, side) {
  const lScale = style.legScale;
  const cxBase = side * 0.095;

  // Sorted ASCENDING y (0.085 -> 0.97) with realistic quadriceps, knee, gastrocnemius calf & ankle taper!
  const legStops = [
    { y: 0.085, rx: 0.036,          rz: 0.040,          zOff: 0.002, xOff: 0.000 }, // slender ankle
    { y: 0.21,  rx: 0.041 * lScale, rz: 0.045 * lScale, zOff: -0.004, xOff: 0.000 }, // lower shin / achilles
    { y: 0.36,  rx: 0.056 * lScale, rz: 0.061 * lScale, zOff: -0.011, xOff: side * 0.003 }, // defined calf muscle
    { y: 0.49,  rx: 0.051 * lScale, rz: 0.054 * lScale, zOff: 0.005, xOff: 0.000 }, // sleek knee joint
    { y: 0.62,  rx: 0.064 * lScale, rz: 0.067 * lScale, zOff: 0.004, xOff: 0.000 }, // lower thigh / shorts hem
    { y: 0.78,  rx: 0.078 * lScale, rz: 0.082 * lScale, zOff: 0.003, xOff: side * 0.004 }, // athletic mid thigh
    { y: 0.90,  rx: 0.072 * lScale, rz: 0.076 * lScale, zOff: 0.000, xOff: -side * 0.006 }, // hip socket blend
    { y: 0.97,  rx: 0.054 * lScale, rz: 0.058 * lScale, zOff: -0.002, xOff: -side * 0.014 } // tucked inside pelvis!
  ];

  const rings = 34;
  const segs = 20;
  const ringGrid = [];
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const y = lerp(0.97, 0.085, v);
    const prof = samplePiecewise(legStops, y);
    const weights = legWeightsAtY(y, side);
    const row = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const x = cxBase + (prof.xOff || 0) + Math.sin(theta) * prof.rx;
      const z = Math.cos(theta) * prof.rz + (prof.zOff || 0);
      row.push(acc.addVertex(x, y, z, s / segs, v * 2.0, weights));
    }
    ringGrid.push({ y, row });
  }

  for (let r = 0; r < rings; r += 1) {
    const yMid = (ringGrid[r].y + ringGrid[r + 1].y) * 0.5;
    for (let s = 0; s < segs; s += 1) {
      const next = (s + 1) % segs;
      const thetaMid = ((s + 0.5) / segs) * Math.PI * 2;
      const isOuter = Math.sin(thetaMid) * side > 0.88 && Math.abs(Math.cos(thetaMid)) < 0.35;

      let matIdx = 0;
      if (yMid >= style.bottomMinY && yMid <= style.bottomMaxY) {
        matIdx = style.hasSideStripe && isOuter ? 3 : 2;
      } else if (yMid < 0.125) {
        matIdx = 5;
      }
      const a = ringGrid[r].row[s];
      const b = ringGrid[r].row[next];
      const c = ringGrid[r + 1].row[next];
      const d = ringGrid[r + 1].row[s];
      acc.addQuad(a, d, c, b, matIdx);
    }
  }

  // Sculpted 3D Athletic Sneaker Loft (heel z=-0.055 -> toe z=+0.212, flat outsole y=0.000)
  const prefix = side > 0 ? "Left" : "Right";
  const shoeZStops = [
    { z: -0.055, yBot: 0.003, yTop: 0.080, halfW: 0.034 },
    { z: -0.015, yBot: 0.000, yTop: 0.090, halfW: 0.041 },
    { z: 0.045,  yBot: 0.000, yTop: 0.085, halfW: 0.039 },
    { z: 0.110,  yBot: 0.000, yTop: 0.068, halfW: 0.046 },
    { z: 0.170,  yBot: 0.000, yTop: 0.050, halfW: 0.042 },
    { z: 0.212,  yBot: 0.004, yTop: 0.032, halfW: 0.025 }
  ];

  const zSteps = 14;
  const sSegs = 16;
  const shoeGrid = [];
  for (let zi = 0; zi <= zSteps; zi += 1) {
    const t = zi / zSteps;
    const z = lerp(-0.055, 0.212, t);
    const prof = samplePiecewise(shoeZStops.map((s) => ({ y: s.z, rx: s.halfW, rz: s.yTop, zOff: s.yBot })), z);
    const halfW = prof.rx;
    const yTop = prof.rz;
    const yBot = prof.zOff;
    const toeW = smoothstep(0.075, 0.145, z);
    const weights = [
      { bone: `${prefix}Foot`, w: 1 - toeW },
      { bone: `${prefix}ToeBase`, w: toeW }
    ];
    const row = [];
    for (let s = 0; s < sSegs; s += 1) {
      const th = (s / sSegs) * Math.PI * 2;
      const nx = Math.sin(th);
      const ny = Math.cos(th);
      const x = cxBase + nx * halfW;
      const y = ny >= 0
        ? lerp((yBot + yTop) * 0.45, yTop, ny)
        : lerp((yBot + yTop) * 0.45, yBot, -ny);
      row.push({ vIdx: acc.addVertex(x, y, z, t, s / sSegs, weights), yVal: y });
    }
    shoeGrid.push(row);
  }

  for (let zi = 0; zi < zSteps; zi += 1) {
    for (let s = 0; s < sSegs; s += 1) {
      const next = (s + 1) % sSegs;
      const yAvg = (shoeGrid[zi][s].yVal + shoeGrid[zi + 1][s].yVal) * 0.5;
      const matIdx = yAvg < 0.022 ? 5 : 4;
      acc.addQuad(
        shoeGrid[zi][s].vIdx,
        shoeGrid[zi + 1][s].vIdx,
        shoeGrid[zi + 1][next].vIdx,
        shoeGrid[zi][next].vIdx,
        matIdx
      );
    }
  }
  const heelCenter = acc.addVertex(cxBase, 0.042, -0.056, 0, 0.5, [{ bone: `${prefix}Foot`, w: 1 }]);
  const toeCenter = acc.addVertex(cxBase, 0.018, 0.217, 1, 0.5, [{ bone: `${prefix}ToeBase`, w: 1 }]);
  for (let s = 0; s < sSegs; s += 1) {
    const next = (s + 1) % sSegs;
    acc.addTri(heelCenter, shoeGrid[0][s].vIdx, shoeGrid[0][next].vIdx, 4);
    acc.addTri(shoeGrid[zSteps][next].vIdx, shoeGrid[zSteps][s].vIdx, toeCenter, 4);
  }
}

function buildHeadAndHair(acc, style) {
  const headStops = [
    { y: 1.525, rx: 0.042 * style.jawWidth, rz: 0.048, zOff: 0.015 }, // chin bottom
    { y: 1.565, rx: 0.062 * style.jawWidth, rz: 0.074, zOff: 0.022 }, // tapered jaw
    { y: 1.612, rx: 0.072, rz: 0.086, zOff: 0.017 }, // cheekbones
    { y: 1.662, rx: 0.077, rz: 0.092, zOff: 0.010 }, // brow / temples
    { y: 1.712, rx: 0.073, rz: 0.090, zOff: 0.004 }, // forehead
    { y: 1.755, rx: 0.050, rz: 0.062, zOff: -0.002 }, // upper crown
    { y: 1.778, rx: 0.014, rz: 0.018, zOff: -0.004 }
  ];

  const rings = 20;
  const segs = 26;
  const headGrid = [];
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const y = lerp(1.525, 1.778, v);
    const prof = samplePiecewise(headStops, y);
    const neckBlend = smoothstep(1.525, 1.57, y);
    const weights = [
      { bone: "Neck", w: 1 - neckBlend },
      { bone: "Head", w: neckBlend }
    ];
    const row = [];
    for (let s = 0; s < segs; s += 1) {
      const th = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      let x = sinT * prof.rx;
      let z = cosT * prof.rz + (prof.zOff || 0);
      // Refined nose bridge
      if (cosT > 0.88 && y > 1.595 && y < 1.650) {
        const noseH = Math.sin(((y - 1.595) / 0.055) * Math.PI);
        z += 0.015 * noseH * smoothstep(0.88, 0.99, cosT);
      }
      // Natural shallow orbital eye recesses
      if (cosT > 0.78 && Math.abs(Math.abs(x) - 0.028) < 0.016 && Math.abs(y - 1.646) < 0.014) {
        z -= 0.008;
      }
      row.push({ vIdx: acc.addVertex(x, y, z, s / segs, v, weights), y, th, cosT, sinT });
    }
    headGrid.push(row);
  }

  for (let r = 0; r < rings; r += 1) {
    const yMid = (headGrid[r][0].y + headGrid[r + 1][0].y) * 0.5;
    for (let s = 0; s < segs; s += 1) {
      const next = (s + 1) % segs;
      const cosMid = (headGrid[r][s].cosT + headGrid[r][next].cosT) * 0.5;
      const absSinMid = Math.abs((headGrid[r][s].sinT + headGrid[r][next].sinT) * 0.5);
      let matIdx = 0;
      if (yMid > 1.702 || (yMid > 1.656 && cosMid < 0.18) || (yMid > 1.595 && cosMid < -0.40)) {
        matIdx = 6; // cranial hairline
      } else if (yMid > 1.662 && yMid < 1.669 && cosMid > 0.90 && absSinMid > 0.19 && absSinMid < 0.40) {
        matIdx = 6; // slim natural eyebrows
      } else if (yMid > 1.568 && yMid < 1.577 && cosMid > 0.95 && absSinMid < 0.22) {
        matIdx = 9; // compact natural lips
      }
      acc.addQuad(
        headGrid[r][s].vIdx,
        headGrid[r][next].vIdx,
        headGrid[r + 1][next].vIdx,
        headGrid[r + 1][s].vIdx,
        matIdx
      );
    }
  }
  const crownTop = acc.addVertex(0, 1.78, -0.004, 0.5, 1, [{ bone: "Head", w: 1 }]);
  const chinBot = acc.addVertex(0, 1.518, 0.016, 0.5, 0, [{ bone: "Neck", w: 0.3 }, { bone: "Head", w: 0.7 }]);
  for (let s = 0; s < segs; s += 1) {
    const next = (s + 1) % segs;
    acc.addTri(headGrid[rings][s].vIdx, headGrid[rings][next].vIdx, crownTop, 6);
    acc.addTri(chinBot, headGrid[0][next].vIdx, headGrid[0][s].vIdx, 0);
  }

  // Deep-set Realistic Subtle Eyes (recessed nicely inside orbital sockets!) & Ears
  for (const side of [-1, 1]) {
    addUVSphere(acc, side * 0.026, 1.645, 0.087, 0.0072, 10, 8, 8, [{ bone: "Head", w: 1 }], [1.15, 0.65, 0.55]); // compact almond sclera
    addUVSphere(acc, side * 0.026, 1.645, 0.090, 0.0044, 8, 6, 7, [{ bone: "Head", w: 1 }], [0.95, 0.95, 0.55]);  // dark iris
    addUVSphere(acc, side * 0.075, 1.628, 0.006, 0.013, 8, 8, 0, [{ bone: "Head", w: 1 }], [0.48, 1.12, 0.75]);   // sculpted ear
  }

  // Fitted Cranial Hair Silhouette (hugging forehead hairline smoothly instead of ballooning)
  if (style.hairStyle === "ponytail") {
    addUVSphere(acc, 0, 1.698, -0.002, 0.076, 14, 10, 6, [{ bone: "Head", w: 1 }], [0.99, 0.80, 1.12]); // fitted hair cap
    addUVSphere(acc, 0, 1.690, -0.094, 0.029, 12, 10, 6, [{ bone: "Head", w: 1 }]); // sleek hair tie bun
    const pStops = [
      { y: 1.48, rad: 0.009, z: -0.126 },
      { y: 1.56, rad: 0.023, z: -0.122 },
      { y: 1.64, rad: 0.028, z: -0.116 },
      { y: 1.695, rad: 0.022, z: -0.100 }
    ];
    addLoftedCapTube(acc, pStops, 10, 6, [{ bone: "Head", w: 1 }]);
  } else if (style.hairStyle === "shortCrop") {
    addUVSphere(acc, 0, 1.706, 0.000, 0.077, 14, 10, 6, [{ bone: "Head", w: 1 }], [1.00, 0.74, 1.10]);
  } else {
    addUVSphere(acc, 0, 1.704, -0.001, 0.077, 14, 10, 6, [{ bone: "Head", w: 1 }], [1.00, 0.76, 1.10]);
  }
}

function addUVSphere(acc, cx, cy, cz, radius, segs, rings, matIdx, influences, scale = [1, 1, 1]) {
  const grid = [];
  for (let r = 0; r <= rings; r += 1) {
    const v = r / rings;
    const phi = v * Math.PI;
    const row = [];
    for (let s = 0; s <= segs; s += 1) {
      const u = s / segs;
      const th = u * Math.PI * 2;
      const x = cx + Math.sin(phi) * Math.cos(th) * radius * scale[0];
      const y = cy + Math.cos(phi) * radius * scale[1];
      const z = cz + Math.sin(phi) * Math.sin(th) * radius * scale[2];
      row.push(acc.addVertex(x, y, z, u, v, influences));
    }
    grid.push(row);
  }
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segs; s += 1) {
      acc.addQuad(grid[r][s], grid[r][s + 1], grid[r + 1][s + 1], grid[r + 1][s], matIdx);
    }
  }
}

function addLoftedCapTube(acc, stops, segs, matIdx, influences) {
  const ordered = stops[0].y <= stops[stops.length - 1].y ? stops : [...stops].reverse();
  const grid = [];
  for (let i = 0; i < ordered.length; i += 1) {
    const st = ordered[i];
    const row = [];
    for (let s = 0; s < segs; s += 1) {
      const th = (s / segs) * Math.PI * 2;
      row.push(acc.addVertex(Math.sin(th) * st.rad, st.y, st.z + Math.cos(th) * st.rad, s / segs, i / (ordered.length - 1), influences));
    }
    grid.push(row);
  }
  for (let r = 0; r < ordered.length - 1; r += 1) {
    for (let s = 0; s < segs; s += 1) {
      const next = (s + 1) % segs;
      acc.addQuad(grid[r][s], grid[r][next], grid[r + 1][next], grid[r + 1][s], matIdx);
    }
  }
}

export function buildHumanoidCharacterScene(characterId) {
  const style = CHARACTER_STYLES[characterId] || CHARACTER_STYLES.neutral;

  const root = new THREE.Group();
  root.name = style.name;

  const bonesByName = new Map();
  const bones = [];
  for (const def of BONE_DEFS) {
    const bone = new THREE.Bone();
    bone.name = def.name;
    bone.position.set(def.pos[0], def.pos[1], def.pos[2]);
    bonesByName.set(def.name, bone);
    bones.push(bone);
    if (def.parent) {
      bonesByName.get(def.parent).add(bone);
    } else {
      root.add(bone);
    }
  }

  root.updateMatrixWorld(true);

  const acc = new MeshAccumulator();
  buildTorso(acc, style);
  buildArm(acc, style, 1);
  buildArm(acc, style, -1);
  buildLegAndShoe(acc, style, 1);
  buildLegAndShoe(acc, style, -1);
  buildHeadAndHair(acc, style);

  const geometry = acc.toBufferGeometry();
  const materials = createMaterials(style);
  const skinnedMesh = new THREE.SkinnedMesh(geometry, materials);
  skinnedMesh.name = `${style.name}_Mesh`;
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;

  const skeleton = new THREE.Skeleton(bones);
  skinnedMesh.bind(skeleton);
  root.add(skinnedMesh);
  root.updateMatrixWorld(true);

  return {
    root,
    skinnedMesh,
    skeleton,
    bones,
    style
  };
}
