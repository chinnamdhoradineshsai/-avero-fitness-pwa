/**
 * AVERO — Optional Production-Safe Static File Server (Node.js)
 * By RaynTech
 *
 * Pure zero-dependency static server for local preview or Node.js Web Service
 * deployments when Render Static Site is not used.
 * Strictly blocks access to internal folders (/database, /docs, /tests, /.git)
 * and configuration scripts, sets PWA no-cache rules on sw.js / manifest, and
 * applies recommended browser security headers.
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename));
const PORT = Number(process.env.PORT) || 8080;

const MIME_TYPES = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".json": "application/json; charset=utf-8"
});

const BLOCKED_PREFIXES = [
  "/.git",
  "/database",
  "/docs",
  "/tests",
  "/tools",
  "/dist",
  "/node_modules",
  "/.env",
  "/package.json",
  "/package-lock.json",
  "/render.yaml",
  "/server.js"
];

const SECURITY_HEADERS = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com; connect-src 'self' blob: https://*.supabase.co wss://*.supabase.co; frame-src https://www.youtube-nocookie.com https://www.youtube.com; manifest-src 'self'; worker-src 'self'; base-uri 'self'; form-action 'self'"
});

export function isPathBlocked(cleanUrlPath) {
  const lower = cleanUrlPath.toLowerCase();
  if (lower.includes("..")) return true;
  return BLOCKED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`));
}

export function createAveroServer() {
  return http.createServer((req, res) => {
    const method = req.method || "GET";
    if (method !== "GET" && method !== "HEAD") {
      res.writeHead(405, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method Not Allowed");
      return;
    }

    const rawUrl = (req.url || "/").split("?")[0];
    let decodedPath;
    try {
      decodedPath = decodeURIComponent(rawUrl);
    } catch {
      res.writeHead(400, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Bad Request");
      return;
    }

    if (decodedPath === "/healthz") {
      res.writeHead(200, { ...SECURITY_HEADERS, "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, service: "avero-pwa" }));
      return;
    }

    if (isPathBlocked(decodedPath)) {
      res.writeHead(404, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const relPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
    const resolved = path.resolve(ROOT, relPath);
    if (!resolved.startsWith(ROOT + path.sep) && resolved !== path.join(ROOT, "index.html")) {
      res.writeHead(403, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }

    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      res.writeHead(404, { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    const isNoCache = decodedPath === "/sw.js" || decodedPath === "/manifest.webmanifest" || decodedPath === "/";

    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "Content-Type": mime,
      "Cache-Control": isNoCache ? "no-cache" : "public, max-age=3600"
    });

    if (method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(resolved).pipe(res);
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const server = createAveroServer();
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`AVERO server listening on http://localhost:${PORT}`);
  });
}
