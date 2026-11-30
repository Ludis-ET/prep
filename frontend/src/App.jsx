import { useEffect, useState } from "react";
import { Compass, CodeXml, FolderGit2, BookOpen, Zap, MessagesSquare, UserCheck, Award, Link2, Sun, Moon, Monitor, LifeBuoy } from "lucide-react";
import { usePersist } from "./lib/store.js";
import { useRoute, useDark } from "./lib/ui.jsx";
import { api } from "./lib/api.js";
import PROBLEMS from "./data/problems.json";
import CONTENT from "./data/content.json";
import DRILLS from "./data/drills.json";
import Plan from "./pages/Plan.jsx";
import { DsaList, DsaProblem } from "./pages/Dsa.jsx";
import { RepoHome, RepoIde } from "./pages/Repo.jsx";
import DjangoGuide from "./pages/DjangoGuide.jsx";
import Quick from "./pages/Quick.jsx";
import Simulation from "./pages/Simulation.jsx";
import WorkStyle from "./pages/WorkStyle.jsx";
import Principles from "./pages/Principles.jsx";
import Sources from "./pages/Sources.jsx";
import Stuck from "./pages/Stuck.jsx";

export default function App() {
  const route = useRoute();
  const page = route[0] || "plan";
  const [theme, setTheme] = usePersist("theme", "system");
  const dark = useDark(theme);
  const [env, setEnv] = useState({ state: "checking" });
  const [solved] = usePersist("solved", {});
  const [repoResults] = usePersist("repoResults", {});
  const [quick] = usePersist("quick", {});
  const [sim] = usePersist("sim", {});
  const [style] = usePersist("style", {});

  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; }, [dark]);
  useEffect(() => {
    let alive = true;
    const check = () => api.health()
      .then(h => alive && setEnv(h.ok ? { state: "ok", ...h } : { state: "bad", detail: h.detail || "Django isn't installed in backend/.venv" }))
      .catch(() => alive && setEnv({ state: "offline" }));
    check();
    const t = setInterval(check, 20000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const [repoStack] = usePersist("repoStack", "django");
  const stackDrills = DRILLS.filter(d => (d.stack || "django") === repoStack);
  const repoPassed = stackDrills.filter(d => { const r = repoResults[d.id]; return r && r.visible && r.visible.total > 0 && r.visible.passed === r.visible.total; }).length;
  const NAV = [
    { label: "Prepare", items: [{ id: "plan", text: "Game plan", Icon: Compass }, { id: "stuck", text: "If you get stuck", Icon: LifeBuoy }] },
    { label: "Coding challenge", items: [
      { id: "dsa", text: "DSA practice", Icon: CodeXml, count: `${PROBLEMS.filter(p => solved[p.id]).length}/${PROBLEMS.length}` },
      { id: "repo", text: "Repo lab", Icon: FolderGit2, count: `${repoPassed}/${stackDrills.length}` },
      { id: "django", text: "Django guide", Icon: BookOpen },
      { id: "quick", text: "Quick-fire bugs", Icon: Zap, count: `${Object.keys(quick).length}/${CONTENT.quick.length}` },
    ] },
    { label: "Work simulation & style", items: [
      { id: "sim", text: "Work simulation", Icon: MessagesSquare, count: `${Object.values(sim).filter(s => s && s.revealed).length}/${CONTENT.sim.length}` },
      { id: "style", text: "Work style", Icon: UserCheck, count: `${Object.keys(style).length}/${CONTENT.style.length}` },
      { id: "lp", text: "Leadership Principles", Icon: Award },
    ] },
    { label: "Reference", items: [{ id: "sources", text: "Sources", Icon: Link2 }] },
  ];

  const full = (page === "dsa" && route[1]) || (page === "repo" && route[1]);
  let body;
  if (page === "dsa") body = route[1] ? <DsaProblem id={route[1]} dark={dark} env={env} /> : <DsaList />;
  else if (page === "repo") body = route[1] ? <RepoIde id={route[1]} dark={dark} env={env} /> : <RepoHome env={env} />;
  else if (page === "django") body = <DjangoGuide />;
  else if (page === "quick") body = <Quick />;
  else if (page === "sim") body = <Simulation />;
  else if (page === "style") body = <WorkStyle />;
  else if (page === "lp") body = <Principles />;
  else if (page === "sources") body = <Sources />;
  else if (page === "stuck") body = <Stuck />;
  else body = <Plan env={env} />;

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><CodeXml size={19} /></div>
          <div><b>OA Prep Room</b><span>Amazon SDE 2027 · offline</span></div>
        </div>
        <nav className="nav" aria-label="Sections">
          {NAV.map(g => (
            <div key={g.label} style={{ display: "contents" }}>
              <div className="nav-label">{g.label}</div>
              {g.items.map(({ id, text, Icon, count }) => (
                <a key={id} href={`#${id}`} className={page === id ? "active" : ""}>
                  <Icon size={17} /> <span>{text}</span>{count && <span className="count">{count}</span>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <div className="env">
            <span className={`dot ${env.state === "ok" ? "ok" : env.state === "checking" ? "" : "bad"}`} />
            <span>{env.state === "ok" ? `Python ${env.python} · Django ${env.django}` : env.state === "checking" ? "Checking local runner…" : env.state === "offline" ? "Local server not running" : "Python env problem"}</span>
          </div>
          <div className="theme-toggle" role="group" aria-label="Theme">
            {[["light", Sun], ["system", Monitor], ["dark", Moon]].map(([t, I]) => (
              <button key={t} type="button" aria-pressed={theme === t} title={`${t} theme`} onClick={() => setTheme(t)}><I size={15} /></button>
            ))}
          </div>
        </div>
      </aside>
      <main className={`main${full ? " locked" : ""}`}>{body}</main>
    </div>
  );
}
