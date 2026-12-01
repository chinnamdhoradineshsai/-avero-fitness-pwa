# AVERO 3D Humanoid Model Assets & Library Licensing Record

**Brand:** AVERO (`Move Better. Grow Stronger.`)  
**Publisher:** RaynTech

---

## 1. 3D Character Assets (`assets/models/`)

| File | Role | Creator | Build Source | License | Attribution Required |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `avero-male.glb` | Male 3D humanoid demonstration rig (`22` bones, Mixamo-compatible bone naming) | RaynTech (procedural parametric loft + PBR canvas textures) | [`tools/build-humanoid-glbs.mjs`](../../tools/build-humanoid-glbs.mjs) using Three.js `GLTFExporter` | **CC0-1.0 / MIT (Original Work)** | No external third-party character assets redistributed |
| `avero-female.glb` | Female 3D humanoid demonstration rig (`22` bones, Mixamo-compatible bone naming) | RaynTech (procedural parametric loft + PBR canvas textures) | [`tools/build-humanoid-glbs.mjs`](../../tools/build-humanoid-glbs.mjs) using Three.js `GLTFExporter` | **CC0-1.0 / MIT (Original Work)** | No external third-party character assets redistributed |
| `avero-neutral.glb` | Neutral 3D humanoid demonstration rig (`22` bones, Mixamo-compatible bone naming) | RaynTech (procedural parametric loft + PBR canvas textures) | [`tools/build-humanoid-glbs.mjs`](../../tools/build-humanoid-glbs.mjs) using Three.js `GLTFExporter` | **CC0-1.0 / MIT (Original Work)** | No external third-party character assets redistributed |

### Design & Compliance Rationale
- Adobe Mixamo character meshes (`Xbot`, `Michelle`, etc.) restrict standalone redistribution outside interactive runtime builds under Mixamo terms unless independently licensed; Sketchfab assets vary per creator license (`CC-BY`, non-commercial, etc.).
- To keep AVERO 100% commercially clean, self-hosted, and offline-capable without third-party licensing ambiguity, all 3 humanoid `.glb` models were authored directly by RaynTech inside this repository with embedded procedural textures and a standard 22-bone Mixamo-compatible skeletal hierarchy (`Hips` through `LeftToeBase`/`RightToeBase`) so commercial Ready Player Me / Blender / Quaternius replacements can be swapped in directly by URL without rewriting the animation layer.

---

## 2. Vendored 3D Runtime Libraries (`js/vendor/three/`)

| Library / Module | Version | Author / Source | License | File(s) |
| :--- | :--- | :--- | :--- | :--- |
| Three.js Core, `GLTFLoader`, `DRACOLoader`, `OrbitControls`, `BufferGeometryUtils`, `SkeletonUtils` | `0.185.1` | The Three.js Authors (`https://threejs.org`) | **MIT License** | [`js/vendor/three/LICENSE`](../../js/vendor/three/LICENSE) |
| Google Draco WASM Decoder (`draco_decoder.wasm`, `draco_decoder.js`, `draco_wasm_wrapper.js`) | Bundled with Three.js `0.185.1` | The Draco Authors (Google) | **Apache-2.0 License** | [`js/vendor/three/draco/`](../../js/vendor/three/draco/) |
| Meshopt Decoder (`meshopt_decoder.module.js`) | Bundled with Three.js `0.185.1` | Arseny Kapoulkine | **MIT License** | [`js/vendor/three/meshopt_decoder.module.js`](../../js/vendor/three/meshopt_decoder.module.js) |

**No copyrighted Mixamo, Sketchfab, or unattributed third-party assets are included in AVERO.**
