# تقرير المراجعة الشاملة | Full Project Review Report

**Scope:** backend (FastAPI, financial engine, AI council), frontend (Next.js, RTL/LTR, light/dark), docs and submission.
**Verification:** backend `pytest` = 46/46 passing; frontend `tsc --noEmit` clean (after `next typegen`); `npm run lint` = 0 errors (19 warnings); `npm run build` succeeds.

## 1. Critical fixes applied
| # | Area | Issue | Fix |
|---|------|-------|-----|
| 1 | Arabic UI | Arabic strings replaced by `?????` in 6 files (council, advisory panel, twin workspace, market directory, decision page, AI backend comment). Arabic UI silently broken. | Restored from intact backups or rewritten. Guard test `test_source_files_contain_no_corrupted_arabic_placeholders` now prevents recurrence in CI. |
| 2 | Finance labels | Arabic said "نقطة التعادل (الاسترداد)" (break-even) while English said "Payback Period". | Arabic now "فترة الاسترداد". |
| 3 | Language persistence | `rd-lang` was read by login but never written. | Written by dashboard and landing; `lang`/`dir` applied before first paint from the layout init script. |
| 4 | AI grounding | Ungrounded numbers in `summary` and `key_points` were flagged in the score but passed through to users. | Items with unverifiable numbers are withheld; originals kept in `assumptions` for audit. |
| 5 | AI grounding | Tolerance 1.5% accepted fabricated money figures (84,500 accepted against 84,000). | Tolerance tightened to 0.5%. |
| 6 | AI grounding | Benign-number list included 12, 24, 36, 50, 30 (business-meaningful values). | Reduced to scale words only. |
| 7 | AI batch | An advisor missing from the batch response was reported as `completed` with an empty summary. | Reported as `failed`. |
| 8 | AI context | Context truncation at 7,000 chars cut JSON mid-value. Dead code present. | Whole top-level keys kept; dead code removed. |
| 9 | Verdict consistency | Backend fallback said GO where frontend said REVISE for the same inputs. | Single rule set (GO / REVISE / HIGH_RISK) mirrored from the frontend engine. |
| 10 | Lint (CI blocker) | 3 `react-hooks/set-state-in-effect` errors. | Justified, documented suppressions for intentional external-state sync. |

## 2. Open issues (require a decision or more work)
1. **Two definitions of payback/ROI.** Backend: payback = CAPEX ÷ monthly net profit; ROI = annual net ÷ CAPEX. Frontend (`calculateFeasibility`): includes the 3-month rent deposit in startup cost. The same label can show different numbers on different screens. Recommendation: make the backend the single source of truth and have the frontend display its results.
2. **Council trusts client-supplied financials.** `/api/workspace/multi-agent` receives profit, startup cost, and ROI from the browser and does not recompute them. The grounding check is therefore circular with respect to the client. Recommendation: recompute server-side from the raw inputs.
3. **Council context is incomplete.** Area, deal type, and extra expenses are not passed to the council, so it cannot reference them.
4. **Benchmark must be re-run.** `docs/AI_EVALUATION_BENCHMARK.md` reports results measured at 1.5% tolerance. A note was added; the figures are not re-measured.
5. **Visual RTL / dark-mode verification not performed.** Checked statically only (no physical CSS direction classes found; hardcoded colors are on dark or colored surfaces). A browser pass in both languages and both themes is still required.
6. **Remaining 19 ESLint warnings** are unused variables and props, mostly in dashboard sections. Non-blocking.

## 3. Housekeeping for submission
- `frontend/src/components/LandingExperience.v1.tsx` is unused; recommend deleting.
- `backups/` and `backup_stage2_*` duplicate source and can confuse evaluators; recommend excluding from the submission.
- `docs/TEST_EXECUTION_LOG.txt` is the historical 38/38 run; `docs/TEST_EXECUTION_LOG_POST_REVIEW.txt` records the 46/46 run.

## 4. Files changed
- Frontend: `components/dashboard/MultiAgentCouncilSection.tsx`, `components/BusinessAdvisoryPanel.tsx`, `components/DecisionTwinWorkspace.tsx`, `components/dashboard/MarketIntelligenceDirectoriesSection.tsx`, `components/dashboard/BusinessSetupAndKpisSection.tsx`, `components/FeasibilityPanel.tsx`, `components/LandingExperience.tsx`, `app/dashboard/page.tsx`, `app/dashboard/decisions/[id]/page.tsx`, `app/login/page.tsx`, `app/layout.tsx`
- Backend: `app/ai.py`, `app/main.py`, `tests/test_review_regressions.py` (new)
- Docs: `README.md`, `submission/PITCH_DECK.html`, `docs/decision-ux-roadmap.md`, `docs/AI_EVALUATION_BENCHMARK.md`, `docs/TEST_EXECUTION_LOG_POST_REVIEW.txt` (new), `docs/CODE_REVIEW_REPORT.md` (new)
