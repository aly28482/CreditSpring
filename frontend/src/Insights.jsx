import { useState } from "react";

// Health check, next step and calendar reminders, built from the plan
export function Health({ p, plan }) {
  const overdue = [...p.cards, ...p.loans].some(x => x.overdue > 0);
  const hasCard = p.cards.some(c => c.limit > 0);
  const factors = [
    ["Payments", overdue ? "Overdue" : "No overdue", overdue ? "red" : "green"],
    ["Card usage", !hasCard ? "No card" : `${plan.usage_now}%`, !hasCard || plan.usage_now <= 30 ? "green" : plan.usage_now <= 60 ? "amber" : "red"],
    ["New applications", `${p.recent_applications || 0} recent`, p.recent_applications >= 2 ? "amber" : "green"],
    ["Report accuracy", p.report_error ? "Error to dispute" : "None reported", p.report_error ? "amber" : "green"],
  ];
  return <div className="health">{factors.map(([name, value, tone]) =>
    <div key={name} className={tone}><span>{name}</span><b>{value}</b><small>{tone === "green" ? "On track" : tone === "amber" ? "Watch" : "Act now"}</small></div>)}</div>;
}

function download(actions) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = actions.map((a, i) => ["BEGIN:VEVENT", `UID:${i}-${stamp}@creditspring`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${a.by.replaceAll("-", "")}`, `SUMMARY:${a.title.replace(/[,;\\]/g, " ")}`,
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:CreditSpring reminder", "END:VALARM", "END:VEVENT"].join("\r\n"));
  const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CreditSpring//EN", ...events, "END:VCALENDAR"].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  link.download = "creditspring-reminders.ics";
  link.click();
  URL.revokeObjectURL(link.href);
}

export function NextStep({ actions, done }) {
  const open = actions.filter(a => !done.includes(a.id));
  if (!open.length) return <p className="next">Every action is marked done.</p>;
  return <div className="next"><div><span>Do this next</span><b>{open[0].title}</b></div>
    <button onClick={() => download(open)}>Add reminders to calendar</button></div>;
}

export function EmailReminder({ actions, done }) {
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  async function submit() {
    setStatus("Sending…");
    try {
      const res = await fetch("/api/remind", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, actions: actions.filter(a => !done.includes(a.id)) }) });
      const data = await res.json();
      setStatus(data.message || data.error);
    } catch { setStatus("Could not reach the server."); }
  }
  return <div><label>Email me my dues<input type="email" value={to} placeholder="you@example.com" onChange={e => setTo(e.target.value)} /></label>
    <button onClick={submit}>Send reminders</button> <span role="status">{status}</span></div>;
}
