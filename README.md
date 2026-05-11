# StudyFlow

A student workload and stress management web app. Track your assignments, forecast your busiest weeks, and get guided support when you're feeling overwhelmed.

## What it does

- **Task manager** — add assignments with due dates, effort, and priority
- **Workload forecast** — a 14-day chart showing when your schedule gets heavy
- **Stress check-in** — log when you're overwhelmed and get a recovery tip + re-entry next step
- **Campus resources** — quick links to counseling, tutoring, and study tools
- **User profiles** — personalized by major, year, and daily capacity

## Tech stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Backend  | Python · FastAPI · SQLAlchemy     |
| Database | SQLite (dev) / PostgreSQL (prod)  |
| Frontend | React · Vite · Recharts           |

## Getting started

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

API runs at `http://127.0.0.1:8000`. Interactive docs at `http://127.0.0.1:8000/docs`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://127.0.0.1:5173`.

## Project structure

```
studyflow/
├── backend/
│   ├── main.py          # All API routes and database models
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx               # Root + auth context + API helper
│       ├── index.css
│       └── components/
│           ├── Auth.jsx          # Login / register
│           ├── Dashboard.jsx     # Forecast chart + weekly summary
│           ├── Tasks.jsx         # Task CRUD
│           ├── Checkin.jsx       # Stress check-in flow
│           ├── Resources.jsx     # Campus resource links
│           └── Profile.jsx       # User settings
└── README.md
```

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/tasks` | List / create tasks |
| PUT/DELETE | `/api/tasks/{id}` | Update / delete task |
| GET | `/api/forecast` | 14-day workload forecast |
| POST | `/api/checkin` | Log a stress check-in |
| POST | `/api/checkin/{id}/recover` | Mark recovered + get re-entry tip |
| GET | `/api/checkin/history` | Past check-ins |
| GET | `/api/resources` | Campus resource links |
| GET/PUT | `/api/profile` | View / update profile |
