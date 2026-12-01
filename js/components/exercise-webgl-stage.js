/**
 * AVERO — Real-Time Three.js WebGL Humanoid Stage
 * By RaynTech
 *
 * Lazy-loaded Three.js WebGL 3D stage using:
 *   - GLTFLoader + MeshoptDecoder + DRACOLoader (loading avero-male.glb / avero-female.glb / avero-neutral.glb)
 *   - SkeletonUtils.clone for safe multi-instance rigged SkinnedMesh cloning
 *   - AnimationMixer + AnimationAction for 5-stage scrubbing and continuous playback
 *   - OrbitControls for interactive 360-degree orbit & zoom (+ explicit zoom/preset controls)
 *   - Synchronized Three.js 3D equipment props (wall, bench, chair, step, bar, cable machine,
 *     bone-attached dumbbells, and live-stretching resistance bands)
 */

import * as THREE from "../vendor/three/three.module.min.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { GLTFLoader } from "../vendor/three/GLTFLoader.js";
import { DRACOLoader } from "../vendor/three/DRACOLoader.js";
import { MeshoptDecoder } from "../vendor/three/meshopt_decoder.module.js";
import * as SkeletonUtils from "../vendor/three/SkeletonUtils.js";
import {
  getCharacterModelAsset,
  normalizeCharacterId
} from "../services/character-selection.service.js";
import {
  buildExerciseAnimationClip,
  MOVEMENT_STAGES
} from "../services/exercise-3d-animations.service.js";

const modelTemplateCache = new Map();
let sharedLoader = null;

function getSharedGltfLoader() {
  if (!sharedLoader) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath("./js/vendor/three/draco/");
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
    sharedLoader = loader;
  }
  return sharedLoader;
}

async function loadCharacterTemplate(characterId) {
  const id = normalizeCharacterId(characterId);
  if (modelTemplateCache.has(id)) {
    return modelTemplateCache.get(id);
  }
  const asset = getCharacterModelAsset(id);
  const promise = getSharedGltfLoader()
    .loadAsync(asset.modelUrl)
    .then((gltf) => {
      gltf.scene.traverse((obj) => {
        if (obj.isSkinnedMesh || obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.frustumCulled = false;
        }
      });
      return gltf.scene;
    })
    .catch((err) => {
      modelTemplateCache.delete(id);
      throw err;
    });

  modelTemplateCache.set(id, promise);
  return promise;
}

export function isWebGLAvailable() {
  try {
    const testCanvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext("webgl2") || testCanvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function getThemeColors() {
  const isLight = document.documentElement.dataset.theme === "light";
  return isLight
    ? { bg: 0xedf2f6, floor: 0xe1e7ee, ring: 0x9ad622, hemiSky: 0xffffff, hemiGround: 0xcbd5e1 }
    : { bg: 0x15191f, floor: 0x1d232b, ring: 0xb7f23b, hemiSky: 0xf8fafc, hemiGround: 0x334155 };
}

function isFloorPoseArchetype(archetype) {
  return [
    "pushup",
    "knee_pushup",
    "plank",
    "bridge",
    "dead_bug",
    "supine_press",
    "cat_cow",
    "bird_dog",
    "childs_pose",
    "hamstring_stretch",
    "hip_90_90"
  ].includes(archetype);
}

function addBoxMesh(group, w, h, d, x, y, z, material, trackGeo) {
  const geo = new THREE.BoxGeometry(w, h, d);
  trackGeo.push(geo);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function createStaticSupportProps(spec, trackGeo, trackMat) {
  const group = new THREE.Group();
  const type = spec?.supportType || "none";

  const darkMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.78, metalness: 0.12 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x343c47, roughness: 0.85, metalness: 0.05 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.78 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c8794, roughness: 0.9, metalness: 0.02 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, roughness: 0.55, metalness: 0.08 });
  trackMat.push(darkMat, padMat, metalMat, wallMat, accentMat);

  if (type === "mat") {
    addBoxMesh(group, 0.78, 0.018, 1.85, 0, 0.009, 0, padMat, trackGeo);
    addBoxMesh(group, 0.78, 0.004, 0.025, 0, 0.019, 0.90, accentMat, trackGeo);
  } else if (type === "wall_front" || type === "wall_back") {
    const zPos = type === "wall_back" ? -0.34 : 0.62;
    addBoxMesh(group, 1.65, 2.05, 0.08, 0, 1.025, zPos, wallMat, trackGeo);
    addBoxMesh(group, 1.65, 0.08, 0.095, 0, 0.04, zPos, darkMat, trackGeo);
  } else if (type === "chair") {
    // Grounded ergonomic chair positioned right behind user at y=0.45 seat
    addBoxMesh(group, 0.48, 0.045, 0.46, 0, 0.445, -0.18, padMat, trackGeo);
    addBoxMesh(group, 0.48, 0.46, 0.045, 0, 0.69, -0.39, padMat, trackGeo);
    for (const lx of [-0.21, 0.21]) {
      for (const lz of [-0.38, 0.02]) {
        addBoxMesh(group, 0.032, 0.43, 0.032, lx, 0.215, lz, metalMat, trackGeo);
      }
    }
  } else if (type === "incline_bench") {
    addBoxMesh(group, 0.56, 0.075, 0.62, 0, 0.44, 0.46, padMat, trackGeo);
    addBoxMesh(group, 0.46, 0.41, 0.045, 0, 0.205, 0.20, metalMat, trackGeo);
    addBoxMesh(group, 0.46, 0.41, 0.045, 0, 0.205, 0.72, metalMat, trackGeo);
    addBoxMesh(group, 0.52, 0.025, 0.60, 0, 0.0125, 0.46, darkMat, trackGeo);
  } else if (type === "step_platform") {
    addBoxMesh(group, 0.68, 0.20, 0.42, 0, 0.10, 0.26, darkMat, trackGeo);
    addBoxMesh(group, 0.66, 0.018, 0.40, 0, 0.209, 0.26, padMat, trackGeo);
    addBoxMesh(group, 0.685, 0.015, 0.425, 0, 0.19, 0.26, accentMat, trackGeo);
  } else if (type === "support_rail") {
    addBoxMesh(group, 0.045, 1.05, 0.045, 0.44, 0.525, 0.22, metalMat, trackGeo);
    addBoxMesh(group, 0.045, 1.05, 0.045, 0.44, 0.525, -0.22, metalMat, trackGeo);
    addBoxMesh(group, 0.04, 0.04, 0.56, 0.44, 1.02, 0, metalMat, trackGeo);
    addBoxMesh(group, 0.24, 0.02, 0.56, 0.44, 0.01, 0, darkMat, trackGeo);
  } else if (type === "doorframe") {
    addBoxMesh(group, 0.07, 2.05, 0.07, -0.34, 1.025, -0.46, darkMat, trackGeo);
    addBoxMesh(group, 0.07, 2.05, 0.07, 0.34, 1.025, -0.46, darkMat, trackGeo);
    addBoxMesh(group, 0.76, 0.07, 0.07, 0, 2.04, -0.46, darkMat, trackGeo);
  } else if (type === "gym_machine") {
    addBoxMesh(group, 0.10, 2.04, 0.10, 0, 1.02, 0.56, darkMat, trackGeo);
    addBoxMesh(group, 0.42, 0.85, 0.26, 0, 0.46, 0.66, padMat, trackGeo);
    addBoxMesh(group, 0.10, 0.08, 0.46, 0, 2.00, 0.36, metalMat, trackGeo);
    addBoxMesh(group, 0.52, 0.03, 0.62, 0, 0.015, 0.54, darkMat, trackGeo);
  }

  return group;
}

function createDumbbellMesh(trackGeo, trackMat) {
  const group = new THREE.Group();
  const barMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.85 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.72, metalness: 0.15 });
  trackMat.push(barMat, rubberMat);

  const barGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.18, 12);
  const bellGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.038, 12);
  trackGeo.push(barGeo, bellGeo);

  const bar = new THREE.Mesh(barGeo, barMat);
  bar.rotation.x = Math.PI / 2;
  bar.castShadow = true;
  group.add(bar);

  for (const zOff of [-0.075, 0.075]) {
    const bell = new THREE.Mesh(bellGeo, rubberMat);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0, zOff);
    bell.castShadow = true;
    group.add(bell);
  }
  return group;
}

function updateDynamicCylinder(mesh, startVec, endVec) {
  const dir = new THREE.Vector3().subVectors(endVec, startVec);
  const len = Math.max(0.005, dir.length());
  mesh.position.copy(startVec).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.scale.set(1, len, 1);
}

/**
 * Mount a real Three.js WebGL humanoid stage onto a `<canvas>` element.
 */
export async function createWebGLHumanoidStage({
  canvas,
  exercise,
  spec,
  character,
  onStageProgress = null,
  onContextLost = null,
  onError = null
}) {
  if (!canvas || !isWebGLAvailable()) {
    throw new Error("WebGLUnavailable");
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });
  } catch (err) {
    throw new Error(`WebGLRendererInitFailed: ${err.message}`);
  }

  const width = canvas.clientWidth || canvas.width || 620;
  const height = canvas.clientHeight || canvas.height || 380;
  const isCompact = window.innerWidth <= 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCompact ? 1.5 : 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const palette = getThemeColors();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.bg);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 1.55;
  controls.maxDistance = 5.2;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI * 0.495;

  const isLowPose = isFloorPoseArchetype(spec?.archetype);
  const defaultTargetY = isLowPose ? 0.36 : 0.88;
  const defaultRadius = isLowPose ? 3.15 : 2.95;

  function applyCameraPreset(presetName = spec?.defaultAngle || "threeQuarter") {
    const azDeg = presetName === "side" ? 86 : presetName === "front" ? 10 : 38;
    const azRad = (azDeg * Math.PI) / 180;
    const elRad = isLowPose ? 0.42 : 0.28;
    controls.target.set(0, defaultTargetY, 0);
    camera.position.set(
      Math.sin(azRad) * Math.cos(elRad) * defaultRadius,
      defaultTargetY + Math.sin(elRad) * defaultRadius,
      Math.cos(azRad) * Math.cos(elRad) * defaultRadius
    );
    controls.update();
  }
  applyCameraPreset(spec?.defaultAngle || "threeQuarter");

  const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfffdf8, 2.25);
  keyLight.position.set(2.4, 4.5, 3.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isCompact ? 512 : 1024, isCompact ? 512 : 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 14;
  keyLight.shadow.camera.left = -2.2;
  keyLight.shadow.camera.right = 2.2;
  keyLight.shadow.camera.top = 2.6;
  keyLight.shadow.camera.bottom = -1.2;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
  rimLight.position.set(-2.5, 2.4, -2.8);
  scene.add(rimLight);

  const trackedGeos = [];
  const trackedMats = [];

  const floorGeo = new THREE.CircleGeometry(3.4, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: palette.floor,
    roughness: 0.92,
    metalness: 0.02
  });
  trackedGeos.push(floorGeo);
  trackedMats.push(floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const ringGeo = new THREE.RingGeometry(0.95, 0.975, 56);
  const ringMat = new THREE.MeshBasicMaterial({
    color: palette.ring,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42
  });
  trackedGeos.push(ringGeo);
  trackedMats.push(ringMat);
  const studioRing = new THREE.Mesh(ringGeo, ringMat);
  studioRing.rotation.x = -Math.PI / 2;
  studioRing.position.y = 0.002;
  scene.add(studioRing);

  const propGroup = createStaticSupportProps(spec, trackedGeos, trackedMats);
  scene.add(propGroup);

  const animData = buildExerciseAnimationClip(exercise, spec?.archetype);

  // Build dynamic bands/cable lines updated each animation frame
  const dynamicGroup = new THREE.Group();
  scene.add(dynamicGroup);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.45, metalness: 0.08 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.7 });
  const unitCylGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 8);
  const thinCableGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 8);
  trackedMats.push(bandMat, cableMat);
  trackedGeos.push(unitCylGeo, thinCableGeo);

  let bandMeshes = [];
  let cableMesh = null;
  let cableBarMesh = null;
  if (spec?.supportType === "resistance_band" || String(animData.handProp || "").startsWith("band")) {
    const m1 = new THREE.Mesh(unitCylGeo, bandMat);
    const m2 = new THREE.Mesh(unitCylGeo, bandMat);
    m1.castShadow = true;
    m2.castShadow = true;
    dynamicGroup.add(m1, m2);
    bandMeshes = [m1, m2];
  } else if (spec?.supportType === "gym_machine" || String(animData.handProp || "").startsWith("cable")) {
    cableMesh = new THREE.Mesh(thinCableGeo, cableMat);
    dynamicGroup.add(cableMesh);
    if (animData.handProp === "cable_bar") {
      const barGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.62, 10);
      trackedGeos.push(barGeo);
      cableBarMesh = new THREE.Mesh(barGeo, cableMat);
      cableBarMesh.castShadow = true;
      dynamicGroup.add(cableBarMesh);
    }
  }

  let activeCharId = normalizeCharacterId(character);
  let activeModel = null;
  let mixer = null;
  let action = null;
  let isPlaying = false;
  let currentNormalizedTime = 0;
  let attachedProps = [];
  let disposed = false;

  let leftHandBone = null;
  let rightHandBone = null;
  let leftFootBone = null;
  let rightFootBone = null;

  function clearAttachedProps() {
    for (const p of attachedProps) {
      if (p.parent) p.parent.remove(p);
    }
    attachedProps = [];
  }

  function syncDynamicProps() {
    if (!activeModel) return;
    activeModel.updateMatrixWorld(true);
    const lHand = new THREE.Vector3();
    const rHand = new THREE.Vector3();
    if (leftHandBone) leftHandBone.getWorldPosition(lHand);
    if (rightHandBone) rightHandBone.getWorldPosition(rHand);

    if (bandMeshes.length === 2) {
      const anchorMode = spec?.bandAnchor || animData.handProp || "wall";
      if (anchorMode === "feet" || anchorMode === "under_feet" || anchorMode === "band_floor") {
        const lF = new THREE.Vector3(0.11, 0.04, 0.25);
        const rF = new THREE.Vector3(-0.11, 0.04, 0.25);
        if (leftFootBone) leftFootBone.getWorldPosition(lF);
        if (rightFootBone) rightFootBone.getWorldPosition(rF);
        lF.y = Math.max(0.025, lF.y - 0.02);
        rF.y = Math.max(0.025, rF.y - 0.02);
        updateDynamicCylinder(bandMeshes[0], lF, lHand);
        updateDynamicCylinder(bandMeshes[1], rF, rHand);
      } else if (anchorMode === "ankles") {
        const lF = new THREE.Vector3(0.10, 0.14, 0);
        const rF = new THREE.Vector3(-0.10, 0.14, 0);
        if (leftFootBone) leftFootBone.getWorldPosition(lF);
        if (rightFootBone) rightFootBone.getWorldPosition(rF);
        lF.y += 0.06;
        rF.y += 0.06;
        updateDynamicCylinder(bandMeshes[0], lF, rF);
        bandMeshes[1].visible = false;
      } else {
        const anchorL = new THREE.Vector3(0.16, 1.05, -0.45);
        const anchorR = new THREE.Vector3(-0.16, 1.05, -0.45);
        updateDynamicCylinder(bandMeshes[0], anchorL, lHand);
        updateDynamicCylinder(bandMeshes[1], anchorR, rHand);
      }
    }

    if (cableMesh) {
      const midHands = lHand.clone().add(rHand).multiplyScalar(0.5);
      const pulleyAnchor = new THREE.Vector3(0, 1.98, 0.36);
      updateDynamicCylinder(cableMesh, pulleyAnchor, midHands);
      if (cableBarMesh) {
        cableBarMesh.position.copy(midHands);
        const diff = new THREE.Vector3().subVectors(lHand, rHand);
        if (diff.lengthSq() > 0.001) {
          cableBarMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        }
      }
    }
  }

  async function mountCharacter(charId) {
    const normalized = normalizeCharacterId(charId);
    const template = await loadCharacterTemplate(normalized);
    if (disposed) return;

    if (mixer) {
      mixer.stopAllAction();
      if (activeModel) mixer.uncacheRoot(activeModel);
    }
    clearAttachedProps();
    if (activeModel) {
      scene.remove(activeModel);
    }

    activeCharId = normalized;
    activeModel = SkeletonUtils.clone(template);
    scene.add(activeModel);

    leftHandBone = null;
    rightHandBone = null;
    leftFootBone = null;
    rightFootBone = null;
    activeModel.traverse((obj) => {
      if (obj.isSkinnedMesh || obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      if (obj.isBone) {
        if (obj.name === "LeftHand") leftHandBone = obj;
        else if (obj.name === "RightHand") rightHandBone = obj;
        else if (obj.name === "LeftFoot") leftFootBone = obj;
        else if (obj.name === "RightFoot") rightFootBone = obj;
      }
    });

    // Attach dumbbells directly to hand bones when exercise requires them
    const needsPair =
      spec?.supportType === "dumbbells" && animData.handProp !== "dumbbell_center";
    const needsSingle = animData.handProp === "dumbbell_center";
    if (needsPair && leftHandBone && rightHandBone) {
      const dbL = createDumbbellMesh(trackedGeos, trackedMats);
      dbL.position.set(0.075, -0.015, 0.02);
      leftHandBone.add(dbL);
      const dbR = createDumbbellMesh(trackedGeos, trackedMats);
      dbR.position.set(-0.075, -0.015, 0.02);
      rightHandBone.add(dbR);
      attachedProps.push(dbL, dbR);
    } else if (needsSingle && leftHandBone) {
      const db = createDumbbellMesh(trackedGeos, trackedMats);
      db.position.set(0.085, 0, 0.025);
      leftHandBone.add(db);
      attachedProps.push(db);
    }

    mixer = new THREE.AnimationMixer(activeModel);
    action = mixer.clipAction(animData.clip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.play();
    mixer.setTime(currentNormalizedTime * animData.duration);
    action.paused = !isPlaying;
    syncDynamicProps();
    renderer.render(scene, camera);
  }

  try {
    await mountCharacter(activeCharId);
  } catch (err) {
    onError?.(err);
    throw err;
  }

  // Theme watcher
  const themeObserver = new MutationObserver(() => {
    if (disposed) return;
    const p = getThemeColors();
    scene.background.setHex(p.bg);
    floorMat.color.setHex(p.floor);
    ringMat.color.setHex(p.ring);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });

  // Resize observer
  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = canvas.clientWidth || width;
    const h = canvas.clientHeight || height;
    if (w > 10 && h > 10) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  });
  resizeObserver.observe(canvas);

  const handleContextLost = (evt) => {
    evt.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);

  let rafId = null;
  let lastTs = performance.now();

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (mixer && isPlaying) {
      mixer.update(dt);
      const rawTime = action ? action.time : 0;
      currentNormalizedTime = ((rawTime % animData.duration) + animData.duration) % animData.duration / animData.duration;
      let nearestIdx = 0;
      let minDist = Infinity;
      MOVEMENT_STAGES.forEach((s, idx) => {
        const d = Math.abs(currentNormalizedTime - s.normalizedTime);
        if (d < minDist) {
          minDist = d;
          nearestIdx = idx;
        }
      });
      onStageProgress?.(currentNormalizedTime, nearestIdx);
    }

    syncDynamicProps();
    controls.update();
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(tick);

  return {
    isWebGL: true,
    characterId: activeCharId,
    animData,

    play() {
      isPlaying = true;
      if (action) action.paused = false;
    },

    pause() {
      isPlaying = false;
      if (action) action.paused = true;
    },

    setStageIndex(stageIndex) {
      const stage = MOVEMENT_STAGES[Math.max(0, Math.min(4, stageIndex))];
      currentNormalizedTime = stage.normalizedTime;
      isPlaying = false;
      if (action && mixer) {
        action.paused = false;
        mixer.setTime(currentNormalizedTime * animData.duration);
        action.paused = true;
      }
      syncDynamicProps();
      renderer.render(scene, camera);
    },

    setCameraPreset(presetName) {
      applyCameraPreset(presetName);
      renderer.render(scene, camera);
    },

    zoomIn() {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const nextLen = Math.max(controls.minDistance, offset.length() * 0.82);
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      renderer.render(scene, camera);
    },

    zoomOut() {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      const nextLen = Math.min(controls.maxDistance, offset.length() * 1.22);
      offset.setLength(nextLen);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      renderer.render(scene, camera);
    },

    resetCamera() {
      applyCameraPreset(spec?.defaultAngle || "threeQuarter");
      renderer.render(scene, camera);
    },

    async updateCharacter(nextCharacterId) {
      const next = normalizeCharacterId(nextCharacterId);
      if (next === activeCharId) return;
      canvas.dataset.character = next;
      await mountCharacter(next);
    },

    getMemoryStats() {
      return {
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        programs: renderer.info.programs?.length || 0,
        calls: renderer.info.render.calls
      };
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      if (mixer) {
        mixer.stopAllAction();
        if (activeModel) mixer.uncacheRoot(activeModel);
      }
      clearAttachedProps();
      trackedGeos.forEach((g) => g.dispose());
      trackedMats.forEach((m) => m.dispose());
      controls.dispose();
      renderer.dispose();
    }
  };
}
