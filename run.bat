@echo off
cd /d "%~dp0"
start "backend" cmd /k "cd backend && python -m pip install -r requirements.txt && python app.py"
start "frontend" cmd /k "cd frontend && npm install && npm run dev -- --open"
