import { useEffect, useRef, useState } from "react";
import { Send, Settings, Trash2, ClipboardPaste, LoaderCircle, KeyRound, ExternalLink, Bot, Eye } from "lucide-react";
import { api } from "./api.js";
import { usePersist } from "./store.js";
import { Markdown } from "./ui.jsx";

function AiSettings({ cfg, onSaved, onCancel }) {
  const [provider, setProvider] = useState(cfg.provider || "gemini");
  const [key, setKey] = useState("");
  const [models, setModels] = useState(null);
  const [model, setModel] = useState(cfg.model || "");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const p = cfg.providers[provider];
  const keySaved = cfg.hasKey && cfg.provider === provider;

  const pick = id => { setProvider(id); setModels(null); setModel(id === cfg.provider ? cfg.model || "" : ""); setErr(""); };
  const load = async () => {
    setErr(""); setBusy("models");
    try {
      const r = await api.aiModels(provider, key);
      setModels(r.models);
      setModel(m => (r.models.includes(m) ? m : r.suggested || ""));
      if (!r.models.length) setErr("No chat models were found for this key.");
    } catch (e) { setErr(e.message); setModels(null); }
    finally { setBusy(""); }
  };
  const save = async () => {
    setErr(""); setBusy("save");
    try { onSaved(await api.aiSave(provider, key, model)); } catch (e) { setErr(e.message); }
    finally { setBusy(""); }
  };

  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row between"><h4 className="row" style={{ gap: 6 }}><KeyRound size={15} /> Set up the AI assistant</h4>{onCancel && <button className="btn ghost sm" type="button" onClick={onCancel}>Close</button>}</div>
      <p className="small muted">Pick a free service, paste its API key, then load its models. The key is saved only on this computer (in <code>oa-prep-app/.ai-config.json</code>) and never sent to the browser.</p>
      <div className="ai-providers" role="radiogroup" aria-label="AI service">
        {Object.entries(cfg.providers).map(([id, x]) => (
          <label key={id} className={`ai-provider${provider === id ? " on" : ""}`}>
            <input type="radio" name="ai-provider" checked={provider === id} onChange={() => pick(id)} />
            <span><b>{x.label}</b><small>{x.note}</small></span>
          </label>
        ))}
      </div>
      {p.needsKey ? (
        <div className="stack" style={{ gap: 6 }}>
          <a className="small" href={p.keyUrl} target="_blank" rel="noreferrer">Get a free key <ExternalLink size={11} /></a>
          <input className="input" type="password" autoComplete="off" spellCheck={false} value={key} onChange={e => setKey(e.target.value)}
            placeholder={keySaved ? "A key is saved. Paste a new one to replace it." : "Paste your API key"} aria-label="API key" />
        </div>
      ) : <a className="small" href={p.keyUrl} target="_blank" rel="noreferrer">Download Ollama <ExternalLink size={11} /></a>}
      <div className="row">
        <button className="btn sm" type="button" disabled={!!busy || (p.needsKey && !key && !keySaved)} onClick={load}>{busy === "models" ? <LoaderCircle size={14} /> : null} Check key and load models</button>
      </div>
      {models && models.length > 0 && (
        <label className="stack small" style={{ gap: 4 }}>Model
          <select className="input" value={model} onChange={e => setModel(e.target.value)}>{models.map(m => <option key={m} value={m}>{m}</option>)}</select>
          <span className="muted tiny">The first one is a good default. If it says you've hit a limit, try a "flash" or smaller model.</span>
        </label>
      )}
      {err && <div className="callout bad small">{err}</div>}
      <div className="row"><button className="btn primary sm" type="button" disabled={!!busy || !model || !models} onClick={save}>{busy === "save" ? <LoaderCircle size={14} /> : null} Save</button></div>
    </div>
  );
}

function failuresText(res) {
  if (!res || !res.tests) return "";
  const bad = res.tests.filter(t => t.status === "fail" || t.status === "error");
  if (!bad.length) return "";
  let out = "These tests fail:\n```\n";
  for (const t of bad) {
    const block = `${t.status.toUpperCase()}: ${t.name}\n${(t.detail || "").trim().slice(-1500)}\n\n`;
    if (out.length + block.length > 6000) { out += `[... ${bad.length} failing tests in total ...]\n`; break; }
    out += block;
  }
  return `${out.trimEnd()}\n\`\`\`\n`;
}

export function Assistant({ id, stack, files, active, content, res, prompts }) {
  const [cfg, setCfg] = useState(null);
  const [loadErr, setLoadErr] = useState("");
  const [settings, setSettings] = useState(false);
  const [chats, setChats] = usePersist("aiChat", {});
  const [mode, setMode] = usePersist("aiMode", "oa");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const endRef = useRef(null);
  const msgs = chats[id] || [];

  useEffect(() => { api.aiConfig().then(setCfg).catch(e => setLoadErr(e.message)); }, []);
  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: "end" }); }, [msgs.length, busy]);

  if (loadErr) return <div className="callout bad small">The local server didn't answer ({loadErr}). Restart the app with <code>./start.sh</code>.</div>;
  if (!cfg) return <p className="small muted">Loading…</p>;
  if (!cfg.ready || settings) return <AiSettings cfg={cfg} onSaved={c => { setCfg(c); setSettings(false); }} onCancel={cfg.ready ? () => setSettings(false) : null} />;

  const send = async text => {
    const q = (text ?? input).trim();
    if (!q || busy) return;
    const next = [...msgs, { role: "user", content: q }];
    setChats(c => ({ ...c, [id]: next }));
    setInput(""); setErr(""); setBusy(true);
    try {
      const r = await api.aiChat({ mode, stack, messages: next, files: files.map(f => f.path || f), file: active ? { path: active, content } : null });
      setChats(c => ({ ...c, [id]: [...(c[id] || next), { role: "assistant", content: r.reply, ...(r.note ? { note: r.note } : {}) }] }));
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };
  const paste = failuresText(res);

  return (
    <div className="stack ai" style={{ gap: 12 }}>
      <div className="ai-head">
        <span className="small muted ai-who" title={`${cfg.providers[cfg.provider].label} · ${cfg.model}`}><Bot size={15} color="var(--accent)" /><span>{cfg.providers[cfg.provider].label} · <span className="mono tiny">{cfg.model}</span></span></span>
        <span className="ai-tools">
          <button className="btn ghost sm" type="button" title="AI settings" aria-label="AI settings" onClick={() => setSettings(true)}><Settings size={14} /></button>
          <button className="btn ghost sm" type="button" title="Clear this conversation" aria-label="Clear this conversation" disabled={!msgs.length || busy} onClick={() => setChats(c => ({ ...c, [id]: [] }))}><Trash2 size={14} /></button>
        </span>
      </div>
      <div className="seg" role="group" aria-label="Assistant mode">
        <button type="button" aria-pressed={mode === "oa"} onClick={() => setMode("oa")} title="Behaves like the OA's assistant: explains and points, but won't write the fix">OA mode (hints)</button>
        <button type="button" aria-pressed={mode === "tutor"} onClick={() => setMode("tutor")} title="For after your timed attempt: may show and explain full fixes">Tutor mode</button>
      </div>
      <p className="tiny muted"><Eye size={12} style={{ verticalAlign: "-2px" }} /> Sees: <span className="mono">{active || "no open file"}</span> and the file list. Paste test output to share it. In the real OA, evaluators can read this conversation.</p>

      {!msgs.length && (
        <div className="stack" style={{ gap: 8 }}>
          <p className="small">Ask the way you would in the OA: what to look at, why a test fails, where behaviour lives. For example:</p>
          <div className="ai-chips">{prompts.map(x => <button key={x} type="button" className="ai-chip" onClick={() => setInput(x)}>{x}</button>)}</div>
          <div className="callout small">What worked for candidates who passed: run the tests, paste the failing output, and ask <i>where</i> that behaviour lives. Then read that code yourself and make the smallest fix.</div>
        </div>
      )}

      <div className="chat">
        {msgs.map((m, i) => m.role === "user"
          ? <div key={i} className="msg user">{m.content}</div>
          : <div key={i} className="msg bot"><Markdown copy>{m.content}</Markdown>{m.note && <p className="tiny muted" style={{ marginTop: 6 }}>{m.note}</p>}</div>)}
        {busy && <div className="msg bot small muted row" style={{ gap: 6 }}><LoaderCircle size={14} className="spin" /> Thinking…</div>}
        <div ref={endRef} />
      </div>
      {err && <div className="callout bad small">{err}</div>}

      <div className="chat-input stack" style={{ gap: 6 }}>
        <textarea className="input" rows={3} value={input} placeholder="Ask about the open file, a failing test or an error…  (Enter sends, Shift+Enter adds a line)"
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <div className="row between">
          <button className="btn ghost sm" type="button" disabled={!paste} title={paste ? "Add the failing tests from your last run to your message" : "Run the tests first; nothing is failing yet"} onClick={() => setInput(v => (v ? `${v.trimEnd()}\n\n` : "") + paste)}><ClipboardPaste size={14} /> Paste test failures</button>
          <button className="btn primary sm" type="button" disabled={busy || !input.trim()} onClick={() => send()}>{busy ? <LoaderCircle size={14} /> : <Send size={14} />} Send</button>
        </div>
      </div>
    </div>
  );
}
