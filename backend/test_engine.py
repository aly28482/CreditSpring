from datetime import date
from credit_engine import generate_plan

TODAY = date(2026, 12, 22)
CARD = {"name": "Card", "limit": 50000, "balance": 32500, "min_due": 1600, "overdue": 0,
        "due_date": "2027-01-05", "statement_date": "2026-12-28"}
LOAN = {"name": "Loan", "emi": 5000, "overdue": 5000, "due_date": "2027-01-10"}

def plan(budget, cards=[CARD], loans=[]):
    return generate_plan({"budget": budget, "cards": cards, "loans": loans}, TODAY)

def test_reaches_target():
    assert plan(50000)["usage_after"] == 30

def test_overdue_first_when_money_is_short():
    r = plan(4000, loans=[LOAN])
    assert r["actions"][0]["pay"] == 4000 and r["actions"][0]["short"] == 1000

def test_never_spends_more_than_budget():
    assert sum(a["pay"] for a in plan(10000, loans=[LOAN])["actions"]) <= 10000

def test_no_cards_or_zero_limit():
    assert plan(0, cards=[])["actions"] == []
    assert plan(0, cards=[{**CARD, "limit": 0}])["usage_now"] == 0

def test_reminds_once_and_only_when_near():
    from reminders import due_soon
    actions = [{"id": "a", "by": "2026-12-24"}, {"id": "b", "by": "2027-01-20"}, {"id": "c", "by": "2026-12-23"}]
    assert [a["id"] for a in due_soon(actions, ["c"], TODAY)] == ["a"]
