import { CodeXml, FolderGit2, Zap, MessagesSquare } from "lucide-react";
import { usePersist } from "../lib/store.js";
import PROBLEMS from "../data/problems.json";
import CONTENT from "../data/content.json";
import DRILLS from "../data/drills.json";

const DAYS = [
  { name: "Today · Tue 24 Nov", sub: "from 13:35", items: [
    "13:35–14:05 · Lunch; restart the app; check the date the invite email arrived (the link expires 7 days later)",
    "14:05–14:50 · Fix Minimum Grid Inconvenience (see If you get stuck)",
    "14:50–15:15 · Fix Shipment Window",
    "15:15–15:25 · Break",
    "15:25–16:25 · Repo 01 MovieDB Search, 60-min timer",
    "16:25–16:40 · Break and snack",
    "16:40–17:40 · Repo 07 Support Desk, 60-min timer",
    "17:40–17:50 · Break",
    "17:50–18:20 · DSA: Make Power Non-Decreasing",
    "18:20–19:05 · Dinner",
    "19:05–19:45 · Official demo test from the invite email (pick Django)",
    "19:45–20:45 · Repo 02 Follows and Notifications, 60-min timer",
    "20:45–20:55 · Break",
    "20:55–21:30 · Work simulation: all scenarios",
    `21:30–22:00 · Quick-fire Django bugs (all ${CONTENT.quick.length})`,
    `22:00–22:15 · Work style (${CONTENT.style.length} items)`,
    "22:15–22:45 · Read If you get stuck; pack ID, charger, laptop",
    "23:00 · Sleep" ] },
  { name: "Wed 25 Nov · test, office, OA", sub: "OA at 19:30", items: [
    "07:00–07:45 · Wake up, breakfast",
    "07:45–09:45 · Study for your test (10-min break at 08:45)",
    "10:00–10:40 · Mock Q1: the 40-min button on the DSA page",
    "10:40–11:15 · Early lunch",
    "11:15–12:00 · Go to the test",
    "12:00–13:00 · Test",
    "13:00–14:00 · Ride to the office: read the If you get stuck PDF",
    "14:00–18:00 · Meeting and work; in gaps, revision only",
    "18:00–18:45 · Dinner, toilet, rest",
    "18:45–19:15 · Set up: quiet room, one monitor, Chrome or Edge, camera, ID, charger, stable internet",
    "19:15–19:30 · Warm-up: one Easy problem; water; toilet",
    "19:30 · Start the OA (20:30 at the latest)" ] },
];
const DAYOF = [
  "Photo ID ready (student ID works); webcam uncovered",
  "Latest Chrome or Edge; extensions disabled; third-party cookies allowed",
  "One monitor only; phone away; a quiet room for 2.5+ hours",
  "Stable internet (wired, or close to the router)",
  "Water and a bathroom break before the coding timer starts",
  "Pick Django when opening the invite (it's locked after)",
  "After the coding section, take a short break if you need one",
];

function Checklist({ items, prefix }) {
  const [done, setDone] = usePersist("plan", {});
  return items.map((t, i) => {
    const id = `${prefix}-${i}`;
    return (
      <label key={id} className={`check${done[id] ? " done" : ""}`}>
        <input type="checkbox" checked={!!done[id]} onChange={e => setDone(d => ({ ...d, [id]: e.target.checked }))} />
        <span>{t}</span>
      </label>
    );
  });
}

export default function Plan({ env }) {
  const [solved] = usePersist("solved", {});
  const [repoResults] = usePersist("repoResults", {});
  const [quick] = usePersist("quick", {});
  const [sim] = usePersist("sim", {});
  const nSolved = PROBLEMS.filter(p => solved[p.id]).length;
  const [repoStack] = usePersist("repoStack", "django");
  const stackDrills = DRILLS.filter(d => (d.stack || "django") === repoStack);
  const repoDone = stackDrills.filter(d => { const r = repoResults[d.id]; return r && r.visible && r.visible.total && r.visible.passed === r.visible.total; }).length;
  const quickRight = Object.entries(quick).filter(([i, v]) => CONTENT.quick[i] && CONTENT.quick[i].answer === v).length;
  const simDone = Object.values(sim).filter(s => s && s.revealed).length;
  const stats = [
    { href: "#dsa", Icon: CodeXml, label: "DSA problems solved", v: nSolved, of: PROBLEMS.length },
    { href: "#repo", Icon: FolderGit2, label: `${repoStack === "node" ? "Node.js" : "Django"} repos with all visible tests green`, v: repoDone, of: stackDrills.length },
    { href: "#quick", Icon: Zap, label: "Quick-fire answered correctly", v: quickRight, of: CONTENT.quick.length },
    { href: "#sim", Icon: MessagesSquare, label: "Simulation scenarios done", v: simDone, of: CONTENT.sim.length },
  ];

  return (
    <div className="page">
      {env.state === "offline" && <div className="offline-banner">The local server isn't running, so code can't be executed. In a terminal: <code>cd oa-prep-app && npm start</code></div>}
      <header className="page-head">
        <p className="eyebrow">Amazon SDE 2027 online assessment · Python + Django</p>
        <h1>Wednesday's OA, minute by minute</h1>
        <p className="lede">About 2.5 hours in one sitting. The coding challenge is one 100-minute block you can't pause. You finish the algorithm question first; once you move to the repo question, you can't go back.</p>
      </header>

      <div className="grid">
        {stats.map(({ href, Icon, label, v, of }) => (
          <a key={href} href={href} className="card stat" style={{ textDecoration: "none", color: "inherit" }}>
            <div className="row between"><span className="small muted">{label}</span><Icon size={17} color="var(--accent)" /></div>
            <div className="v">{v}<small> / {of}</small></div>
            <div className="progress"><i style={{ width: `${(100 * v) / of}%` }} /></div>
          </a>
        ))}
      </div>

      <div className="stack">
        <div className="timeline" role="img" aria-label="About 40 minutes of algorithms and 60 minutes of repo work inside the 100-minute coding challenge, then a 45-minute work simulation and short work style surveys">
          <div className="tl tl-dsa"><b>Q1 · Algorithm</b><span>about 40 min · Python 3</span></div>
          <div className="tl tl-repo"><b>Q2 · Repo + AI assistant</b><span>about 60 min · Django · stack locked</span></div>
          <div className="tl tl-sim"><b>Work simulation</b><span>about 45 min</span></div>
          <div className="tl tl-ws"><b>WS</b></div>
        </div>
        <div className="tl-legend"><span>0:00</span><span>1:40 coding challenge ends (one timer)</span><span>≈ 2:30</span></div>
      </div>

      <div className="grid">
        <div className="card stack">
          <div className="row between"><h3>Q1 · Algorithm</h3><span className="src src-official">Your invite</span></div>
          <ul className="clean small">
            <li>One problem in the HackerRank editor. Choose Python 3.</li>
            <li>Usually 2 sample and 13 hidden tests, with exact output matching. Return values; don't print.</li>
            <li>Generative AI is <b>not</b> allowed in this section.</li>
            <li>2026 reports, including this 2027 cycle: medium to hard, with grids, DP, greedy, heaps and prefix tricks. <a href="#dsa">{PROBLEMS.length} problems →</a></li>
          </ul>
        </div>
        <div className="card stack">
          <div className="row between"><h3>Q2 · Code repo + AI</h3><span className="src src-official">Invite + HackerRank</span></div>
          <ul className="clean small">
            <li>A multi-file app in a browser VS Code. Read <code>README.md</code> first; run tests with <b>Run Tests</b>.</li>
            <li>You choose the framework when you open the invite, and it's locked. Yours is <b>Django</b>.</li>
            <li>Reported repos this cycle: MovieDB search, MovieDB follows and notifications, a workflow issue tracker and a support-desk ticket app, usually with 3–8 bugs and 6 tests. The lab has {DRILLS.filter(d => (d.stack || "django") === "django").length} runnable repos in Django and the same {DRILLS.filter(d => d.stack === "node").length} in Node.js.</li>
            <li>The AI assistant explains code and helps you find where to make changes; it won't hand you the solution. <a href="#repo">Repo lab →</a></li>
          </ul>
        </div>
        <div className="card stack">
          <div className="row between"><h3>Work simulation</h3><span className="src src-official">Your invite</span></div>
          <ul className="clean small">
            <li>About 45 minutes: messages from teammates and managers, logs to read, and design decisions about a product.</li>
            <li>You rate or choose responses, judged against the Leadership Principles.</li>
            <li>One Nov 2026 report: a traffic-camera message system (versioning, large messages, lost messages and DLQs). <a href="#sim">{CONTENT.sim.length} scenarios →</a></li>
          </ul>
        </div>
        <div className="card stack">
          <div className="row between"><h3>Work style surveys</h3><span className="src src-official">Your invite</span></div>
          <ul className="clean small">
            <li>About 6 minutes each, and your invite mentions two. Statements about how you work.</li>
            <li>Answer honestly and consistently; similar items repeat.</li>
            <li>Know what the principles value so you recognise it. <a href="#style">{CONTENT.style.length} items →</a></li>
          </ul>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h3>How it's scored (what candidates saw)</h3>
          <ul className="clean small">
            <li>Both coding questions are graded by tests. Partial credit seems to count.</li>
            <li>One candidate scored 11/15 on the algorithm question and 6/6 on a Django repo and was told they cleared the OA.</li>
            <li>Another got 4/6 on the repo and still received a phone screen.</li>
            <li>Several say the repo task carries real weight, so don't spend 70 minutes on Q1.</li>
            <li>Hidden tests check README rules that the visible tests don't.</li>
          </ul>
        </div>
        <div className="card stack">
          <h3>The AI assistant: can / can't</h3>
          <ul className="clean small">
            <li><b>Can:</b> explain a file or function, find where to change things, explain terminal errors, show how to run tests, suggest syntax (Apply button).</li>
            <li><b>Won't:</b> write the full working solution. Some report it sees only the open file, or can't edit the repo.</li>
            <li><b>Watch out:</b> evaluators can read the whole transcript. Using it isn't penalised or scored.</li>
            <li><b>Plan B:</b> two candidates said it errored mid-test, so practise reading code without it.</li>
          </ul>
        </div>
      </div>

      <div className="card stack">
        <div className="row between"><h3>Your two days</h3><span className="small muted">Ticks are saved on this computer · <a href="#stuck">If you get stuck →</a></span></div>
        <div className="grid-2">
          {DAYS.map((d, di) => (
            <div key={d.name} className="stack" style={{ gap: 6 }}>
              <h4>{d.name} <span className="small muted" style={{ fontFamily: "var(--font-body)", fontWeight: 500 }}>· {d.sub}</span></h4>
              <div><Checklist items={d.items} prefix={`d${di}`} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h3>Q1 game plan (≈ 40 min)</h3>
          <ol className="clean small">
            <li>Read twice. Work both examples by hand before typing.</li>
            <li>Note the constraint that sets the complexity: n ≤ 10^5 means O(n log n).</li>
            <li>If the optimal idea isn't clear after 8 minutes, code a correct brute force first. Partial hidden passes beat zero.</li>
            <li>Run the samples, then your own edge cases: n = 1, all equal, sorted, no answer.</li>
            <li>Remove debug prints. Submit early, then resubmit improvements.</li>
            <li>At about 40 minutes, move on even if a few hidden tests fail.</li>
          </ol>
        </div>
        <div className="card stack">
          <h3>Q2 game plan (≈ 60 min)</h3>
          <ol className="clean small">
            <li><b>0–5:</b> read the README and run all tests. Let the dependency install finish.</li>
            <li><b>5–10:</b> if everything errors, find the shared crash in your app's frames and fix it first.</li>
            <li><b>10–45:</b> one failing test at a time: url → view → serializer → service → model. Make the smallest fix, then re-run the full suite.</li>
            <li><b>45–55:</b> re-read every README rule; hidden tests live there.</li>
            <li><b>55–60:</b> run everything once more and make sure no half-typed edits remain.</li>
            <li>If one bug takes more than 15 minutes, move on and come back.</li>
          </ol>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack"><h3>Day-of checklist</h3><div><Checklist items={DAYOF} prefix="o" /></div></div>
        <div className="card stack">
          <h3>Rules that can sink you</h3>
          <ul className="clean small">
            <li>Single monitor; webcam on and uncovered the whole time. Screen and webcam are recorded.</li>
            <li>No outside resources or personal IDE; you'll acknowledge this at the start.</li>
            <li>Don't edit <code>README.md</code>, the tests or read-only files. Don't rename UI element IDs or classes.</li>
            <li>If something breaks: note where you were, log out and log back in with the same link. Don't refresh repeatedly.</li>
            <li>If time runs out, the last autosaved code is graded.</li>
          </ul>
          <div className="callout warn">Take the <b>demo test</b> linked in your invite email, and pick Django in it.</div>
        </div>
      </div>
    </div>
  );
}
