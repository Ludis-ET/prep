import CONTENT from "../data/content.json";

export default function Principles() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">The yardstick for the work simulation and work style surveys</p>
        <h1>The 16 Leadership Principles</h1>
        <p className="lede">Each one with what it means and how it shows up for a software engineer. In the simulation, most "most effective" answers combine Customer Obsession, Ownership, Dive Deep and Earn Trust.</p>
      </header>
      <div className="lp-grid">
        {CONTENT.lp.map(([name, meaning, example], i) => (
          <div key={name} className="card lp-card">
            <span className="n">{String(i + 1).padStart(2, "0")}</span>
            <h3>{name}</h3>
            <p className="small">{meaning}</p>
            <p className="small muted"><b>As an SDE:</b> {example}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
