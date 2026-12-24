"""Rule engine: ranks actions and spreads the user's budget in priority order."""
from datetime import date, timedelta
from math import ceil

def utilization(balance, limit):
    return round(balance / limit * 100, 1) if limit > 0 else 0

def generate_plan(p, today=None):
    today = today or date.today()
    money = max(float(p.get("budget", 0)), 0)
    target = float(p.get("target", 30))
    cards, loans = p.get("cards", []), p.get("loans", [])
    paid = {c["name"]: 0 for c in cards}   # money put on each card
    actions = []

    def add(key, title, by, why, need=0, card=None):
        nonlocal money
        pay = min(need, money)
        money -= pay
        if card:
            paid[card] += pay
        actions.append({"id": f"{key}:{by}", "title": title, "by": str(by), "why": why,
                        "need": ceil(need), "pay": int(pay), "short": ceil(need - pay)})

    # 1. Overdue amounts come first
    for x in cards + loans:
        if x.get("overdue", 0) > 0:
            add(f"overdue-{x['name']}", f"Clear the overdue amount on {x['name']}", today,
                "Overdue payments hurt your credit history the most.",
                x["overdue"], x["name"] if x in cards else None)

    # 2. Then minimum dues and EMIs, earliest first
    dues = [(c["due_date"], c["name"], c.get("min_due", 0), True) for c in cards]
    dues += [(l["due_date"], l["name"], l.get("emi", 0), False) for l in loans]
    for due, name, amount, is_card in sorted(dues):
        if amount > 0:
            add(f"due-{name}", f"Pay the {'minimum due' if is_card else 'EMI'} for {name}",
                date.fromisoformat(due),
                "Paying on time avoids a late mark. Paying only the minimum on a card still costs interest.",
                amount, name if is_card else None)

    # 3. Spare money lowers card usage
    for c in cards:
        if c["limit"] <= 0:
            continue
        extra = c["balance"] - paid[c["name"]] - c["limit"] * target / 100
        if extra > 0:
            by = max(date.fromisoformat(c["statement_date"]), today)
            add(f"usage-{c['name']}", f"Pay down {c['name']}", by,
                f"Brings usage towards {target:.0f}%, a rule of thumb rather than a CIBIL cut-off. "
                "Paying before the statement date helps it show sooner.", extra, c["name"])

    # 4 and 5. Habits and report errors
    if p.get("recent_applications", 0) >= 2:
        add("applications", "Pause new loan and card applications", today + timedelta(days=90),
            "Several hard enquiries close together can lower your score.")
    if p.get("report_error"):
        add("dispute", "Dispute the error on your credit report", today + timedelta(days=7),
            "Wrong accounts or payment statuses can pull your score down.")

    limit = sum(c["limit"] for c in cards)
    balance = sum(c["balance"] for c in cards)
    return {"actions": actions, "left_over": int(money),
            "usage_now": utilization(balance, limit),
            "usage_after": utilization(max(balance - sum(paid.values()), 0), limit),
            "shortfall": sum(a["short"] for a in actions if not a["id"].startswith("usage"))}
