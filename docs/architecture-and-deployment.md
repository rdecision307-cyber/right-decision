# RIGHT DECISION architecture and deployment

## Decision Intelligence
Comparisons are saved with each decision in SQLite as a validated JSON document. Existing databases are migrated in place by adding columns with safe defaults; decision IDs, content, and status remain intact.
- **Weighted Scoring & Direction:** Each criterion supports `higher_is_better` (default) or `lower_is_better` (inverted via `6 - rating` on the 1–5 scale). The deterministic scorer computes `sum(weight × normalized_rating) / sum(weights for rated criteria)` and reports criterion-weight coverage.
- **Constraints:** Hard constraints (`kind="hard"`) disqualify violating, unrated, or unlinked alternatives from recommendation; soft constraints (`kind="soft"`) emit advisory warnings without disqualification.
- **Information Sensitivity:** Evaluates single-criterion rating swing (`1` vs `5`) for missing ratings to highlight where additional research changes scores most.

## AI configuration boundary
The browser never reads AI credentials. The backend accepts server environment settings:
- `RIGHT_DECISION_AI_PROVIDER` (`none` by default; `openai-compatible` or Gemini/Vertex endpoint supported)
- `RIGHT_DECISION_AI_MODEL`
- `RIGHT_DECISION_AI_BASE_URL`
- `RIGHT_DECISION_AI_API_KEY` (server secret only)

`GET /api/ai/status` exposes only configuration presence and health; it never returns credentials. When `RIGHT_DECISION_AI_PROVIDER=none`, business advisory falls back transparently to labeled deterministic rules.

## Security & Authentication
- Authentication is enabled by default (`RIGHT_DECISION_REQUIRE_AUTH=true`) using PBKDF2-HMAC-SHA256 password hashing (200,000 iterations) and `HttpOnly` session cookies (`SameSite=Lax`).
- Decision records are isolated per authenticated `owner_id`. Do not set `RIGHT_DECISION_REQUIRE_AUTH=false` in public deployments.

## Hosting decision
- **Next.js UI:** Vercel is a suitable host (`NEXT_PUBLIC_API_BASE_URL` points to the FastAPI backend).
- **FastAPI API:** Deploy separately to a Python host.
- **Database & Rate Limiting:** SQLite and in-process IP rate limiting suit single-instance deployments; migrate to managed PostgreSQL and distributed Redis rate limiting before horizontal multi-instance scaling.
