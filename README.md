# RIGHT DECISION

Monorepo for **RIGHT DECISION**, structured with a **Next.js** frontend and a **FastAPI** backend.

## Project Structure

```text
RIGHT-DECISION/
├── frontend/          # Next.js web application
├── backend/
│   ├── app/           # FastAPI application entrypoint, configuration, and API routes
│   ├── agents/        # Agent orchestration and decision-workflow modules
│   ├── services/      # Core business services and external integrations
│   └── tests/         # Backend automated tests (pytest)
├── docs/              # Architecture, API, and development documentation
├── .gitignore         # Git exclusions (.venv, node_modules, .env, secrets, build artifacts)
└── README.md          # Project overview and structure
```

## Local Environment

- **OS:** Windows 11
- **Python:** 3.14.7 (virtual environment at `.venv/`)
- **Node.js:** 26.14.0 LTS / **npm:** 11.21.3
- **Git:** 2.56.1

## Local decision workflow

The first decision workflow stores records in SQLite at `backend/data/decisions.sqlite3` by default. The folder is created automatically and is ignored by Git. Set `RIGHT_DECISION_DB_PATH` before starting the backend to use another database file.

Run the backend from the repository root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

Run the frontend in a second terminal:

```powershell
cd frontend
npm run dev
```

If npm is not available in the terminal but the frontend dependencies are already installed, start it with .\node_modules\.bin\next.cmd dev from the frontend folder.

The browser calls `http://127.0.0.1:8000` by default. Set `NEXT_PUBLIC_API_BASE_URL` in `frontend/.env.local` to change it. The backend allows the local Next.js origins by default; set `RIGHT_DECISION_CORS_ORIGINS` to a comma-separated list when using another origin.

Use **New decision** to enter a title and decision question, with optional context. The API validates the values, saves them in SQLite, and the Dashboard reads them back. The saved-decisions panel shows persisted records. Existing portfolio rows, metrics, activity, and chart are illustrative preview data, marked separately in the Dashboard.

The API supports create, list, details, edit, status changes, and delete for saved decisions. Each decision can also store up to 10 alternatives and 12 weighted criteria with 1–5 ratings and rationales. `PUT /api/decisions/{id}/comparison` saves a comparison; `POST /api/decisions/{id}/comparison/score` returns the deterministic, explainable weighted score and coverage. Existing SQLite data receives an empty comparison during startup migration. Open `/docs` on the backend for the interactive API reference.

AI credentials are backend-only: configure `RIGHT_DECISION_AI_PROVIDER`, `RIGHT_DECISION_AI_MODEL`, `RIGHT_DECISION_AI_BASE_URL`, and `RIGHT_DECISION_AI_API_KEY` as server environment settings. No AI provider is selected or called in this release; `GET /api/ai/status` reports configuration readiness without revealing a secret. See [the architecture and deployment notes](docs/architecture-and-deployment.md) for the Vercel + FastAPI hosting decision and the production database/security requirements.
