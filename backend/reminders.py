"""Email reminders through Gmail. Login is read from mail.json (never share that file)."""
import json, smtplib
from datetime import date
from email.message import EmailMessage
from pathlib import Path

CONFIG = Path(__file__).with_name("mail.json")

def due_soon(actions, sent, today=None, days=3):
    today = today or date.today()
    return [a for a in actions if a["id"] not in sent and (date.fromisoformat(a["by"]) - today).days <= days]

def send(to, actions):
    cfg = json.loads(CONFIG.read_text())
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = cfg["email"], to, "CreditSpring: your upcoming actions"
    msg.set_content("\n".join(f"{a['by']}: {a['title']}" for a in actions))
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=20) as server:
        server.login(cfg["email"], cfg["app_password"])
        server.send_message(msg)
