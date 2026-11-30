import { ChevronLeft, ChevronRight, RotateCcw, CircleCheck, CircleX } from "lucide-react";
import CONTENT from "../data/content.json";
import { usePersist } from "../lib/store.js";

const Q = CONTENT.quick;

export default function Quick() {
  const [ans, setAns] = usePersist("quick", {});
  const [rawI, setI] = usePersist("quickIndex", 0);
  const i = Math.min(Math.max(0, rawI), Q.length - 1);
  const q = Q[i];
  const picked = ans[i];
  const correct = Object.entries(ans).filter(([k, v]) => Q[k] && Q[k].answer === v).length;

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Q2 practice · {Q.length} snippets</p>
        <h1>Quick-fire Django bugs</h1>
        <p className="lede">Short snippets, each a bug type that 2026 candidates described or that hidden tests commonly check. Read the symptom and pick the fix.</p>
      </header>
      <div className="row between">
        <div className="dots" aria-label="Questions">
          {Q.map((x, k) => (
            <button key={k} type="button" className={`${k === i ? "cur " : ""}${ans[k] === undefined ? "" : ans[k] === x.answer ? "good" : "badd"}`} onClick={() => setI(k)} aria-label={`Question ${k + 1}`}>{k + 1}</button>
          ))}
        </div>
        <span className="small muted num">{correct} correct · {Object.keys(ans).length}/{Q.length} answered</span>
      </div>
      <div className="card stack">
        <h3>{i + 1}. {q.title}</h3>
        <pre className="dark">{q.code}</pre>
        <p><b>Symptom:</b> {q.symptom}</p>
        <div className="opts">
          {q.options.map((o, k) => {
            let cls = "";
            if (picked !== undefined) { if (k === q.answer) cls = " right"; else if (k === picked) cls = " wrong"; }
            return (
              <button key={k} type="button" className={`opt${cls}`} disabled={picked !== undefined} onClick={() => setAns(a => ({ ...a, [i]: k }))}>
                <span className="key">{String.fromCharCode(65 + k)}</span><span>{o}</span>
              </button>
            );
          })}
        </div>
        {picked !== undefined && (
          <div className={`callout ${picked === q.answer ? "ok" : "bad"} row`} style={{ alignItems: "flex-start", gap: 8 }}>
            {picked === q.answer ? <CircleCheck size={17} color="var(--ok)" /> : <CircleX size={17} color="var(--bad)" />}
            <span><b>{picked === q.answer ? "Correct." : "Not quite."}</b> {q.explain}</span>
          </div>
        )}
        <div className="row between">
          <button className="btn ghost sm" type="button" onClick={() => { setAns({}); setI(0); }}><RotateCcw size={14} /> Reset all</button>
          <div className="row">
            <button className="btn" type="button" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={15} /> Previous</button>
            <button className="btn primary" type="button" disabled={i === Q.length - 1} onClick={() => setI(i + 1)}>Next <ChevronRight size={15} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
