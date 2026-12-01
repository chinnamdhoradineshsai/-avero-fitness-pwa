/**
 * AVERO — Reproducible Binary glTF (.glb) Humanoid Generator & Round-Trip Validator
 * By RaynTech
 *
 * Usage: node tools/build-humanoid-glbs.mjs
 *
 * Generates self-owned MIT / CC0-1.0 compatible rigged .glb humanoid models:
 *   - assets/models/avero-male.glb
 *   - assets/models/avero-female.glb
 *   - assets/models/avero-neutral.glb
 * and validates them immediately via GLTFLoader + WebGLRenderer in headless Chrome.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const MODELS_DIR = path.join(ROOT, "assets", "models");
const SCRATCH_SHOT =
  "C:/Users/DHORA DINESH SAI/.gemini/antigravity/brain/e2e7e6b9-8393-4443-8599-fd64fee6bf52/glb_rig_verification.png";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".json": "application/json"
};

const HARNESS_HTML = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>AVERO GLB Builder</title></head>
<body style="margin:0;background:#eef2f6;">
<canvas id="preview" width="1260" height="540"></canvas>
<script type="module">
import * as THREE from "./js/vendor/three/three.module.min.js";
import { GLTFExporter } from "./tools/vendor/GLTFExporter.js";
import { GLTFLoader } from "./js/vendor/three/GLTFLoader.js";
import { buildHumanoidCharacterScene, BONE_DEFS } from "./tools/humanoid-mesh-builder.js";

function bufferToBase64(ab) {
  const bytes = new Uint8Array(ab);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

window.__exportAllGlbs = async function () {
  const exporter = new GLTFExporter();
  const results = {};
  for (const id of ["male", "female", "neutral"]) {
    const built = buildHumanoidCharacterScene(id);
    const scene = new THREE.Scene();
    scene.add(built.root);
    const glb = await exporter.parseAsync(scene, { binary: true, onlyVisible: false });
    results[id] = {
      base64: bufferToBase64(glb),
      bytes: glb.byteLength,
      boneCount: built.bones.length
    };
  }
  return results;
};

window.__verifyAndRenderGlbs = async function () {
  const canvas = document.getElementById("preview");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1260, 540, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f5f9);

  const camera = new THREE.PerspectiveCamera(34, 1260 / 540, 0.1, 30);
  camera.position.set(0, 1.15, 4.4);
  camera.lookAt(0, 0.88, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.1);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfffcf5, 2.2);
  key.position.set(2.4, 4.6, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -1;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xdbeafe, 0.85);
  rim.position.set(-2.5, 2.2, -3.0);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 6),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const loader = new GLTFLoader();
  const report = {};
  const xOffsets = { male: -1.15, female: 0, neutral: 1.15 };

  for (const id of ["male", "female", "neutral"]) {
    const gltf = await loader.loadAsync("./assets/models/avero-" + id + ".glb?t=" + Date.now());
    const model = gltf.scene;
    model.position.set(xOffsets[id], 0, 0);
    model.rotation.y = 0.28;
    const boneMap = new Map();
    let skinnedCount = 0;
    model.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        skinnedCount += 1;
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
      if (obj.isBone) boneMap.set(obj.name, obj);
    });

    // Apply natural athletic A-pose for visual silhouette verification
    const leftArm = boneMap.get("LeftArm");
    const rightArm = boneMap.get("RightArm");
    const leftFore = boneMap.get("LeftForeArm");
    const rightFore = boneMap.get("RightForeArm");
    if (id === "male") {
      // Natural standing neutral arms down
      if (leftArm) leftArm.rotation.z = -1.24;
      if (rightArm) rightArm.rotation.z = 1.24;
      if (leftFore) leftFore.rotation.y = -0.18;
      if (rightFore) rightFore.rotation.y = 0.18;
    } else if (id === "female") {
      // Bicep curl ready test: arms down, forearms bent forward 85 deg!
      if (leftArm) leftArm.rotation.z = -1.32;
      if (rightArm) rightArm.rotation.z = 1.32;
      if (leftFore) leftFore.rotation.y = -1.48;
      if (rightFore) rightFore.rotation.y = 1.48;
    } else {
      // High A-pose + squat test on neutral
      if (leftArm) leftArm.rotation.z = -1.15;
      if (rightArm) rightArm.rotation.z = 1.15;
      const hips = boneMap.get("Hips");
      const lUp = boneMap.get("LeftUpLeg");
      const rUp = boneMap.get("RightUpLeg");
      const lLeg = boneMap.get("LeftLeg");
      const rLeg = boneMap.get("RightLeg");
      const lFoot = boneMap.get("LeftFoot");
      const rFoot = boneMap.get("RightFoot");
      if (lUp) lUp.rotation.x = -0.95;
      if (rUp) rUp.rotation.x = -0.95;
      if (lLeg) lLeg.rotation.x = 1.35;
      if (rLeg) rLeg.rotation.x = 1.35;
      if (lFoot) lFoot.rotation.x = -0.40;
      if (rFoot) rFoot.rotation.x = -0.40;
      model.updateMatrixWorld(true);
      const sqBox = new THREE.Box3().setFromObject(model);
      if (hips) hips.position.y -= sqBox.min.y;
    }

    scene.add(model);
    const box = new THREE.Box3().setFromObject(model);
    report[id] = {
      skinnedCount,
      boneCount: boneMap.size,
      expectedBones: BONE_DEFS.length,
      minY: Number(box.min.y.toFixed(3)),
      maxY: Number(box.max.y.toFixed(3))
    };
  }

  renderer.render(scene, camera);
  return report;
};
</script>
</body>
</html>`;

function startServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    if (cleanUrl === "/__export-glbs.html") {
      res.writeHead(200, { "Content-Type": MIME[".html"] });
      res.end(HARNESS_HTML);
      return;
    }
    const rel = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
    const fullPath = path.join(ROOT, rel);
    if (!fullPath.startsWith(path.resolve(ROOT)) || !fs.existsSync(fullPath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

function launchChrome(userDataDir) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      CHROME_PATH,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu-sandbox",
        "--enable-unsafe-swiftshader",
        "--window-size=1280,620",
        "--remote-debugging-port=0",
        `--user-data-dir=${userDataDir}`,
        "about:blank"
      ],
      { stdio: ["ignore", "pipe", "pipe"] }
    );
    let stderrBuf = "";
    const timer = setTimeout(() => {
      proc.kill();
      reject(new Error("Chrome launch timeout"));
    }, 15000);
    proc.stderr.on("data", (chunk) => {
      stderrBuf += chunk.toString();
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve({ proc, port: Number(match[2]) });
      }
    });
  });
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.openPromise = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve);
      this.ws.addEventListener("error", reject);
    });
    this.ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }
  async connect() { await this.openPromise; }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalJs(expr) {
    const res = await this.send("Runtime.evaluate", {
      expression: expr,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || "Eval error");
    }
    return res.result?.value;
  }
  close() { this.ws.close(); }
}

async function main() {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "avero-glb-chrome-"));

  const { server, port } = await startServer();
  const { proc, port: dbgPort } = await launchChrome(profileDir);

  let cdp = null;
  try {
    const targets = await (await fetch(`http://127.0.0.1:${dbgPort}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    cdp = new Cdp(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/__export-glbs.html` });
    await new Promise((r) => setTimeout(r, 800));
    await cdp.evalJs("typeof window.__exportAllGlbs === 'function'");

    console.log("Exporting 3 vertex-skinned binary .glb humanoid assets...");
    const exported = await cdp.evalJs("window.__exportAllGlbs()");
    for (const id of ["male", "female", "neutral"]) {
      const buf = Buffer.from(exported[id].base64, "base64");
      assert.equal(buf.subarray(0, 4).toString("ascii"), "glTF", `${id} invalid glTF magic header`);
      const outPath = path.join(MODELS_DIR, `avero-${id}.glb`);
      fs.writeFileSync(outPath, buf);
      console.log(`  Wrote ${outPath} (${buf.length} bytes, ${exported[id].boneCount} bones)`);
    }

    console.log("Verifying GLTFLoader round-trip + WebGL skeletal deformation...");
    const report = await cdp.evalJs("window.__verifyAndRenderGlbs()");
    console.log("Round-trip validation:", JSON.stringify(report, null, 2));

    for (const id of ["male", "female", "neutral"]) {
      assert.equal(report[id].boneCount, 22, `${id} missing bones`);
      assert.ok(report[id].skinnedCount >= 1, `${id} missing SkinnedMesh`);
    }

    const { data } = await cdp.send("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width: 1260, height: 540, scale: 1 }
    });
    fs.writeFileSync(SCRATCH_SHOT, Buffer.from(data, "base64"));
    console.log(`Saved visual verification render -> ${SCRATCH_SHOT}`);
  } finally {
    if (cdp) {
      try { cdp.close(); } catch { /* ignore */ }
    }
    try { proc.kill(); } catch { /* ignore */ }
    server.close();
    await new Promise((r) => setTimeout(r, 400));
    try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* ignore Windows handle delay */ }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
