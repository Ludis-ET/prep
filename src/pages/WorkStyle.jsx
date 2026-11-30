import { RotateCcw, CircleCheck, Info } from "lucide-react";
import CONTENT from "../data/content.json";
import { usePersist } from "../lib/store.js";

const STYLE = CONTENT.style;
const LIK = ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"];
const matches = (s, a) => (s.type === "choice" ? a === s.lean : s.lean === "agree" ? a >= 3 : a <= 1);

export default function WorkStyle() {
  const [ans, setAns] = usePersist("style", {});
  const done = Object.keys(ans).length;
  const aligned = STYLE.filter((s, i) => ans[i] !== undefined && matches(s, ans[i])).length;
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Work style surveys · about 6 minutes each (your invite mentions two)</p>
        <h1>Know the culture, answer as yourself</h1>
        <p className="lede">You'll rate statements about how you work, or pick which of two fits you better. There's no time pressure. Similar statements come back in different words, so consistency matters more than any one answer. Use this to see which way each item leans under the Leadership Principles, then answer the real survey honestly. A profile that looks too perfect, or contradicts itself, is worse than an honest one.</p>
      </header>
      <div className="card">
        <div className="row between" style={{ paddingBottom: 6 }}>
          <span className="small muted num">{done}/{STYLE.length} answered · {aligned} lean the same way as the principles</span>
          <button className="btn ghost sm" type="button" onClick={() => setAns({})}><RotateCcw size={14} /> Reset</button>
        </div>
        {STYLE.map((s, i) => {
          const a = ans[i];
          const leanText = s.type === "likert" ? (s.lean === "agree" ? "Agree" : "Disagree") : `Option ${s.lean.toUpperCase()}`;
          return (
            <div key={i} className="style-item">
              <p><span className="muted num">{i + 1}.</span> {s.type === "likert" ? s.text : "Which is more like you?"}</p>
              <div className="likert" role="group">
                {s.type === "likert"
                  ? LIK.map((l, k) => <button key={k} type="button" aria-pressed={a === k} onClick={() => setAns(x => ({ ...x, [i]: k }))}>{l}</button>)
                  : ["a", "b"].map(k => <button key={k} type="button" aria-pressed={a === k} onClick={() => setAns(x => ({ ...x, [i]: k }))}><b>{k.toUpperCase()}.</b> {s[k]}</button>)}
              </div>
              {a !== undefined && (
                <p className={`lean ${matches(s, a) ? "match" : "diff"}`}>
                  {matches(s, a) ? <CircleCheck size={15} /> : <Info size={15} />}
                  <span>Principles lean: <b>{leanText}</b> · {s.lp}{s.note ? `. ${s.note}` : ""}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
