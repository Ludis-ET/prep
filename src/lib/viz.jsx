/* Visual explanations for problem examples and test inputs.
 * Each problem gets a diagram built from a few primitives (tiles, grids, bars, rings,
 * number lines). Diagrams compute helpful structure on the fly (islands, best window,
 * optimal merge, BFS distances...) for small inputs only. */
import { Fragment } from "react";

const PAL = ["#4f7cf7", "#f0a03c", "#2fbf86", "#e5609a", "#8f7af5", "#26b0c4", "#ef6b55", "#9bb43f", "#c08a4a", "#5d9bd8", "#d46ad6", "#6bbf5a"];
const pal = i => PAL[((i % PAL.length) + PAL.length) % PAL.length];
const heat = t => `hsl(${Math.round(200 - 190 * Math.max(0, Math.min(1, t)))} 75% 55% / ${0.18 + 0.55 * Math.max(0, Math.min(1, t))})`;
const big = (n, lim) => n > lim;

/* ---------- primitives ---------- */
export function Section({ label, children, note }) {
  return (
    <div className="viz-sec">
      {label && <div className="viz-label">{label}</div>}
      <div className="viz-body">{children}</div>
      {note && <div className="viz-note">{note}</div>}
    </div>
  );
}

function Tiles({ values, hl = () => "", sub, idx = true, color, wide, offset = 0 }) {
  return (
    <div className="tiles">
      {values.map((v, j) => {
        const i = j + offset;
        const c = color ? color(i, v) : null;
        return (
          <div key={j} className={`tile ${hl(i, v) || ""}${wide ? " wide" : ""}`} style={c ? { background: c, borderColor: c, color: "#fff" } : undefined}>
            <span>{String(v)}</span>
            {sub && <em className="sub">{sub(i, v)}</em>}
            {idx && <i className="ix">{i}</i>}
          </div>
        );
      })}
    </div>
  );
}

function CellGrid({ rows, cols, cell, size = 28, showIdx = true }) {
  const cells = [];
  if (showIdx) {
    cells.push(<div key="c" />);
    for (let c = 0; c < cols; c++) cells.push(<div key={"h" + c} className="gidx">{c}</div>);
  }
  for (let r = 0; r < rows; r++) {
    if (showIdx) cells.push(<div key={"r" + r} className="gidx">{r}</div>);
    for (let c = 0; c < cols; c++) {
      const s = cell(r, c) || {};
      cells.push(
        <div key={r + "-" + c} className={`vcell${s.cls ? " " + s.cls : ""}`} title={s.title}
          style={{ width: size, height: size, background: s.bg, color: s.fg, boxShadow: s.ring ? `inset 0 0 0 2px ${s.ring}` : undefined }}>
          {s.text}
        </div>
      );
    }
  }
  return <div className="vgrid" style={{ gridTemplateColumns: `${showIdx ? "18px " : ""}repeat(${cols}, ${size}px)` }}>{cells}</div>;
}

function Bars({ values, color, label, sub, line, height = 110, width = 26 }) {
  const lo = Math.min(0, ...values, line ?? 0), hi = Math.max(1, ...values, line ?? 0);
  const span = hi - lo || 1;
  const y = v => ((v - lo) / span) * height;
  return (
    <div className="bars" style={{ height: height + 34 }}>
      {line !== undefined && <div className="bar-line" style={{ bottom: 18 + y(line) }}><span>{line}</span></div>}
      {values.map((v, i) => (
        <div key={i} className="bar-col" style={{ width }}>
          <div className="bar-val">{label ? label(i, v) : v}</div>
          <div className="bar-space" style={{ height }}>
            <div className="bar" style={{ height: Math.max(2, Math.abs(y(v) - y(0))), bottom: Math.min(y(v), y(0)), background: color ? color(i, v) : "var(--accent)" }} />
          </div>
          <div className="bar-ix">{sub ? sub(i, v) : i}</div>
        </div>
      ))}
    </div>
  );
}

function niceTicks(min, max, count = 10) {
  const span = Math.max(1, max - min);
  const raw = span / count, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map(s => s * mag).find(s => s >= raw) || raw;
  const out = [];
  for (let t = Math.ceil(min / step) * step; t <= max; t += step) out.push(Math.round(t * 1e6) / 1e6);
  return out;
}

function NumberLine({ min, max, rows, highlight, width = 620 }) {
  const pad = rows.some(r => r.label) ? 70 : 26, rowH = 26, h = rows.length * rowH + 34;
  const x = v => pad + ((v - min) / Math.max(1e-9, max - min)) * (width - pad - 26);
  const ticks = niceTicks(min, max, Math.min(12, Math.max(2, max - min)));
  return (
    <svg className="nline" viewBox={`0 0 ${width} ${h}`} style={{ maxWidth: width }}>
      {highlight && <rect x={x(highlight[0]) - 2} y={2} width={Math.max(4, x(highlight[1]) - x(highlight[0]) + 4)} height={h - 26} rx={6} style={{ fill: "var(--accent)", opacity: 0.12, stroke: "var(--accent)", strokeDasharray: "4 3" }} />}
      {rows.map((row, ri) => (
        <g key={ri} transform={`translate(0 ${6 + ri * rowH})`}>
          {row.label && <text x={2} y={14} style={{ fill: "var(--muted)", fontSize: 10 }}>{row.label}</text>}
          {(row.items || []).map((it, k) => it.point ? (
            <g key={k}>
              <circle cx={x(it.a)} cy={9} r={6} style={{ fill: it.color || "var(--accent)" }} />
              {it.label !== undefined && <text x={x(it.a)} y={12.5} textAnchor="middle" style={{ fill: "#fff", fontSize: 8.5, fontWeight: 700 }}>{it.label}</text>}
            </g>
          ) : (
            <g key={k}>
              <rect x={x(it.a) - 3} y={1} width={Math.max(6, x(it.b) - x(it.a) + 6)} height={17} rx={5} style={{ fill: it.color || "var(--accent)", opacity: it.faded ? 0.35 : 0.9 }} />
              {it.label !== undefined && <text x={(x(it.a) + x(it.b)) / 2} y={13} textAnchor="middle" style={{ fill: "#fff", fontSize: 10, fontWeight: 700 }}>{it.label}</text>}
            </g>
          ))}
        </g>
      ))}
      <line x1={pad} x2={width - 26} y1={h - 22} y2={h - 22} style={{ stroke: "var(--line)" }} />
      {ticks.map(t => (
        <g key={t}><line x1={x(t)} x2={x(t)} y1={h - 25} y2={h - 19} style={{ stroke: "var(--muted)" }} /><text x={x(t)} y={h - 7} textAnchor="middle" style={{ fill: "var(--muted)", fontSize: 10 }}>{t}</text></g>
      ))}
    </svg>
  );
}

function Ring({ values, colors, sub, edgeLabels, center, size = 260, hlEdges = [] }) {
  const n = values.length, cx = size / 2, cy = size / 2, R = size / 2 - 34, r = n > 10 ? 15 : 19;
  const pt = (i, rad = R) => [cx + rad * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), cy + rad * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)];
  return (
    <svg className="ring" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }}>
      {values.map((_, i) => {
        const [x1, y1] = pt(i), [x2, y2] = pt((i + 1) % n);
        const hot = hlEdges.includes(i);
        return n > 1 && <line key={"e" + i} x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: hot ? "var(--accent)" : "var(--line)", strokeWidth: hot ? 3 : 2 }} />;
      })}
      {edgeLabels && values.map((_, i) => {
        const [x1, y1] = pt(i), [x2, y2] = pt((i + 1) % n);
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = mx - cx, dy = my - cy, d = Math.hypot(dx, dy) || 1;
        return <text key={"l" + i} x={mx + (dx / d) * 13} y={my + (dy / d) * 13 + 4} textAnchor="middle" style={{ fill: "var(--muted)", fontSize: 11, fontWeight: 600 }}>{edgeLabels[i]}</text>;
      })}
      {values.map((v, i) => {
        const [x, y] = pt(i);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={r} style={{ fill: colors ? colors(i) : "var(--accent)", stroke: "var(--surface)", strokeWidth: 2 }} />
            <text x={x} y={y + 4} textAnchor="middle" style={{ fill: "#fff", fontSize: 12, fontWeight: 700 }}>{v}</text>
            {sub && <text x={cx + (x - cx) * 1.0} y={y + r + 12} textAnchor="middle" style={{ fill: "var(--muted)", fontSize: 10 }}>{sub(i)}</text>}
          </g>
        );
      })}
      {center && <text x={cx} y={cy + 5} textAnchor="middle" style={{ fill: "var(--ink)", fontSize: 13, fontWeight: 700 }}>{center}</text>}
    </svg>
  );
}

function Chips({ items, color }) {
  return <div className="vchips">{items.map((t, i) => <span key={i} className="vchip" style={color ? { background: color(i), color: "#fff", borderColor: "transparent" } : undefined}>{t}</span>)}</div>;
}

function Out({ value, label = "Output" }) {
  return <div className="viz-out"><span>{label}</span><b>{typeof value === "string" ? value : JSON.stringify(value)}</b></div>;
}

function TooBig({ what }) {
  return <div className="viz-note">Input is large ({what}); the diagram is shown for small inputs only.</div>;
}

/* ---------- helpers ---------- */
function islands(get, R, C, diag = false) {
  const id = Array.from({ length: R }, () => Array(C).fill(-1)), sizes = [];
  const dirs = diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let k = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (!get(r, c) || id[r][c] >= 0) continue;
    const st = [[r, c]]; id[r][c] = k; let n = 0;
    while (st.length) {
      const [a, b] = st.pop(); n++;
      for (const [dr, dc] of dirs) {
        const x = a + dr, y = b + dc;
        if (x >= 0 && y >= 0 && x < R && y < C && get(x, y) && id[x][y] < 0) { id[x][y] = k; st.push([x, y]); }
      }
    }
    sizes.push(n); k++;
  }
  return { id, sizes };
}
function cheb(grid) {
  const R = grid.length, C = grid[0].length, INF = 1e9, d = grid.map(row => row.map(v => (v === 1 ? 0 : INF)));
  const q = [];
  grid.forEach((row, r) => row.forEach((v, c) => v === 1 && q.push([r, c])));
  for (let h = 0; h < q.length; h++) {
    const [r, c] = q[h];
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const x = r + dr, y = c + dc;
      if (x >= 0 && y >= 0 && x < R && y < C && d[x][y] === INF) { d[x][y] = d[r][c] + 1; q.push([x, y]); }
    }
  }
  return d;
}

/* ---------- per-problem diagrams ---------- */
const V = {};

V["grid-inconvenience"] = ([grid], out) => {
  const R = grid.length, C = grid[0].length;
  if (big(R * C, 120)) return <TooBig what={`${R}×${C}`} />;
  const before = cheb(grid), INF = 1e9;
  let best = null;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (grid[r][c] === 0) {
    const g2 = grid.map(row => row.slice()); g2[r][c] = 1;
    const worst = Math.max(...cheb(g2).flat());
    const off = Math.abs(r - (R - 1) / 2) + Math.abs(c - (C - 1) / 2);
    if (!best || worst < best.worst || (worst === best.worst && off < best.off)) best = { r, c, worst, off, d: cheb(g2) };
  }
  const maxB = Math.max(1, ...before.flat().filter(v => v < INF));
  const draw = (d, star) => (r, c) => grid[r][c] === 1 ? { bg: "var(--accent)", fg: "#fff", text: "★", title: "delivery center" }
    : star && star.r === r && star.c === c ? { bg: "var(--ok)", fg: "#fff", text: "★", title: "new center" }
    : { bg: d[r][c] >= INF ? "var(--surface-3)" : heat(d[r][c] / maxB), text: d[r][c] >= INF ? "∞" : d[r][c] };
  return (<>
    <div className="viz-row">
      <Section label="Distance to the nearest center, before"><CellGrid rows={R} cols={C} cell={draw(before)} /></Section>
      {best && <Section label={`Best new center at (${best.r}, ${best.c})`}><CellGrid rows={R} cols={C} cell={draw(best.d, best)} /></Section>}
    </div>
    <div className="viz-legend"><span><i style={{ background: "var(--accent)" }} />existing center</span><span><i style={{ background: "var(--ok)" }} />new center</span><span><i style={{ background: heat(0.2) }} />near</span><span><i style={{ background: heat(1) }} />far</span></div>
    <Out value={out} label="Minimum inconvenience" />
  </>);
};

V["merge-conflicts"] = ([a, b], out) => {
  if (big(a.length + b.length, 40)) return <TooBig what={`${a.length} + ${b.length} chars`} />;
  const n = a.length, m = b.length, INF = 1e9;
  const gt = (s, j, ch) => { let k = 0; for (let t = 0; t < j; t++) if (s[t] > ch) k++; return k; };
  const dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(INF)), from = Array.from({ length: n + 1 }, () => Array(m + 1).fill(""));
  dp[0][0] = 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (dp[i][j] >= INF) continue;
    if (i < n) { const v = dp[i][j] + gt(b, j, a[i]); if (v < dp[i + 1][j]) { dp[i + 1][j] = v; from[i + 1][j] = "a"; } }
    if (j < m) { const v = dp[i][j] + gt(a, i, b[j]); if (v < dp[i][j + 1]) { dp[i][j + 1] = v; from[i][j + 1] = "b"; } }
  }
  const merged = [];
  for (let i = n, j = m; i > 0 || j > 0;) { if (from[i][j] === "a") merged.push(["a", a[--i]]); else merged.push(["b", b[--j]]); }
  merged.reverse();
  return (<>
    <div className="viz-row">
      <Section label="primary"><Tiles values={[...a]} color={() => pal(0)} /></Section>
      <Section label="secondary"><Tiles values={[...b]} color={() => pal(1)} /></Section>
    </div>
    <Section label="One optimal merge (colours show which branch each commit came from)">
      <Tiles values={merged.map(x => x[1])} color={i => pal(merged[i][0] === "a" ? 0 : 1)} />
    </Section>
    <Out value={out} label="Minimum conflicts" />
  </>);
};

V["circular-redistribution"] = ([p], out) => {
  if (big(p.length, 16)) return <><Bars values={p.slice(0, 40)} /><Out value={out} label="Minimum cost" /></>;
  const avg = p.reduce((s, x) => s + x, 0) / p.length;
  return (<>
    <Section label="Containers in a circle (green = surplus, red = deficit)">
      <Ring values={p} colors={i => (p[i] > avg ? "var(--ok)" : p[i] < avg ? "var(--bad)" : "var(--muted)")} sub={i => (p[i] - avg > 0 ? "+" : "") + (p[i] - avg)} center={`avg ${avg}`} />
    </Section>
    <Out value={out} label="Minimum cost (one direction)" />
  </>);
};

V["k-element-and"] = ([nums, k, budget], out) => {
  if (big(nums.length, 12)) return <TooBig what={`n = ${nums.length}`} />;
  const bits = Math.max(1, (Math.max(...nums) + Math.min(budget, 1 << 20)).toString(2).length, Number(out).toString(2).length);
  const row = (v, cls) => (
    <div className="bitrow">{v.toString(2).padStart(bits, "0").split("").map((b, i) => <span key={i} className={`bit ${b === "1" ? "on" : ""} ${cls || ""}`}>{b}</span>)}<em>{v}</em></div>
  );
  return (<>
    <Section label={`Binary view · pick k = ${k}, budget = ${budget}`}>
      <div className="bits">{nums.map((v, i) => <Fragment key={i}>{row(v)}</Fragment>)}<div className="bitsep" />{row(Number(out), "res")}</div>
    </Section>
    <Out value={out} label="Best AND" />
  </>);
};

V["shipment-window"] = ([a, k], out) => {
  if (big(a.length, 30)) return <TooBig what={`n = ${a.length}`} />;
  let bestI = 0;
  const res = i => a.slice(0, i).concat(a.slice(i, i + k).sort((x, y) => x - y), a.slice(i + k));
  const cmp = (x, y) => { for (let t = 0; t < x.length; t++) if (x[t] !== y[t]) return x[t] - y[t]; return 0; };
  for (let i = 1; i + k <= a.length; i++) if (cmp(res(i), res(bestI)) > 0) bestI = i;
  return (<>
    <Section label={`Input · best window of k = ${k} starts at index ${bestI}`}><Tiles values={a} hl={i => (i >= bestI && i < bestI + k ? "hl" : "")} /></Section>
    <Section label="After sorting that window"><Tiles values={out} hl={(i, v) => (v !== a[i] ? "ok" : i >= bestI && i < bestI + k ? "hl" : "")} /></Section>
  </>);
};

V["fill-binary-window"] = ([s, k], out) => {
  if (big(s.length, 60)) return <TooBig what={`length ${s.length}`} />;
  let best = 0, bi = 0;
  const run = t => { let b = 0, c = 0; for (const ch of t) { c = ch === "1" ? c + 1 : 0; b = Math.max(b, c); } return b; };
  for (let i = 0; i + k <= s.length; i++) { const r = run(s.slice(0, i) + "1".repeat(k) + s.slice(i + k)); if (r > best) { best = r; bi = i; } }
  const after = s.slice(0, bi) + "1".repeat(k) + s.slice(bi + k);
  return (<>
    <Section label="Uptime log"><Tiles values={[...s]} color={(i, v) => (v === "1" ? "var(--ok)" : null)} hl={i => (i >= bi && i < bi + k ? "win" : "")} /></Section>
    <Section label={`Fill the window ${bi}…${bi + k - 1}`}><Tiles values={[...after]} color={(i, v) => (v === "1" ? (i >= bi && i < bi + k ? "var(--accent)" : "var(--ok)") : null)} /></Section>
    <Out value={out} label="Longest run of 1s" />
  </>);
};

V["get-min-amount"] = ([q], out) => {
  if (big(q.length, 30)) return <TooBig what={`n = ${q.length}`} />;
  const vals = [...new Set(q)], ci = v => vals.indexOf(v);
  const spans = vals.map(v => ({ v, a: q.indexOf(v), b: q.lastIndexOf(v), n: q.filter(x => x === v).length }));
  return (<>
    <Section label="Qualities (one colour per value)"><Tiles values={q} color={(i, v) => pal(ci(v))} /></Section>
    <Section label="Span of each value: overlapping spans must become one value">
      <NumberLine min={0} max={Math.max(1, q.length - 1)} rows={spans.map(s => ({ label: String(s.v), items: [{ a: s.a, b: s.b, color: pal(ci(s.v)), label: `×${s.n}` }] }))} />
    </Section>
    <Out value={out} label="Minimum cost" />
  </>);
};

V["distinct-pairs"] = ([a, t], out) => {
  if (big(a.length, 40)) return <TooBig what={`n = ${a.length}`} />;
  const cnt = new Map(); a.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1));
  const pairs = [...cnt.keys()].filter(v => (v < t - v && cnt.has(t - v)) || (v === t - v && cnt.get(v) > 1)).sort((x, y) => x - y);
  const used = new Set(pairs.flatMap(v => [v, t - v]));
  return (<>
    <Section label={`Values · target ${t}`}><Tiles values={a} hl={(i, v) => (used.has(v) ? "hl" : "dim")} /></Section>
    <Section label="Distinct pairs">{pairs.length ? <Chips items={pairs.map(v => `(${v}, ${t - v})`)} color={i => pal(i)} /> : <div className="viz-note">No pair adds up to {t}.</div>}</Section>
    <Out value={out} label="Count" />
  </>);
};

V["memory-capacity"] = ([mem], out) => {
  if (big(mem.length, 30)) return <TooBig what={`n = ${mem.length}`} />;
  const s = [...mem].sort((x, y) => y - x), drop = s.length % 2 ? s.length - 1 : -1;
  return (<>
    <Section label="Sorted, paired with the neighbour (accent = primary, faded = its backup)">
      <Bars values={s} color={i => (i === drop ? "var(--line)" : i % 2 === 1 ? "var(--accent)" : "color-mix(in srgb, var(--accent) 35%, transparent)")} sub={i => (i === drop ? "×" : "P" + Math.floor(i / 2 + 1))} />
    </Section>
    <Out value={out} label="Capacity (sum of primaries)" />
  </>);
};

V["subjects-passed"] = ([ans, need, q], out) => {
  if (big(ans.length, 14)) return <TooBig what={`n = ${ans.length}`} />;
  const order = ans.map((a, i) => ({ i, s: Math.max(0, need[i] - a) })).sort((x, y) => x.s - y.s);
  let left = q; const pass = new Set();
  for (const o of order) { if (o.s > left) break; left -= o.s; pass.add(o.i); }
  const max = Math.max(1, ...need, ...ans);
  return (<>
    <Section label={`Answered vs needed · ${q} extra answers to spend`}>
      <div className="hbars">{ans.map((a, i) => (
        <div key={i} className="hbar-row">
          <span className="hbar-name">#{i}</span>
          <div className="hbar"><div className="hbar-fill" style={{ width: `${(100 * Math.min(a, need[i])) / max}%` }} /><div className="hbar-need" style={{ left: `${(100 * need[i]) / max}%` }} /></div>
          <span className={`hbar-tag ${pass.has(i) ? "ok" : "bad"}`}>{pass.has(i) ? "pass" : "fail"} · needs {Math.max(0, need[i] - a)}</span>
        </div>))}
      </div>
    </Section>
    <Out value={out} label="Subjects passed" />
  </>);
};

V["least-resource-tasks"] = ([a], out) => {
  if (big(a.length, 30)) return <TooBig what={`n = ${a.length}`} />;
  const alive = a.map(() => true), mark = a.map(() => ""), steps = [];
  let step = 0;
  while (alive.some(Boolean)) {
    let best = -1;
    a.forEach((v, i) => { if (alive[i] && (best < 0 || v < a[best])) best = i; });
    step++; mark[best] = "#" + step; steps.push(a[best]); alive[best] = false;
    for (const d of [-1, 1]) { let j = best + d; while (j >= 0 && j < a.length && !alive[j]) j += d; if (j >= 0 && j < a.length) { alive[j] = false; mark[j] = "×" + step; } }
  }
  return (<>
    <Section label="Pick order (#) and the neighbours each pick removes (×)"><Tiles values={a} sub={i => mark[i]} hl={i => (mark[i].startsWith("#") ? "hl" : "dim")} /></Section>
    <Out value={`${steps.join(" + ")} = ${out}`} label="Total" />
  </>);
};

V["group-students"] = ([lv, sp], out) => {
  if (big(lv.length, 30)) return <TooBig what={`n = ${lv.length}`} />;
  const s = [...lv].sort((x, y) => x - y), groups = [];
  for (let i = 0; i < s.length;) { const st = s[i], g = []; while (i < s.length && s[i] - st <= sp) g.push(s[i++]); groups.push(g); }
  const min = s[0], max = Math.max(s[s.length - 1], min + 1);
  return (<>
    <Section label={`Levels on a line · each class spans at most ${sp}`}>
      <NumberLine min={min} max={max} rows={[{ items: groups.map((g, k) => ({ a: g[0], b: g[g.length - 1], color: pal(k), label: g.length > 1 ? `${g.length}` : undefined })) }, { items: s.map((v, k) => ({ a: v, point: true, color: pal(groups.findIndex(g => g.includes(v))) })) }]} />
    </Section>
    <Out value={out} label="Classes" />
  </>);
};

V["merge-intervals"] = ([iv], out) => {
  if (big(iv.length, 14)) return <TooBig what={`${iv.length} intervals`} />;
  const all = iv.flat().concat(out.flat()), min = Math.min(...all), max = Math.max(...all, min + 1);
  return (<>
    <Section label="Input intervals">
      <NumberLine min={min} max={max} rows={iv.map((x, i) => ({ items: [{ a: x[0], b: x[1], color: pal(i), label: `${x[0]}–${x[1]}` }] })).concat([{ label: "merged", items: out.map(x => ({ a: x[0], b: x[1], color: "var(--ok)", label: `${x[0]}–${x[1]}` })) }])} />
    </Section>
  </>);
};

V["binary-swaps"] = ([s], out) => {
  if (big(s.length, 60)) return <TooBig what={`length ${s.length}`} />;
  let ones = 0, zeros = 0, zf = 0, of = 0;
  for (const ch of s) { if (ch === "0") { zf += ones; zeros++; } else { of += zeros; ones++; } }
  return (<>
    <Section label="Binary string"><Tiles values={[...s]} color={(i, v) => (v === "1" ? "var(--accent)" : null)} /></Section>
    <div className="viz-row">
      <Section label={`All 0s first: ${zf} swaps`}><Tiles values={[..."0".repeat(zeros) + "1".repeat(ones)]} idx={false} color={(i, v) => (v === "1" ? "var(--accent)" : null)} /></Section>
      <Section label={`All 1s first: ${of} swaps`}><Tiles values={[..."1".repeat(ones) + "0".repeat(zeros)]} idx={false} color={(i, v) => (v === "1" ? "var(--accent)" : null)} /></Section>
    </div>
    <Out value={out} label="Minimum swaps" />
  </>);
};

V["inventory-allocation"] = ([bids, total], out) => {
  if (big(bids.length, 14)) return <TooBig what={`${bids.length} requests`} />;
  const order = [...bids].sort((x, y) => y[2] - x[2] || x[3] - y[3]), got = new Map(bids.map(b => [b[0], 0]));
  let rem = total;
  for (let i = 0; i < order.length;) {
    let j = i; while (j < order.length && order[j][2] === order[i][2]) j++;
    const g = order.slice(i, j); let moved = true;
    while (rem > 0 && moved) { moved = false; for (const b of g) if (rem > 0 && got.get(b[0]) < b[1]) { got.set(b[0], got.get(b[0]) + 1); rem--; moved = true; } }
    i = j;
  }
  return (<>
    <Section label={`Served by bid, then timestamp · ${total} items`}>
      <div className="tbl-wrap"><table className="vtable"><thead><tr><th>customer</th><th>bid</th><th>wants</th><th>time</th><th>gets</th></tr></thead>
        <tbody>{order.map(b => <tr key={b[0]}><td>#{b[0]}</td><td>{b[2]}</td><td>{b[1]}</td><td>{b[3]}</td><td><span className={`pill ${got.get(b[0]) ? "d-Easy" : "d-Hard"}`}>{got.get(b[0])}</span></td></tr>)}</tbody></table></div>
    </Section>
    <Out value={out} label="Got nothing" />
  </>);
};

V["top-k-frequent"] = ([a, k], out) => {
  if (big(a.length, 60)) return <TooBig what={`n = ${a.length}`} />;
  const cnt = new Map(); a.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1));
  const ks = [...cnt.keys()].sort((x, y) => cnt.get(y) - cnt.get(x) || x - y);
  return (<>
    <Section label="Frequency of each value (highest first)"><Bars values={ks.map(v => cnt.get(v))} sub={i => ks[i]} color={i => (i < k ? "var(--accent)" : "var(--line)")} /></Section>
    <Out value={out} label={`Top ${k}`} />
  </>);
};

V["first-unique-char"] = ([s], out) => {
  if (big(s.length, 50)) return <TooBig what={`length ${s.length}`} />;
  const cnt = {}; for (const ch of s) cnt[ch] = (cnt[ch] || 0) + 1;
  return (<>
    <Section label="Characters with their counts"><Tiles values={[...s]} sub={(i, v) => "×" + cnt[v]} hl={i => (i === out ? "ok" : cnt[s[i]] === 1 ? "hl" : "")} /></Section>
    <Out value={out} label="First unique index" />
  </>);
};

V["rating-threshold"] = ([r], out) => {
  if (big(r.length, 30)) return <TooBig what={`n = ${r.length}`} />;
  const s = [...r].sort((x, y) => y - x);
  return (<>
    <Section label={`Sorted high → low · the answer k = ${out}: at least k ratings ≥ k`}><Bars values={s} line={out} sub={i => i + 1} color={(i, v) => (i < out ? "var(--accent)" : "var(--line)")} /></Section>
    <Out value={out} />
  </>);
};

function IslandGrid({ R, C, land, highlightLargest }) {
  const { id, sizes } = islands(land, R, C);
  const largest = sizes.indexOf(Math.max(...sizes, 0));
  return (
    <CellGrid rows={R} cols={C} size={R * C > 150 ? 20 : 26} cell={(r, c) => land(r, c)
      ? { bg: highlightLargest && id[r][c] !== largest ? "color-mix(in srgb, " + pal(id[r][c]) + " 40%, transparent)" : pal(id[r][c]), fg: "#fff", text: highlightLargest && id[r][c] === largest ? sizes[largest] : "" }
      : { bg: "color-mix(in srgb, var(--accent) 10%, transparent)" }} />
  );
}

V["number-of-islands"] = ([g], out) => {
  const R = g.length, C = g[0].length;
  if (big(R * C, 400)) return <TooBig what={`${R}×${C}`} />;
  return (<><Section label="Each island in its own colour"><IslandGrid R={R} C={C} land={(r, c) => g[r][c] === "1"} /></Section><Out value={out} label="Islands" /></>);
};

V["max-area-island"] = ([g], out) => {
  const R = g.length, C = g[0].length;
  if (big(R * C, 400)) return <TooBig what={`${R}×${C}`} />;
  return (<><Section label="The largest island is solid; its area is written on each cell"><IslandGrid R={R} C={C} land={(r, c) => g[r][c] === 1} highlightLargest /></Section><Out value={out} label="Largest area" /></>);
};

V["lis"] = ([a], out) => {
  if (big(a.length, 40)) return <TooBig what={`n = ${a.length}`} />;
  const n = a.length, dp = Array(n).fill(1), prev = Array(n).fill(-1);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (a[j] < a[i] && dp[j] + 1 > dp[i]) { dp[i] = dp[j] + 1; prev[i] = j; }
  let end = dp.indexOf(Math.max(...dp)); const on = new Set();
  while (end >= 0) { on.add(end); end = prev[end]; }
  const seq = [...on].sort((x, y) => x - y).map(i => a[i]);
  return (<><Section label="One longest strictly increasing subsequence"><Tiles values={a} hl={i => (on.has(i) ? "hl" : "dim")} /></Section><Section label="Picked in order"><Chips items={seq} color={() => "var(--accent)"} /></Section><Out value={out} label="Length" /></>);
};

V["concatenated-words"] = ([words], out) => {
  if (big(words.length, 30)) return <TooBig what={`${words.length} words`} />;
  const set = new Set(words);
  const split = w => {
    const n = w.length, from = Array(n + 1).fill(-1); from[0] = 0;
    for (let i = 1; i <= n; i++) for (let j = 0; j < i; j++) if (from[j] >= 0 && !(j === 0 && i === n) && set.has(w.slice(j, i))) { from[i] = j; break; }
    if (from[n] < 0) return null;
    const parts = []; for (let i = n; i > 0; i = from[i]) parts.unshift(w.slice(from[i], i));
    return parts;
  };
  return (<>
    <Section label="Dictionary"><Chips items={words} /></Section>
    <Section label="Words built from other words">{out.length ? <div className="stack" style={{ gap: 6 }}>{out.map(w => { const p = split(w) || [w]; return <div key={w} className="vchips">{p.map((x, i) => <span key={i} className="vchip" style={{ background: pal(i), color: "#fff", borderColor: "transparent" }}>{x}</span>)}<span className="viz-note">= {w}</span></div>; })}</div> : <div className="viz-note">None.</div>}</Section>
  </>);
};

V["squirrel-nuts"] = ([tree, sq, nuts], out) => {
  const all = [tree, sq, ...nuts], R = Math.max(...all.map(p => p[0])) + 1, C = Math.max(...all.map(p => p[1])) + 1;
  if (big(R * C, 160)) return <TooBig what={`${R}×${C} area`} />;
  const d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  let first = 0; nuts.forEach((n, i) => { if (d(tree, n) - d(sq, n) > d(tree, nuts[first]) - d(sq, nuts[first])) first = i; });
  const at = (r, c) => {
    if (r === sq[0] && c === sq[1]) return { text: "🐿", bg: "var(--warn-soft)", title: "squirrel" };
    if (r === tree[0] && c === tree[1]) return { text: "🌳", bg: "var(--ok-soft)", title: "tree" };
    const k = nuts.findIndex(n => n[0] === r && n[1] === c);
    if (k >= 0) return { text: "🌰", bg: k === first ? "var(--accent-soft)" : "var(--surface)", ring: k === first ? "var(--accent)" : undefined, title: k === first ? "fetch this nut first" : "nut" };
    return { bg: "var(--surface-3)" };
  };
  return (<><Section label="Grid · the outlined nut is the best one to fetch first"><CellGrid rows={R} cols={C} cell={at} size={30} /></Section><Out value={out} label="Minimum steps" /></>);
};

V["capture-king"] = ([R, C, start, king, dirs], out) => {
  if (big(R * C, 150)) return <TooBig what={`${R}×${C} board`} />;
  const dist = Array.from({ length: R }, () => Array(C).fill(-1)); dist[start[0]][start[1]] = 0;
  const q = [start];
  for (let h = 0; h < q.length; h++) { const [r, c] = q[h]; for (const [dr, dc] of dirs) { const x = r + dr, y = c + dc; if (x >= 0 && y >= 0 && x < R && y < C && dist[x][y] < 0) { dist[x][y] = dist[r][c] + 1; q.push([x, y]); } } }
  const maxD = Math.max(1, ...dist.flat());
  const span = Math.max(1, ...dirs.flat().map(Math.abs)), P = 2 * span + 1;
  return (<>
    <div className="viz-row">
      <Section label="Moves needed to reach each square">
        <CellGrid rows={R} cols={C} cell={(r, c) => r === start[0] && c === start[1] ? { text: "♞", bg: "var(--accent)", fg: "#fff" }
          : r === king[0] && c === king[1] ? { text: "♚", bg: "var(--ok)", fg: "#fff", title: "king" }
          : { text: dist[r][c] < 0 ? "" : dist[r][c], bg: dist[r][c] < 0 ? "var(--surface-3)" : heat(dist[r][c] / maxD) }} />
      </Section>
      <Section label="One move">
        <CellGrid rows={P} cols={P} showIdx={false} size={20} cell={(r, c) => r === span && c === span ? { text: "♞", bg: "var(--accent)", fg: "#fff" }
          : dirs.some(([dr, dc]) => dr === r - span && dc === c - span) ? { bg: "var(--accent-soft)", ring: "var(--accent)" } : { bg: "var(--surface)" }} />
      </Section>
    </div>
    <Out value={out} label="Minimum moves" />
  </>);
};

V["streaming-islands"] = ([rows], out) => {
  const R = rows.length, C = rows[0].length;
  if (big(R * C, 300)) return <TooBig what={`${R}×${C}`} />;
  const { id } = islands((r, c) => rows[r][c] === "1", R, C);
  return (
    <Section label="Rows arrive top to bottom · island count after each row (colours = final islands)">
      <CellGrid rows={R} cols={C + 1} showIdx={false} cell={(r, c) => c === C
        ? { text: `→ ${out[r]}`, cls: "count", bg: "transparent" }
        : rows[r][c] === "1" ? { bg: pal(id[r][c]) } : { bg: "color-mix(in srgb, var(--accent) 10%, transparent)" }} />
    </Section>
  );
};

V["center-a-benefit"] = ([A, B, pairs], out) => {
  if (big(A.length, 16)) return <TooBig what={`n = ${A.length}`} />;
  const toA = new Set(), paired = new Set(pairs.flat());
  pairs.forEach(([x, y]) => toA.add(A[x] >= A[y] ? x : y));
  const free = A.map((_, i) => i).filter(i => !paired.has(i)).sort((x, y) => A[y] + B[y] - (A[x] + B[x]) || x - y);
  free.forEach((i, k) => k % 2 === 0 && toA.add(i));
  return (<>
    <Section label="Who gets each package">
      <div className="tbl-wrap"><table className="vtable"><thead><tr><th>pkg</th><th>A</th><th>B</th><th>A+B</th><th>rule</th><th>goes to</th></tr></thead>
        <tbody>{A.map((a, i) => <tr key={i}><td>{i}</td><td>{a}</td><td>{B[i]}</td><td>{a + B[i]}</td><td className="muted">{paired.has(i) ? "linked pair" : `free #${free.indexOf(i) + 1}`}</td><td><span className={`pill ${toA.has(i) ? "d-Easy" : "d-Medium"}`}>{toA.has(i) ? "A" : "B"}</span></td></tr>)}</tbody></table></div>
    </Section>
    <Out value={out} label="A's total" />
  </>);
};

V["permutation-sorter"] = ([a], out) => {
  if (big(a.length, 12)) return <TooBig what={`n = ${a.length}`} />;
  const key = x => x.join(","), goal = key([...a].sort((x, y) => x - y)), prev = new Map([[key(a), null]]), q = [a];
  for (let h = 0; h < q.length && !prev.has(goal); h++) {
    const s = q[h];
    for (const [op, t] of [["reverse", [...s].reverse()], ["shift", s.slice(1).concat(s.slice(0, 1))]]) if (!prev.has(key(t))) { prev.set(key(t), [key(s), op, s]); q.push(t); }
  }
  const path = [];
  if (prev.has(goal)) for (let k = goal; prev.get(k); k = prev.get(k)[0]) path.unshift([prev.get(k)[1], k.split(",").map(Number)]);
  return (<>
    <Section label="Shortest sequence of operations">
      {out < 0 ? <div className="viz-note">Not a rotation of 1..n or n..1, so it can never be sorted.</div> : (
        <div className="stack" style={{ gap: 8 }}>
          <div className="opline"><span className="op">start</span><Tiles values={a} idx={false} /></div>
          {path.map(([op, s], i) => <div key={i} className="opline"><span className="op">{i + 1}. {op}</span><Tiles values={s} idx={false} hl={(j, v) => (v === j + 1 ? "ok" : "")} /></div>)}
        </div>)}
    </Section>
    <Out value={out} label="Minimum operations" />
  </>);
};

V["server-allocation-cost"] = ([sv, m], out) => {
  if (big(sv.length, 20)) return <TooBig what={`n = ${sv.length}`} />;
  const cur = [...sv], steps = [];
  for (let t = 0; t < Math.min(m, 8); t++) {
    const live = cur.filter(v => v > 0); if (!live.length) break;
    const hi = Math.max(...live), lo = Math.min(...live), i = cur.indexOf(hi);
    steps.push({ t: t + 1, hi, lo, i }); cur[i]--;
  }
  return (<>
    <div className="viz-row">
      <Section label="Idle instances per server"><Bars values={sv} /></Section>
      <Section label={`First ${steps.length} customers`}>
        <div className="tbl-wrap"><table className="vtable"><thead><tr><th>#</th><th>max</th><th>min</th><th>cost</th><th>server</th></tr></thead>
          <tbody>{steps.map(s => <tr key={s.t}><td>{s.t}</td><td>{s.hi}</td><td>{s.lo}</td><td><b>{s.hi + s.lo}</b></td><td>{s.i}</td></tr>)}</tbody></table></div>
      </Section>
    </div>
    <Out value={out} label="Total cost" />
  </>);
};

V["warehouse-distribution"] = ([b], out) => {
  if (big(b.length, 30)) return <TooBig what={`n = ${b.length}`} />;
  const n = b.length, S = b.reduce((s, x) => s + x, 0), q = Math.floor(S / n), r = S % n;
  const order = b.map((v, i) => i).sort((x, y) => b[y] - b[x]), target = Array(n);
  order.forEach((i, k) => { target[i] = k < r ? q + 1 : q; });
  return (<>
    <Section label={`Piles → their target size (${r ? `${q} or ${q + 1}` : q}) · red gives boxes away, green receives`}>
      <Bars values={b} line={q} label={(i, v) => (v !== target[i] ? `${v}→${target[i]}` : v)} color={(i, v) => (v > target[i] ? "var(--bad)" : v < target[i] ? "var(--ok)" : "var(--accent)")} width={46} />
    </Section>
    <Out value={out} label="Moves" />
  </>);
};

V["count-faults"] = ([n, logs], out) => {
  if (big(logs.length, 24)) return <TooBig what={`${logs.length} logs`} />;
  const streak = {}, marks = logs.map(l => {
    const [s, st] = l.split(" ");
    if (st === "error") { streak[s] = (streak[s] || 0) + 1; if (streak[s] === 3) { streak[s] = 0; return [s, st, "replaced"]; } return [s, st, streak[s]]; }
    streak[s] = 0; return [s, st, 0];
  });
  return (<>
    <Section label="Logs in order (number = current error streak)">
      <div className="vchips">{marks.map(([s, st, k], i) => <span key={i} className="vchip" style={{ borderColor: pal(+s.slice(1) - 1), color: st === "error" ? "var(--bad)" : "var(--ok)", fontWeight: k === "replaced" ? 700 : 500, background: k === "replaced" ? "var(--bad-soft)" : undefined }}>{s} {st}{st === "error" ? (k === "replaced" ? " ⟳ replaced" : ` · ${k}`) : ""}</span>)}</div>
    </Section>
    <Out value={out} label="Replacements" />
  </>);
};

V["get-minimum-cost"] = ([A, B, m], out) => {
  if (big(m, 30) || big(A.length, 8)) return <TooBig what={`m = ${m}`} />;
  const taken = A.map(() => 0);
  for (let t = 0; t < m; t++) { let bi = 0; A.forEach((a, i) => { if (a + taken[i] * B[i] < A[bi] + taken[bi] * B[bi]) bi = i; }); taken[bi]++; }
  const cols = Math.min(8, Math.max(...taken) + 2);
  return (<>
    <Section label={`Price of the 1st, 2nd, 3rd… item of each type · cheapest ${m} highlighted`}>
      <div className="stack" style={{ gap: 6 }}>{A.map((a, i) => <div key={i} className="opline"><span className="op">type {i}</span><Tiles idx={false} values={Array.from({ length: cols }, (_, j) => a + j * B[i])} hl={j => (j < taken[i] ? "hl" : "dim")} /></div>)}</div>
    </Section>
    <Out value={out} label="Minimum total" />
  </>);
};

V["min-distance-centers"] = ([c, d], out) => {
  if (big(c.length, 14)) return <TooBig what={`n = ${c.length}`} />;
  const sc = [...c].sort((x, y) => x - y), sd = [...d].sort((x, y) => x - y), all = c.concat(d), min = Math.min(...all), max = Math.max(...all, min + 1);
  return (<>
    <Section label="Sort both lists and pair in order">
      <NumberLine min={min} max={max} rows={[{ label: "centers", items: sc.map((v, i) => ({ a: v, point: true, color: pal(i), label: i })) }, { label: "servers", items: sd.map((v, i) => ({ a: v, point: true, color: pal(i), label: i })) }, { items: sc.map((v, i) => ({ a: Math.min(v, sd[i]), b: Math.max(v, sd[i]), color: pal(i), faded: true, label: Math.abs(v - sd[i]) || undefined })) }]} />
    </Section>
    <Out value={out} label="Total lag" />
  </>);
};

V["k-consecutive-bags"] = ([segs, k], out) => {
  const min = Math.min(...segs.map(s => s[0])), max = Math.max(...segs.map(s => s[1]));
  if (big(max - min, 300) || big(segs.length, 20)) return <TooBig what={`span ${max - min}`} />;
  const val = new Map(); segs.forEach(([l, r, c]) => { for (let x = l; x <= r; x++) val.set(x, c); });
  let best = -1, bs = min;
  for (let s = min - k + 1; s <= max; s++) { let t = 0; for (let x = s; x < s + k; x++) t += val.get(x) || 0; if (t > best) { best = t; bs = s; } }
  const lo = Math.min(min, bs), hi = Math.max(max, bs + k - 1);
  return (<>
    <Section label={`Segments (money per bag) · best window of ${k} bags: ${bs}…${bs + k - 1}`}>
      <NumberLine min={lo} max={Math.max(hi, lo + 1)} highlight={[bs, bs + k - 1]} rows={[{ items: segs.map(([l, r, c], i) => ({ a: l, b: r, color: pal(i), label: c })) }]} />
    </Section>
    <Out value={out} label="Most money" />
  </>);
};

V["range-add-nondecreasing"] = ([a], out) => {
  if (big(a.length, 30)) return <TooBig what={`n = ${a.length}`} />;
  return (<>
    <Section label="Each drop must be paid for (red = needs a raise)">
      <Bars values={a} label={(i, v) => (i > 0 && a[i - 1] > v ? `+${a[i - 1] - v}` : v)} color={(i, v) => (i > 0 && a[i - 1] > v ? "var(--bad)" : "var(--accent)")} />
    </Section>
    <Out value={out} label="Sum of x" />
  </>);
};

V["drone-hub-ring"] = ([e, req], out) => {
  if (big(e.length, 14)) return <TooBig what={`${e.length} hubs`} />;
  const m = e.length, pos = [0, 0]; for (let h = 2; h <= m; h++) pos[h] = pos[h - 1] + e[h - 2];
  const loop = e.reduce((s, x) => s + x, 0); let cur = 1; const legs = [];
  for (const h of req) { const cw = Math.abs(pos[h] - pos[cur]); legs.push(`${cur}→${h}: ${Math.min(cw, loop - cw)}`); cur = h; }
  return (<>
    <div className="viz-row">
      <Section label="Hubs and travel times"><Ring values={e.map((_, i) => i + 1)} edgeLabels={e} colors={i => (i === 0 ? "var(--ok)" : req.includes(i + 1) ? "var(--accent)" : "var(--muted)")} center="start at 1" /></Section>
      <Section label="Legs (cheaper direction)"><Chips items={legs} color={i => pal(i)} /></Section>
    </div>
    <Out value={out} label="Total time" />
  </>);
};

V["password-strength"] = ([s], out) => {
  if (big(s.length, 40)) return <TooBig what={`length ${s.length}`} />;
  const last = {}, contrib = [...s].map((ch, i) => { const v = (i - (last[ch] ?? -1)) * (s.length - i); last[ch] = i; return v; });
  return (<>
    <Section label="What each position adds (as the first copy of its letter in a substring)"><Tiles values={[...s]} sub={i => "+" + contrib[i]} /></Section>
    <Out value={`${contrib.join(" + ")} = ${out}`} label="Strength" />
  </>);
};

/* ---------- tree and graph primitives (2027 additions) ---------- */
// nodes: [{ id, val, kids: [childId|null, childId|null] }], root id. Layout: in-order x, depth y.
function TreeSvg({ nodes, root, color, ring, levelLabel }) {
  const pos = {}, depthOf = {};
  let x = 0, maxD = 0;
  const walk = (id, d) => {
    if (id === null || id === undefined) return;
    const n = nodes[id];
    walk(n.kids[0], d + 1);
    pos[id] = x++; depthOf[id] = d; maxD = Math.max(maxD, d);
    walk(n.kids[1], d + 1);
  };
  walk(root, 0);
  const W = Math.max(1, x), cw = 46, rh = 58, pad = 26;
  const width = W * cw + pad * 2, height = (maxD + 1) * rh + 20;
  const cx = id => pad + pos[id] * cw + cw / 2, cy = id => 24 + depthOf[id] * rh;
  const ids = Object.keys(pos).map(Number);
  return (
    <svg className="tree-svg" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width }}>
      {levelLabel && Array.from({ length: maxD + 1 }, (_, d) => <text key={"lv" + d} x={4} y={24 + d * rh + 4} style={{ fill: "var(--muted)", fontSize: 10 }}>{levelLabel(d)}</text>)}
      {ids.flatMap(id => nodes[id].kids.filter(k => k !== null && k !== undefined && pos[k] !== undefined).map(k => (
        <line key={id + "-" + k} x1={cx(id)} y1={cy(id)} x2={cx(k)} y2={cy(k)} style={{ stroke: "var(--line)", strokeWidth: 2 }} />)))}
      {ids.map(id => (
        <g key={id}>
          <circle cx={cx(id)} cy={cy(id)} r={16} style={{ fill: color ? color(id) : "var(--surface)", stroke: ring && ring(id) ? ring(id) : "var(--line)", strokeWidth: ring && ring(id) ? 3 : 1.5 }} />
          <text x={cx(id)} y={cy(id) + 4} textAnchor="middle" style={{ fill: color && color(id) !== "var(--surface)" ? "#fff" : "var(--ink)", fontSize: 11, fontWeight: 700 }}>{nodes[id].val}</text>
        </g>
      ))}
    </svg>
  );
}

function levelOrderTree(values) {
  const nodes = [];
  if (!values.length || values[0] === null) return { nodes, root: null };
  nodes.push({ val: values[0], kids: [null, null] });
  const q = [0];
  let i = 1;
  while (q.length && i < values.length) {
    const id = q.shift();
    for (const side of [0, 1]) {
      if (i < values.length && values[i] !== null) { nodes.push({ val: values[i], kids: [null, null] }); nodes[id].kids[side] = nodes.length - 1; q.push(nodes.length - 1); }
      i++;
    }
  }
  return { nodes, root: 0 };
}

// directed graph in layers: layers = [[nodeLabel,...], ...], edges = [[from, to, label?]]
function LayerGraph({ layers, edges, color }) {
  const colW = 110, rowH = 58, pad = 30;
  const pos = {};
  layers.forEach((layer, li) => layer.forEach((n, ri) => { pos[n] = [pad + li * colW + 20, pad + ri * rowH]; }));
  const width = pad * 2 + layers.length * colW, height = pad * 2 + (Math.max(...layers.map(l => l.length)) - 1) * rowH;
  return (
    <svg className="tree-svg" viewBox={`0 0 ${width} ${height}`} style={{ width, maxWidth: "100%" }}>
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style={{ fill: "var(--muted)" }} /></marker></defs>
      {edges.map(([a, b, label], i) => {
        if (!pos[a] || !pos[b]) return null;
        const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
        const sx = x1 + (dx / d) * 18, sy = y1 + (dy / d) * 18, ex = x2 - (dx / d) * 20, ey = y2 - (dy / d) * 20;
        return (<g key={i}><line x1={sx} y1={sy} x2={ex} y2={ey} markerEnd="url(#arr)" style={{ stroke: "var(--muted)", strokeWidth: 1.4 }} />
          {label !== undefined && <text x={(sx + ex) / 2} y={(sy + ey) / 2 - 4} textAnchor="middle" style={{ fill: "var(--accent)", fontSize: 10, fontWeight: 700 }}>{label}</text>}</g>);
      })}
      {Object.entries(pos).map(([n, [x, y]]) => (
        <g key={n}><circle cx={x} cy={y} r={17} style={{ fill: color ? color(n) : "var(--accent)" }} /><text x={x} y={y + 4} textAnchor="middle" style={{ fill: "#fff", fontSize: 11, fontWeight: 700 }}>{n}</text></g>
      ))}
    </svg>
  );
}

/* ---------- 2027-cycle problem diagrams ---------- */
V["delivery-logs-warehouses"] = ([logs, k], out) => {
  if (big(logs.length, 12) || big(k, 16)) return <TooBig what={`n = ${logs.length}, k = ${k}`} />;
  const half = k / 2;
  let best = { v: -1 };
  for (let m = 1; m <= Math.max(...logs); m++) {
    const full = logs.reduce((s, c) => s + Math.floor(c / m), 0);
    if (full < half) break;
    const spare = Math.min(full - half, half), need = half - spare;
    const rem = logs.map(c => c % m).sort((a, b) => b - a).slice(0, need);
    const v = spare * m + rem.reduce((s, x) => s + x, 0);
    if (v > best.v) best = { v, m, loads: Array(half + spare).fill(m).concat(rem, Array(Math.max(0, need - rem.length)).fill(0)) };
  }
  const loads = (best.loads || Array(k).fill(0)).slice(0, k).sort((a, b) => a - b);
  return (<>
    <Section label="Logs per delivery unit"><Tiles values={logs} /></Section>
    <Section label={`Warehouses after filling (cut size m = ${best.m}) · secure = the ${half} smallest`}>
      <Bars values={loads} color={i => (i < half ? "var(--accent)" : "var(--line)")} sub={i => (i < half ? "secure" : "")} width={40} />
    </Section>
    <Out value={out} label="Logs in secure warehouses" />
  </>);
};

V["spread-grid-time"] = ([g], out) => {
  const R = g.length, C = g[0].length;
  if (big(R * C, 225)) return <TooBig what={`${R}×${C}`} />;
  const t = g.map(row => row.map(v => (v === 2 ? 0 : -1))), q = [];
  g.forEach((row, r) => row.forEach((v, c) => v === 2 && q.push([r, c])));
  for (let h = 0; h < q.length; h++) {
    const [r, c] = q[h];
    for (const [x, y] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) if (x >= 0 && y >= 0 && x < R && y < C && g[x][y] === 1 && t[x][y] < 0) { t[x][y] = t[r][c] + 1; q.push([x, y]); }
  }
  const maxT = Math.max(1, ...t.flat());
  return (<>
    <Section label="Minute each cell becomes active (✗ = never reached)">
      <CellGrid rows={R} cols={C} cell={(r, c) => g[r][c] === 0 ? { bg: "var(--surface-3)" }
        : g[r][c] === 2 ? { bg: "var(--accent)", fg: "#fff", text: "0" }
        : t[r][c] < 0 ? { bg: "var(--bad-soft)", fg: "var(--bad)", text: "✗" } : { bg: heat(t[r][c] / maxT), text: t[r][c] }} />
    </Section>
    <Out value={out} label="Minutes" />
  </>);
};

V["binary-strings-budget"] = ([strs, mo, mz], out) => {
  if (big(strs.length, 12)) return <TooBig what={`${strs.length} strings`} />;
  const cost = strs.map(s => [s.split("1").length - 1, s.length - (s.split("1").length - 1)]);
  let pick = [];
  for (let mask = 0; mask < 1 << strs.length; mask++) {
    let o = 0, z = 0, sel = [];
    strs.forEach((_, i) => { if (mask & (1 << i)) { o += cost[i][0]; z += cost[i][1]; sel.push(i); } });
    if (o <= mo && z <= mz && sel.length > pick.length) pick = sel;
  }
  return (<>
    <Section label={`Budgets: ${mo} ones, ${mz} zeros · one best choice highlighted`}>
      <div className="vchips">{strs.map((s, i) => <span key={i} className="vchip" style={pick.includes(i) ? { background: "var(--accent)", color: "#fff", borderColor: "transparent" } : { opacity: 0.55 }}>{s} <small>({cost[i][0]}·1, {cost[i][1]}·0)</small></span>)}</div>
    </Section>
    <Out value={out} label="Strings chosen" />
  </>);
};

V["bst-lca"] = ([order, p, q], out) => {
  if (big(order.length, 25)) return <TooBig what={`n = ${order.length}`} />;
  const nodes = [{ val: order[0], kids: [null, null] }];
  for (const v of order.slice(1)) {
    let cur = 0;
    for (;;) { const side = v < nodes[cur].val ? 0 : 1; if (nodes[cur].kids[side] === null) { nodes.push({ val: v, kids: [null, null] }); nodes[cur].kids[side] = nodes.length - 1; break; } cur = nodes[cur].kids[side]; }
  }
  return (<>
    <Section label={`Tree built by insertion · p = ${p}, q = ${q}, their lowest common ancestor in green`}>
      <TreeSvg nodes={nodes} root={0} color={id => (nodes[id].val === out ? "var(--ok)" : nodes[id].val === p || nodes[id].val === q ? "var(--accent)" : "var(--surface)")} />
    </Section>
    <Out value={out} label="LCA" />
  </>);
};

V["evaluate-division"] = ([eqs, vals, qs], out) => {
  if (big(eqs.length, 12)) return <TooBig what={`${eqs.length} equations`} />;
  const vars = [...new Set(eqs.flat())];
  const adj = Object.fromEntries(vars.map(v => [v, []]));
  eqs.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const depth = {}, layers = [];
  for (const root of vars) {
    if (depth[root] !== undefined) continue;
    depth[root] = 0;
    for (let q = [root], h = 0; h < q.length; h++) for (const w of adj[q[h]]) if (depth[w] === undefined) { depth[w] = depth[q[h]] + 1; q.push(w); }
  }
  vars.forEach(v => (layers[depth[v]] = layers[depth[v]] || []).push(v));
  return (<>
    <div className="viz-row">
      <Section label="Equations as a graph (a → b labelled a / b)"><LayerGraph layers={layers.filter(l => l.length)} edges={eqs.map(([a, b], i) => [a, b, vals[i]])} color={n => pal(vars.indexOf(n))} /></Section>
      <Section label="Queries">
        <div className="tbl-wrap"><table className="vtable"><thead><tr><th>query</th><th>answer</th></tr></thead>
          <tbody>{qs.map(([c, d], i) => <tr key={i}><td>{c} / {d}</td><td><b>{out[i] === -1 ? "−1 (unknown)" : Math.round(out[i] * 1e5) / 1e5}</b></td></tr>)}</tbody></table></div>
      </Section>
    </div>
  </>);
};

V["reversi-move"] = ([board, row, col, player], out) => {
  const R = board.length, C = board[0].length;
  if (big(R * C, 100)) return <TooBig what={`${R}×${C}`} />;
  const stone = (ch, extra = {}) => ch === "." ? { bg: "color-mix(in srgb, var(--ok) 16%, transparent)", ...extra }
    : { bg: "color-mix(in srgb, var(--ok) 16%, transparent)", text: ch === "B" ? "●" : "○", fg: ch === "B" ? "var(--ink)" : "var(--ink)", ...extra };
  const flipped = (r, c) => out[r][c] !== board[r][c] && !(r === row && c === col);
  return (<>
    <div className="viz-row">
      <Section label={`Before · ${player === "B" ? "● black" : "○ white"} plays (${row}, ${col})`}><CellGrid rows={R} cols={C} size={30} cell={(r, c) => stone(board[r][c], r === row && c === col ? { ring: "var(--accent)" } : {})} /></Section>
      <Section label="After (flipped stones outlined)"><CellGrid rows={R} cols={C} size={30} cell={(r, c) => stone(out[r][c], flipped(r, c) ? { ring: "var(--warn)" } : r === row && c === col && out[r][c] !== "." ? { ring: "var(--accent)" } : {})} /></Section>
    </div>
    {board.join() === out.join() && <div className="viz-note">Nothing can be flipped, so the move is illegal and the board stays the same.</div>}
  </>);
};

V["content-label-window"] = ([items, k], out) => {
  if (!items.length) return <><div className="viz-note">No items.</div><Out value={out} /></>;
  if (big(items.length, 14)) return <TooBig what={`${items.length} items`} />;
  const labels = [...new Set(items.flat())];
  return (<>
    <Section label={`Items and their labels · at most k = ${k} distinct labels in the window`}>
      <div className="items-row">{items.map((labs, i) => (
        <div key={i} className={`item-card${out[0] >= 0 && i >= out[0] && i <= out[1] ? " in" : ""}`}>
          <div className="vchips">{labs.map(l => <span key={l} className="vchip" style={{ background: pal(labels.indexOf(l)), color: "#fff", borderColor: "transparent" }}>{l}</span>)}</div>
          <i className="ix">{i}</i>
        </div>))}</div>
    </Section>
    <Out value={out} label="Longest window" />
  </>);
};

V["package-order-smallest"] = ([a, k], out) => {
  if (big(a.length, 30)) return <TooBig what={`n = ${a.length}`} />;
  let bi = 0;
  const res = i => a.slice(0, i).concat(a.slice(i, i + k).sort((x, y) => x - y), a.slice(i + k));
  const cmp = (x, y) => { for (let t = 0; t < x.length; t++) if (x[t] !== y[t]) return x[t] - y[t]; return 0; };
  for (let i = 1; i + k <= a.length; i++) if (cmp(res(i), res(bi)) < 0) bi = i;
  return (<>
    <Section label={`Input · best window of k = ${k} starts at index ${bi}`}><Tiles values={a} hl={i => (i >= bi && i < bi + k ? "hl" : "")} /></Section>
    <Section label="After sorting that window"><Tiles values={out} hl={(i, v) => (v !== a[i] ? "ok" : "")} /></Section>
  </>);
};

V["frequent-item-pair"] = ([orders], out) => {
  if (big(orders.length, 12)) return <TooBig what={`${orders.length} orders`} />;
  const cnt = new Map();
  orders.forEach(o => { const ids = o.split(" ").sort(); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const k = ids[i] + " + " + ids[j]; cnt.set(k, (cnt.get(k) || 0) + 1); } });
  const top = [...cnt.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1)).slice(0, 6);
  return (<>
    <Section label="Orders"><div className="stack" style={{ gap: 6 }}>{orders.map((o, i) => <div key={i} className="opline"><span className="op">order {i}</span><Chips items={o.split(" ")} /></div>)}</div></Section>
    <Section label="Pairs bought together (most frequent first)">
      {top.length ? <div className="tbl-wrap"><table className="vtable"><tbody>{top.map(([p, c], i) => <tr key={p}><td>{i === 0 ? <b>{p}</b> : p}</td><td>{c}×</td></tr>)}</tbody></table></div> : <div className="viz-note">No order has two products.</div>}
    </Section>
    <Out value={out} label="Answer" />
  </>);
};

V["zigzag-tree"] = ([vals], out) => {
  const { nodes, root } = levelOrderTree(vals);
  if (root === null) return <><div className="viz-note">Empty tree.</div><Out value={out} /></>;
  if (big(nodes.length, 31)) return <TooBig what={`${nodes.length} nodes`} />;
  return (<>
    <Section label="Levels alternate direction"><TreeSvg nodes={nodes} root={root} levelLabel={d => (d % 2 === 0 ? "→" : "←")} color={() => "var(--accent)"} /></Section>
    <Out value={out} label="Spiral order" />
  </>);
};

V["distribute-parcels"] = ([agents, extra], out) => {
  if (big(agents.length, 16) || big(out, 10000)) return <TooBig what={`n = ${agents.length}`} />;
  const add = agents.map(a => Math.max(0, out - a));
  let left = extra, give = agents.map(() => 0);
  agents.map((a, i) => i).sort((x, y) => agents[x] - agents[y]).forEach(i => { const g = Math.min(add[i], left); give[i] = g; left -= g; });
  return (<>
    <Section label={`Existing parcels (blue) plus the ${extra} extra (green), filling the lowest agents first`}>
      <div className="bars" style={{ height: 150 }}>
        {agents.map((a, i) => (
          <div key={i} className="bar-col" style={{ width: 32 }}>
            <div className="bar-val">{a + give[i]}</div>
            <div className="bar-space" style={{ height: 110 }}>
              <div className="bar" style={{ bottom: 0, height: (110 * a) / Math.max(out, 1), background: "var(--accent)" }} />
              <div className="bar" style={{ bottom: (110 * a) / Math.max(out, 1), height: (110 * give[i]) / Math.max(out, 1), background: "var(--ok)", borderRadius: "6px 6px 0 0" }} />
            </div>
            <div className="bar-ix">{i}</div>
          </div>))}
      </div>
    </Section>
    <Out value={out} label="Minimum possible maximum" />
  </>);
};

V["task-scheduler-cooling"] = ([tasks, n], out) => {
  if (big(tasks.length, 24)) return <TooBig what={`${tasks.length} tasks`} />;
  const left = {}; tasks.forEach(t => { left[t] = (left[t] || 0) + 1; });
  const last = {}, slots = [];
  for (let t = 0; Object.values(left).some(v => v > 0); t++) {
    const ready = Object.keys(left).filter(c => left[c] > 0 && (last[c] === undefined || t - last[c] > n)).sort((a, b) => left[b] - left[a] || (a < b ? -1 : 1));
    if (ready.length) { const c = ready[0]; left[c]--; last[c] = t; slots.push(c); } else slots.push("idle");
  }
  const letters = [...new Set(tasks)].sort();
  return (<>
    <Section label={`One optimal schedule · same letters at least ${n} apart`}><Tiles values={slots.map(s => (s === "idle" ? "·" : s))} color={(i, v) => (v === "·" ? null : pal(letters.indexOf(v)))} /></Section>
    <Out value={out} label="Intervals" />
  </>);
};

V["subarray-sum-equals-k"] = ([a, k], out) => {
  if (big(a.length, 24)) return <TooBig what={`n = ${a.length}`} />;
  const hits = [];
  for (let i = 0; i < a.length; i++) { let s = 0; for (let j = i; j < a.length; j++) { s += a[j]; if (s === k) hits.push([i, j]); } }
  let pre = 0;
  return (<>
    <Section label="Values with running prefix sums"><Tiles values={a} sub={i => { pre += a[i]; return "Σ" + pre; }} /></Section>
    <Section label={`Subarrays summing to ${k}`}>{hits.length ? <Chips items={hits.map(([i, j]) => `${i}…${j}`)} color={i => pal(i)} /> : <div className="viz-note">None.</div>}</Section>
    <Out value={out} label="Count" />
  </>);
};

V["max-consecutive-ones-iii"] = ([a, k], out) => {
  if (big(a.length, 40)) return <TooBig what={`n = ${a.length}`} />;
  let best = [0, -1];
  for (let l = 0, z = 0, r = 0; r < a.length; r++) { z += 1 - a[r]; while (z > k) { z -= 1 - a[l]; l++; } if (r - l > best[1] - best[0]) best = [l, r]; }
  return (<>
    <Section label={`Best window ${best[0]}…${best[1]} with at most ${k} zero${k === 1 ? "" : "s"} flipped (orange)`}>
      <Tiles values={a} color={(i, v) => (i >= best[0] && i <= best[1] ? (v === 0 ? "var(--warn)" : "var(--ok)") : v === 1 ? "color-mix(in srgb, var(--ok) 45%, transparent)" : null)} />
    </Section>
    <Out value={out} label="Longest run" />
  </>);
};

V["product-except-self"] = ([a], out) => {
  if (big(a.length, 16)) return <TooBig what={`n = ${a.length}`} />;
  const pre = [], suf = [];
  a.forEach((_, i) => { pre[i] = i === 0 ? 1 : pre[i - 1] * a[i - 1]; });
  for (let i = a.length - 1; i >= 0; i--) suf[i] = i === a.length - 1 ? 1 : suf[i + 1] * a[i + 1];
  return (<>
    <Section label="Input"><Tiles values={a} /></Section>
    <Section label="Answer = product before × product after"><Tiles values={out} sub={i => `${pre[i]}×${suf[i]}`} hl={() => "ok"} /></Section>
  </>);
};

V["kth-largest-stream"] = ([k, init, inc], out) => {
  if (big(inc.length, 12) || big(init.length, 20)) return <TooBig what={`${inc.length} arrivals`} />;
  const pool = [...init];
  const rows = inc.map((s, i) => { pool.push(s); const top = [...pool].sort((x, y) => y - x).slice(0, k); return { s, top, kth: out[i] }; });
  return (<>
    <Section label={`Starting scores: ${init.join(", ") || "none"} · k = ${k}`}>
      <div className="tbl-wrap"><table className="vtable"><thead><tr><th>arrives</th><th>top {k}</th><th>k-th</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td>{r.s}</td><td className="mono">{r.top.join(", ")}</td><td><b>{r.kth}</b></td></tr>)}</tbody></table></div>
    </Section>
  </>);
};

V["service-dependency-order"] = ([n, pre], out) => {
  if (big(n, 14)) return <TooBig what={`${n} services`} />;
  const depth = Array(n).fill(0);
  for (let it = 0; it < n; it++) pre.forEach(([a, b]) => { if (depth[a] < depth[b] + 1 && depth[b] + 1 < n) depth[a] = depth[b] + 1; });
  const layers = [];
  for (let s = 0; s < n; s++) (layers[depth[s]] = layers[depth[s]] || []).push(String(s));
  return (<>
    <Section label="Dependencies (arrow = must deploy first)"><LayerGraph layers={layers.filter(Boolean)} edges={pre.map(([a, b]) => [String(b), String(a)])} color={nd => (out.length ? pal(out.indexOf(Number(nd))) : "var(--bad)")} /></Section>
    {out.length ? <Out value={out} label="Deploy order (smallest ready first)" /> : <div className="viz-note" style={{ color: "var(--bad)" }}>There's a cycle, so no order exists: the answer is [].</div>}
  </>);
};

V["get-dna-sequence"] = ([s], out) => {
  if (big(s.length, 44)) return <TooBig what={`length ${s.length}`} />;
  const color = {};
  out.forEach((w, i) => { let p = s.indexOf(w); while (p !== -1) { for (let j = p; j < p + 10; j++) if (color[j] === undefined) color[j] = pal(i); p = s.indexOf(w, p + 1); } });
  return (<>
    <Section label="Letters covered by a repeated 10-letter window are coloured (10 per row)">
      {Array.from({ length: Math.ceil(s.length / 10) }, (_, r) => <Tiles key={r} values={[...s.slice(r * 10, r * 10 + 10)]} offset={r * 10} color={i => color[i] || null} />)}
    </Section>
    <Out value={out} label="Repeated windows" />
  </>);
};

/* ---------- public component ---------- */
export function ProblemViz({ id, args, expected }) {
  const fn = V[id];
  if (!fn || !args) return null;
  let body;
  try { body = fn(args, expected); } catch { return null; }
  if (!body) return null;
  return <div className="viz">{body}</div>;
}
