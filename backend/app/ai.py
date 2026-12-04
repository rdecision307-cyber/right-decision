"""Server-only AI provider configuration boundary, async execution, and deterministic numeric grounding verifier.

Security & Reliability Guarantees:
- Gemini API keys are transmitted strictly via the `x-goog-api-key` HTTP header (never in URL query strings).
- All outbound LLM calls use non-blocking `httpx.AsyncClient` so FastAPI event loops never stall.
- Every AI response undergoes post-generation deterministic numeric verification (`verify_ai_numeric_grounding`)
  to flag ungrounded numbers and prevent hallucinated metrics from appearing as verified facts.
"""

import inspect
import json
import re
from dataclasses import dataclass
from typing import Any, Literal, Protocol

import httpx
from pydantic import BaseModel, Field

from .config import settings


@dataclass(frozen=True)
class ProviderStatus:
    provider: str
    configured: bool
    model_configured: bool
    base_url_configured: bool
    mode: str = "disabled"


class AnalysisProvider(Protocol):
    """Provider interface; implementations must keep credentials server-side."""

    async def analyze(self, request: dict) -> dict: ...


class AgentFinding(BaseModel):
    agent_role: str
    status: Literal["completed", "failed"]
    summary: str = ""
    key_points: list[str] = Field(default_factory=list)
    facts: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    ungrounded_numbers: list[str] = Field(default_factory=list)
    numeric_grounding_score: float = 1.0
    error: str = ""


class NumericGroundingReport(BaseModel):
    grounded: bool
    grounding_score: float
    checked_numbers_count: int
    ungrounded_numbers: list[str] = Field(default_factory=list)


class MultiAgentAnalysisResponse(BaseModel):
    executed: bool
    status: Literal["not_configured", "completed", "partial_failure", "failed"]
    provider: str
    message: str
    findings: list[AgentFinding] = Field(default_factory=list)
    synthesis: str = ""
    grounding_report: NumericGroundingReport = Field(
        default_factory=lambda: NumericGroundingReport(grounded=True, grounding_score=1.0, checked_numbers_count=0)
    )


AGENT_SPECS: tuple[tuple[str, str], ...] = (
    (
        "MarketAnalystAgent",
        "Analyze the business sector, target audience fit, positioning, competitive dynamics, and primary market verification questions.",
    ),
    (
        "FinancialExpertAgent",
        "Evaluate unit economics, break-even threshold, payback period, budget gap, and Worst/Base/Best scenarios using ONLY the exact numbers provided in deterministic_feasibility. Never invent or alter financial figures.",
    ),
    (
        "LocationSpecialistAgent",
        "Evaluate candidate business locations, foot-traffic and accessibility trade-offs, rent-to-revenue balance, and site-selection criteria.",
    ),
    (
        "RiskRedTeamAgent",
        "Challenge optimistic revenue or volume assumptions, surface operational and financial blind spots, and propose concrete risk mitigations.",
    ),
)

_NUMBER_TOKEN_RE = re.compile(r"(?<![A-Za-z_])\d+(?:,\d{3})*(?:\.\d+)?%?")
_BENIGN_NUMBERS = {0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 10.0, 12.0, 24.0, 30.0, 36.0, 50.0, 100.0}


def _parse_numeric_token(token: str) -> float | None:
    cleaned = token.rstrip("%").replace(",", "").strip()
    if not cleaned:
        return None
    try:
        return float(cleaned)
    except ValueError:
        return None


def extract_allowed_numbers(payload: Any) -> set[float]:
    """Recursively collect every numeric literal present in the deterministic input context."""
    allowed: set[float] = set(_BENIGN_NUMBERS)

    def _walk(node: Any) -> None:
        if isinstance(node, bool) or node is None:
            return
        if isinstance(node, (int, float)):
            val = float(node)
            allowed.add(round(val, 4))
            allowed.add(round(abs(val), 4))
            # Allow percentage representation of ratios (e.g., 0.25 -> 25.0)
            if 0 < abs(val) < 1:
                allowed.add(round(abs(val) * 100.0, 2))
            return
        if isinstance(node, str):
            for tok in _NUMBER_TOKEN_RE.findall(node):
                parsed = _parse_numeric_token(tok)
                if parsed is not None:
                    allowed.add(round(parsed, 4))
            return
        if isinstance(node, dict):
            for v in node.values():
                _walk(v)
            return
        if isinstance(node, (list, tuple, set)):
            for item in node:
                _walk(item)

    _walk(payload)
    return allowed


def _is_number_grounded(val: float, allowed: set[float]) -> bool:
    rounded = round(val, 4)
    if rounded in allowed:
        return True
    for ref in allowed:
        if ref == 0:
            continue
        # Tolerate rounding differences within 1.5% (e.g., 14285.7 vs 14286)
        if abs(rounded - ref) / max(abs(ref), 1.0) <= 0.015:
            return True
    return False


def verify_ai_numeric_grounding(
    output: dict,
    decision_context: dict,
) -> tuple[dict, list[str], float, int]:
    """Audit numbers in AI-generated text against deterministic context and quarantine ungrounded claims."""
    allowed = extract_allowed_numbers(decision_context)
    ungrounded: list[str] = []
    checked_count = 0

    def _scan_text(text: str) -> list[str]:
        nonlocal checked_count
        bad_tokens: list[str] = []
        for tok in _NUMBER_TOKEN_RE.findall(text):
            val = _parse_numeric_token(tok)
            if val is None:
                continue
            checked_count += 1
            if not _is_number_grounded(val, allowed):
                bad_tokens.append(tok)
                if tok not in ungrounded:
                    ungrounded.append(tok)
        return bad_tokens

    summary = str(output.get("summary", ""))
    _scan_text(summary)

    cleaned_points: list[str] = []
    for pt in output.get("key_points", []) or []:
        pt_str = str(pt)
        _scan_text(pt_str)
        cleaned_points.append(pt_str)

    verified_facts: list[str] = []
    demoted_assumptions: list[str] = [str(a) for a in (output.get("assumptions", []) or [])]

    for fact in output.get("facts", []) or []:
        fact_str = str(fact)
        bad = _scan_text(fact_str)
        if bad:
            demoted_assumptions.append(
                f"[Unverified numeric claim quarantined: {', '.join(bad)}] {fact_str}"
            )
        else:
            verified_facts.append(fact_str)

    score = 1.0 if checked_count == 0 else round(max(0.0, (checked_count - len(ungrounded)) / checked_count), 4)
    sanitized = {
        "summary": summary,
        "key_points": cleaned_points,
        "facts": verified_facts,
        "assumptions": demoted_assumptions,
    }
    return sanitized, ungrounded, score, checked_count


def provider_status() -> ProviderStatus:
    provider = settings.ai_provider.strip().lower() or "none"
    supported = {"none", "demo", "openai-compatible"}
    if provider not in supported:
        provider = "unsupported"

    if provider == "demo":
        return ProviderStatus(
            provider="demo",
            configured=True,
            model_configured=True,
            base_url_configured=True,
            mode="built-in-grounded-demo",
        )

    configured = provider == "openai-compatible" and all(
        value.strip() for value in (settings.ai_api_key, settings.ai_model, settings.ai_base_url)
    )
    return ProviderStatus(
        provider=provider,
        configured=configured,
        model_configured=bool(settings.ai_model.strip()),
        base_url_configured=bool(settings.ai_base_url.strip()),
        mode="live-llm" if configured else "disabled",
    )


class BuiltInDemoProvider:
    """Deterministic-grounded demonstration advisory provider when no external API key is supplied."""

    async def analyze(self, request: dict) -> dict:
        role = request["agent_role"]
        ctx = request.get("context", {})
        decision = ctx.get("decision", ctx)
        title = str(decision.get("title") or "Candidate Venture")
        profile = decision.get("business_profile") or {}
        sector = str(profile.get("sector") or "commercial")
        city = str(profile.get("country_city") or "target district")
        budget = profile.get("initial_budget")

        if role == "FinancialExpertAgent":
            budget_note = f"Initial capital allocation is {budget}." if budget is not None else "Initial capital allocation is defined in the feasibility sheet."
            return {
                "summary": f"Financial viability review for {title} grounded strictly in the deterministic model.",
                "key_points": [
                    budget_note,
                    "Validate monthly fixed rent against conservative base-case gross margin before lease signing.",
                ],
                "facts": [budget_note] if budget is not None else ["Deterministic feasibility metrics govern all baseline thresholds."],
                "assumptions": ["Demo advisory mode active: connect a live LLM key for custom narrative expansion."],
            }
        if role == "LocationSpecialistAgent":
            return {
                "summary": f"Site and trade-area evaluation for {title} across {city}.",
                "key_points": [
                    f"Compare footfall density, storefront visibility, and parking access in {city}.",
                    "Prioritize sites with balanced rent-to-revenue coverage over peak-rent corridors.",
                ],
                "facts": [f"Target geography recorded in profile: {city}."],
                "assumptions": ["Field foot-traffic counts should be verified during peak evening and weekend hours."],
            }
        if role == "RiskRedTeamAgent":
            return {
                "summary": f"Red-team stress test on {title} ({sector}) highlighting downside protection.",
                "key_points": [
                    "Model a slower customer ramp-up during the first 3 months of operations.",
                    "Avoid locking multi-year non-cancellable rent obligations prior to demand validation.",
                ],
                "facts": [f"Sector classification: {sector}."],
                "assumptions": ["Competitor pricing pressure may compress initial customer acquisition conversion."],
            }
        if role == "ExecutiveAdvisorSynthesizer":
            return {
                "summary": (
                    f"Executive Synthesis for {title}: Proceed with disciplined capital phasing in {city}, "
                    "anchoring lease negotiations to deterministic break-even thresholds while mitigating ramp-up risk."
                ),
                "key_points": [
                    "Approve site shortlist only where base-case cash flow covers fixed overhead.",
                    "Enforce milestone-based CAPEX release tied to pre-launch validation.",
                ],
                "facts": [f"Decision scope: {title} ({sector})."],
                "assumptions": ["Simulated demo synthesis generated from deterministic study inputs."],
            }
        return {
            "summary": f"Market positioning assessment for {title} in the {sector} sector.",
            "key_points": [
                f"Differentiate {title} around underserved customer segments in {city}.",
                "Benchmark local competitor pricing tiers before finalizing launch menu/catalog.",
            ],
            "facts": [f"Evaluated venture: {title} in {sector}."],
            "assumptions": ["Local demand elasticity assumes steady neighborhood footfall."],
        }


class OpenAICompatibleProvider:
    """Async server-side OpenAI-compatible and Gemini chat completions adapter."""

    def __init__(self, base_url: str, api_key: str, model: str, timeout: float = 25.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout

    async def analyze(self, request: dict) -> dict:
        sys_prompt = (
            f"You are {request['agent_role']}, a senior business decision advisor on the RIGHT DECISION platform. "
            f"{request['instruction']} "
            "CRITICAL GROUNDING RULE: Never fabricate financial numbers, market statistics, or external citations. "
            "Reference only numbers explicitly present in deterministic_feasibility, deterministic_report, or business_profile. "
            "Respond in the same primary language used in the decision title/question (Arabic if Arabic, English if English). "
            "Return strict JSON with keys: summary (string), key_points (string[]), "
            "facts (string[]), assumptions (string[])."
        )
        user_content = json.dumps(request["context"], ensure_ascii=False)

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            if "generativelanguage.googleapis.com" in self.base_url or self.api_key.startswith("AQ."):
                if self.api_key.startswith("AQ."):
                    endpoint = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{self.model}:generateContent"
                else:
                    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
                payload = {
                    "systemInstruction": {"parts": [{"text": sys_prompt}]},
                    "contents": [{"role": "user", "parts": [{"text": user_content}]}],
                    "generationConfig": {
                        "temperature": 0.2,
                        "responseMimeType": "application/json",
                    },
                }
                try:
                    resp = await client.post(
                        endpoint,
                        json=payload,
                        headers={
                            "Content-Type": "application/json",
                            "x-goog-api-key": self.api_key,
                        },
                    )
                    resp.raise_for_status()
                    raw = resp.json()
                except httpx.HTTPStatusError as exc:
                    raise RuntimeError(f"AI provider returned HTTP {exc.response.status_code}.") from exc
                except Exception as exc:
                    raise RuntimeError("AI provider request failed.") from exc

                content = raw["candidates"][0]["content"]["parts"][0]["text"]
                return json.loads(content)

            endpoint = f"{self.base_url}/chat/completions"
            payload = {
                "model": self.model,
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_content},
                ],
            }
            try:
                resp = await client.post(
                    endpoint,
                    json=payload,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {self.api_key}",
                        "User-Agent": "RightDecision-Backend/1.0",
                    },
                )
                resp.raise_for_status()
                raw = resp.json()
            except httpx.HTTPStatusError as exc:
                raise RuntimeError(f"AI provider returned HTTP {exc.response.status_code}.") from exc
            except Exception as exc:
                raise RuntimeError("AI provider request failed.") from exc

            content = raw["choices"][0]["message"]["content"]
            return json.loads(content)


def _active_provider() -> AnalysisProvider | None:
    status = provider_status()
    if not status.configured:
        return None
    if status.provider == "demo":
        return BuiltInDemoProvider()
    return OpenAICompatibleProvider(
        base_url=settings.ai_base_url,
        api_key=settings.ai_api_key,
        model=settings.ai_model,
    )


async def _invoke_provider(active: Any, payload: dict) -> dict:
    result = active.analyze(payload)
    if inspect.isawaitable(result):
        return await result
    return result


async def orchestrate_decision_agents(
    decision_context: dict,
    provider: Any | None = None,
) -> MultiAgentAnalysisResponse:
    """Run specialized business advisory agents asynchronously with per-agent isolation and numeric grounding checks."""
    status = provider_status()
    active = provider or _active_provider()
    if active is None:
        return MultiAgentAnalysisResponse(
            executed=False,
            status="not_configured",
            provider=status.provider,
            message=(
                "No live AI provider is configured on the server. "
                "Set RIGHT_DECISION_AI_PROVIDER=openai-compatible (or 'demo') along with "
                "RIGHT_DECISION_AI_MODEL, RIGHT_DECISION_AI_BASE_URL, and RIGHT_DECISION_AI_API_KEY "
                "to enable the Multi-Agent Business Advisory Board. Deterministic feasibility and intelligence remain fully operational."
            ),
        )

    findings: list[AgentFinding] = []
    all_ungrounded: list[str] = []
    total_checked = 0

    for role, instruction in AGENT_SPECS:
        try:
            raw_output = await _invoke_provider(
                active,
                {
                    "agent_role": role,
                    "instruction": instruction,
                    "context": decision_context,
                },
            )
            output, ungrounded, g_score, checked = verify_ai_numeric_grounding(raw_output, decision_context)
            total_checked += checked
            for tok in ungrounded:
                if tok not in all_ungrounded:
                    all_ungrounded.append(tok)

            findings.append(
                AgentFinding(
                    agent_role=role,
                    status="completed",
                    summary=str(output.get("summary", ""))[:800],
                    key_points=[str(x)[:300] for x in output.get("key_points", [])[:6]],
                    facts=[str(x)[:300] for x in output.get("facts", [])[:6]],
                    assumptions=[str(x)[:300] for x in output.get("assumptions", [])[:6]],
                    ungrounded_numbers=ungrounded,
                    numeric_grounding_score=g_score,
                )
            )
        except Exception as exc:
            findings.append(
                AgentFinding(
                    agent_role=role,
                    status="failed",
                    error=str(exc) or "Agent execution failed.",
                )
            )

    completed_findings = [f for f in findings if f.status == "completed"]
    synthesis = ""
    if completed_findings:
        try:
            raw_synth = await _invoke_provider(
                active,
                {
                    "agent_role": "ExecutiveAdvisorSynthesizer",
                    "instruction": (
                        "Synthesize the completed business advisory findings across Market, Finance, Location, and Risk Red Team. "
                        "Provide an actionable executive recommendation, highlight key risks raised by RiskRedTeamAgent, "
                        "and strictly separate verified/computed facts from unverified assumptions."
                    ),
                    "context": {
                        "decision": decision_context,
                        "agent_findings": [f.model_dump() for f in completed_findings],
                    },
                },
            )
            synth_output, s_ungrounded, s_score, s_checked = verify_ai_numeric_grounding(
                raw_synth, decision_context
            )
            total_checked += s_checked
            for tok in s_ungrounded:
                if tok not in all_ungrounded:
                    all_ungrounded.append(tok)

            synthesis = str(synth_output.get("summary", ""))[:1200]
            findings.append(
                AgentFinding(
                    agent_role="ExecutiveAdvisorSynthesizer",
                    status="completed",
                    summary=synthesis,
                    key_points=[str(x)[:300] for x in synth_output.get("key_points", [])[:6]],
                    facts=[str(x)[:300] for x in synth_output.get("facts", [])[:6]],
                    assumptions=[str(x)[:300] for x in synth_output.get("assumptions", [])[:6]],
                    ungrounded_numbers=s_ungrounded,
                    numeric_grounding_score=s_score,
                )
            )
        except Exception as exc:
            findings.append(
                AgentFinding(
                    agent_role="ExecutiveAdvisorSynthesizer",
                    status="failed",
                    error=str(exc) or "Synthesis failed.",
                )
            )

    failed_count = sum(1 for f in findings if f.status == "failed")
    if not completed_findings:
        overall: Literal["completed", "partial_failure", "failed"] = "failed"
        msg = "All AI advisory agents failed to complete."
    elif failed_count > 0:
        overall = "partial_failure"
        msg = f"{len(completed_findings)} advisory agent(s) completed; {failed_count} failed."
    else:
        overall = "completed"
        msg = "All specialized business advisors and ExecutiveAdvisorSynthesizer completed."

    overall_score = (
        1.0
        if total_checked == 0
        else round(max(0.0, (total_checked - len(all_ungrounded)) / total_checked), 4)
    )
    grounding_report = NumericGroundingReport(
        grounded=len(all_ungrounded) == 0,
        grounding_score=overall_score,
        checked_numbers_count=total_checked,
        ungrounded_numbers=all_ungrounded,
    )

    return MultiAgentAnalysisResponse(
        executed=True,
        status=overall,
        provider=status.provider if provider is None else "custom",
        message=msg,
        findings=findings,
        synthesis=synthesis,
        grounding_report=grounding_report,
    )
