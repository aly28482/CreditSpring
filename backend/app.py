import json, sqlite3, threading, time
from flask import Flask, request, jsonify
from credit_engine import generate_plan
from reminders import CONFIG, due_soon, send

app = Flask(__name__, static_folder="../frontend/dist", static_url_path="")

@app.get("/")
def home():
    return app.send_static_file("index.html")

def db(sql, args=()):
    con = sqlite3.connect("creditspring.db")
    with con:
        con.execute("CREATE TABLE IF NOT EXISTS store (k TEXT PRIMARY KEY, v TEXT)")
        rows = con.execute(sql, args).fetchall()
    con.close()
    return rows

@app.post("/api/plan")
def plan():
    try:
        return jsonify(generate_plan(request.get_json()))
    except (KeyError, ValueError, TypeError):
        return jsonify(error="Check that every amount and date is filled in."), 400

@app.route("/api/progress", methods=["GET", "POST"])
def progress():
    if request.method == "POST":
        db("REPLACE INTO store VALUES ('progress', ?)", (json.dumps(request.get_json()),))
    rows = db("SELECT v FROM store WHERE k='progress'")
    return jsonify(json.loads(rows[0][0]) if rows else {"done": [], "history": []})

def saved_reminder():
    rows = db("SELECT v FROM store WHERE k='reminder'")
    return json.loads(rows[0][0]) if rows else None

def store_reminder(r):
    db("REPLACE INTO store VALUES ('reminder', ?)", (json.dumps(r),))

@app.post("/api/remind")
def remind():
    data = request.get_json()
    to, actions = data.get("to", ""), data.get("actions", [])
    if "@" not in to or not actions:
        return jsonify(error="Enter a valid email and make a plan first."), 400
    if not CONFIG.exists():
        return jsonify(error="Email is not set up: add backend/mail.json (see README)."), 400
    try:
        send(to, actions)
    except Exception:
        return jsonify(error="Could not send. Check mail.json and your internet."), 502
    store_reminder({"to": to, "actions": actions, "sent": []})
    return jsonify(message="Sent. You will also be reminded 3 days before each date while the app is running.")

def scheduler():
    while True:
        try:
            r = saved_reminder()
            soon = due_soon(r["actions"], r["sent"]) if r else []
            if soon:
                send(r["to"], soon)
                store_reminder({**r, "sent": r["sent"] + [a["id"] for a in soon]})
        except Exception as err:
            print("Reminder failed:", err)
        time.sleep(3600)

if __name__ == "__main__":
    threading.Thread(target=scheduler, daemon=True).start()
    app.run(port=5000)
