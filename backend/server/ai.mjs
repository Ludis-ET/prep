// AI assistant for the Repo lab: a thin proxy to a free, OpenAI-compatible chat API.
// The API key is kept in .ai-config.json on this computer; the browser never receives it.
import fs from "node:fs/promises";
import path from "node:path";

export const PROVIDERS = {
  gemini: {
    label: "Google Gemini (free tier)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyUrl: "https://aistudio.google.com/apikey",
    needsKey: true,
    note: "Recommended. Free, no card needed, and available in Ethiopia. Sign in with a Google account and create a key.",
    backup: "gemini-flash-lite-latest",
    prefer: [/^gemini-flash-latest$/, /^gemini-[\d.]+-flash$/, /^gemini-flash-lite-latest$/, /^gemini-[\d.]+-flash-lite$/, /flash/i, /pro/i],
    skip: /embed|imagen|veo|tts|audio|live|image|genie|lyria|aqa|robotics|computer-use|decision|banana|antigravity|deep-research|transcribe|customtools/i,
  },
  groq: {
    label: "Groq (free tier)",
    baseUrl: "https://api.groq.com/openai/v1",
    keyUrl: "https://console.groq.com/keys",
    needsKey: true,
    note: "Free and very fast, with open models. Good backup if Gemini's limit runs out.",
    prefer: [/gpt-oss-120b/i, /llama-3\.3-70b/i, /qwen/i, /llama/i],
    skip: /whisper|tts|guard|embed|audio|vision|compound/i,
  },
  openrouter: {
    label: "OpenRouter (free models)",
    baseUrl: "https://openrouter.ai/api/v1",
    keyUrl: "https://openrouter.ai/keys",
    needsKey: true,
    note: "Only models whose name ends in :free, about 50 requests a day.",
    only: /:free$/,
    prefer: [/coder/i, /deepseek/i, /qwen/i, /llama/i],
    skip: /vision|image|audio/i,
  },
  ollama: {
    label: "Ollama on this computer",
    baseUrl: "http://127.0.0.1:11434/v1",
    keyUrl: "https://ollama.com/download",
    needsKey: false,
    note: "Offline and private, but slow on a laptop without a graphics card. Install Ollama, then run: ollama pull qwen2.5-coder:7b",
    prefer: [/coder/i, /qwen/i, /llama/i],
    skip: /embed/i,
  },
};

const SYSTEM_OA = `You are the AI assistant built into the code-repository task of a timed coding assessment. The user is a candidate practising for it: they must fix bugs in a small __PROJECT__ so that it meets its README and passes its tests, within about 60 minutes.

Help the way the real assessment's assistant does:
- Explain code, trace a request through __LAYERS__, explain error messages and failing tests, point to the file and function where a change is probably needed, and show short syntax examples (a few lines at most).
- Do not write the complete fix, and do not rewrite whole functions or files, even if asked. Give the location, the reason and a hint, and let the candidate type the change. If asked to fix everything or to make the tests pass, say you can't do that here and offer to go through one failing test together.
- Never suggest editing the tests or the README.
- You can see only the file open in the editor and the list of file paths below. If you need another file, ask the candidate to open it; don't guess at code you can't see. Test output reaches you only when the candidate pastes it.
- You can't run code or change files. Never claim that you did.
- Be brief: a few sentences or short bullets. Put code in fenced code blocks.`;

const SYSTEM_TUTOR = `You are a tutor helping a candidate learn from a bug-fixing exercise on a small __PROJECT__. They have finished their timed attempt and want to understand it: the project must meet its README and pass its tests.

- You may show complete fixes, but explain why each change is needed and which __CONCEPTS__ concept it relies on.
- Answer what they ask; don't fix unrelated things.
- Never suggest editing the tests or the README.
- You can see only the file open in the editor and the list of file paths below. If you need another file, ask them to open it; don't guess at code you can't see.
- You can't run code or change files. Never claim that you did.
- Use short paragraphs or bullets, and fenced code blocks for code.`;

const STACKS = {
  django: { project: "Django REST Framework project", layers: "urls.py, views, serializers, services and models", concepts: "Django or DRF" },
  node: {
    project: "Node.js back end (Express 5, Mongoose with MongoDB, Jest and Supertest tests)",
    layers: "the Express routes, controllers, services and Mongoose models",
    concepts: "JavaScript, Express or Mongoose",
  },
};

const clip = (s, n) => {
  s = String(s || "");
  return s.length > n ? `${s.slice(0, n)}\n[... cut: ${s.length - n} more characters ...]` : s;
};

export function createAi(root) {
  const CONFIG = path.join(root, ".ai-config.json");

  async function readConfig() {
    let fileCfg = {};
    try { fileCfg = JSON.parse(await fs.readFile(CONFIG, "utf8")); } catch { /* ignore */ }
    return {
      provider: process.env.AI_PROVIDER || fileCfg.provider || "",
      model: process.env.AI_MODEL || fileCfg.model || "",
      apiKey: process.env.AI_API_KEY || fileCfg.apiKey || "",
    };
  }

  async function writeConfig(cfg) {
    if (process.env.VERCEL === "1") {
      throw new Error("On Vercel, set AI_PROVIDER, AI_MODEL, and AI_API_KEY in your backend project's Environment Variables and redeploy.");
    }
    await fs.writeFile(CONFIG, JSON.stringify(cfg, null, 2), { mode: 0o600 });
    await fs.chmod(CONFIG, 0o600).catch(() => {});
  }

  function publicConfig(cfg) {
    const p = PROVIDERS[cfg.provider];
    return {
      provider: p ? cfg.provider : null,
      model: cfg.model || null,
      hasKey: !!cfg.apiKey,
      ready: !!(p && cfg.model && (cfg.apiKey || !p.needsKey)),
      providers: Object.fromEntries(Object.entries(PROVIDERS).map(([id, x]) => [id, { label: x.label, keyUrl: x.keyUrl, needsKey: x.needsKey, note: x.note }])),
    };
  }

  function explain(p, status, text) {
    const detail = clip(text.replace(/\s+/g, " ").trim(), 300);
    if (status === 401 || status === 403 || /api key not valid|valid api key|invalid api key|api_key_invalid|unauthor/i.test(text)) {
      if (/location is not supported|region/i.test(text)) return `${p.label} isn't available from your location. Choose another provider in AI settings. (${detail})`;
      return `${p.label} rejected the API key. Paste a new key in AI settings. (${detail})`;
    }
    if (status === 404) return `${p.label} doesn't have that model. Choose another one in AI settings. (${detail})`;
    if (status === 429) return `${p.label} is limiting your requests (free tiers allow only so many per minute and per day). Wait a minute and try again, or pick another model or provider in AI settings. (${detail})`;
    if (status >= 500) return `${p.label} is busy or down right now. Try again in a moment. (${detail})`;
    return `${p.label} returned an error ${status}. (${detail})`;
  }

  async function callProvider(p, key, pathname, body) {
    const headers = { "Content-Type": "application/json" };
    if (key) headers.Authorization = `Bearer ${key}`;
    let r;
    try {
      r = await fetch(p.baseUrl + pathname, {
        method: body ? "POST" : "GET",
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(body ? 180000 : 30000),
      });
    } catch (e) {
      if (p === PROVIDERS.ollama) throw new Error("Ollama isn't running on this computer. Install it from ollama.com, start it, and pull a model (for example: ollama pull qwen2.5-coder:7b).");
      if (e && e.name === "TimeoutError") throw new Error(`${p.label} took too long to answer. Try again, or pick a faster model.`);
      throw new Error(`Couldn't reach ${p.label}. Check your internet connection. (${e && e.cause ? e.cause.code || e.cause.message : e.message})`);
    }
    const text = await r.text();
    if (!r.ok) { const err = new Error(explain(p, r.status, text)); err.status = r.status; throw err; }
    try { return JSON.parse(text); } catch { throw new Error(`${p.label} sent a reply that isn't JSON.`); }
  }

  async function listModels(providerId, key) {
    const p = PROVIDERS[providerId];
    if (!p) throw new Error("Unknown provider.");
    if (p.needsKey && !key) throw new Error("Paste your API key first.");
    const data = await callProvider(p, key, "/models");
    let ids = (data.data || data.models || []).map(m => String(m.id || m.name || "").replace(/^models\//, "")).filter(Boolean);
    if (p.only) ids = ids.filter(id => p.only.test(id));
    ids = [...new Set(ids.filter(id => !p.skip || !p.skip.test(id)))].sort();
    const rank = id => { const i = p.prefer.findIndex(re => re.test(id)); return i < 0 ? p.prefer.length : i; };
    const version = id => { const m = id.match(/(\d+(?:\.\d+)?)/); return m ? parseFloat(m[1]) : 0; };
    ids.sort((a, b) => rank(a) - rank(b) || version(b) - version(a) || a.localeCompare(b));
    return { models: ids, suggested: ids[0] || null };
  }

  async function chat(body) {
    const cfg = await readConfig();
    const p = PROVIDERS[cfg.provider];
    if (!p || !cfg.model || (p.needsKey && !cfg.apiKey)) throw new Error("Set up the assistant first in AI settings.");
    const files = Array.isArray(body.files) ? body.files.slice(0, 300).map(String) : [];
    const file = body.file && typeof body.file.path === "string" ? body.file : null;
    let context = `\n\n## Files in the repo\n${files.map(f => `- ${f}`).join("\n") || "(not available)"}`;
    context += file
      ? `\n\n## File open in the editor: ${file.path}\n\`\`\`${file.path.endsWith(".py") ? "python" : file.path.endsWith(".js") ? "javascript" : ""}\n${clip(file.content, 60000)}\n\`\`\``
      : "\n\n## File open in the editor\n(none)";
    const history = (Array.isArray(body.messages) ? body.messages : [])
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-20)
      .map(m => ({ role: m.role, content: clip(m.content, 12000) }));
    if (!history.length || history[history.length - 1].role !== "user") throw new Error("Type a question first.");
    const stack = STACKS[body.stack] || STACKS.django;
    const system = (body.mode === "tutor" ? SYSTEM_TUTOR : SYSTEM_OA)
      .replaceAll("__PROJECT__", stack.project)
      .replaceAll("__LAYERS__", stack.layers)
      .replaceAll("__CONCEPTS__", stack.concepts) + context;
    const data = await complete(cfg, p, [{ role: "system", content: system }, ...history]);
    const msg = data.choices && data.choices[0] && data.choices[0].message;
    let reply = msg && msg.content;
    if (Array.isArray(reply)) reply = reply.map(x => (typeof x === "string" ? x : x.text || "")).join("");
    if (!reply || !String(reply).trim()) throw new Error(`${p.label} sent an empty answer${data.choices && data.choices[0] && data.choices[0].finish_reason ? ` (${data.choices[0].finish_reason})` : ""}. Try again or rephrase.`);
    const used = data._usedModel || cfg.model;
    return { reply: String(reply).trim(), model: used, provider: p.label, note: used !== cfg.model ? `${cfg.model} was busy, so ${used} answered.` : "" };
  }

  // Calls the chat endpoint.
  // - Retired model whose replacement the provider names ("... use models/gemini-3.8-flash ..."):
  //   switch to the replacement and remember it.
  // - Model busy (503) or rate-limited (429): answer this one question with the provider's
  //   lighter backup model, if it has one.
  async function complete(cfg, p, messages) {
    const ask = model => callProvider(p, cfg.apiKey, "/chat/completions", { model, messages });
    try {
      return await ask(cfg.model);
    } catch (e) {
      const m = /use (?:models\/)?([a-z][\w.]*-[\w.-]*\w)/i.exec(e.message || "");
      if (e.status === 404 && m && m[1] !== cfg.model) {
        cfg.model = m[1];
        const data = await ask(cfg.model);
        await writeConfig(cfg);
        return data;
      }
      if ((e.status === 503 || e.status === 429) && p.backup && p.backup !== cfg.model) {
        const data = await ask(p.backup);
        data._usedModel = p.backup;
        return data;
      }
      throw e;
    }
  }

  // Returns true when it handled the request.
  return async function handleAi(req, res, parts, { readJson, send }) {
    if (parts[1] !== "ai") return false;
    const action = parts[2];
    try {
      if (req.method === "GET" && action === "config") return send(res, 200, publicConfig(await readConfig())), true;
      if (req.method === "POST" && action === "models") {
        const body = await readJson(req);
        const cfg = await readConfig();
        const key = String(body.apiKey || "").trim() || (body.provider === cfg.provider ? cfg.apiKey : "");
        return send(res, 200, await listModels(body.provider, key)), true;
      }
      if (req.method === "POST" && action === "config") {
        const body = await readJson(req);
        const cfg = await readConfig();
        if (!PROVIDERS[body.provider]) return send(res, 400, { error: "Unknown provider." }), true;
        const key = String(body.apiKey || "").trim() || (body.provider === cfg.provider ? cfg.apiKey || "" : "");
        const next = { provider: body.provider, model: String(body.model || "").trim(), apiKey: PROVIDERS[body.provider].needsKey ? key : "" };
        if (!next.model) return send(res, 400, { error: "Choose a model first." }), true;
        await complete(next, PROVIDERS[next.provider], [{ role: "user", content: "Reply with the single word OK." }]);
        await writeConfig(next);
        return send(res, 200, publicConfig(next)), true;
      }
      if (req.method === "POST" && action === "chat") return send(res, 200, await chat(await readJson(req))), true;
      return send(res, 404, { error: "Unknown AI action" }), true;
    } catch (e) {
      return send(res, 400, { error: e.message || String(e) }), true;
    }
  };
}
