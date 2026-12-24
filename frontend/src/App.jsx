import { useEffect, useState } from "react";
import { Health, NextStep, EmailReminder } from "./Insights";
import { StartFromZero, CheckScore } from "./Guides";

const inDays = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const rupees = n => "₹" + Math.round(n).toLocaleString("en-IN");
const card = () => ({ name: "My card", limit: 0, balance: 0, min_due: 0, overdue: 0, statement_date: inDays(6), due_date: inDays(20) });
const loan = () => ({ name: "My loan", emi: 0, overdue: 0, due_date: inDays(12) });
const empty = { score: "", budget: 0, recent_applications: 0, report_error: false, cards: [card()], loans: [] };
const sample = () => ({ ...empty, score: 680, budget: 15000, recent_applications: 3,
  cards: [{ ...card(), name: "Sample card", limit: 50000, balance: 32500, min_due: 1600 }],
  loans: [{ ...loan(), name: "Phone loan", emi: 2500, overdue: 2500 }] });
const labels = { name: "Name", limit: "Credit limit", balance: "Balance", min_due: "Minimum due", overdue: "Overdue now", emi: "Monthly EMI", statement_date: "Statement date", due_date: "Due date" };

const scenarios = {
  "Missed a payment": sample,
  "High card usage": () => ({ ...empty, score: 720, budget: 30000, cards: [{ ...card(), limit: 80000, balance: 68000, min_due: 3400 }] }),
  "Doing well": () => ({ ...empty, score: 790, budget: 10000, cards: [{ ...card(), limit: 100000, balance: 12000, min_due: 600 }] }),
  "Blank form": () => empty,
};
const scoreNote = s => !s ? "No score entered. The plan is based on your dues and balances." : s >= 750 ? `Your score of ${s} is generally considered strong. Focus on keeping it that way.` : s >= 650 ? `Your score of ${s} has room to improve.` : `Your score of ${s} is on the lower side. Start with overdue and upcoming payments.`;

const pages = [["home", "Overview"], ["details", "My details"], ["plan", "Action plan"], ["simulator", "Simulator"], ["progress", "Progress"], ["zero", "Start from zero"], ["score", "Check your score"]];
const page = () => pages.find(x => "#" + x[0] === location.hash)?.[0] || "home";

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

export default function App() {
  const [p, setP] = useState(() => load("cs-profile", empty));
  const [plan, setPlan] = useState(() => load("cs-plan", null));
  useEffect(() => { try { localStorage.setItem("cs-profile", JSON.stringify(p)); localStorage.setItem("cs-plan", JSON.stringify(plan)); } catch {} }, [p, plan]);
  const [prog, setProg] = useState({ done: [], history: [] });
  const [extra, setExtra] = useState(0);
  const [error, setError] = useState("");
  const [tab, setTab] = useState(page);
  useEffect(() => { const go = () => { setTab(page()); window.scrollTo(0, 0); }; window.addEventListener("hashchange", go); return () => window.removeEventListener("hashchange", go); }, []);

  useEffect(() => { fetch("/api/progress").then(r => r.json()).then(setProg).catch(() => setError("Start the Flask server, then refresh.")); }, []);

  const save = next => { setProg(next); fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) }); };
  const edit = changes => { setP({ ...p, ...changes }); setPlan(null); };

  function tick(a, on) {
    const onTime = { ...prog.onTime };
    if (on && a.id.startsWith("due")) onTime[a.id] = inDays(0) <= a.by; else delete onTime[a.id];
    save({ ...prog, onTime, done: on ? [...prog.done, a.id] : prog.done.filter(d => d !== a.id) });
  }
  const marks = Object.values(prog.onTime || {});

  async function build() {
    try {
      const res = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const data = await res.json();
      if (!res.ok) return setError(data.error);
      location.hash = "plan"; setPlan(data); setError(""); setExtra(0);
      const today = inDays(0);
      save({ ...prog, history: [...prog.history.filter(h => h.date !== today), { date: today, usage: data.usage_now, score: p.score }] });
    } catch { setError("Could not reach the server. Is Flask running?"); }
  }

  const num = (label, key) => <label>{label}<input type="number" min="0" value={p[key] || ""} placeholder="0" onChange={e => edit({ [key]: e.target.value === "" ? "" : +e.target.value })} /></label>;

  const rows = (key, make) => <>
    {p[key].map((item, i) => <fieldset key={i}>
      {Object.keys(make()).map(f => <label key={f}>{labels[f]}
        <input type={f.includes("date") ? "date" : f === "name" ? "text" : "number"} min="0" value={item[f] || ""}
          onChange={e => edit({ [key]: p[key].map((x, j) => j === i ? { ...x, [f]: f === "name" || f.includes("date") ? e.target.value : +e.target.value } : x) })} />
      </label>)}
      <button className="link" onClick={() => edit({ [key]: p[key].filter((_, j) => j !== i) })}>Remove</button>
    </fieldset>)}
    <button className="link" onClick={() => edit({ [key]: [...p[key], { ...make(), name: `${make().name} ${p[key].length + 1}` }] })}>Add {key === "cards" ? "card" : "loan"}</button>
  </>;

  const limit = p.cards.reduce((s, c) => s + c.limit, 0);
  const balance = p.cards.reduce((s, c) => s + c.balance, 0);
  const after = limit ? Math.max(balance - extra, 0) / limit * 100 : 0;
  const doneCount = plan ? plan.actions.filter(a => prog.done.includes(a.id)).length : 0;

  return <main>
    <header><div><h1><i aria-hidden="true">↗</i>CreditSpring</h1></div>
      <nav>{pages.map(([k, n]) => <a key={k} href={"#" + k} aria-current={tab === k ? "page" : undefined}>{n}</a>)}</nav>
      <a className="pill" href="#details">Build my plan</a></header>
    {tab === "zero" && <StartFromZero />}
    {tab === "score" && <CheckScore score={p.score} />}
    {tab === "home" && <div className="results">
      <div className="hero">
        <div><h2>The clearest plan for your next credit move</h2><p>Turn your cards, loans and spare money into dated actions you can follow.</p>
          <a className="pill light" href="#details">Build my plan</a></div>
        <svg viewBox="0 0 320 300" role="img" aria-label={p.score ? `Your entered score is ${p.score}` : "No score entered"}>
          {[70, 115, 160].map(r => <circle key={r} className="orbit" cx="160" cy="220" r={r} />)}
          {[["₹", 160, 60], ["✓", 61, 162], ["↗", 259, 162]].map(([s, x, y]) => <g key={s}><circle className="node" cx={x} cy={y} r="20" /><text x={x} y={y + 6}>{s}</text></g>)}
          <circle className="core" cx="160" cy="220" r="48" />
          <text className="score" x="160" y="229">{p.score || "CS"}</text>
        </svg>
      </div>
      <div className="strip">{["No PAN or Aadhaar", "Explainable rules", "Calendar reminders", "No score promises"].map(x => <b key={x}>{x}</b>)}</div>
      <h2 className="lead">A clear path from dues to better habits</h2>
      <div className="tiles">{[["1. Add details", "Cards, loans, due dates and what you can spare.", "details"], ["2. Follow the plan", "Overdue first, then dues, then card usage.", "plan"], ["3. Track habits", "See completed actions and on-time dues.", "progress"]].map(([h, d, to]) => <a className="panel" key={to} href={"#" + to}><h3>{h}</h3><p>{d}</p></a>)}</div>
    </div>}
    {tab === "details" && <section className="form panel">
      <h2>Your money</h2>
      <label>Start with an example, then change any value
        <select value="" onChange={e => { setP(scenarios[e.target.value]()); setPlan(null); setExtra(0); }}>
          <option value="" disabled>Choose a scenario</option>
          {Object.keys(scenarios).map(k => <option key={k}>{k}</option>)}
        </select></label>
      {num("Amount you can spare now (₹)", "budget")}
      {num("CIBIL score, if known", "score")}
      {num("Applications in the last 3 months", "recent_applications")}
      <label className="check"><input type="checkbox" checked={p.report_error} onChange={e => edit({ report_error: e.target.checked })} />My report has an error</label>
      <h3>Cards</h3>{rows("cards", card)}
      <h3>Loans</h3>{rows("loans", loan)}
      <button className="primary" onClick={build}>Make my plan</button>
      {error && <p role="alert" className="warn">{error}</p>}
    </section>}
    {["plan", "simulator", "progress"].includes(tab) && <section className="results">
      {tab === "plan" && <div className="panel">
      <h2>Your plan</h2>
      {!plan && <p>No plan yet. <a href="#details">Add your details</a> to create one.</p>}
      {plan && <>
        <p>{scoreNote(p.score)}</p>
        <Health p={p} plan={plan} />
        <NextStep actions={plan.actions} done={prog.done} />
        <EmailReminder actions={plan.actions} done={prog.done} />
        <div className="stats">
          <div className="ring" style={{ "--v": Math.min(plan.usage_after, 100) }}><b>{plan.usage_after}%</b></div>
          <div><span>Card usage</span><strong>{plan.usage_now}% → {plan.usage_after}%</strong></div>
          <div className={plan.shortfall > 0 ? "bad" : ""}><span>{plan.shortfall > 0 ? "Short for dues" : "Left over"}</span><strong>{rupees(plan.shortfall > 0 ? plan.shortfall : plan.left_over)}</strong></div>
        </div>
        {plan.shortfall > 0 && <p className="alert">Contact your lender before the due date.</p>}
        <progress max={plan.actions.length || 1} value={doneCount} /> {doneCount} of {plan.actions.length} marked done
        <ol className="plan">{plan.actions.map(a => <li key={a.id} className={prog.done.includes(a.id) ? "done" : ""}>
          <time>{new Date(a.by).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</time>
          <div><h3>{a.title}</h3>
            {a.need > 0 && <strong>{rupees(a.pay)}{a.short > 0 && <span className="warn"> ({rupees(a.short)} short)</span>}</strong>}
            <p>{a.why}</p>
            <label className="check"><input type="checkbox" checked={prog.done.includes(a.id)} onChange={e => tick(a, e.target.checked)} />I've done this</label>
          </div></li>)}</ol>
      </>}
      </div>}
      {tab === "simulator" && (balance > 0 ? <div className="panel">
      <h2>What if you pay more?</h2>
      <input type="range" aria-label="Payment amount" min="0" max={balance} step="500" value={extra} onChange={e => setExtra(+e.target.value)} />
      <p>Paying {rupees(extra)} on your cards puts usage at <b>{after.toFixed(1)}%</b>.</p>
      </div> : <div className="panel">Add a card balance in <a href="#details">My details</a> to use the simulator.</div>)}
      {tab === "progress" && <div className="panel">
      <h2>History</h2>
      <p>{marks.length ? `${marks.filter(Boolean).length} of ${marks.length} dues were marked paid on time.` : "Tick a due payment to start tracking on-time habits."}</p>
      {prog.history.length ? <table><thead><tr><th>Date</th><th>Card usage</th><th>Score</th></tr></thead><tbody>
        {prog.history.map(h => <tr key={h.date}><td>{h.date}</td><td>{h.usage}%</td><td>{h.score || "Not given"}</td></tr>)}</tbody></table> : <p>Your first plan starts the history.</p>}
      <p className="note">Self-reported data. No score increase is guaranteed. We never ask for PAN or Aadhaar.</p>
      </div>}
    </section>}
  </main>;
}
