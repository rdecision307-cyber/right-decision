# RIGHT DECISION — Audit Hardening & Verification Report

## Verified Execution Results
- **Backend Automated Test Suite (`pytest -v`):** All automated tests passing (`test_decisions_api.py`, `test_audit_hardening.py`, `test_platform_comprehensive.py`), including unauthenticated owner isolation (`_owner_clause(None)`), `soft_constraint_warnings` API exposure, `lower_is_better` direction normalization, deterministic feasibility, sensitivity/VOI, and isolated multi-role AI fallback.
- **Frontend Static Analysis (`npm run lint`):** `0 errors, 0 warnings`.
- **Frontend Production Build (`npm run build`):** `Compiled successfully` via Next.js 16 Turbopack with full TypeScript verification.

## Audit Findings Resolution Matrix (RD-01 to RD-10)
- **RD-01 (Criterion Direction UI + Backend Contract):** Added explicit `Direction` selector (`Higher is better (5 = best)` / `Lower is better (1 = best)`) and dynamic scale labels in `frontend/src/components/DecisionWorkbench.tsx` synchronized with `backend/app/decisions.py` (`6 - rating` normalization).
- **RD-02 (Docker SQLite Persistence):** Unified `RIGHT_DECISION_DB_PATH=/data/decisions.sqlite3` in `docker-compose.yml` matching `backend/app/config.py`.
- **RD-03 (Unauthenticated Owner Isolation):** Updated `_owner_clause(None)` in `backend/app/decisions.py` to filter `owner_id IS NULL` so owned records cannot be read or modified when `RIGHT_DECISION_REQUIRE_AUTH=false`. Verified by `test_unauthenticated_mode_isolates_owned_records`.
- **RD-04 (Soft Constraint Warnings in API):** Added `soft_constraint_warnings` to `AlternativeInsight` in `backend/app/intelligence.py`. Verified by `test_soft_constraint_warning_exposed_in_intelligence_api`.
- **RD-05 (Complete CI Dependencies):** Updated `.github/workflows/ci.yml` to install both `backend/requirements.txt` and `backend/requirements-dev.txt`.
- **RD-06 (Build-Time Frontend API URL):** Added `ARG NEXT_PUBLIC_API_BASE_URL` in `frontend/Dockerfile` and `build.args` in `docker-compose.yml`.
- **RD-07 & RD-10 (Full Study Persistence & Commit Ordering):** `frontend/src/app/dashboard/page.tsx` persists the complete financial and location study payload into SQLite (`DecisionTwin.business_profile`) first via `createSavedDecision` + `saveDecisionTwin`, writing local browser cache only after server confirmation (or flagging `pendingSync` on network failure).
- **RD-08 (Strict LRU Rate Limiter):** Implemented `OrderedDict` with `MAX_TRACKED_HOSTS = 5000` eviction in `backend/app/main.py` alongside `429` and `Retry-After`.
- **RD-09 (Configurable Cross-Site Cookie Policy):** Added `RIGHT_DECISION_COOKIE_SAMESITE` configuration in `backend/app/config.py` and `backend/app/main.py`.
