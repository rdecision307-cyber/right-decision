"""Server-only AI provider configuration boundary, async execution, and deterministic numeric grounding verifier.

Security & Reliability Guarantees:
- Gemini API keys are transmitted strictly via the `x-goog-api-key` HTTP header (never in URL query strings).
- All outbound LLM calls use non-blocking `httpx.AsyncClient` so FastAPI event loops never stall.
- Every AI response undergoes post-generation deterministic numeric verification (`verify_ai_numeric_grounding`)
  to flag ungrounded numbers and prevent hallucinated metrics from appearing as verified facts.
"""

import asyncio
import hashlib
import inspect
import time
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
_BENIGN_NUMBERS = {0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 10.0, 100.0}
# Relative tolerance for rounding differences. Kept tight (0.5%) because a 1.5% band
# accepted fabricated money figures (e.g. 84,500 EGP accepted against a real 84,000).
_NUMERIC_TOLERANCE = 0.005

_QUARANTINE_NOTICE = {
    "en": "Summary withheld: it contained numeric claims that could not be verified against the deterministic inputs.",
    "ar": "تم حجب الملخص لاحتوائه على أرقام تعذّر التحقق منها من المدخلات الحتمية.",
}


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
        # Tolerate only rounding differences (e.g., 14285.7 vs 14286)
        if abs(rounded - ref) / max(abs(ref), 1.0) <= _NUMERIC_TOLERANCE:
            return True
    return False


def verify_ai_numeric_grounding(
    output: dict,
    decision_context: dict,
    lang: str = "en",
) -> tuple[dict, list[str], float, int]:
    """Audit numbers in AI text against the deterministic context and quarantine ungrounded claims.

    Every text field is checked. Any item with an unverifiable number is withheld: facts and
    key points move to assumptions with a quarantine label, and an unverifiable summary is
    replaced by a neutral notice (the original text is kept in assumptions for audit).
    """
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

    demoted_assumptions: list[str] = [str(a) for a in (output.get("assumptions", []) or [])]

    summary = str(output.get("summary", ""))
    summary_bad = _scan_text(summary)
    if summary_bad:
        demoted_assumptions.append(f"[Unverified numeric claim quarantined: {', '.join(summary_bad)}] {summary}")
        notice_lang = "ar" if str(lang).lower().startswith("ar") else "en"
        summary = _QUARANTINE_NOTICE[notice_lang]

    cleaned_points: list[str] = []
    for pt in output.get("key_points", []) or []:
        pt_str = str(pt)
        bad = _scan_text(pt_str)
        if bad:
            demoted_assumptions.append(f"[Unverified numeric claim quarantined: {', '.join(bad)}] {pt_str}")
        else:
            cleaned_points.append(pt_str)

    verified_facts: list[str] = []
    for fact in output.get("facts", []) or []:
        fact_str = str(fact)
        bad = _scan_text(fact_str)
        if bad:
            demoted_assumptions.append(f"[Unverified numeric claim quarantined: {', '.join(bad)}] {fact_str}")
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

    def __init__(self, base_url: str, api_key: str, model: str, timeout: float = 12.0) -> None:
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

        req_lang = str(request.get("language", "ar")).lower()
        lang_rule = "RESPONSE_LANGUAGE_RULE: Respond strictly in executive English without raw JSON keys." if req_lang.startswith("en") else "RESPONSE_LANGUAGE_RULE: \u0623\u062c\u0628 \u0628\u0627\u0644\u0644\u063a\u0629 \u0627\u0644\u0639\u0631\u0628\u064a\u0629 \u0627\u0644\u062a\u0646\u0641\u064a\u0630\u064a\u0629 \u0627\u0644\u0648\u0627\u0636\u062d\u0629 \u062f\u0648\u0646 \u0623\u064a \u0645\u0641\u0627\u062a\u064a\u062d JSON \u0625\u0646\u062c\u0644\u064a\u0632\u064a\u0629."
        sys_prompt = sys_prompt + "\n" + lang_rule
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
                "max_tokens": 2500, "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": sys_prompt + "\nReturn ONLY valid JSON without markdown."},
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
                if resp.status_code >= 400:
                    raise RuntimeError(f"AI HTTP {resp.status_code} ({endpoint}): {resp.text[:200]}")
                raw = resp.json()
            except RuntimeError:
                raise
            except Exception as exc:
                raise RuntimeError(f"AI request failed: {type(exc).__name__}: {exc}") from exc

            content = str(raw["choices"][0]["message"]["content"]).strip()
            if content.startswith("```"):
                content = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.DOTALL).strip()
            s_i, e_i = content.find("{"), content.rfind("}")
            if s_i != -1 and e_i != -1:
                content = content[s_i : e_i + 1]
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


def _compact_context(ctx: dict) -> dict:
    if not isinstance(ctx, dict):
        return {"data": str(ctx)[:3000]}
    out = {}
    for k, v in ctx.items():
        if k in ("all_locations", "locations", "zones", "raw_pois") and isinstance(v, list):
            out[k] = v[:6]
        else:
            out[k] = v
    raw = json.dumps(out, ensure_ascii=False, default=str)
    if len(raw) <= 7000:
        return out
    # Keep whole top-level keys only, so the model never receives a JSON fragment cut mid-value.
    kept: dict = {}
    for k, v in out.items():
        candidate = {**kept, k: v}
        if len(json.dumps(candidate, ensure_ascii=False, default=str)) > 7000:
            break
        kept = candidate
    return kept or {"summary_context": str(out)[:3000]}


def _normalize_agent_dict(raw: Any) -> dict:
    if isinstance(raw, str):
        return {"summary": raw.strip(), "key_points": [], "facts": [], "assumptions": []}
    if not isinstance(raw, dict):
        return {"summary": str(raw), "key_points": [], "facts": [], "assumptions": []}
    summary = str(raw.get("summary") or raw.get("analysis") or raw.get("overview") or raw.get("recommendation") or "").strip()
    kps = raw.get("key_points") or raw.get("points") or raw.get("recommendations") or []
    facts = raw.get("facts") or []
    assump = raw.get("assumptions") or []
    if not isinstance(kps, list): kps = [str(kps)]
    if not isinstance(facts, list): facts = [str(facts)]
    if not isinstance(assump, list): assump = [str(assump)]
    if not summary and facts:
        summary = str(facts[0])
    if not summary:
        for v in raw.values():
            if isinstance(v, str) and len(v.strip()) > 12:
                summary = v.strip()
                break
    if not kps and len(facts) > 1:
        kps = [str(x) for x in facts[1:4]]
    return {"summary": summary, "key_points": kps, "facts": facts, "assumptions": assump}


_COUNCIL_CACHE: dict[str, tuple[float, MultiAgentAnalysisResponse]] = {}
_CACHE_TTL_SECONDS = 600.0


async def orchestrate_decision_agents(decision_context: dict, provider: Any | None = None) -> MultiAgentAnalysisResponse:
    status = provider_status()
    active = provider or _active_provider()
    if active is None:
        return MultiAgentAnalysisResponse(executed=False, status="not_configured", provider=status.provider, message="No live AI provider configured.")

    req_lang = str(decision_context.get("language") or decision_context.get("lang") or "ar")
    cache_key = ""
    if provider is None:
        try:
            raw_key = json.dumps({"ctx": decision_context, "p": status.provider, "m": settings.ai_model, "l": req_lang}, sort_keys=True, ensure_ascii=False, default=str)
            cache_key = hashlib.sha256(raw_key.encode("utf-8")).hexdigest()
            cached = _COUNCIL_CACHE.get(cache_key)
            if cached and (time.monotonic() - cached[0]) < _CACHE_TTL_SECONDS:
                return cached[1]
        except Exception:
            cache_key = ""

    compact_ctx = _compact_context(decision_context)
    findings: list[AgentFinding] = []
    all_ug: list[str] = []
    total_chk = 0
    synthesis = ""

    # المسار الأول: تشغيل المجلس كاملاً في طلب واحد لتقليل زمن الاستجابة وعدد الطلبات
    if isinstance(active, OpenAICompatibleProvider):
        try:
            batch_instruction = (
                "Act as a 5-member Executive Advisory Council and return ONE valid JSON object with these exact 5 top-level keys: "
                "MarketAnalystAgent, FinancialExpertAgent, LocationSpecialistAgent, RiskRedTeamAgent, ExecutiveAdvisorSynthesizer. "
                "Each key MUST map to an object with: summary (string, 2-3 clear sentences), key_points (array of 2-3 short actionable bullet strings), "
                "facts (array of verified numeric facts from context), assumptions (array of caveats). "
                "Keep every field concise and strictly grounded in the provided numbers."
            )
            raw_batch = await _invoke_provider(
                active,
                {
                    "agent_role": "ExecutiveAdvisoryCouncil",
                    "instruction": batch_instruction,
                    "context": compact_ctx,
                    "language": req_lang,
                },
            )
            all_roles = [r for r, _ in AGENT_SPECS] + ["ExecutiveAdvisorSynthesizer"]
            for role in all_roles:
                role_raw = raw_batch.get(role) if isinstance(raw_batch, dict) else None
                if role_raw is None and isinstance(raw_batch, dict):
                    for k, v in raw_batch.items():
                        if role.lower() in k.lower():
                            role_raw = v
                            break
                if role_raw is None:
                    findings.append(AgentFinding(agent_role=role, status="failed", error="Advisor missing from batch response."))
                    continue
                norm = _normalize_agent_dict(role_raw)
                out, ug, sc, chk = verify_ai_numeric_grounding(norm, decision_context, req_lang)
                total_chk += chk
                for tok in ug:
                    if tok not in all_ug:
                        all_ug.append(tok)
                if role == "ExecutiveAdvisorSynthesizer":
                    synthesis = str(out.get("summary", ""))[:1200]
                findings.append(
                    AgentFinding(
                        agent_role=role,
                        status="completed",
                        summary=str(out.get("summary", ""))[:800],
                        key_points=[str(x)[:300] for x in out.get("key_points", [])[:4]],
                        facts=[str(x)[:300] for x in out.get("facts", [])[:4]],
                        assumptions=[str(x)[:300] for x in out.get("assumptions", [])[:4]],
                        ungrounded_numbers=ug,
                        numeric_grounding_score=sc,
                    )
                )
        except Exception as exc:
            findings.append(AgentFinding(agent_role="ExecutiveAdvisorSynthesizer", status="failed", error=str(exc) or "Council execution failed."))
    else:
        for role, instruction in AGENT_SPECS:
            try:
                raw = await _invoke_provider(active, {"agent_role": role, "instruction": instruction, "context": compact_ctx, "language": req_lang})
                out, ug, sc, chk = verify_ai_numeric_grounding(_normalize_agent_dict(raw), decision_context, req_lang)
                total_chk += chk
                for tok in ug:
                    if tok not in all_ug:
                        all_ug.append(tok)
                findings.append(AgentFinding(agent_role=role, status="completed", summary=str(out.get("summary", ""))[:800], key_points=[str(x)[:300] for x in out.get("key_points", [])[:4]], facts=[str(x)[:300] for x in out.get("facts", [])[:4]], assumptions=[str(x)[:300] for x in out.get("assumptions", [])[:4]], ungrounded_numbers=ug, numeric_grounding_score=sc))
            except Exception as exc:
                findings.append(AgentFinding(agent_role=role, status="failed", error=str(exc) or "Agent failed."))

        completed = [f for f in findings if f.status == "completed"]
        if completed:
            try:
                raw_s = await _invoke_provider(active, {"agent_role": "ExecutiveAdvisorSynthesizer", "instruction": "Synthesize findings across all advisors.", "context": {"decision": compact_ctx, "agent_findings": [f.model_dump() for f in completed]}, "language": req_lang})
                s_out, s_ug, s_sc, s_chk = verify_ai_numeric_grounding(_normalize_agent_dict(raw_s), decision_context, req_lang)
                total_chk += s_chk
                for tok in s_ug:
                    if tok not in all_ug:
                        all_ug.append(tok)
                synthesis = str(s_out.get("summary", ""))[:1200]
                findings.append(AgentFinding(agent_role="ExecutiveAdvisorSynthesizer", status="completed", summary=synthesis, key_points=[str(x)[:300] for x in s_out.get("key_points", [])[:4]], facts=[str(x)[:300] for x in s_out.get("facts", [])[:4]], assumptions=[str(x)[:300] for x in s_out.get("assumptions", [])[:4]], ungrounded_numbers=s_ug, numeric_grounding_score=s_sc))
            except Exception as exc:
                findings.append(AgentFinding(agent_role="ExecutiveAdvisorSynthesizer", status="failed", error=str(exc) or "Synthesis failed."))

    completed_all = [f for f in findings if f.status == "completed"]
    failed_cnt = sum(1 for f in findings if f.status == "failed")
    overall: Literal["completed", "partial_failure", "failed"] = "failed" if not completed_all else ("partial_failure" if failed_cnt > 0 else "completed")
    msg = "All AI advisory agents failed." if not completed_all else (f"{len(completed_all)} completed; {failed_cnt} failed." if failed_cnt > 0 else "All 5 advisors completed.")
    score = 1.0 if total_chk == 0 else round(max(0.0, (total_chk - len(all_ug)) / total_chk), 4)
    resp = MultiAgentAnalysisResponse(executed=True, status=overall, provider=status.provider if provider is None else "custom", message=msg, findings=findings, synthesis=synthesis, grounding_report=NumericGroundingReport(grounded=len(all_ug) == 0, grounding_score=score, checked_numbers_count=total_chk, ungrounded_numbers=all_ug))
    if cache_key and overall in ("completed", "partial_failure"):
        _COUNCIL_CACHE[cache_key] = (time.monotonic(), resp)
    return resp
