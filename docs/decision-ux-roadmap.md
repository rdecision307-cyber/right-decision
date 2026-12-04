# RIGHT DECISION: UX and product roadmap

## Current foundation (verified in this checkout)

- The frontend is Next.js. The decision workspace reads and writes records through a FastAPI API.
- The current SQLite record stores `title`, `question`, `context`, `status`, and `created_at`; the API supports create, list, detail, edit, status update, and delete.
- No authentication, user or workspace ownership, AI analysis, evidence store, alternative model, or criteria model is implemented in this checkout.
- Dashboard portfolio metrics, activity, chart, and sample rows are illustrative preview content. Keep the preview label visible; do not present those values as a user's analysis.

## Next data model step: alternatives and criteria

When the product is ready to compare options, extend the persisted model and API instead of accepting fields only in the browser:

1. Add `decision_alternatives` keyed by decision ID, with a stable ID, name, description, and optional source notes.
2. Add `decision_criteria` keyed by decision ID, with a name, description, importance weight, and optional measurement guidance. Validate that weights are bounded and define how normalization works.
3. Add `alternative_evaluations` keyed by alternative and criterion, with the entered value, rationale, evidence references, and an explicit `entered_by`/timestamp when identity is available.
4. Keep any calculated comparison derived from these saved inputs, with a visible formula and missing-data state. Do not persist or show a winner until the user has supplied enough information and the calculation is explainable.
5. Add versioned API request/response models, SQLite migrations, and edit/read tests before exposing the new fields in the intake flow. Existing records should migrate to empty collections without changing their title, question, context, or status.

## Prioritized competition and product differentiators

### MVP: a transparent comparison brief

- Let a user add two or more alternatives and decision-specific criteria with weights.
- Ask for a rating and a short reason for each alternative/criterion pair; allow unknown values and show what is missing.
- Show a side-by-side table, the user's own weighted calculation, and a sensitivity view that makes weight changes visible.
- Keep evidence links and rationale beside each input. Label user-entered data separately from sourced data.

**Why it helps:** the product turns a saved question into a reviewable decision process, demonstrates technical depth without claiming autonomous intelligence, and gives a strong hackathon demo. **Dependencies/risks:** schema and migration work, a clear scoring method, accessible table design, and guarding against false precision or biased inputs.

### Next: evidence-backed research assistance

- Add optional research retrieval that cites every claim with source, date, and quoted supporting passage; let users inspect and remove sources.
- Summarize evidence per criterion, show conflicting evidence and confidence/coverage, and require user review before it affects a comparison.

**Dependencies/risks:** reliable source access, attribution and freshness, retrieval quality, privacy boundaries, model cost, and prompt-injection handling for fetched content. If sources are unavailable, say so instead of inventing evidence.

### Ambitious: monitored decisions and organizational learning

- Support scenario/sensitivity analysis, decision logs, outcome reviews, and learning from past decisions with user-controlled workspace access.
- Add team collaboration, role-based permissions, tenant isolation, audit trails, and production storage/observability before onboarding many users or storing sensitive decisions.

**Dependencies/risks:** authentication and authorization, tenant-scoped queries, encryption and retention policy, scalable database/queue design, consent and governance, and careful evaluation to avoid treating historical correlations as causal recommendations.
