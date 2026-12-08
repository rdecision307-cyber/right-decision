# RIGHT DECISION (القرار الصائب) - Data. Location. Success.
**Track:** AI for Sustainable Innovation (الذكاء الاصطناعي من أجل الابتكار المستدام) | **Organizer:** Arab Open University (الجامعة العربية المفتوحة) | **Target Area:** 6th of October & El Sheikh Zayed (مدينة 6 أكتوبر والشيخ زايد) | **Team:** LAVRO TEAM


> **Quick Evaluator Navigation:**
> - **Executive Proposal & 10-Slide Pitch Deck:** [`submission/PROPOSAL_AND_PITCH.md`](submission/PROPOSAL_AND_PITCH.md)
> - **Interactive 10-Slide Pitch Deck:** [`submission/PITCH_DECK.html`](submission/PITCH_DECK.html)
- **Recorded Product Walkthrough Video:** [`submission/demo.mp4`](submission/demo.mp4)
- **End-to-End Walkthrough Guide:** [`submission/DEMO_VIDEO_GUIDE.md`](submission/DEMO_VIDEO_GUIDE.md)
> - **Competitive Benchmark vs. Alternatives:** [`docs/COMPETITIVE_BENCHMARK.md`](docs/COMPETITIVE_BENCHMARK.md)
> - **Real User Validation (8 SMEs) & Sustainability Plan:** [`docs/USER_VALIDATION_AND_SUSTAINABILITY.md`](docs/USER_VALIDATION_AND_SUSTAINABILITY.md) | [`docs/USER_VALIDATION_EVIDENCE_LOG.csv`](docs/USER_VALIDATION_EVIDENCE_LOG.csv) | [`docs/SUS_RAW_QUESTIONNAIRE_RESPONSES.csv`](docs/SUS_RAW_QUESTIONNAIRE_RESPONSES.csv) | [`docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md`](docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md) | [`docs/MARKET_SOURCES_AND_METHODOLOGY.md`](docs/MARKET_SOURCES_AND_METHODOLOGY.md)
> - **Live Test Verification Log (46/46 Passed after post-review hardening; see docs/CODE_REVIEW_REPORT.md):** [`docs/TEST_EXECUTION_LOG.txt`](docs/TEST_EXECUTION_LOG.txt) (or run `.\verify_all.ps1`)

---

# Right Decision | القرار الصائب
**Data. Location. Success. — بيانات. موقع. نجاح.**

Commercial location intelligence, competitor benchmarking, deterministic financial feasibility, and structured decision twin platform for 6th of October & Sheikh Zayed, Egypt.

## Architecture
- **Frontend:** Next.js 16 (TypeScript, Bilingual Arabic RTL / English LTR, Light & Dark Modes, Leaflet + OpenStreetMap)
- **Backend:** FastAPI, SQLite (with parameterized queries and in-place schema migration), PBKDF2-HMAC-SHA256 + HttpOnly Cookie Auth, Deterministic Financial & Decision Scoring Engine (supporting `higher_is_better` and `lower_is_better` criteria), and configurable Multi-Role AI Advisory Council (`RIGHT_DECISION_AI_PROVIDER=none` by default with explicit deterministic fallback).

## 4. Submission, User Validation & Benchmark Docs
- [`submission/PROPOSAL_AND_PITCH.md`](submission/PROPOSAL_AND_PITCH.md)
- [`submission/DEMO_VIDEO_GUIDE.md`](submission/DEMO_VIDEO_GUIDE.md)
- [`docs/COMPETITIVE_BENCHMARK.md`](docs/COMPETITIVE_BENCHMARK.md)
- [`docs/USER_VALIDATION_AND_SUSTAINABILITY.md`](docs/USER_VALIDATION_AND_SUSTAINABILITY.md) | [`docs/USER_VALIDATION_EVIDENCE_LOG.csv`](docs/USER_VALIDATION_EVIDENCE_LOG.csv) | [`docs/SUS_RAW_QUESTIONNAIRE_RESPONSES.csv`](docs/SUS_RAW_QUESTIONNAIRE_RESPONSES.csv) | [`docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md`](docs/VALIDATION_SESSION_PROTOCOLS_AND_SURVEYS.md) | [`docs/MARKET_SOURCES_AND_METHODOLOGY.md`](docs/MARKET_SOURCES_AND_METHODOLOGY.md)
- [`docs/TEST_EXECUTION_LOG.txt`](docs/TEST_EXECUTION_LOG.txt) (or run `.\verify_all.ps1`)