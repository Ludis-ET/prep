const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

async function call(method, url, body) {
  const res = await fetch(`${API_BASE}${url}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `${res.status} ${res.statusText}`);
  return data;
}

export const api = {
  health: () => call("GET", "/api/health"),
  run: (code, fn, tests, tol) => call("POST", "/api/python/run", { code, fn, tests, tol }),
  perf: (code, fn, perf) => call("POST", "/api/python/perf", { code, fn, perf }),
  repos: () => call("GET", "/api/repos"),
  files: id => call("GET", `/api/repos/${id}/files`),
  file: (id, path) => call("GET", `/api/repos/${id}/file?path=${encodeURIComponent(path)}`),
  save: (id, path, content) => call("PUT", `/api/repos/${id}/file`, { path, content }),
  test: (id, suite) => call("POST", `/api/repos/${id}/test`, { suite }),
  reset: id => call("POST", `/api/repos/${id}/reset`),
  aiConfig: () => call("GET", "/api/ai/config"),
  aiModels: (provider, apiKey) => call("POST", "/api/ai/models", { provider, apiKey }),
  aiSave: (provider, apiKey, model) => call("POST", "/api/ai/config", { provider, apiKey, model }),
  aiChat: body => call("POST", "/api/ai/chat", body),
};
