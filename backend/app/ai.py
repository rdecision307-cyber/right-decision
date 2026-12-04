"""Server-only AI provider configuration boundary and multi-agent business advisory orchestration.

No provider is called by default. When no external AI provider is configured,
the orchestrator honestly reports `not_configured` and never fabricates AI output.
"""

import json
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Literal, Protocol

from pydantic import BaseModel, Field

from .config import settings


@dataclass(frozen=True)
class ProviderStatus:
    provider: str
    configured: bool
    model_configured: bool
    base_url_configured: bool


class AnalysisProvider(Protocol):
    """Provider interface; implementations must keep credentials server-side."""

    def analyze(self, request: dict) -> dict: ...


class AgentFinding(BaseModel):
    agent_role: str
    status: Literal["completed", "failed"]
    summary: str = ""
    key_points: list[str] = Field(default_factory=list)
    facts: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    error: str = ""


class MultiAgentAnalysisResponse(BaseModel):
    executed: bool
    status: Literal["not_configured", "completed", "partial_failure", "failed"]
    provider: str
    message: str
    findings: list[AgentFinding] = Field(default_factory=list)
    synthesis: str = ""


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


def provider_status() -> ProviderStatus:
    provider = settings.ai_provider.strip().lower() or "none"
    supported = {"none", "openai-compatible"}
    if provider not in supported:
        provider = "unsupported"
    configured = provider == "openai-compatible" and all(
        value.strip() for value in (settings.ai_api_key, settings.ai_model, settings.ai_base_url)
    )
    return ProviderStatus(
        provider=provider,
        configured=configured,
        model_configured=bool(settings.ai_model.strip()),
        base_url_configured=bool(settings.ai_base_url.strip()),
    )


class OpenAICompatibleProvider:
    """Minimal server-side OpenAI-compatible chat completions adapter."""

    def __init__(self, base_url: str, api_key: str, model: str, timeout: float = 25.0) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model
        self.timeout = timeout

    def analyze(self, request: dict) -> dict:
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

        if "generativelanguage.googleapis.com" in self.base_url or self.api_key.startswith("AQ."):
            if self.api_key.startswith("AQ."):
                endpoint = f"https://aiplatform.googleapis.com/v1/publishers/google/models/{self.model}:generateContent?key={self.api_key}"
            else:
                endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
            payload = {
                "systemInstruction": {"parts": [{"text": sys_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_content}]}],
                "generationConfig": {
                    "temperature": 0.2,
                    "responseMimeType": "application/json",
                },
            }
            http_req = urllib.request.Request(
                endpoint,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(http_req, timeout=self.timeout) as resp:
                    raw = json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as exc:
                raise RuntimeError(f"AI provider returned HTTP {exc.code}.") from exc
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
                {
                    "role": "system",
                    "content": (
                        f"You are {request['agent_role']}, a senior business decision advisor on the RIGHT DECISION platform. "
                        f"{request['instruction']} "
                        "CRITICAL GROUNDING RULE: Never fabricate financial numbers, market statistics, or external citations. "
                        "Reference only numbers explicitly present in deterministic_feasibility, deterministic_report, or business_profile. "
                        "Respond in the same primary language used in the decision title/question (Arabic if Arabic, English if English). "
                        "Return strict JSON with keys: summary (string), key_points (string[]), "
                        "facts (string[]), assumptions (string[])."
                    ),
                },
                {"role": "user", "content": json.dumps(request["context"], ensure_ascii=False)},
            ],
        }
        http_req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "User-Agent": "RightDecision-Backend/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(http_req, timeout=self.timeout) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            raise RuntimeError(f"AI provider returned HTTP {exc.code}.") from exc
        except Exception as exc:
            raise RuntimeError("AI provider request failed.") from exc

        content = raw["choices"][0]["message"]["content"]
        return json.loads(content)


def _active_provider() -> AnalysisProvider | None:
    status = provider_status()
    if not status.configured:
        return None
    return OpenAICompatibleProvider(
        base_url=settings.ai_base_url,
        api_key=settings.ai_api_key,
        model=settings.ai_model,
    )


def orchestrate_decision_agents(
    decision_context: dict,
    provider: AnalysisProvider | None = None,
) -> MultiAgentAnalysisResponse:
    """Run specialized business advisory agents with per-agent isolation, or report honest unconfigured state."""
    status = provider_status()
    active = provider or _active_provider()
    if active is None:
        return MultiAgentAnalysisResponse(
            executed=False,
            status="not_configured",
            provider=status.provider,
            message=(
                "No live AI provider is configured on the server. "
                "Set RIGHT_DECISION_AI_PROVIDER=openai-compatible along with "
                "RIGHT_DECISION_AI_MODEL, RIGHT_DECISION_AI_BASE_URL, and RIGHT_DECISION_AI_API_KEY "
                "to enable the Multi-Agent Business Advisory Board. Deterministic feasibility and intelligence remain fully operational."
            ),
        )

    findings: list[AgentFinding] = []
    for role, instruction in AGENT_SPECS:
        try:
            output = active.analyze(
                {
                    "agent_role": role,
                    "instruction": instruction,
                    "context": decision_context,
                }
            )
            findings.append(
                AgentFinding(
                    agent_role=role,
                    status="completed",
                    summary=str(output.get("summary", ""))[:800],
                    key_points=[str(x)[:300] for x in output.get("key_points", [])[:6]],
                    facts=[str(x)[:300] for x in output.get("facts", [])[:6]],
                    assumptions=[str(x)[:300] for x in output.get("assumptions", [])[:6]],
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
            synth_output = active.analyze(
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
                }
            )
            synthesis = str(synth_output.get("summary", ""))[:1200]
            findings.append(
                AgentFinding(
                    agent_role="ExecutiveAdvisorSynthesizer",
                    status="completed",
                    summary=synthesis,
                    key_points=[str(x)[:300] for x in synth_output.get("key_points", [])[:6]],
                    facts=[str(x)[:300] for x in synth_output.get("facts", [])[:6]],
                    assumptions=[str(x)[:300] for x in synth_output.get("assumptions", [])[:6]],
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

    return MultiAgentAnalysisResponse(
        executed=True,
        status=overall,
        provider=status.provider if provider is None else "custom",
        message=msg,
        findings=findings,
        synthesis=synthesis,
    )
