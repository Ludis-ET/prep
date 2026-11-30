import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, Circle, CircleDot, Play, Send, Gauge, RotateCcw, Search, Shuffle, Lightbulb, FileText, BookOpen, LoaderCircle, ChevronDown, ChevronUp, FlaskConical, ShieldAlert } from "lucide-react";
import PROBLEMS from "../data/problems.json";
import { usePersist, getItem, setItem } from "../lib/store.js";
import { api } from "../lib/api.js";
import { go, RichText, Inline, CodeEditor, useCountdown, TimerChip, Confirm } from "../lib/ui.jsx";
import { ProblemViz } from "../lib/viz.jsx";

const short = v => { const t = JSON.stringify(v); return t.length > 700 ? `${t.slice(0, 700)} … (${t.length.toLocaleString()} characters)` : t; };
const withMeta = p => ({
  samples: p.samples.map((t, i) => ({ ...t, group: "sample", name: `Sample ${i + 1}` })),
  edge: (p.edge || []).map(t => ({ ...t, group: "edge" })),
  hidden: p.hidden.map((t, i) => ({ ...t, group: "hidden", name: `Hidden test ${i + 1}` })),
});

const ORDER = { Easy: 0, Medium: 1, Hard: 2 };
const CYCLES = {
  "2027": { label: "2027 cycle", tip: "Reported by intern or new-grad candidates from July 2026 on: the OA season you're in" },
  "2026": { label: "2026", tip: "Reported in 2026 by other roles, before July, or without a stated role" },
  earlier: { label: "Earlier", tip: "Reported before 2026" },
  practice: { label: "Practice", tip: "Classic pattern practice. No 2026–27 Amazon OA report of this exact problem was found" },
};

export function DsaList() {
  const [solved] = usePersist("solved", {});
  const [tried] = usePersist("tried", {});
  const [q, setQ] = usePersist("dsaSearch", "");
  const [diff, setDiff] = usePersist("dsaDiff", "all");
  const [year, setYear] = usePersist("dsaYear", "all");
  const [status, setStatus] = usePersist("dsaStatus", "all");
  const [sort, setSort] = usePersist("dsaSort", "reported");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = PROBLEMS.filter(p => (diff === "all" || p.difficulty === diff)
      && (year === "all" || p.year === year)
      && (status === "all" || (status === "solved" ? solved[p.id] : !solved[p.id]))
      && (!s || (p.title + " " + p.tags.join(" ")).toLowerCase().includes(s)));
    if (sort === "difficulty") l = [...l].sort((a, b) => ORDER[a.difficulty] - ORDER[b.difficulty]);
    if (sort === "az") l = [...l].sort((a, b) => a.title.localeCompare(b.title));
    return l;
  }, [q, diff, year, status, sort, solved]);
  const n = PROBLEMS.filter(p => solved[p.id]).length;

  const mock = () => {
    const pool = PROBLEMS.filter(p => p.difficulty !== "Easy" && !solved[p.id]);
    const src = pool.length ? pool : PROBLEMS;
    const pick = src[Math.floor(Math.random() * src.length)];
    setItem("mockStart", pick.id);
    go(`dsa/${pick.id}`);
  };

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Q1 practice · real Python 3 on your machine</p>
        <div className="row between" style={{ alignItems: "flex-end" }}>
          <h1>{PROBLEMS.length} problems from Amazon OA reports</h1>
          <button className="btn primary" type="button" onClick={mock}><Shuffle size={15} /> Mock Q1 (40 min)</button>
        </div>
        <p className="lede"><b>{PROBLEMS.filter(p => p.year === "2027").length} are from the 2027 cycle</b>: reported by intern and new-grad candidates since July 2026, the same OA season as yours. They're listed first, roughly by how often they were reported. Problems tagged <span className="chip">Practice</span> are classic patterns with no matching Amazon report. Each problem has samples, a named <b>edge-case suite</b> (tiny inputs, duplicates, extremes, larger inputs) and hidden tests, all checked against a brute-force solver where possible, plus a <b>time check</b> at the real OA input sizes. Examples are drawn so you can see the structure. Problems marked <span className="chip">reconstructed</span> had vague or paywalled sources, so the version here is precise.</p>
        <div className="row small muted" style={{ gap: 14 }}><span>{n} of {PROBLEMS.length} solved</span><div className="progress" style={{ flex: "0 1 240px" }}><i style={{ width: `${(100 * n) / PROBLEMS.length}%` }} /></div></div>
      </header>
      <div className="filters">
        <div className="input-icon"><Search size={15} /><input className="input" type="search" placeholder="Search by title or topic: BFS, heap, DP…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search problems" /></div>
        <div className="seg" role="group" aria-label="Difficulty">{["all", "Easy", "Medium", "Hard"].map(d => <button key={d} type="button" aria-pressed={diff === d} onClick={() => setDiff(d)}>{d === "all" ? "All" : d}</button>)}</div>
        <div className="seg" role="group" aria-label="Year">{[["all", "All"], ...Object.entries(CYCLES).map(([k, c]) => [k, c.label])].map(([y, l]) => <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)} title={CYCLES[y] ? CYCLES[y].tip : "Every problem"}>{l} <span className="muted">{y === "all" ? PROBLEMS.length : PROBLEMS.filter(p => p.year === y).length}</span></button>)}</div>
        <div className="seg" role="group" aria-label="Status">{[["all", "All"], ["todo", "To do"], ["solved", "Solved"]].map(([k, l]) => <button key={k} type="button" aria-pressed={status === k} onClick={() => setStatus(k)}>{l}</button>)}</div>
        <select className="input" value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort"><option value="reported">Most reported first</option><option value="difficulty">Easy → Hard</option><option value="az">A → Z</option></select>
      </div>
      <div className="plist">
        {list.map(p => (
          <button key={p.id} type="button" className="prow" onClick={() => go(`dsa/${p.id}`)}>
            <span className={`status-ic${solved[p.id] ? " solved" : tried[p.id] ? " tried" : ""}`}>{solved[p.id] ? <CircleCheck size={20} /> : tried[p.id] ? <CircleDot size={20} /> : <Circle size={20} />}</span>
            <span style={{ minWidth: 0 }}>
              <span className="ttl">{p.title}{p.status === "reconstructed" && <span className="chip">reconstructed</span>}</span>
              <span className="meta"><span className={`chip cycle-${p.year}`} title={(CYCLES[p.year] || {}).tip}>{(CYCLES[p.year] || { label: p.year }).label}</span><span>{p.seen.split(",")[0]}</span><span className="chip accent">{(p.edge || []).length} edge cases</span>{p.tags.map(t => <span key={t} className="chip">{t}</span>)}</span>
            </span>
            <span className={`pill d-${p.difficulty}`}>{p.difficulty}</span>
          </button>
        ))}
        {!list.length && <p className="muted">No problems match these filters.</p>}
      </div>
    </div>
  );
}

function TestCard({ pid, t, x, open, reveal, params }) {
  const [isOpen, setOpen] = useState(open);
  useEffect(() => setOpen(open), [open]);
  const cls = x.ok ? "pass" : x.error ? "error" : "fail";
  const hidden = t.group === "hidden" && !reveal;
  return (
    <div className={`test ${cls}`}>
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={isOpen}>
        <span className="st">{x.ok ? "PASS" : x.error ? "ERROR" : "FAIL"}</span>
        <span className={`case-kind ${t.group}`}>{t.group}</span>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</span>
        <span className="tiny muted num" style={{ marginLeft: "auto" }}>{x.ms} ms</span>{isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {isOpen && (
        <div className="body">
          {!hidden ? (<>
            <div className="kv"><span className="muted">Input</span><pre>{params.map((n, k) => `${n} = ${short(t.args[k])}`).join("\n")}</pre></div>
            <div className="kv"><span className="muted">Expected</span><pre>{short(t.expected)}</pre></div>
          </>) : <p className="tiny muted">Hidden input, as on HackerRank. You only see your own output.</p>}
          {x.error ? <div className="kv"><span className="muted">Error</span><pre>{x.error}</pre></div> : <div className="kv"><span className="muted">Your output</span><pre>{x.got}</pre></div>}
          {x.stdout && <div className="kv"><span className="muted">stdout</span><pre>{x.stdout}</pre></div>}
          {!hidden && !x.ok && <ProblemViz id={pid} args={t.args} expected={t.expected} />}
        </div>
      )}
    </div>
  );
}

function CaseCard({ p, t, onRun, busy }) {
  return (
    <div className="case-card">
      <div className="case-head">
        <span className={`case-kind ${t.group}`}>{t.group === "edge" ? "edge case" : "sample"}</span>
        <b className="small">{t.name}</b>
        <span style={{ flex: 1 }} />
        <button className="btn sm" type="button" disabled={busy} onClick={() => onRun(t)}><Play size={13} /> Run this case</button>
      </div>
      <ProblemViz id={p.id} args={t.args} expected={t.expected} />
      <div className="io">
        <span className="muted">Input</span><pre>{p.params.map((n, k) => `${n} = ${short(t.args[k])}`).join("\n")}</pre>
        <span className="muted">Expected</span><pre>{short(t.expected)}</pre>
      </div>
    </div>
  );
}

export function DsaProblem({ id, dark, env }) {
  const idx = PROBLEMS.findIndex(p => p.id === id);
  const p = PROBLEMS[idx];
  const [codes, setCodes] = usePersist("code", {});
  const [, setSolved] = usePersist("solved", {});
  const [, setTried] = usePersist("tried", {});
  const [revealMap, setReveal] = usePersist("revealHidden", {});
  const [tab, setTab] = useState("desc");
  const [hints, setHints] = useState(0);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null);
  const [perf, setPerf] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const timer = useCountdown();

  useEffect(() => {
    setTab("desc"); setHints(0); setResult(null); setPerf(null); setConfirmReset(false);
    if (getItem("mockStart") === id) { setItem("mockStart", null); timer.start(40); }
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <div className="page"><p>Problem not found. <a href="#dsa">Back to the list</a></p></div>;
  const code = codes[p.id] ?? p.starter;
  const setCode = v => setCodes(c => ({ ...c, [p.id]: v }));
  const reveal = !!revealMap[p.id];

  const suites = withMeta(p);
  async function runTests(mode, only) {
    if (busy) return;
    setBusy(mode); setConsoleOpen(true);
    const tests = only ? [only] : mode === "submit" ? suites.samples.concat(suites.edge, suites.hidden) : mode === "edge" ? suites.edge : suites.samples;
    try {
      const r = await api.run(code, p.fn, tests, p.tolerance);
      setResult({ ...r, mode, tests });
      setTried(t => ({ ...t, [p.id]: true }));
      if (mode === "submit" && r.results && r.results.every(x => x.ok)) setSolved(s => ({ ...s, [p.id]: true }));
    } catch (e) {
      setResult({ error: `Couldn't reach the local runner: ${e.message}. Is \`npm start\` running?`, mode, tests });
    } finally { setBusy(""); }
  }
  async function timeCheck() {
    if (busy) return;
    setBusy("perf"); setConsoleOpen(true);
    try { setPerf(await api.perf(code, p.fn, p.perf)); } catch (e) { setPerf({ error: e.message }); } finally { setBusy(""); }
  }

  const r = result && result.results;
  const passed = r ? r.filter(x => x.ok).length : 0;
  const firstFail = r ? r.findIndex(x => !x.ok) : -1;

  return (
    <div className="ws">
      <div className="ws-bar">
        <button className="btn ghost sm" type="button" onClick={() => go("dsa")}><ChevronLeft size={15} /> Problems</button>
        <span className={`pill d-${p.difficulty}`}>{p.difficulty}</span>
        <h2>{p.title}</h2>
        <span className="spacer" />
        <TimerChip timer={timer} minutes={40} />
        <button className="btn ghost sm" type="button" disabled={idx <= 0} onClick={() => go(`dsa/${PROBLEMS[idx - 1].id}`)} title="Previous problem"><ChevronLeft size={15} /></button>
        <span className="tiny muted num">{idx + 1}/{PROBLEMS.length}</span>
        <button className="btn ghost sm" type="button" disabled={idx >= PROBLEMS.length - 1} onClick={() => go(`dsa/${PROBLEMS[idx + 1].id}`)} title="Next problem"><ChevronRight size={15} /></button>
      </div>
      <div className="split">
        <section className="pane">
          <div className="pane-tabs" role="tablist">
            {[["desc", "Description", FileText], ["cases", `Test cases (${p.samples.length + (p.edge || []).length})`, FlaskConical], ["hints", `Hints (${p.hints.length})`, Lightbulb], ["solution", "Solution", BookOpen]].map(([k, l, I]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><I size={14} />{l}</button>
            ))}
          </div>
          <div className="pane-body">
            {tab === "desc" && (<>
              <div className="row" style={{ gap: 6 }}><span className={`chip cycle-${p.year}`} title={(CYCLES[p.year] || {}).tip}>{(CYCLES[p.year] || { label: p.year }).label}</span>{p.tags.map(t => <span key={t} className="chip">{t}</span>)}{p.status === "reconstructed" && <span className="chip accent">reconstructed</span>}</div>
              <p className="small muted">{p.seen}{p.note ? ` · ${p.note}` : ""}</p>
              <div className="statement"><RichText text={p.statement} /></div>
              {p.examples.map((e, i) => (
                <div key={i} className="example">
                  <div className="example-head">Example {i + 1}</div>
                  {p.samples[i] && <div className="example-viz"><ProblemViz id={p.id} args={p.samples[i].args} expected={p.samples[i].expected} /></div>}
                  <pre>{`Input:  ${e.input}\nOutput: ${e.output}`}</pre>
                  {e.why && <p><Inline text={e.why} /></p>}
                </div>
              ))}
              <div className="stack" style={{ gap: 6 }}><h4>Constraints</h4><ul className="clean small">{p.constraints.map(c => <li key={c}><Inline text={c} /></li>)}</ul></div>
            </>)}
            {tab === "cases" && (<>
              <div className="callout">Edge cases are where most hidden tests fail. Read each one, predict the answer, then run it. Large inputs aren't drawn, but they still check your complexity.</div>
              <div className="group-title"><FlaskConical size={15} /> Samples ({suites.samples.length})</div>
              {suites.samples.map((t, i) => <CaseCard key={"s" + i} p={p} t={t} busy={!!busy} onRun={c => runTests("single", c)} />)}
              <div className="group-title"><ShieldAlert size={15} /> Edge cases ({suites.edge.length})</div>
              {suites.edge.map((t, i) => <CaseCard key={"e" + i} p={p} t={t} busy={!!busy} onRun={c => runTests("single", c)} />)}
              <p className="small muted">Plus {suites.hidden.length} hidden tests that run on Submit.</p>
            </>)}
            {tab === "hints" && (<>
              {p.hints.slice(0, hints).map((h, i) => <div key={i} className="callout"><b>Hint {i + 1}.</b> <Inline text={h} /></div>)}
              {hints < p.hints.length ? <div><button className="btn" type="button" onClick={() => setHints(hints + 1)}><Lightbulb size={15} /> Show hint {hints + 1}</button></div> : <p className="small muted">That's every hint. Check the Solution tab if you're still stuck.</p>}
            </>)}
            {tab === "solution" && (<>
              <div className="callout warn">Try for at least 25 minutes before reading this. Reading a solution isn't the same as being able to write it.</div>
              <p className="small"><b>Complexity:</b> <Inline text={p.complexity} /> <span className="muted">· verified against {p.verified}</span></p>
              <pre className="dark">{p.solution}</pre>
            </>)}
          </div>
        </section>
        <section className="pane">
          <div className="console-bar" style={{ background: "var(--surface)" }}>
            <strong className="small">Python 3</strong>
            <span className="tiny muted">Ctrl/⌘+Enter runs samples · Ctrl/⌘+Shift+Enter submits everything</span>
            <span style={{ flex: 1 }} />
            <button className="btn ghost sm" type="button" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset</button>
          </div>
          {confirmReset && <div style={{ padding: "8px 12px", background: "var(--surface)" }}><Confirm text="Replace your code with the starter stub?" yes="Reset code" onYes={() => { setCode(p.starter); setConfirmReset(false); }} onNo={() => setConfirmReset(false)} /></div>}
          <div className="editor-wrap">
            <CodeEditor value={code} onChange={setCode} dark={dark} onRun={() => runTests("run")} onSubmit={() => runTests("submit")} />
          </div>
          <div className={`console${consoleOpen ? "" : " collapsed"}`}>
            <div className="console-bar">
              <button className="btn ghost sm" type="button" onClick={() => setConsoleOpen(o => !o)}>{consoleOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />} Console</button>
              <span style={{ flex: 1 }} />
              <button className="btn sm" type="button" onClick={timeCheck} disabled={!!busy || env.state === "offline"} title="Runs your code once on a random input at the real OA limits">{busy === "perf" ? <LoaderCircle size={14} className="spin" /> : <Gauge size={14} />} Time check</button>
              <button className="btn sm" type="button" onClick={() => runTests("run")} disabled={!!busy || env.state === "offline"}>{busy === "run" ? <LoaderCircle size={14} /> : <Play size={14} />} Run samples</button>
              <button className="btn sm" type="button" onClick={() => runTests("edge")} disabled={!!busy || env.state === "offline"}>{busy === "edge" ? <LoaderCircle size={14} /> : <ShieldAlert size={14} />} Edge cases ({suites.edge.length})</button>
              <button className="btn primary sm" type="button" onClick={() => runTests("submit")} disabled={!!busy || env.state === "offline"}>{busy === "submit" ? <LoaderCircle size={14} /> : <Send size={14} />} Submit ({suites.samples.length + suites.edge.length + suites.hidden.length})</button>
            </div>
            {consoleOpen && (
              <div className="console-body">
                {env.state === "offline" && <div className="callout bad">The local server isn't running. Start it with <code>npm start</code> in the <code>oa-prep-app</code> folder.</div>}
                {timer.running && timer.left === 0 && <div className="callout warn"><b>Time.</b> In the real OA you'd now move on to the repo question, and you can't come back. Submit what you have.</div>}
                {perf && (perf.error
                  ? <div className="summary bad">Time check: {perf.timeout ? "too slow, more than 8 s at OA input sizes" : "your code raised an error"}</div>
                  : <div className={`summary ${perf.seconds < 2 ? "ok" : "bad"}`}><Gauge size={16} /> Large input at OA limits: {perf.seconds.toFixed(2)} s · {perf.seconds < 2 ? "fast enough" : "likely to time out on HackerRank"}</div>)}
                {perf && perf.error && !perf.timeout && <pre>{perf.error}</pre>}
                {!result && !perf && <p className="small muted">Run the samples or the edge cases to see results here. Submit runs samples, edge cases and hidden tests; passing all of them marks the problem solved.</p>}
                {result && result.error && (<><div className="summary bad">{result.timeout ? "Time limit exceeded" : "Your code didn't run"}</div><pre>{result.error}</pre>{result.stdout && <pre>{result.stdout}</pre>}</>)}
                {r && (<>
                  <div className={`summary ${passed === r.length ? "ok" : "bad"}`}>{passed === r.length ? <CircleCheck size={16} /> : null}{passed} / {r.length} passed{result.mode === "submit" && passed === r.length ? " · solved" : ""}
                    <span className="tiny" style={{ marginLeft: "auto", fontWeight: 500 }}>{["sample", "edge", "hidden"].map(g => { const idx = result.tests.map((t, i) => (t.group === g ? i : -1)).filter(i => i >= 0); return idx.length ? `${g} ${idx.filter(i => r[i].ok).length}/${idx.length}` : null; }).filter(Boolean).join(" · ")}</span>
                  </div>
                  {r.map((x, i) => <TestCard key={i} pid={p.id} t={result.tests[i]} x={x} reveal={reveal} params={p.params} open={i === firstFail} />)}
                  {result.mode === "submit" && !reveal && r.some((x, i) => !x.ok && result.tests[i].group === "hidden") && <div><button className="btn ghost sm" type="button" onClick={() => setReveal(m => ({ ...m, [p.id]: true }))}>Show hidden test inputs (for learning)</button></div>}
                </>)}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
