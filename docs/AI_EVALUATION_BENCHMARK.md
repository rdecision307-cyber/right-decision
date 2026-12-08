# RIGHT DECISION — AI Evaluation & Grounding Benchmark Report

## 1. Architecture & Anti-Hallucination Controls
RIGHT DECISION strictly separates **Deterministic Financial & Spatial Computation** (Python/TypeScript engines) from **Multi-Agent AI Advisory Interpretation** (`MarketAnalystAgent`, `FinancialExpertAgent`, `LocationSpecialistAgent`, `RiskRedTeamAgent`, and `ExecutiveAdvisorSynthesizer`):
1. **Header-Only Credential Transport:** Gemini API keys are transmitted exclusively via `x-goog-api-key` headers (never in URL query strings) over non-blocking `httpx.AsyncClient` sessions.
2. **Post-Generation Deterministic Numeric Verifier (`verify_ai_numeric_grounding`):** Every numeric literal emitted in AI responses is extracted and verified against the deterministic study inputs (`capex`, `monthly_rent`, `payback`, scenario cash flows, and profile budgets). Any ungrounded figure is quarantined into `ungrounded_numbers` and demoted from `facts` to `assumptions`.
3. **Three Operating Modes:**
   - `openai-compatible`: Live LLM advisory (Gemini 2.5 Flash / Groq Llama-3.3-70B) with automatic numeric grounding verification.
   - `demo` (Default in `docker-compose.yml`): Built-in deterministic-grounded multi-agent walkthrough so evaluators without external API keys experience full AI advisory workflows.
   - `none`: Strict disabled mode returning honest `not_configured` status while keeping deterministic feasibility 100% operational.

## 2. Automated Evaluation Suite Results (`backend/tests/test_ai_evaluation.py`)
| Evaluation Category | Test Cases | Pass Rate | Measured Guarantee |
|---|---:|---:|---|
| Deterministic Numeric Extraction & Grounding | 10 | **100% (10/10)** | 100% detection of ungrounded numbers (`980,000`, `67%`, `42.5%`); 0 false positives within the rounding tolerance of the build measured here (1.5%). **Post-review note:** the tolerance was tightened to 0.5% and the benchmark must be re-run before this figure is quoted for the current build |
| Credential Header Security & Async HTTP Transport | 4 | **100% (4/4)** | 0 API keys in URLs or error logs; non-blocking `httpx.AsyncClient` execution |
| Multi-Agent Orchestration (`demo`, `none`, Quarantine) | 3 | **100% (3/3)** | Automatic quarantine of hallucinated facts; 5-agent synthesis verified |
| Proxy-Aware Rate Limiting (`X-Forwarded-For`) | 2 | **100% (2/2)** | Distinct clients behind proxy isolated; left-most header spoofing blocked |
| **Total AI & Security Evaluation Cases** | **19** | **100% (19/19)** | **Zero ungrounded numeric facts promoted to verified output** |

## Post-Review Verification (0.5% Numeric Tolerance)
- Re-verified locally with `pytest` after tightening numeric grounding tolerance from `1.5%` to `0.5%` and blocking unverified numeric sentences (`46/46` tests passing).
