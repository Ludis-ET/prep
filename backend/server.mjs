// Production server: serves frontend/dist/ and the local API. Offline, localhost only.
import http from "node:http";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handleApi } from "./server/api.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(ROOT, "../frontend/dist");
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 5178);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf",
};

if (!existsSync(path.join(DIST, "index.html"))) {
  console.error("frontend/dist/ is missing. Run `npm run build` once, then `npm start`.");
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) {
    await handleApi(req, res);
    return;
  }
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  let file = path.join(DIST, pathname);
  if (!file.startsWith(DIST)) { res.statusCode = 403; res.end(); return; }
  try {
    const st = await fs.stat(file);
    if (st.isDirectory()) file = path.join(file, "index.html");
  } catch { file = path.join(DIST, "index.html"); }
  try {
    const data = await fs.readFile(file);
    res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
    if (file.includes(`${path.sep}assets${path.sep}`)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.end(data);
  } catch {
    res.statusCode = 404; res.end("Not found");
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}`;
  console.log(`\n  OA Prep is running at ${url}\n  Press Ctrl+C to stop.\n`);
  if (process.argv.includes("--open")) {
    const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
    try { spawn(opener, [url], { stdio: "ignore", detached: true }).unref(); } catch { /* open it manually */ }
  }
});
server.on("error", err => {
  if (err.code === "EADDRINUSE") console.error(`Port ${PORT} is busy. Try: PORT=5179 npm start`);
  else console.error(err);
  process.exit(1);
});
