// Local API used by the practice app. Runs only on 127.0.0.1; no dependencies.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAi } from "./ai.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PROJECT_ROOT = path.resolve(ROOT, "..");
const IS_VERCEL = process.env.VERCEL === "1";
const REPOS_DIR = path.join(ROOT, "repos");
const WORK_DIR = IS_VERCEL ? path.join(os.tmpdir(), "oa-prep-workspace") : path.join(ROOT, "workspace");
const RUNNER = path.join(ROOT, "server", "runner.py");
const handleAi = createAi(PROJECT_ROOT);

export const REPOS = {
  "moviedb-search": { dir: "01-moviedb-search", stack: "django", app: "movies", title: "MovieDB: Repair Search" },
  "moviedb-follows": { dir: "02-moviedb-follows", stack: "django", app: "catalog", title: "MovieDB: Repair Follows and Notifications" },
  "workflow-issues": { dir: "03-workflow-issues", stack: "django", app: "issues", title: "Workflow: Repair Issue and Sub-Issue Creation" },
  "review-ratings": { dir: "04-review-ratings", stack: "django", app: "reviews", title: "Reviews and Ratings: Repair Submission and Moderation" },
  "cart-checkout": { dir: "05-cart-checkout", stack: "django", app: "cart", title: "Cart & Checkout: Repair Discounts and Stock Checks" },
  "package-tracker": { dir: "06-package-tracker", stack: "django", app: "tracker", title: "Package Tracking: Repair Checkpoint Scans" },
  "support-desk": { dir: "07-support-desk", stack: "django", app: "tickets", title: "Support Desk: Repair Tickets and Replies" },
  "moviedb-search-node": { dir: "node/01-moviedb-search", stack: "node", app: "tests", title: "MovieDB: Repair Search" },
  "moviedb-follows-node": { dir: "node/02-moviedb-follows", stack: "node", app: "tests", title: "MovieDB: Repair Follows and Notifications" },
  "workflow-issues-node": { dir: "node/03-workflow-issues", stack: "node", app: "tests", title: "Workflow: Repair Issue and Sub-Issue Creation" },
  "review-ratings-node": { dir: "node/04-review-ratings", stack: "node", app: "tests", title: "Reviews and Ratings: Repair Submission and Moderation" },
  "cart-checkout-node": { dir: "node/05-cart-checkout", stack: "node", app: "tests", title: "Cart & Checkout: Repair Discounts and Stock Checks" },
  "package-tracker-node": { dir: "node/06-package-tracker", stack: "node", app: "tests", title: "Package Tracking: Repair Checkpoint Scans" },
  "support-desk-node": { dir: "node/07-support-desk", stack: "node", app: "tests", title: "Support Desk: Repair Tickets and Replies" },
};
const SKIP = new Set(["__pycache__", "db.sqlite3", ".DS_Store", "grader", "node_modules"]);
const JEST = path.join(PROJECT_ROOT, "node_modules", "jest", "bin", "jest.js");
// The in-memory MongoDB binary is cached inside the app, so the Node repos work offline.
const MONGOMS_DIR = path.join(PROJECT_ROOT, "node_modules", ".cache", "mongodb-memory-server");

function pythonBin() {
  const candidates = [
    path.join(ROOT, ".venv", "bin", "python"),
    path.join(ROOT, ".venv", "Scripts", "python.exe"),
  ];
  return candidates.find(p => existsSync(p)) || "python3";
}

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return req.body ? JSON.parse(req.body) : {};
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function run(cmd, args, { cwd = ROOT, input = "", timeoutMs = 10000, env = {} } = {}) {
  return new Promise(resolve => {
    const started = Date.now();
    const child = spawn(cmd, args, { cwd, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", PYTHONUNBUFFERED: "1", ...env } });
    let stdout = "", stderr = "", timedOut = false;
    const cap = 2_000_000;
    child.stdout.on("data", d => { if (stdout.length < cap) stdout += d; });
    child.stderr.on("data", d => { if (stderr.length < cap) stderr += d; });
    const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, timeoutMs);
    child.on("error", err => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: String(err), timedOut, ms: Date.now() - started }); });
    child.on("close", code => { clearTimeout(timer); resolve({ code, stdout, stderr, timedOut, ms: Date.now() - started }); });
    if (input) child.stdin.end(input); else child.stdin.end();
  });
}

function parseRunner(r, limitSec) {
  if (r.timedOut) return { timeout: true, error: `Time limit exceeded: your code ran for more than ${limitSec} s (infinite loop, or far too slow).` };
  const i = r.stdout.lastIndexOf("@@OA_RESULT@@");
  if (i === -1) return { error: (r.stderr || r.stdout || "Python exited without a result.").slice(-6000) };
  return JSON.parse(r.stdout.slice(i + "@@OA_RESULT@@".length));
}

function repoPaths(id) {
  const repo = REPOS[id];
  if (!repo) return null;
  return { repo, pristine: path.join(REPOS_DIR, repo.dir), work: path.join(WORK_DIR, repo.dir) };
}

async function ensureWorkspace(p) {
  if (!existsSync(p.work)) {
    await fs.mkdir(WORK_DIR, { recursive: true });
    await fs.cp(p.pristine, p.work, { recursive: true });
  }
}

async function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name) || entry.name.endsWith(".pyc")) continue;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(abs, base));
    else out.push(path.relative(base, abs).split(path.sep).join("/"));
  }
  return out.sort();
}

function safePath(work, rel) {
  if (typeof rel !== "string" || !rel) return null;
  const abs = path.resolve(work, rel);
  if (!abs.startsWith(work + path.sep)) return null;
  const parts = rel.split("/");
  if (parts.some(x => SKIP.has(x))) return null;
  return abs;
}

const readOnly = rel => rel === "README.md" || /(^|\/)tests\//.test(rel) || rel.startsWith("edge/");

function condense(text, work) {
  const lines = text.split("\n");
  const out = [];
  let skipped = 0;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (ln.startsWith('  File "') && (ln.includes("site-packages") || /\/lib(64)?\/python/.test(ln))) {
      skipped++;
      while (i + 1 < lines.length && lines[i + 1].startsWith("    ")) i++;
      continue;
    }
    if (skipped) { out.push(`  [... ${skipped} framework frame${skipped > 1 ? "s" : ""} hidden ...]`); skipped = 0; }
    out.push(ln);
  }
  return out.join("\n").split(work + path.sep).join("");
}

function parseDjango(output) {
  const tests = [];
  const re = /^(\w+) \(([\w.]+)\)\s*(?:\n[^\n]*?)?\s*\.\.\.\s*(ok|FAIL|ERROR|skipped[^\n]*)\s*$/gm;
  let m;
  while ((m = re.exec(output))) {
    const status = m[3] === "ok" ? "pass" : m[3] === "FAIL" ? "fail" : m[3] === "ERROR" ? "error" : "skip";
    const cls = m[2].split(".").slice(-2, -1)[0] || "";
    tests.push({ name: m[1], cls, id: m[2], status, detail: "" });
  }
  const blocks = output.split(/\n={50,}\n/);
  for (const b of blocks) {
    const h = b.match(/^(FAIL|ERROR): (\w+) \(([\w.]+)\)/);
    if (!h) continue;
    const t = tests.find(x => x.name === h[2] && x.id === h[3]);
    const body = b.split(/\n-{50,}\n(?=Ran \d+ tests?)/)[0];
    if (t) t.detail = body.trim();
  }
  const ran = output.match(/Ran (\d+) tests?/);
  return { tests, ran: ran ? +ran[1] : tests.length, passed: tests.filter(t => t.status === "pass").length, ok: /\nOK\b/.test(output) };
}

const stripAnsi = text => text.replace(/\x1b\[[0-9;]*m/g, "");

// Jest output without framework stack frames and with paths relative to the repo.
function condenseJs(text, work) {
  return stripAnsi(text)
    .split("\n")
    .filter(line => !/^\s+at .*(node_modules|node:internal)/.test(line))
    .join("\n")
    .split(work + path.sep).join("");
}

// Reads Jest's --json report into the same shape as parseDjango().
async function parseJest(file, work) {
  let data;
  try { data = JSON.parse(await fs.readFile(file, "utf8")); } catch { return null; } finally { await fs.rm(file, { force: true }); }
  const tests = [];
  for (const suite of data.testResults) {
    const rel = path.relative(work, suite.name);
    for (const t of suite.assertionResults) {
      tests.push({
        name: t.title,
        cls: t.ancestorTitles.join(" › ") || rel,
        id: `${rel} › ${t.fullName}`,
        status: t.status === "passed" ? "pass" : t.status === "failed" ? "fail" : "skip",
        detail: condenseJs(t.failureMessages.join("\n\n"), work).trim(),
      });
    }
    if (suite.status === "failed" && !suite.assertionResults.length) {
      tests.push({ name: `${rel} could not run`, cls: rel, id: rel, status: "error", detail: condenseJs(suite.message || "", work).trim() });
    }
  }
  return { tests, ran: data.numTotalTests, passed: data.numPassedTests, ok: !!data.success };
}

export async function handleApi(req, res) {
  const origin = process.env.ALLOWED_ORIGIN || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }
  const url = new URL(req.url, "http://localhost");
  const parts = url.pathname.split("/").filter(Boolean); // ["api", ...]
  if (parts[0] !== "api") return false;
  try {
    if (req.method === "GET" && parts[1] === "health") {
      const py = pythonBin();
      const r = await run(py, ["-c", "import sys, django, rest_framework; print(sys.version.split()[0], django.get_version())"], { timeoutMs: 15000 });
      const [pyv, djv] = (r.stdout || "").trim().split(" ");
      return send(res, 200, { ok: r.code === 0, python: pyv || null, django: djv || null, interpreter: py, detail: r.code === 0 ? "" : r.stderr.slice(-500) }), true;
    }

    if (await handleAi(req, res, parts, { readJson, send })) return true;

    if (req.method === "POST" && parts[1] === "python" && (parts[2] === "run" || parts[2] === "perf")) {
      const body = await readJson(req);
      const perf = parts[2] === "perf";
      const limit = perf ? 8 : 12;
      const payload = JSON.stringify({ code: String(body.code || ""), fn: String(body.fn || ""), mode: perf ? "perf" : "tests", tests: body.tests || [], perf: body.perf || "", tol: Number(body.tol) || 0 });
      const r = await run(pythonBin(), ["-I", RUNNER], { input: payload, timeoutMs: limit * 1000 });
      return send(res, 200, { ...parseRunner(r, limit), wallMs: r.ms }), true;
    }

    if (parts[1] === "repos") {
      if (req.method === "GET" && parts.length === 2) {
        const list = await Promise.all(Object.entries(REPOS).map(async ([id, r]) => ({ id, ...r, started: existsSync(path.join(WORK_DIR, r.dir)) })));
        return send(res, 200, list), true;
      }
      const p = repoPaths(parts[2]);
      if (!p) return send(res, 404, { error: "Unknown repo" }), true;
      const action = parts[3];

      if (req.method === "POST" && action === "reset") {
        await fs.rm(p.work, { recursive: true, force: true });
        await ensureWorkspace(p);
        return send(res, 200, { ok: true }), true;
      }
      await ensureWorkspace(p);

      if (req.method === "GET" && action === "files") {
        const files = await listFiles(p.work);
        return send(res, 200, files.map(f => ({ path: f, readOnly: readOnly(f) }))), true;
      }
      if (action === "file") {
        const rel = req.method === "GET" ? url.searchParams.get("path") : (await readJson(req).then(b => { req._body = b; return b.path; }));
        const abs = safePath(p.work, rel);
        if (!abs) return send(res, 400, { error: "Bad path" }), true;
        if (req.method === "GET") {
          if (!existsSync(abs)) return send(res, 404, { error: "Not found" }), true;
          return send(res, 200, { path: rel, content: await fs.readFile(abs, "utf8"), readOnly: readOnly(rel) }), true;
        }
        if (req.method === "PUT") {
          if (readOnly(rel)) return send(res, 403, { error: "This file is read-only, as in the real assessment." }), true;
          await fs.writeFile(abs, String(req._body.content ?? ""), "utf8");
          return send(res, 200, { ok: true, savedAt: Date.now() }), true;
        }
      }
      if (req.method === "POST" && action === "test") {
        const body = await readJson(req);
        const SUITES = { visible: p.repo.app, hidden: "grader", edge: "edge" };
        const suite = SUITES[body.suite] ? body.suite : "visible";
        const label = SUITES[suite];
        if (suite !== "visible") {
          // always run the latest grader/edge tests, even in workspaces created earlier
          await fs.rm(path.join(p.work, label), { recursive: true, force: true });
          await fs.cp(path.join(p.pristine, label), path.join(p.work, label), { recursive: true });
        }
        if (p.repo.stack === "node") {
          const folder = { visible: "tests", hidden: "grader", edge: "edge" }[suite];
          const report = path.join(os.tmpdir(), `oaprep-jest-${process.pid}-${Date.now()}.json`);
          const r = await run(process.execPath, [JEST, `${folder}/`, "--json", `--outputFile=${report}`, "--no-watchman"], {
            cwd: p.work, timeoutMs: 180000, env: { FORCE_COLOR: "0", MONGOMS_DOWNLOAD_DIR: MONGOMS_DIR },
          });
          const parsed = (await parseJest(report, p.work)) || { tests: [], ran: 0, passed: 0, ok: false };
          const output = condenseJs((r.stderr + "\n" + r.stdout).trim(), p.work);
          return send(res, 200, { ...parsed, output, timedOut: r.timedOut, ms: r.ms, suite }), true;
        }
        const r = await run(pythonBin(), ["manage.py", "test", label, "-v", "2", "--noinput", "--buffer"], { cwd: p.work, timeoutMs: 120000 });
        const output = condense((r.stderr + "\n" + r.stdout).trim(), p.work);
        const parsed = parseDjango(output);
        return send(res, 200, { ...parsed, output, timedOut: r.timedOut, ms: r.ms, suite }), true;
      }
      return send(res, 404, { error: "Unknown action" }), true;
    }
    return send(res, 404, { error: "Not found" }), true;
  } catch (err) {
    return send(res, 500, { error: String(err && err.stack || err) }), true;
  }
}
