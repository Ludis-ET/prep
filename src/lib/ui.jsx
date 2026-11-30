import { useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { markdown } from "@codemirror/lang-markdown";
import { json } from "@codemirror/lang-json";
import { javascript } from "@codemirror/lang-javascript";
import { keymap, EditorView } from "@codemirror/view";
import { Prec } from "@codemirror/state";
import { indentUnit } from "@codemirror/language";
import { oneDark } from "@codemirror/theme-one-dark";
import { githubLight } from "@uiw/codemirror-theme-github";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Timer as TimerIcon } from "lucide-react";

/* ---------- hash router ---------- */
export function useRoute() {
  const [hash, setHash] = useState(() => window.location.hash.slice(1));
  useEffect(() => {
    const on = () => setHash(window.location.hash.slice(1));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash.split("/").filter(Boolean);
}
export const go = path => { window.location.hash = path; };

/* ---------- theme ---------- */
export function useDark(theme) {
  const [sys, setSys] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = e => setSys(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return theme === "dark" || (theme === "system" && sys);
}

/* ---------- text helpers ---------- */
export function Inline({ text }) {
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => p.startsWith("`") && p.endsWith("`") && p.length > 1 ? <code key={i}>{p.slice(1, -1)}</code>
    : p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p);
}
export function RichText({ text }) {
  return text.trim().split(/\n\s*\n/).map((block, i) => {
    const lines = block.split("\n");
    if (lines.every(l => l.trim().startsWith("- "))) return <ul key={i}>{lines.map((l, k) => <li key={k}><Inline text={l.trim().slice(2)} /></li>)}</ul>;
    return <p key={i}><Inline text={lines.join(" ")} /></p>;
  });
}
function CopyPre({ node, ...props }) { // eslint-disable-line no-unused-vars
  const ref = useRef(null);
  const [done, setDone] = useState(false);
  const copy = () => {
    const text = ref.current ? ref.current.innerText : "";
    Promise.resolve(navigator.clipboard && navigator.clipboard.writeText(text)).then(() => { setDone(true); setTimeout(() => setDone(false), 1200); }).catch(() => {});
  };
  return <div className="pre-copy"><pre ref={ref} {...props} /><button type="button" className="copy-btn" onClick={copy}>{done ? "Copied" : "Copy"}</button></div>;
}

export function Markdown({ children, copy = false }) {
  return <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    table: props => <div className="tbl-wrap"><table {...props} /></div>,
    a: props => <a {...props} target="_blank" rel="noreferrer" />,
    ...(copy ? { pre: CopyPre } : {}),
  }}>{children}</ReactMarkdown></div>;
}

/* ---------- code editor ---------- */
export function CodeEditor({ value, onChange, lang = "python", readOnly = false, dark, onRun, onSubmit, onSave }) {
  const handlers = useRef({});
  handlers.current = { onRun, onSubmit, onSave };
  const extensions = useMemo(() => {
    const language = lang === "markdown" ? markdown() : lang === "json" ? json() : lang === "python" ? python() : lang === "javascript" ? javascript() : [];
    return [
      language,
      indentUnit.of("    "),
      Prec.highest(keymap.of([
        { key: "Mod-Shift-Enter", run: () => { if (!handlers.current.onSubmit) return false; handlers.current.onSubmit(); return true; } },
        { key: "Mod-Enter", run: () => { if (!handlers.current.onRun) return false; handlers.current.onRun(); return true; } },
        { key: "Mod-s", preventDefault: true, run: () => { handlers.current.onSave && handlers.current.onSave(); return true; } },
      ])),
      EditorView.theme({ "&": { fontSize: "13.5px", height: "100%" }, ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" } }),
    ];
  }, [lang]);
  return (
    <CodeMirror value={value} onChange={onChange} extensions={extensions} theme={dark ? oneDark : githubLight}
      readOnly={readOnly} editable={!readOnly} height="100%" style={{ height: "100%" }}
      basicSetup={{ tabSize: 4, foldGutter: true, highlightActiveLine: !readOnly, autocompletion: true }} />
  );
}

/* ---------- countdown timer ---------- */
export function useCountdown() {
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return undefined;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [end]);
  const left = end ? Math.max(0, Math.round((end - now) / 1000)) : null;
  return {
    running: !!end, left,
    start: minutes => { setNow(Date.now()); setEnd(Date.now() + minutes * 60000); },
    stop: () => setEnd(0),
  };
}
export function TimerChip({ timer, minutes, label }) {
  if (!timer.running) return <button className="btn sm" type="button" onClick={() => timer.start(minutes)}><TimerIcon size={14} /> Start {minutes}:00{label ? ` ${label}` : ""}</button>;
  const m = String(Math.floor(timer.left / 60)).padStart(2, "0"), s = String(timer.left % 60).padStart(2, "0");
  return (
    <span className="row" style={{ gap: 6 }}>
      <span className={`timer${timer.left <= 300 ? " low" : ""}`}><TimerIcon size={14} />{timer.left === 0 ? "Time's up" : `${m}:${s}`}</span>
      <button className="btn ghost sm" type="button" onClick={timer.stop}>Stop</button>
    </span>
  );
}

export function Confirm({ text, yes, onYes, onNo }) {
  return (
    <div className="callout warn row between">
      <span>{text}</span>
      <span className="row"><button className="btn sm" type="button" onClick={onYes}>{yes}</button><button className="btn ghost sm" type="button" onClick={onNo}>Cancel</button></span>
    </div>
  );
}
