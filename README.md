# CreditSpring
A credit coach that turns cards and loans into a dated action plan that fits the user's budget.

## Run (two terminals in VS Code)
Terminal 1:
    cd backend
    python -m pip install -r requirements.txt
    python -m pytest
    python app.py

Terminal 2:
    cd frontend
    npm install
    npm run dev

Open the http://localhost:5173 link.

## Engine order
Overdue, then minimum dues and EMIs, then card usage, then applications and report errors.

## Limits
Single local user, self-reported data, no bureau connection, no guaranteed score change.
"Done" is the user's own report, not proof of payment.

## Email reminders (optional)
1. Turn on 2-Step Verification for a Gmail account and create an App Password.
2. Create backend/mail.json: {"email": "you@gmail.com", "app_password": "the 16 letters"}
3. Restart the backend. Reminders go out only while it is running. Do not upload mail.json.
