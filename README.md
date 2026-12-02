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

> Note: Dependencies are not installed yet. Setup instructions will be added as each component is initialized.
