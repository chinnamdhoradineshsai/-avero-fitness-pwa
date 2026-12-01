/**
 * AVERO — Static Site Build & Safe Public Env Injection Script (`npm run build`)
 * By RaynTech
 *
 * Produces a clean `./dist` publish directory for Render Static Sites (or any
 * static CDN host):
 * 1. Copies ONLY public browser-runtime files (`index.html`, `manifest.webmanifest`,
 *    `sw.js`, `assets/`, `css/`, `js/`, `privacy/`).
 * 2. Strictly excludes `/database`, `/docs`, `/tests`, `/tools`, `/server.js`,
 *    `/package.json`, `render.yaml`, `.git`, `.env*`, and `node_modules`.
 * 3. Optionally injects public Render environment variables (`SUPABASE_URL` and
 *    `SUPABASE_ANON_KEY`) into `dist/js/config/supabase.config.js` at build time
 *    without mutating committed source files, while rejecting private keys.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const DEFAULT_ROOT = path.resolve(path.dirname(__filename), "..");

const PUBLIC_FILES = Object.freeze(["index.html", "manifest.webmanifest", "sw.js"]);
const PUBLIC_DIRS = Object.freeze(["assets", "css", "js", "privacy"]);

function readFirstSetEnv(env, names) {
  for (const name of names) {
    const raw = env?.[name];
    if (typeof raw === "string" && raw.trim()) {
      return raw.trim();
    }
  }
  return "";
}

function decodeJwtPayload(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function validatePublicSupabasePair(url, anonKey, env = {}) {
  const cleanUrl = String(url || "").trim();
  const cleanKey = String(anonKey || "").trim();

  if (!cleanUrl || !cleanKey) {
    throw new Error(
      "Both SUPABASE_URL and SUPABASE_ANON_KEY are required when supplying Supabase environment overrides."
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(cleanUrl);
  } catch {
    throw new Error(`Invalid SUPABASE_URL format: "${cleanUrl}".`);
  }
  if (parsedUrl.protocol !== "https:") {
    throw new Error(`SUPABASE_URL must use https:// for production deployment (received "${parsedUrl.protocol}").`);
  }

  // Reject private / server-only keys unconditionally before writing static output
  if (/service[_-]?role|sb_secret_|client_secret/i.test(cleanKey)) {
    throw new Error("SECURITY BLOCK: Refuse to embed private or secret-like Supabase key into static frontend bundle.");
  }
  if (env.SUPABASE_SERVICE_ROLE_KEY && cleanKey === String(env.SUPABASE_SERVICE_ROLE_KEY).trim()) {
    throw new Error("SECURITY BLOCK: SUPABASE_ANON_KEY matches SUPABASE_SERVICE_ROLE_KEY.");
  }

  const jwtPayload = decodeJwtPayload(cleanKey);
  if (jwtPayload && typeof jwtPayload.role === "string" && jwtPayload.role !== "anon") {
    throw new Error(
      `SECURITY BLOCK: Refusing JWT with role="${jwtPayload.role}". Only public anon/publishable keys are permitted in frontend assets.`
    );
  }

  if (cleanKey.length < 20) {
    throw new Error("SUPABASE_ANON_KEY appears too short to be a valid Supabase publishable/anon key.");
  }

  return {
    url: cleanUrl.replace(/\/+$/, ""),
    anonKey: cleanKey
  };
}

function copyDirectoryRecursive(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  let count = 0;

  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      count += copyDirectoryRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
      count += 1;
    }
  }
  return count;
}

function injectSupabaseConfigSource(sourceCode, { url, anonKey }) {
  const replaced = sourceCode.replace(
    /export const SUPABASE_CONFIG = Object\.freeze\(\{[\s\S]*?\}\);/,
    `export const SUPABASE_CONFIG = Object.freeze({\n  url: ${JSON.stringify(url)},\n  anonKey: ${JSON.stringify(anonKey)}\n});`
  );
  if (replaced === sourceCode && (!sourceCode.includes(url) || !sourceCode.includes(anonKey))) {
    throw new Error("Failed to locate SUPABASE_CONFIG block in js/config/supabase.config.js.");
  }
  return replaced;
}

export function buildStaticSite({
  rootDir = DEFAULT_ROOT,
  outDir = path.join(rootDir, "dist"),
  env = process.env,
  silent = false
} = {}) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedOut = path.resolve(outDir);

  if (resolvedOut === resolvedRoot) {
    throw new Error("Output directory cannot match project root.");
  }

  fs.rmSync(resolvedOut, { recursive: true, force: true });
  fs.mkdirSync(resolvedOut, { recursive: true });

  let copiedFiles = 0;
  for (const fileName of PUBLIC_FILES) {
    const src = path.join(resolvedRoot, fileName);
    if (!fs.existsSync(src)) {
      throw new Error(`Required public file missing: ${fileName}`);
    }
    fs.copyFileSync(src, path.join(resolvedOut, fileName));
    copiedFiles += 1;
  }

  for (const dirName of PUBLIC_DIRS) {
    const src = path.join(resolvedRoot, dirName);
    if (!fs.existsSync(src)) {
      throw new Error(`Required public directory missing: ${dirName}`);
    }
    copiedFiles += copyDirectoryRecursive(src, path.join(resolvedOut, dirName));
  }

  const envUrl = readFirstSetEnv(env, [
    "SUPABASE_URL",
    "VITE_SUPABASE_URL",
    "PUBLIC_SUPABASE_URL"
  ]);
  const envAnonKey = readFirstSetEnv(env, [
    "SUPABASE_ANON_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "VITE_SUPABASE_ANON_KEY",
    "PUBLIC_SUPABASE_ANON_KEY"
  ]);

  const configOutPath = path.join(resolvedOut, "js", "config", "supabase.config.js");
  const configSource = fs.readFileSync(configOutPath, "utf8");

  let configMode = "source";
  if (envUrl || envAnonKey) {
    const validated = validatePublicSupabasePair(envUrl, envAnonKey, env);
    const updatedSource = injectSupabaseConfigSource(configSource, validated);
    fs.writeFileSync(configOutPath, updatedSource, "utf8");
    configMode = "env";
  } else if (configSource.includes("YOUR_SUPABASE_PROJECT_URL") || configSource.includes("YOUR_SUPABASE_PUBLISHABLE_ANON_KEY")) {
    configMode = "placeholder";
  }

  if (!silent) {
    console.log(`[build-static] Copied ${copiedFiles} public files into ${path.relative(resolvedRoot, resolvedOut) || resolvedOut}.`);
    if (configMode === "env") {
      console.log("[build-static] Injected public SUPABASE_URL and SUPABASE_ANON_KEY from build environment.");
    } else if (configMode === "placeholder") {
      console.warn(
        "[build-static] WARN: SUPABASE_URL / SUPABASE_ANON_KEY are still placeholders; AVERO will boot in local-only mode until configured."
      );
    } else {
      console.log("[build-static] Preserved configured public Supabase values from js/config/supabase.config.js.");
    }
  }

  return {
    outDir: resolvedOut,
    copiedFiles,
    configMode
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  buildStaticSite();
}
