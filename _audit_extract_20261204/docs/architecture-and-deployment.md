# RIGHT DECISION architecture and deployment

## Decision Intelligence

Comparisons are saved with each decision in SQLite as a validated JSON document. Existing databases are migrated in place by adding a column with an empty comparison default; decision IDs, content, and status remain intact. The deterministic scorer computes `sum(weight × rating) / sum(weights for rated criteria)` for each option and reports criterion-weight coverage. Ratings use a 1–5 scale. It recommends an option only when there are at least two options, at least one criterion, and every option has a rating for every criterion. Ties are stable by option name and ID. The score is a comparison aid, not a claim of objective truth.

## AI configuration boundary

The browser never reads AI credentials. The backend accepts server environment settings:

- `RIGHT_DECISION_AI_PROVIDER` (`none` by default; `openai-compatible` is the reserved provider identifier)
- `RIGHT_DECISION_AI_MODEL`
- `RIGHT_DECISION_AI_BASE_URL`
- `RIGHT_DECISION_AI_API_KEY` (server secret only)

`GET /api/ai/status` exposes only whether these settings are present; it never returns a credential. This release provides the provider interface and configuration boundary, but does not send decision data to an AI service. To activate AI, select the provider and approve its endpoint and data-sharing behavior, then implement and test its adapter. Never use a `NEXT_PUBLIC_` variable for a secret.

## Hosting decision

- **Next.js UI:** Vercel is a suitable host. `NEXT_PUBLIC_API_BASE_URL` may contain the public FastAPI base URL; it is not a secret.
- **FastAPI API:** deploy separately to a Python-capable host, or port the API to Next.js server routes before choosing Vercel-only hosting. The current API is not a Next.js function.
- **Database:** the current SQLite file is appropriate for local development and a single persistent disk. It is not suitable on ephemeral/serverless storage or for multiple concurrent app instances. Use managed PostgreSQL before production multi-instance deployment.
- **Security readiness:** no authentication, tenant isolation, or per-user authorization exists yet. Do not expose private decision records to the public internet until those controls, rate limits, production CORS origins, and data retention are in place.

No hosting resources or external settings were changed.
