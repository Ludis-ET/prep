import { ChevronLeft, ChevronRight, ThumbsUp, ThumbsDown, RotateCcw } from "lucide-react";
import CONTENT from "../data/content.json";
import { usePersist } from "../lib/store.js";

const SIM = CONTENT.sim;

export default function Simulation() {
  const [all, setAll] = usePersist("sim", {});
  const [rawI, setI] = usePersist("simIndex", 0);
  const i = Math.min(Math.max(0, rawI), SIM.length - 1);
  const s = SIM[i];
  const mine = all[i] || {};
  const revealed = !!mine.revealed;
  const ratings = s.options.map(o => o[1]);
  const best = Math.max(...ratings), worst = Math.min(...ratings);
  const update = patch => setAll(a => ({ ...a, [i]: { ...(a[i] || {}), ...patch } }));
  const grade = k => {
    const m = all[k];
    if (!m || !m.revealed) return "";
    const r = SIM[k].options.map(o => o[1]);
    return r[m.most] === Math.max(...r) && r[m.least] === Math.min(...r) ? "good" : "badd";
  };

  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Work simulation · about 45 minutes in the OA</p>
        <h1>Think like an Amazon SDE on a busy day</h1>
        <p className="lede">You'll see messages from teammates and managers, logs to read, and design decisions about a product. For each one you rate or choose responses. The best answer usually protects the customer, uses data, takes ownership, communicates early and stays practical.</p>
      </header>

      <div className="grid">
        <div className="card stack small"><h4>Usually best</h4><ul className="clean"><li>Customer impact first, backed by evidence</li><li>Own it across team lines; loop in the owner</li><li>Communicate early, with options</li><li>Reversible? Act now. Irreversible? Gather data first.</li><li>Simple, frugal, standard solutions</li></ul></div>
        <div className="card stack small"><h4>Usually worst</h4><ul className="clean"><li>Ignoring or deferring a live customer problem</li><li>"Not my job", or blaming someone</li><li>Hiding problems or bad news</li><li>Escalating before talking to the person directly</li><li>Big rewrites with no data</li></ul></div>
        <div className="card stack small"><h4>Technical themes reported</h4><ul className="clean"><li>Message formats, versioning, validation</li><li>Large payloads (pointer to object storage)</li><li>Lost messages: retries, idempotency, DLQ, retention</li><li>Monitoring: backlog age, error rate, p99</li><li>Reading logs to find the real cause</li></ul></div>
      </div>

      <div className="row between">
        <div className="dots">{SIM.map((x, k) => <button key={k} type="button" className={`${k === i ? "cur " : ""}${grade(k)}`} onClick={() => setI(k)} title={x.title}>{k + 1}</button>)}</div>
        <span className="small muted num">{Object.values(all).filter(x => x && x.revealed).length}/{SIM.length} done</span>
      </div>

      <div className="card stack">
        <div className="row between"><div className="row"><span className="chip accent">{s.kind}</span><h3>{s.title}</h3></div><span className="small muted">{i + 1} of {SIM.length}</span></div>
        {s.kind === "Logs" ? <pre className="dark">{s.context}</pre> : <p>{s.context}</p>}
        <p><b>{s.question}</b> <span className="muted">Mark the most and the least effective response.</span></p>
        <div className="stack" style={{ gap: 10 }}>
          {s.options.map((o, k) => {
            const cls = revealed ? (o[1] === best ? " best" : o[1] === worst ? " worst" : "") : "";
            return (
              <div key={k} className={`scn-opt${cls}`}>
                <div>{o[0]}</div>
                <div className="picks">
                  <button type="button" className="pick most" aria-pressed={mine.most === k} disabled={revealed} onClick={() => update({ most: k, least: mine.least === k ? undefined : mine.least })}><ThumbsUp size={13} /> Most effective</button>
                  <button type="button" className="pick least" aria-pressed={mine.least === k} disabled={revealed} onClick={() => update({ least: k, most: mine.most === k ? undefined : mine.most })}><ThumbsDown size={13} /> Least effective</button>
                </div>
                {revealed && (
                  <div className="row small" style={{ gap: 10 }}>
                    <span className="meter" aria-label={`Rated ${o[1]} of 5`}>{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= o[1] ? "on" : ""} />)}</span>
                    <span className="muted">{o[1]}/5 · {o[2]}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {revealed && (
          <div className="callout">
            {ratings[mine.most] === best ? "Your most-effective pick matches. " : `The most effective option is the one rated ${best}/5. `}
            {ratings[mine.least] === worst ? "Your least-effective pick matches. " : `The least effective is rated ${worst}/5. `}
            Principles in play: <b>{s.lps.join(" · ")}</b>.
          </div>
        )}
        <div className="row between">
          {revealed ? <button className="btn ghost sm" type="button" onClick={() => setAll(a => ({ ...a, [i]: {} }))}><RotateCcw size={14} /> Try again</button>
            : <button className="btn primary" type="button" disabled={mine.most === undefined || mine.least === undefined} onClick={() => update({ revealed: true })}>Check my answer</button>}
          <div className="row">
            <button className="btn" type="button" disabled={i === 0} onClick={() => setI(i - 1)}><ChevronLeft size={15} /> Previous</button>
            <button className="btn" type="button" disabled={i === SIM.length - 1} onClick={() => setI(i + 1)}>Next <ChevronRight size={15} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
