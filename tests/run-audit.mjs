/**
 * AVERO — Reproducible In-Repo Quality Audit & Regression Suite (`npm test`)
 * By RaynTech
 *
 * Zero external test framework required. Run via:
 *   npm test
 *   node tests/run-audit.mjs
 *
 * Verifies:
 * 1. JavaScript syntax across js/, sw.js, and server.js
 * 2. Service Worker STATIC_ASSETS completeness (100% of js/ files cached & on disk)
 * 3. Static ES6 named imports/exports consistency
 * 4. Security & prohibited-pattern hygiene (zero service_role / secrets / unsafe DOM APIs)
 * 5. Route table & router resolution integrity
 * 6. Exercise Catalog (105 exercises), consistent preview/placeholder honesty & image asset validity
 * 7. 3D Demonstration keyframes & support props across Male, Female, Neutral characters
 * 8. YouTube tutorial registry honesty (zero fabricated IDs, 105 search fallbacks)
 * 9. Workout duration safety (15m–2h presets, legacy clamping), daily stretching separation & confirmed progression
 * 10. Database migrations 001–035 & 100% RLS coverage across all 25 tables + deleteCloudUserData coverage
 * 11. Production Node server security headers, blocking of internal files & /healthz probe
 * 12. Render Static Site build (`tools/build-static.mjs`), public allowlist, and service_role rejection
 */

import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

// Lightweight Node localStorage + DOM stubs for pure JS service/router verification
const memStore = new Map();
function makeEl(tag = "div") {
  const el = {
    tagName: tag.toUpperCase(),
    nodeName: tag.toUpperCase(),
    className: "",
    id: "",
    textContent: "",
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    attrs: {},
    style: {},
    children: [],
    parentNode: null,
    listeners: {},
    _classSet: new Set(),
    classList: {
      add(...cls) { cls.forEach((c) => c && el._classSet.add(c)); el.className = [...el._classSet].join(" "); },
      remove(...cls) { cls.forEach((c) => el._classSet.delete(c)); el.className = [...el._classSet].join(" "); },
      contains(c) { return el._classSet.has(c); }
    },
    setAttribute(k, v) {
      el.attrs[k] = String(v);
      if (k === "id") el.id = String(v);
      if (k === "class") {
        el.className = String(v);
        el._classSet = new Set(el.className.split(/\s+/).filter(Boolean));
      }
    },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    append(...nodes) {
      for (const n of nodes) {
        if (!n) continue;
        n.parentNode = el;
        el.children.push(n);
      }
    },
    prepend(...nodes) {
      for (let i = nodes.length - 1; i >= 0; i -= 1) {
        if (!nodes[i]) continue;
        nodes[i].parentNode = el;
        el.children.unshift(nodes[i]);
      }
    },
    remove() {
      if (el.parentNode) {
        el.parentNode.children = el.parentNode.children.filter((c) => c !== el);
        el.parentNode = null;
      }
    },
    replaceChildren(...nodes) {
      el.children = [];
      el.append(...nodes);
    },
    addEventListener(t, fn) {
      if (!el.listeners[t]) el.listeners[t] = [];
      el.listeners[t].push(fn);
    },
    removeEventListener(t, fn) {
      if (el.listeners[t]) el.listeners[t] = el.listeners[t].filter((f) => f !== fn);
    },
    focus() {},
    blur() {},
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const ch of n.children || []) {
          if (sel.startsWith(".") && ch.className.split(/\s+/).includes(sel.slice(1))) out.push(ch);
          else if (sel.startsWith("#") && ch.id === sel.slice(1)) out.push(ch);
          else if (sel === ch.tagName?.toLowerCase()) out.push(ch);
          walk(ch);
        }
      };
      walk(el);
      return out;
    },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; }
  };
  return el;
}

const body = makeEl("body");
globalThis.document = {
  documentElement: makeEl("html"),
  body,
  createElement: (tag) => makeEl(tag),
  createTextNode: (t) => ({ nodeType: 3, textContent: String(t), children: [] }),
  getElementById: (id) => body.querySelector(`#${id}`),
  querySelector: (sel) => body.querySelector(sel),
  addEventListener() {},
  removeEventListener() {}
};
globalThis.window = {
  location: { hash: "#home", origin: "http://localhost:8080" },
  localStorage: {
    get length() { return memStore.size; },
    key(i) { return Array.from(memStore.keys())[i] ?? null; },
    getItem(k) { return memStore.has(k) ? memStore.get(k) : null; },
    setItem(k, v) { memStore.set(k, String(v)); },
    removeItem(k) { memStore.delete(k); }
  },
  addEventListener() {},
  removeEventListener() {},
  setInterval: () => 1,
  clearInterval() {},
  history: { replaceState() {} }
};

function walkJs(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkJs(full));
    else if (entry.name.endsWith(".js")) results.push(full);
  }
  return results;
}

const allJsFiles = walkJs(path.join(ROOT, "js"));
const firstPartyJsFiles = allJsFiles.filter((file) => {
  const rel = path.relative(ROOT, file).replace(/\\/g, "/");
  return !rel.startsWith("js/vendor/");
});

// 1. Syntax check all JS files
const jsFiles = [...allJsFiles, path.join(ROOT, "sw.js"), path.join(ROOT, "server.js")];
const buildFiles = [path.join(ROOT, "tools", "build-static.mjs")];
for (const file of [...jsFiles, ...buildFiles]) {
  execSync(`node --check "${file}"`, { stdio: "inherit" });
}
console.log(`[PASS] 1. Syntax verified on ${jsFiles.length + buildFiles.length} JS modules.`);

// 2. Service Worker STATIC_ASSETS coverage & disk verification
const swSource = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
const swMatch = swSource.match(/const STATIC_ASSETS = \[([\s\S]*?)\];/);
assert.ok(swMatch, "Missing STATIC_ASSETS array in sw.js");
const assetEntries = Array.from(swMatch[1].matchAll(/"([^"]+)"/g)).map((m) => m[1]);
for (const entry of assetEntries) {
  if (entry === "./") continue;
  const full = path.join(ROOT, entry.replace(/^\.\//, ""));
  assert.ok(fs.existsSync(full), `Missing SW asset on disk: ${entry}`);
}
const assetSet = new Set(assetEntries);
for (const file of allJsFiles) {
  const rel = `./${path.relative(ROOT, file).replace(/\\/g, "/")}`;
  assert.ok(assetSet.has(rel), `JS file missing from sw.js STATIC_ASSETS: ${rel}`);
}
console.log(`[PASS] 2. Service Worker caches all ${assetEntries.length} assets (100% js/ coverage).`);

// 3. Static ES6 named imports/exports check (first-party modules)
for (const file of firstPartyJsFiles) {
  const code = fs.readFileSync(file, "utf8");
  for (const m of code.matchAll(/import\s*\{([^}]+)\}\s*from\s*"([^"]+)"/g)) {
    const spec = m[2];
    if (!spec.startsWith(".")) continue;
    const targetPath = path.resolve(path.dirname(file), spec);
    assert.ok(fs.existsSync(targetPath), `Broken import path in ${file}: ${spec}`);
    const targetCode = fs.readFileSync(targetPath, "utf8");
    const symbols = m[1].split(",").map((s) => s.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
    for (const sym of symbols) {
      const hasExport = new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let|var|class)\\s+${sym}\\b|export\\s*\\{[^}]*\\b${sym}\\b`).test(targetCode);
      assert.ok(hasExport, `Missing export "${sym}" in ${targetPath} (imported by ${file})`);
    }
  }
}
console.log("[PASS] 3. ES6 named import/export graph resolved cleanly.");

// 4. Security & prohibited-pattern check
for (const file of jsFiles) {
  const raw = fs.readFileSync(file, "utf8");
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.equal(/service_role/i.test(codeOnly), false, `Forbidden service_role reference in ${file}`);
  assert.equal(/client_secret/i.test(codeOnly), false, `Forbidden client_secret reference in ${file}`);
  assert.equal(/\beval\(/i.test(codeOnly), false, `Disallowed eval in ${file}`);
  assert.equal(/\.innerHTML\s*=|\.outerHTML\s*=|insertAdjacentHTML|document\.write\(/i.test(codeOnly), false, `Unsafe HTML sink in ${file}`);
}
for (const file of firstPartyJsFiles) {
  const raw = fs.readFileSync(file, "utf8");
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.equal(/new Function\(/i.test(codeOnly), false, `Disallowed Function constructor in ${file}`);
}
const htmlText = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
assert.equal(/\son[a-z]+\s*=/i.test(htmlText), false, "Inline HTML event handlers prohibited");
console.log("[PASS] 4. Security & XSS scan clean.");

// 5. Routes check
const { APP_CONFIG } = await import("../js/config/app.config.js");
const { Router } = await import("../js/router.js");
const pagesMap = Object.fromEntries(APP_CONFIG.routes.map((r) => [r.id, () => makeEl("section")]));
pagesMap["exercise-details"] = ({ param }) => makeEl(param || "div");
const testRouter = new Router({ outlet: makeEl("main"), pages: pagesMap });
for (const r of APP_CONFIG.routes) {
  window.location.hash = `#${r.id}`;
  assert.equal(testRouter.resolveRouteId(), r.id);
}
window.location.hash = "#exercise-details/db-rdl";
assert.deepEqual(testRouter.resolveRoute(), { routeId: "exercise-details", param: "db-rdl" });
console.log(`[PASS] 5. Router verified across ${APP_CONFIG.routes.length} routes + parameterized #exercise-details.`);

// 6 & 7 & 8. Exercise Catalog, Preview Image Honesty, 3D Keyframes/Props, and YouTube Tutorial Honesty
const { EXERCISE_LIBRARY } = await import("../js/data/exercises.js");
const { enrichExerciseRecord } = await import("../js/data/exercise-details.js");
const {
  EXERCISE_PREVIEW_IMAGES,
  EXERCISE_PREVIEW_REGISTRY,
  getExercisePreviewAuditSummary,
  getExerciseDemonstrationSpec,
  getExercisePreviewImage
} = await import("../js/services/exercise-visual.service.js");
const { CURATED_EXERCISE_VIDEOS, getAllExerciseTutorials } = await import("../js/data/exercise-videos.js");

assert.equal(EXERCISE_LIBRARY.length, 105);
const previewAudit = getExercisePreviewAuditSummary();
assert.equal(previewAudit.total, 105, "Every exercise must have an explicit entry in central preview registry");
assert.equal(previewAudit.verifiedCount + previewAudit.missingCount, 105);
for (const ex of EXERCISE_LIBRARY) {
  assert.ok(EXERCISE_PREVIEW_REGISTRY[ex.id], `Missing registry record for ${ex.id}`);
}
for (const [exId, entry] of Object.entries(EXERCISE_PREVIEW_IMAGES)) {
  assert.ok(EXERCISE_LIBRARY.some((e) => e.id === exId), `Preview map points to unknown exercise ${exId}`);
  const imgFile = path.join(ROOT, entry.src.replace(/^\.\//, ""));
  assert.ok(fs.existsSync(imgFile), `Preview image missing on disk: ${imgFile}`);
  assert.ok(fs.statSync(imgFile).size > 5000);
}
const { buildExerciseAnimationClip } = await import("../js/services/exercise-3d-animations.service.js");
for (const ex of EXERCISE_LIBRARY) {
  const enriched = enrichExerciseRecord(ex);
  assert.ok(enriched.instructions.length >= 2);
  assert.ok(enriched.safetyGuidance);
  for (const ch of ["male", "female", "neutral"]) {
    const spec = getExerciseDemonstrationSpec(enriched, { character: ch });
    assert.equal(spec.character, ch);
    assert.equal(spec.frames.length, 5);
    assert.ok(spec.modelAsset?.modelUrl?.endsWith(`${ch}.glb`));
    const glbPath = path.join(ROOT, spec.modelAsset.modelUrl.replace(/^\.\//, ""));
    assert.ok(fs.existsSync(glbPath), `Missing .glb character asset: ${glbPath}`);
    assert.equal(fs.readFileSync(glbPath).subarray(0, 4).toString("ascii"), "glTF", `Invalid glTF binary header: ${glbPath}`);
    assert.notEqual(
      JSON.stringify(spec.frames[0].pose),
      JSON.stringify(spec.frames[3].pose),
      `${ex.id} 3D start and ending frames must visibly move`
    );
  }
  const clipInfo = buildExerciseAnimationClip(enriched, getExerciseDemonstrationSpec(enriched).archetype);
  assert.ok(clipInfo.clip.tracks.length >= 22);
  assert.equal(clipInfo.stageTimes.length, 5);
}
// Specific fix verifications: Gym machines & specialized poses no longer misclassified
const rdlSpec = getExerciseDemonstrationSpec(EXERCISE_LIBRARY.find((e) => e.id === "db-rdl"));
assert.equal(rdlSpec.archetype, "rdl_hinge");
const cablePushSpec = getExerciseDemonstrationSpec(EXERCISE_LIBRARY.find((e) => e.id === "cable-triceps-pushdown"));
assert.equal(cablePushSpec.archetype, "cable_pushdown");
assert.equal(cablePushSpec.supportType, "gym_machine");
const hip90Spec = getExerciseDemonstrationSpec(EXERCISE_LIBRARY.find((e) => e.id === "hip-90-90"));
assert.equal(hip90Spec.archetype, "hip_90_90");
assert.equal(hip90Spec.supportType, "mat");

assert.equal(Object.keys(CURATED_EXERCISE_VIDEOS).length, 0, "Zero unverified pre-bundled video IDs");
const tutorials = getAllExerciseTutorials();
assert.equal(tutorials.length, 105);
for (const t of tutorials) {
  assert.ok(t.youtubeSearchUrl.startsWith("https://www.youtube.com/results?search_query="));
}
console.log(
  `[PASS] 6-8. Audited 105 exercises: ${previewAudit.verifiedCount} verified 1:1 preview assets + ${previewAudit.missingCount} flagged needs_attention, 105 3D rigs, 0 fabricated YouTube IDs.`
);

// 9. Workout Duration Safety + Daily Stretching Separation + Progression Confirmation
const { DURATION_OPTIONS, getUserProfile, saveUserProfile } = await import("../js/services/profile.service.js");
const { DURATION_BREAKDOWNS, WEEKLY_SPLIT } = await import("../js/data/workout-plans.js");
const { getDailyStretchRoutine, recordDailyStretchCompleted, skipDailyStretch } = await import("../js/services/stretching.service.js");
const { getDueExperienceReviews } = await import("../js/services/experience-review.service.js");
assert.deepEqual(DURATION_OPTIONS, [15, 20, 30, 45, 60, 90, 120]);
for (const d of DURATION_OPTIONS) assert.equal(DURATION_BREAKDOWNS[d].total, d);
saveUserProfile({ name: "Audit", preferredDuration: 300, onboardingCompleted: true, safetyAcknowledged: true });
assert.equal(getUserProfile().preferredDuration, 120, "Legacy >120m preset clamps safely to 120m without wiping profile");
assert.equal(WEEKLY_SPLIT.length, 7);
for (const d of WEEKLY_SPLIT) {
  const stretch = getDailyStretchRoutine(d.day, getUserProfile());
  assert.ok(stretch.stretches.length >= 3);
}
assert.equal(
  getDueExperienceReviews(
    { onboardingCompleted: true, experience: "Experienced", planStartDate: "2026-10-01", monthlyReviewStatus: "pending" },
    { now: new Date("2026-11-15T00:00:00Z") }
  ).some((r) => r.type === "monthly"),
  false
);
recordDailyStretchCompleted({ day: "Monday", dateIso: "2026-12-01" });
skipDailyStretch({ day: "Tuesday", dateIso: "2026-12-02" });
console.log("[PASS] 9. Duration safety (15m–2h), 7-day stretch separation & non-escalating reviews verified.");

// 10. Database Migrations (001-035) & RLS + Cloud Deletion Coverage
const migrations = fs.readdirSync(path.join(ROOT, "database", "migrations")).filter((f) => f.endsWith(".sql")).sort();
assert.equal(migrations.length, 35);
const rlsSql = fs.readFileSync(path.join(ROOT, "database", "policies", "rls_policies.sql"), "utf8");
const cloudSyncCode = fs.readFileSync(path.join(ROOT, "js", "services", "cloud-sync.service.js"), "utf8");
const tables = [];
for (const m of migrations) {
  const sql = fs.readFileSync(path.join(ROOT, "database", "migrations", m), "utf8");
  for (const hit of sql.matchAll(/create table if not exists public\.([a-z0-9_]+)/gi)) {
    tables.push(hit[1]);
  }
}
assert.equal(tables.length, 25);
for (const tbl of tables) {
  assert.ok(rlsSql.includes(`alter table public.${tbl} enable row level security`), `Missing RLS enable on ${tbl}`);
}
const readOnlyCatalogs = new Set(["exercise_categories", "exercise_catalog", "exercise_videos"]);
for (const tbl of tables.filter((t) => !readOnlyCatalogs.has(t))) {
  assert.ok(cloudSyncCode.includes(`"${tbl}"`), `User table ${tbl} missing from deleteCloudUserData()`);
}
console.log(`[PASS] 10. Verified 35 migrations, ${tables.length} RLS-protected tables, and all 22 user-owned cleanup paths.`);

// 11. Node production server headers & sensitive-file blocking
const { createAveroServer } = await import("../server.js");
const srv = createAveroServer();
await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
const { port } = srv.address();
try {
  const healthRes = await fetch(`http://127.0.0.1:${port}/healthz`);
  assert.equal(healthRes.status, 200);
  const homeRes = await fetch(`http://127.0.0.1:${port}/`);
  assert.equal(homeRes.status, 200);
  assert.equal(homeRes.headers.get("x-content-type-options"), "nosniff");
  assert.equal(homeRes.headers.get("x-frame-options"), "SAMEORIGIN");
  const swRes = await fetch(`http://127.0.0.1:${port}/sw.js`);
  assert.equal(swRes.status, 200);
  assert.equal(swRes.headers.get("cache-control"), "no-cache");
  const glbRes = await fetch(`http://127.0.0.1:${port}/assets/models/avero-male.glb`);
  assert.equal(glbRes.status, 200);
  assert.equal(glbRes.headers.get("content-type"), "model/gltf-binary");
  for (const blockedPath of ["/database/schema.sql", "/server.js", "/package.json", "/render.yaml", "/tests/run-audit.mjs", "/tools/build-humanoid-glbs.mjs", "/dist/index.html", "/../etc/passwd"]) {
    const blockedRes = await fetch(`http://127.0.0.1:${port}${blockedPath}`);
    assert.ok(blockedRes.status === 403 || blockedRes.status === 404, `Sensitive path should be blocked: ${blockedPath}`);
  }
} finally {
  srv.close();
}
console.log("[PASS] 11. Production Node server security headers, no-cache rules & path blocking verified.");

// 12. Render Static Site build (`tools/build-static.mjs`), clean dist/ allowlist, & security guards
const renderYaml = fs.readFileSync(path.join(ROOT, "render.yaml"), "utf8");
assert.ok(renderYaml.includes("runtime: static"));
assert.ok(renderYaml.includes("buildCommand: npm run build"));
assert.ok(renderYaml.includes("staticPublishPath: dist"));
assert.ok(renderYaml.includes("'wasm-unsafe-eval'"));
assert.ok(renderYaml.includes("blob:"));

const { buildStaticSite, validatePublicSupabasePair } = await import("../tools/build-static.mjs");
const tmpBuildDir = fs.mkdtempSync(path.join(os.tmpdir(), "avero-dist-test-"));
try {
  // 12a. Default copy preserves placeholders cleanly and omits internal folders
  const baseBuild = buildStaticSite({ rootDir: ROOT, outDir: tmpBuildDir, env: {}, silent: true });
  assert.ok(baseBuild.copiedFiles > 100);
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "index.html")));
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "sw.js")));
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "manifest.webmanifest")));
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "privacy", "privacy-policy.html")));
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "assets", "models", "avero-male.glb")));
  assert.ok(fs.existsSync(path.join(tmpBuildDir, "js", "vendor", "three", "draco", "draco_decoder.wasm")));
  for (const forbidden of ["database", "docs", "tests", "tools", "server.js", "package.json", "render.yaml"]) {
    assert.equal(fs.existsSync(path.join(tmpBuildDir, forbidden)), false, `Internal entry leaked into dist: ${forbidden}`);
  }

  // 12b. Public anon JWT injection writes dist config cleanly without touching source
  const fakeHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const fakeAnonPayload = Buffer.from(JSON.stringify({ iss: "supabase", ref: "demo", role: "anon" })).toString("base64url");
  const fakeAnonJwt = `${fakeHeader}.${fakeAnonPayload}.signature_placeholder_token`;
  const envBuild = buildStaticSite({
    rootDir: ROOT,
    outDir: tmpBuildDir,
    env: { SUPABASE_URL: "https://demo-avero.supabase.co", SUPABASE_ANON_KEY: fakeAnonJwt },
    silent: true
  });
  assert.equal(envBuild.configMode, "env");
  const builtCfgMod = await import(`${pathToFileURL(path.join(tmpBuildDir, "js", "config", "supabase.config.js")).href}?t=${Date.now()}`);
  assert.equal(builtCfgMod.SUPABASE_CONFIG.url, "https://demo-avero.supabase.co");
  assert.equal(builtCfgMod.isSupabaseConfigured(), true);
  assert.ok(fs.readFileSync(path.join(ROOT, "js", "config", "supabase.config.js"), "utf8").includes("YOUR_SUPABASE_PROJECT_URL"));

  // 12c. Strict rejection of service_role JWT or sb_secret_ key
  const fakeServicePayload = Buffer.from(JSON.stringify({ iss: "supabase", ref: "demo", role: "service_role" })).toString("base64url");
  const fakeServiceJwt = `${fakeHeader}.${fakeServicePayload}.signature_placeholder_token`;
  assert.throws(
    () => validatePublicSupabasePair("https://demo-avero.supabase.co", fakeServiceJwt, {}),
    /service_role|SECURITY BLOCK/i
  );
  assert.throws(
    () => validatePublicSupabasePair("https://demo-avero.supabase.co", "sb_secret_12345678901234567890", {}),
    /SECURITY BLOCK/i
  );
} finally {
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
}
console.log("[PASS] 12. Render Static Site dist build, allowlist exclusion, env injection & service_role guard verified.");
console.log("\nALL REPRODUCIBLE IN-REPO AUDIT CHECKS PASSED (exit 0).");
