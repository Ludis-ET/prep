import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, FileCode2, FileText, Folder, FolderOpen, Lock, X, Play, Send, RotateCcw, LoaderCircle, CircleCheck, CircleX, BookOpen, FlaskConical, Lightbulb, MessagesSquare, Terminal, FolderGit2, ShieldAlert } from "lucide-react";
import DRILLS from "../data/drills.json";
import { api } from "../lib/api.js";
import { usePersist } from "../lib/store.js";
import { go, Markdown, CodeEditor, useCountdown, TimerChip, Confirm } from "../lib/ui.jsx";
import { Assistant } from "../lib/assistant.jsx";

const INFO = Object.fromEntries(DRILLS.map(d => [d.id, d]));
const SOURCE_TIP = {
  "2027": "Reported by intern or new-grad candidates from July 2026 on: the OA season you're in",
  listed: "The task title and its main rules come from a prep site's list of reported tasks; no date or role given",
  practice: "Not from a specific report. Built to drill the same bug types",
};
const SOURCE_CLASS = { "2027": "cycle-2027", listed: "cycle-2026", practice: "cycle-practice" };
const STACKS = {
  django: { label: "Django", eyebrow: "real Django + Django REST Framework", test: d => `python manage.py test ${d.app}` },
  node: { label: "Node.js", eyebrow: "real Node.js · Express · Mongoose · Jest", test: () => "npm test" },
};
export const stackOf = d => d.stack || "django";

export function RepoHome({ env }) {
  const [results] = usePersist("repoResults", {});
  const [stack, setStack] = usePersist("repoStack", "django");
  const drills = DRILLS.filter(d => stackOf(d) === stack);
  const reported = drills.filter(d => d.source && d.source.kind !== "practice").length;
  const [confirm, setConfirm] = useState(null);
  const [msg, setMsg] = useState("");
  const reset = async id => {
    setConfirm(null);
    try { await api.reset(id); setMsg(`${INFO[id].title} is back to its original buggy state.`); } catch (e) { setMsg(`Reset failed: ${e.message}`); }
  };
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Q2 practice · {STACKS[stack].eyebrow}</p>
        <h1>Repo lab</h1>
        <p className="lede">{drills.length} runnable {STACKS[stack].label} repos: {reported} based on tasks candidates reported, {drills.length - reported} built to drill the same bug types. Each has a README spec, seeded backend bugs, 6 visible tests, a readable edge-case suite and a hidden grader. Work exactly as in the OA: read the README, run the tests, trace each failure, fix it, run again. Your edits are saved in <code>oa-prep-app/workspace/</code>.</p>
      </header>
      <div className="row between">
        <div className="seg" role="group" aria-label="Stack">
          {Object.entries(STACKS).map(([k, s]) => <button key={k} type="button" aria-pressed={stack === k} onClick={() => setStack(k)}>{s.label} <span className="muted">{DRILLS.filter(d => stackOf(d) === k).length}</span></button>)}
        </div>
        <span className="small muted">{stack === "node" ? "Same tasks and rules, rebuilt the way an Express + Mongoose codebase is written, with bugs JavaScript developers actually make." : "Pick the stack you'll choose in the OA; it's locked once you start."}</span>
      </div>
      {env.state === "offline" && <div className="offline-banner">The local server isn't running. Start it with <code>npm start</code> in the <code>oa-prep-app</code> folder.</div>}
      {msg && <div className="callout ok">{msg}</div>}
      <div className="stack">
        {drills.map((d, i) => {
          const r = results[d.id] || {};
          const v = r.visible, h = r.hidden, e = r.edge;
          return (
            <div key={d.id} className="card repo-card">
              <div className="row between">
                <div className="row"><span className="chip accent mono">0{i + 1}</span><h3>{d.title}</h3>{d.source && <span className={`chip ${SOURCE_CLASS[d.source.kind]}`} title={SOURCE_TIP[d.source.kind]}>{d.source.label}</span>}</div>
                <div className="row">
                  <button className="btn ghost sm" type="button" onClick={() => setConfirm(d.id)}><RotateCcw size={14} /> Fresh start</button>
                  <button className="btn primary" type="button" onClick={() => go(`repo/${d.id}`)}>Open workspace <ChevronRight size={15} /></button>
                </div>
              </div>
              <p className="small muted">{d.basis}</p>
              <div className="repo-meta">
                <span><b className="num">{d.bugs.length}</b> seeded bugs</span>
                <span>Visible tests: {v ? <b className="num" style={{ color: v.passed === v.total ? "var(--ok)" : "var(--ink)" }}>{v.passed}/{v.total}</b> : "not run yet"}</span>
                <span>Edge cases: {e ? <b className="num" style={{ color: e.passed === e.total ? "var(--ok)" : "var(--ink)" }}>{e.passed}/{e.total}</b> : "not run yet"}</span>
                <span>Hidden grader: {h ? <b className="num" style={{ color: h.passed === h.total ? "var(--ok)" : "var(--ink)" }}>{h.passed}/{h.total}</b> : "not run yet"}</span>
                <span className="mono">{STACKS[stackOf(d)].test(d)}</span>
              </div>
              {confirm === d.id && <Confirm text="Throw away your edits in this repo and restore the original buggy code?" yes="Restore original" onYes={() => reset(d.id)} onNo={() => setConfirm(null)} />}
            </div>
          );
        })}
      </div>
      <div className="card flat stack">
        <h3>How to get the most out of it</h3>
        <ol className="clean small">
          <li>Click <b>Start 60:00</b> in the workspace before you read anything.</li>
          <li>Don't open the Fixes tab until the timer ends. It mirrors the real thing, where you'd have nothing to check against.</li>
          <li>When the visible tests are green, run <b>Edge cases</b>: they're readable in the <code>edge/</code> folder and show exactly which README rule you missed.</li>
          <li>Then read the README once more and press <b>Submit hidden tests</b>.</li>
          <li>Use <b>Fresh start</b> to redo a repo a day later. A second clean run is the best proof you've learned the patterns.</li>
        </ol>
      </div>
    </div>
  );
}

function buildTree(files) {
  const root = { dirs: {}, files: [] };
  for (const f of files) {
    const parts = f.path.split("/");
    let node = root;
    parts.slice(0, -1).forEach((p, i) => {
      node.dirs[p] = node.dirs[p] || { dirs: {}, files: [], path: parts.slice(0, i + 1).join("/") };
      node = node.dirs[p];
    });
    node.files.push(f);
  }
  return root;
}

function Tree({ node, depth, open, toggle, active, onOpen }) {
  return (<>
    {Object.keys(node.dirs).sort().map(name => {
      const d = node.dirs[name]; const isOpen = open[d.path] !== false && !(open[d.path] === undefined && name === "migrations");
      return (
        <div key={d.path}>
          <button type="button" className="tree-item" style={{ paddingLeft: 8 + depth * 12 }} onClick={() => toggle(d.path, !isOpen)}>
            {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}{isOpen ? <FolderOpen size={14} /> : <Folder size={14} />}{name}
          </button>
          {isOpen && <Tree node={d} depth={depth + 1} open={open} toggle={toggle} active={active} onOpen={onOpen} />}
        </div>
      );
    })}
    {node.files.sort((a, b) => a.path.localeCompare(b.path)).map(f => (
      <button key={f.path} type="button" className={`tree-item${active === f.path ? " active" : ""}`} style={{ paddingLeft: 21 + depth * 12 }} onClick={() => onOpen(f.path)}>
        {f.path.endsWith(".md") ? <FileText size={14} /> : <FileCode2 size={14} />}{f.path.split("/").pop()}{f.readOnly && <Lock size={12} className="lock" />}
      </button>
    ))}
  </>);
}

function TestResults({ res, busy }) {
  const [openIdx, setOpenIdx] = useState(null);
  const [raw, setRaw] = useState(false);
  useEffect(() => { setOpenIdx(res && res.tests ? res.tests.findIndex(t => t.status !== "pass") : null); setRaw(false); }, [res]);
  if (busy) return <div className="summary info"><LoaderCircle size={16} /> Running Django tests…</div>;
  if (!res) return <p className="small muted">No run yet. <b>Run tests</b> runs the 6 visible tests, the same as the OA's Run Tests button. <b>Edge cases</b> runs the readable edge suite in <code>edge/</code>. <b>Submit hidden tests</b> runs the grader suite.</p>;
  if (res.error) return <><div className="summary bad">Couldn't run the tests</div><pre>{res.error}</pre></>;
  const total = res.tests.length || res.ran;
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className={`summary ${res.passed === total && total > 0 ? "ok" : "bad"}`}>{res.passed === total && total > 0 ? <CircleCheck size={16} /> : <CircleX size={16} />}{res.suite === "hidden" ? "Hidden grader" : res.suite === "edge" ? "Edge cases" : "Visible tests"}: {res.passed} / {total} passed<span className="tiny" style={{ marginLeft: "auto", fontWeight: 500 }}>{(res.ms / 1000).toFixed(1)} s</span></div>
      {res.timedOut && <div className="callout bad">The test run took over 2 minutes and was stopped. Look for an infinite loop.</div>}
      {res.tests.map((t, i) => (
        <div key={t.id} className={`test ${t.status}`}>
          <button type="button" onClick={() => setOpenIdx(openIdx === i ? null : i)} aria-expanded={openIdx === i}>
            <span className="st">{t.status === "pass" ? "PASS" : t.status.toUpperCase()}</span>
            <span className="mono tiny" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{t.name}</span>
            {t.status !== "pass" && (openIdx === i ? <ChevronDown size={14} style={{ marginLeft: "auto" }} /> : <ChevronRight size={14} style={{ marginLeft: "auto" }} />)}
          </button>
          {openIdx === i && t.detail && <div className="body"><pre style={{ maxHeight: 360 }}>{t.detail}</pre></div>}
        </div>
      ))}
      {!res.tests.length && <pre>{res.output}</pre>}
      <div><button className="btn ghost sm" type="button" onClick={() => setRaw(r => !r)}><Terminal size={14} /> {raw ? "Hide" : "Show"} raw output</button></div>
      {raw && <pre style={{ maxHeight: 420 }}>{res.output}</pre>}
    </div>
  );
}

export function RepoIde({ id, dark, env }) {
  const info = INFO[id];
  const [files, setFiles] = useState([]);
  const [readme, setReadme] = useState("");
  const [docs, setDocs] = useState({});          // path -> {content, saved, readOnly}
  const [tabs, setTabs] = useState([]);
  const [active, setActive] = useState(null);
  const [open, setOpen] = useState({});
  const [side, setSide] = useState("readme");
  const [busy, setBusy] = useState("");
  const [res, setRes] = useState(null);
  const [saveState, setSaveState] = useState("");
  const [error, setError] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [, setResults] = usePersist("repoResults", {});
  const [revealed, setRevealed] = usePersist("repoReveal", {});
  const timers = useRef({});
  const docsRef = useRef(docs);
  docsRef.current = docs;
  const timer = useCountdown();

  const openFile = useCallback(async path => {
    setTabs(t => (t.includes(path) ? t : [...t, path]));
    setActive(path);
    if (!docsRef.current[path]) {
      try {
        const f = await api.file(id, path);
        setDocs(d => ({ ...d, [path]: { content: f.content, saved: f.content, readOnly: f.readOnly } }));
      } catch (e) { setError(e.message); }
    }
  }, [id]);

  const load = useCallback(async () => {
    setError(""); setDocs({}); setTabs([]); setActive(null); setRes(null);
    try {
      const list = await api.files(id);
      setFiles(list);
      const rd = await api.file(id, "README.md");
      setReadme(rd.content);
      const first = info && info.files[1] && list.some(f => f.path === info.files[1].path) ? info.files[1].path : list.find(f => f.path.endsWith(".py"))?.path;
      if (first) openFile(first);
    } catch (e) { setError(e.message); }
  }, [id, info, openFile]);

  useEffect(() => { if (info) load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback(async path => {
    const doc = docsRef.current[path];
    if (!doc || doc.readOnly || doc.content === doc.saved) return;
    setSaveState("Saving…");
    try {
      await api.save(id, path, doc.content);
      setDocs(d => ({ ...d, [path]: { ...d[path], saved: doc.content } }));
      setSaveState("All changes saved");
    } catch (e) { setSaveState(`Save failed: ${e.message}`); }
  }, [id]);

  const flushAll = async () => {
    Object.values(timers.current).forEach(clearTimeout);
    timers.current = {};
    await Promise.all(Object.keys(docsRef.current).map(save));
  };

  const onChange = (path, value) => {
    setDocs(d => ({ ...d, [path]: { ...d[path], content: value } }));
    setSaveState("Unsaved changes");
    clearTimeout(timers.current[path]);
    timers.current[path] = setTimeout(() => save(path), 600);
  };

  const closeTab = async path => {
    await save(path);
    setTabs(t => {
      const next = t.filter(x => x !== path);
      if (active === path) setActive(next[next.length - 1] || null);
      return next;
    });
  };

  const runTests = async suite => {
    if (busy) return;
    setBusy(suite); setSide("tests");
    await flushAll();
    try {
      const r = await api.test(id, suite);
      setRes(r);
      setResults(all => ({ ...all, [id]: { ...(all[id] || {}), [suite]: { passed: r.passed, total: r.tests.length || r.ran, at: Date.now() } } }));
    } catch (e) { setRes({ error: e.message }); }
    finally { setBusy(""); }
  };

  const doReset = async () => {
    setConfirmReset(false);
    Object.values(timers.current).forEach(clearTimeout);
    timers.current = {};
    try { await api.reset(id); await load(); setRevealed(r => ({ ...r, [id]: {} })); } catch (e) { setError(e.message); }
  };

  const tree = useMemo(() => buildTree(files), [files]);
  if (!info) return <div className="page"><p>Unknown repo. <a href="#repo">Back</a></p></div>;
  const doc = active ? docs[active] : null;
  const dirty = Object.values(docs).some(d => d.content !== d.saved);
  const rev = revealed[id] || {};
  const lang = p => (p.endsWith(".md") ? "markdown" : p.endsWith(".json") ? "json" : p.endsWith(".js") ? "javascript" : "python");

  return (
    <div className="ws">
      <div className="ws-bar">
        <button className="btn ghost sm" type="button" onClick={async () => { await flushAll(); go("repo"); }}><ChevronLeft size={15} /> Repos</button>
        <FolderGit2 size={17} color="var(--accent)" />
        <h2>{info.title}</h2>
        <span className="spacer" />
        <TimerChip timer={timer} minutes={60} />
        <button className="btn ghost sm" type="button" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset repo</button>
        <button className="btn sm" type="button" disabled={!!busy || env.state === "offline"} onClick={() => runTests("visible")}>{busy === "visible" ? <LoaderCircle size={14} /> : <Play size={14} />} Run tests</button>
        <button className="btn sm" type="button" disabled={!!busy || env.state === "offline"} onClick={() => runTests("edge")}>{busy === "edge" ? <LoaderCircle size={14} /> : <ShieldAlert size={14} />} Edge cases</button>
        <button className="btn primary sm" type="button" disabled={!!busy || env.state === "offline"} onClick={() => runTests("hidden")}>{busy === "hidden" ? <LoaderCircle size={14} /> : <Send size={14} />} Submit hidden tests</button>
      </div>
      <div className="ide">
        <aside className="explorer">
          <h5>Explorer · {info.dir}</h5>
          <Tree node={tree} depth={0} open={open} toggle={(p, v) => setOpen(o => ({ ...o, [p]: v }))} active={active} onOpen={openFile} />
          <p className="tiny muted" style={{ padding: "12px 8px 0" }}><Lock size={11} /> README, tests and <code>edge/</code> are read-only, as in the OA. The hidden <code>grader/</code> folder isn't shown.</p>
        </aside>
        <section className="center">
          {confirmReset && <div style={{ padding: 10, background: "var(--surface)" }}><Confirm text="Discard all your edits in this repo and restore the original buggy code?" yes="Reset repo" onYes={doReset} onNo={() => setConfirmReset(false)} /></div>}
          {error && <div className="callout bad" style={{ margin: 10 }}>{error}{env.state === "offline" ? " · Start the server with npm start." : ""}</div>}
          <div className="tabs-bar">
            {tabs.map(t => {
              const d = docs[t]; const isDirty = d && d.content !== d.saved;
              return (
                <div key={t} className={`ftab${active === t ? " active" : ""}`} role="button" tabIndex={0} onClick={() => setActive(t)} onKeyDown={e => e.key === "Enter" && setActive(t)} title={t}>
                  {t.split("/").pop()}{isDirty ? " ●" : ""}{d && d.readOnly && <Lock size={11} />}
                  <button className="x" type="button" aria-label={`Close ${t}`} onClick={e => { e.stopPropagation(); closeTab(t); }}><X size={12} /></button>
                </div>
              );
            })}
          </div>
          <div className="editor-wrap">
            {doc ? <CodeEditor key={active} value={doc.content} lang={lang(active)} readOnly={doc.readOnly} dark={dark}
              onChange={v => onChange(active, v)} onSave={() => save(active)} onRun={() => runTests("visible")} />
              : <div className="empty"><FileCode2 size={28} /><span>Open a file from the explorer.</span></div>}
          </div>
          <div className="editor-status">
            <span className="mono">{active || "no file"}</span>
            {doc && doc.readOnly && <span>read-only</span>}
            <span style={{ marginLeft: "auto" }}>{dirty ? "Unsaved changes" : saveState || "Autosave on"}</span>
            <span>Ctrl/⌘+S save · Ctrl/⌘+Enter run tests</span>
          </div>
        </section>
        <aside className="side">
          <div className="pane-tabs" role="tablist">
            {[["readme", "README", BookOpen], ["tests", "Tests", FlaskConical], ["fixes", "Fixes", Lightbulb], ["ai", "AI assistant", MessagesSquare]].map(([k, l, I]) => (
              <button key={k} type="button" role="tab" aria-selected={side === k} onClick={() => setSide(k)}><I size={14} />{l}</button>
            ))}
          </div>
          <div className="pane-body" style={{ padding: "16px 16px 40px" }}>
            {side === "readme" && (readme ? <Markdown>{readme}</Markdown> : <p className="small muted">Loading README…</p>)}
            {side === "tests" && <TestResults res={res} busy={busy} />}
            {side === "fixes" && (<>
              <div className="callout warn">Spoilers. Use this after your timed attempt, or reveal one hint when you're truly stuck.</div>
              {info.bugs.map((b, i) => {
                const st = rev[i] || 0;
                const set = v => setRevealed(r => ({ ...r, [id]: { ...(r[id] || {}), [i]: v } }));
                return (
                  <div key={i} className={`bug${st ? " revealed" : ""}`}>
                    <div className="row between"><b className="small">Bug {i + 1}{st >= 1 ? `: ${b.title}` : ""}</b>{b.test.startsWith("hidden") && <span className="chip">hidden test</span>}</div>
                    {st === 0 && <div className="row"><button className="btn sm" type="button" onClick={() => set(1)}>Hint</button></div>}
                    {st >= 1 && <p className="small muted">In <code>{b.file}</code> (line {b.lines.join(", ")}) · caught by <code>{b.test}</code></p>}
                    {st === 1 && <div className="row"><button className="btn sm" type="button" onClick={() => openFile(b.file)}>Open {b.file.split("/").pop()}</button><button className="btn sm" type="button" onClick={() => set(2)}>Show fix</button></div>}
                    {st >= 2 && (<><p className="small">{b.why}</p><pre>{b.fix}</pre></>)}
                  </div>
                );
              })}
            </>)}
            {side === "ai" && <Assistant id={id} stack={stackOf(info)} files={files} active={active} content={doc ? doc.content : ""} res={res} prompts={info.prompts} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
