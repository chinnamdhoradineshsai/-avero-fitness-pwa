# AVERO — Interactive Three.js WebGL 3D Upgrade Report

**Brand:** AVERO (`Move Better. Grow Stronger.`)  
**Publisher:** RaynTech  
**Verification Scope:** Real-time Three.js `v0.185.1` WebGL rendering, vertex-skinned `.glb` humanoids, skeletal `AnimationMixer` 5-stage playback, `OrbitControls`, synchronized 3D equipment props, and automatic Canvas 2D fallback across the 105-exercise catalog.

---

## 1. Architecture Summary

| Component / Asset | Role | File Path |
| :--- | :--- | :--- |
| Vendored 3D Engine | Offline MIT Three.js `0.185.1` (`three.module.min.js`, `GLTFLoader`, `DRACOLoader`, `OrbitControls`, `SkeletonUtils`, `MeshoptDecoder`, Draco decoders) | [`js/vendor/three/`](../js/vendor/three/) |
| Vertex-Skinned `.glb` Models | Self-owned 22-bone Mixamo-compatible humanoid `.glb` rigs (`avero-male.glb`, `avero-female.glb`, `avero-neutral.glb`) generated via Three.js `GLTFExporter` | [`assets/models/`](../assets/models/) |
| Model Manifest & Gender Mapping | `MODEL_ASSET_MANIFEST` & `getCharacterModelAsset` mapping Male -> `male`, Female -> `female`, Prefer not to say -> `neutral` | [`js/services/character-selection.service.js`](../js/services/character-selection.service.js) |
| Skeletal `AnimationClip` Builder | 5-stage `QuaternionKeyframeTrack` + pelvis `VectorKeyframeTrack` generator with FK floor/wall/bench contact grounding | [`js/services/exercise-3d-animations.service.js`](../js/services/exercise-3d-animations.service.js) |
| WebGL Viewport & Equipment Stage | `createWebGLHumanoidStage` (`WebGLRenderer`, `PCFSoftShadowMap`, `ACESFilmicToneMapping`, 3-point studio light, `OrbitControls`, `AnimationMixer`, dynamic dumbbells/bands/cables, strict `.dispose()`) | [`js/components/exercise-webgl-stage.js`](../js/components/exercise-webgl-stage.js) |
| Demonstration Controller & Fallback | Click-to-play viewer loading WebGL stage dynamically on demand with automatic Canvas 2D fallback (`exercise-3d-model.js`) | [`js/components/exercise-demonstration.js`](../js/components/exercise-demonstration.js) |
| Stage Metadata (`5` Stages) | `expandFramesToFiveStages` adding `Movement Preparation` between Starting Position and Main Movement | [`js/services/exercise-visual.service.js`](../js/services/exercise-visual.service.js) |

---

## 2. Character Rig & Anatomical Fidelity Transparency

- **3 Differentiated Sculpted `.glb` Rigs (`22` Shared Bones):**
  - `avero-male.glb` (`447,464` bytes): Broadened shoulders/chest contour, charcoal short-sleeve training top, dark shorts, blue/white athletic sneakers, short cropped hair.
  - `avero-female.glb` (`459,220` bytes): Tapered waist/hip contour, charcoal racerback sports crop top, striped black leggings, white athletic sneakers, high ponytail.
  - `avero-neutral.glb` (`447,788` bytes): Balanced athletic silhouette, teal/slate athletic mock-neck top, tapered striped joggers, clean neutral hair silhouette.
- **Shared Rig Guarantee:** All three models share identical 22-bone rest coordinates (`Hips`, `Spine`, `Spine1`, `Chest`, `Neck`, `Head`, `LeftShoulder`..`LeftHand`, `RightShoulder`..`RightHand`, `LeftUpLeg`..`LeftToeBase`, `RightUpLeg`..`RightToeBase`) so switching gender/character changes appearance cleanly without altering joint mechanics or foot/hand contact height.
- **Honest Scope Boundary:** The `.glb` meshes are procedurally lofted, vertex-skinned 3D humanoids with baked Canvas PBR surface textures created directly by RaynTech (see [`assets/models/LICENSES.md`](../assets/models/LICENSES.md)) — NOT external motion-captured photogrammetry scans. Future commercial Ready Player Me or Blender-sculpted Mixamo-hierarchy `.glb` models can drop into [`MODEL_ASSET_MANIFEST`](../js/services/character-selection.service.js) without changing animation tracks.

---

## 3. Exercise Animation Coverage Across All 105 Exercises

- **Total Catalog Covered:** `105` / `105` exercises render interactive Three.js WebGL 3D demonstrations across all 3 character `.glb` files.
- **5 Numbered Movement Stages Implemented:**
  1. `1. Starting position` (`t = 0.00`)
  2. `2. Movement preparation` (`t = 0.22`)
  3. `3. Main movement` (`t = 0.48`)
  4. `4. Ending position` (`t = 0.72`)
  5. `5. Return to starting position` (`t = 1.00`)
- **Direct Archetype & Exercise-Specific Clips (`81` exercises):**
  Exercises backed directly by dedicated biomechanical keyframe sequences across push-up angles (`wall`, `incline`, `knee`, `wide`, `diamond`), plank holds/taps, squat variants (`goblet`, `sumo`, `chair`), lunges (`forward`, `side`, `supported`), hinges (`db-rdl`, `glute-bridge`), curls (`db-bicep-curl`, `hammer-curl`, `tricep` overhead/pushdown), presses/rows (`band-row`, `lat-pulldown`, `bent-over-row`), cardio (`jumping-jacks`, `boxing-jabs`, `marching`), and stretching/mobility (`cat-cow`, `bird-dog`, `childs-pose`, `hamstring-stretch`, `quad-stretch`, `calf-stretch`, `hip-90-90`, `wall-angels`, `seated-twist`, `neck-mobility`).
- **Shared Family Variation Clips (`24` exercises still awaiting bespoke capture/tuning):**
  The following `24` exercises currently reuse the closest matching family `AnimationClip` curve (for example `standard-pushup`, `close-grip-pushup`, `decline-pushup`, `archer-pushup`, `tempo-pushup`, `inchworm-walkout`, `forearm-plank`, `modified-plank`, `plank-up-down`, `bear-crawl-hold`, `leg-press-machine`, `db-thruster`, `cable-squat-row`, `squat-to-reach`, `brisk-walk`, `step-back-jack`, `step-touches`, `dance-movement`, `beginner-aerobic-flow`, `shoulder-rolls`, `arm-stretches`, `chest-stretch`, `hip-circles-mobility`, and `ankle-circles`) and are prioritized candidates for individualized Blender/mocap animation clips in a future content pass.
- **Dynamic 3D Equipment Props Verified:**
  `mat` (`28`), `none` (`26`), `dumbbells` (`12` support + `22` bone-attached single/pair hand props), `gym_machine` (`11` with live cable routing), `support_rail` (`7`), `resistance_band` (`5` support + `16` frame-synced dynamic band anchors to feet/wall), `incline_bench` (`5`), `wall_front` (`4`), `doorframe` (`3`), `chair` (`2`), `wall_back` (`1`), and `step_platform` (`1`).

---

## 4. Performance, Fallback, Disposal & Licensing Verification

- **Strict Lazy Loading:** Verified in Headless Chrome (`PerformanceResourceTiming`): opening `#library` loads `0` eager `<canvas>` instances, `threeLoaded: false`, `webglStageLoaded: false`, and `glbLoaded: false`. `.glb` files and Three.js modules only load after clicking `"View 3D Motion"` or navigating to `#exercise-details/<id>`.
- **Mobile Behaviour (`375x812`):** Responsive 5-stage grid (`repeat(2, 1fr)` on `<=520px`, `repeat(5, 1fr)` desktop), capped pixel ratio (`<=1.5x` on mobile), `512x512` shadow maps on mobile vs `1024x1024` desktop, `touch-action: none` on `.ex-demo__canvas` for smooth `OrbitControls` touch rotation/pinch zoom, and `0px` horizontal overflow (`scrollW === innerW === 375`).
- **Automatic Canvas 2D Fallback:** When WebGL context creation returns `null` (tested via `HTMLCanvasElement.prototype.getContext` override in Chrome) or in lightweight Node DOM environments, `createExerciseDemonstration` swaps cleanly to [`js/components/exercise-3d-model.js`](../js/components/exercise-3d-model.js) (`data-engine="canvas2d"`) with all 5 stage controls intact and zero uncaught runtime errors.
- **GPU & Route Disposal:** Leaving `#exercise-details` clears active WebGL `<canvas>` elements (`[0, 0, 0, 0, 0, 0]` across 6 open/close cycles), disposes `WebGLRenderer`, `OrbitControls`, `AnimationMixer` caches (`uncacheRoot`), per-stage geometries/materials, `ResizeObserver`, `MutationObserver`, and `IntersectionObserver`.
- **Server, Security & Offline PWA Caching:** [`server.js`](../server.js) serves `.glb` (`model/gltf-binary`) and `.wasm` (`application/wasm`) with `blob:` allowed cleanly in `img-src` / `connect-src` CSP, blocks `/tools` in production, and [`sw.js`](../sw.js) (`v24`) caches all 151 static assets while caching `.glb` models lazily into `RUNTIME_CACHE` on first view.
- **Licensing Compliance:** All Three.js runtime code is MIT (`js/vendor/three/LICENSE`), Draco WASM is Apache-2.0, Meshopt is MIT, and all 3 `.glb` character rigs are original RaynTech assets (`CC0-1.0 / MIT`), documented in [`assets/models/LICENSES.md`](../assets/models/LICENSES.md).

---

## 5. Executed Test Results Summary

- `npm test` (`tests/run-audit.mjs`): Passed all 11 repository checks (117 JS modules syntax-checked, 151 SW static assets verified, 105 exercises with 5-stage keyframes and 22+ track `AnimationClip`s, 3 valid binary `.glb` headers, 34 DB migrations & 24 RLS tables, server security headers & `/assets/models/avero-male.glb` MIME check).
- `verify_all_stage10_stage11.mjs`: Passed 31 verification suites across all stages + 116 JS syntax checks + 204 HTTP assets.
- Chrome WebGL E2E (`test_chrome_webgl_3d.mjs`) + Chrome Visual/Flip (`test_chrome_visual_and_3d.mjs`) + Chrome Controls (`test_chrome_preview_and_controls.mjs`) + Chrome Auto-Gender (`test_chrome_gender_characters.mjs`): All passed with `0` Chrome `Runtime.exceptionThrown` events.
