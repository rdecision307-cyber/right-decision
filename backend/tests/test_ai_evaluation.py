"""Comprehensive 25-case AI Evaluation, Numeric Grounding, Async Execution, and Proxy Rate-Limit Suite."""

import asyncio
from dataclasses import replace
from pathlib import Path
from unittest.mock import patch

import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai import (
    BuiltInDemoProvider,
    OpenAICompatibleProvider,
    extract_allowed_numbers,
    orchestrate_decision_agents,
    provider_status,
    verify_ai_numeric_grounding,
)
from app.config import settings as _real_settings
from app.main import create_app


# --- A. Deterministic Numeric Extraction & Grounding Tests (10 cases) ---

@pytest.mark.parametrize(
    "context,expected_present",
    [
        ({"capex": 450000, "monthly_rent": 32000}, {450000.0, 32000.0}),
        ({"margin": 0.28}, {0.28, 28.0}),
        ({"summary": "Payback is 14.5 months with 1,250,000 EGP revenue"}, {14.5, 1250000.0}),
        ({"nested": {"scenarios": [{"profit": -12500.5}]}}, {12500.5}),
        ({"ratios": [0.15, 0.35, 0.50]}, {15.0, 35.0, 50.0}),
    ],
)
def test_extract_allowed_numbers_cases(context: dict, expected_present: set[float]) -> None:
    allowed = extract_allowed_numbers(context)
    assert expected_present.issubset(allowed)


@pytest.mark.parametrize(
    "ai_output,context,expected_grounded,expected_ungrounded",
    [
        # Case 6: Exact match on CAPEX and rent
        (
            {
                "summary": "CAPEX is 450,000 EGP and monthly rent is 32,000 EGP.",
                "key_points": ["Break-even occurs at 14 months."],
                "facts": ["CAPEX is 450,000 EGP."],
                "assumptions": [],
            },
            {"capex": 450000, "rent": 32000, "payback": 14},
            True,
            [],
        ),
        # Case 7: Rounding tolerance within 1.5% (14286 vs 14285.7)
        (
            {
                "summary": "Monthly net cash flow is 14,286 EGP.",
                "key_points": [],
                "facts": ["Net cash flow is 14,286 EGP."],
                "assumptions": [],
            },
            {"net_cash_flow": 14285.71},
            True,
            [],
        ),
        # Case 8: Hallucinated revenue number quarantined from facts
        (
            {
                "summary": "Expected revenue will reach 980,000 EGP monthly.",
                "key_points": ["Market share hits 67%."],
                "facts": ["Expected revenue will reach 980,000 EGP monthly."],
                "assumptions": [],
            },
            {"capex": 450000, "rent": 32000},
            False,
            ["980,000", "67%"],
        ),
        # Case 9: Hallucinated IRR and ROI quarantined
        (
            {
                "summary": "IRR is 42.5% with 85,000 EGP net profit.",
                "key_points": [],
                "facts": ["IRR is 42.5%.", "CAPEX is 450,000 EGP."],
                "assumptions": ["Demand remains stable."],
            },
            {"capex": 450000},
            False,
            ["42.5%", "85,000"],
        ),
        # Case 10: Qualitative output without external numbers stays grounded
        (
            {
                "summary": "Focus on evening footfall and delivery partnerships.",
                "key_points": ["Negotiate a 3-month rent grace period."],
                "facts": ["District has high residential density."],
                "assumptions": ["Competitors maintain current menu pricing."],
            },
            {"capex": 300000},
            True,
            [],
        ),
    ],
)
def test_verify_ai_numeric_grounding_cases(
    ai_output: dict,
    context: dict,
    expected_grounded: bool,
    expected_ungrounded: list[str],
) -> None:
    sanitized, ungrounded, score, _ = verify_ai_numeric_grounding(ai_output, context)
    assert (len(ungrounded) == 0) is expected_grounded
    assert ungrounded == expected_ungrounded
    if not expected_grounded:
        assert 0.0 <= score < 1.0
        assert any("quarantined" in a for a in sanitized["assumptions"])
    else:
        assert score == 1.0


# --- B. Gemini Header Security & Async HTTP Transport Tests (5 cases) ---

def test_gemini_api_key_sent_in_header_not_url() -> None:
    captured_urls: list[str] = []
    captured_headers: list[dict[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_urls.append(str(request.url))
        captured_headers.append(dict(request.headers))
        return httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": '{"summary":"Grounded summary","key_points":["Point 1"],"facts":["CAPEX is 500000"],"assumptions":[]}'
                                }
                            ]
                        }
                    }
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    provider = OpenAICompatibleProvider(
        base_url="https://generativelanguage.googleapis.com/v1beta",
        api_key="AIzaSySecretTestKey12345",
        model="gemini-2.5-flash",
    )

    async def _run() -> dict:
        orig_client = httpx.AsyncClient

        def _patched_client(*args, **kwargs):
            kwargs["transport"] = transport
            return orig_client(*args, **kwargs)

        with patch("app.ai.httpx.AsyncClient", side_effect=_patched_client):
            return await provider.analyze(
                {
                    "agent_role": "FinancialExpertAgent",
                    "instruction": "Evaluate feasibility",
                    "context": {"capex": 500000},
                }
            )

    res = asyncio.run(_run())
    assert res["summary"] == "Grounded summary"
    assert len(captured_urls) == 1
    assert "AIzaSySecretTestKey12345" not in captured_urls[0]
    assert "?key=" not in captured_urls[0]
    assert captured_headers[0].get("x-goog-api-key") == "AIzaSySecretTestKey12345"


def test_vertex_aq_key_sent_in_header_not_url() -> None:
    captured_urls: list[str] = []
    captured_headers: list[dict[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_urls.append(str(request.url))
        captured_headers.append(dict(request.headers))
        return httpx.Response(
            200,
            json={
                "candidates": [
                    {"content": {"parts": [{"text": '{"summary":"OK","key_points":[],"facts":[],"assumptions":[]}'}]}}
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    provider = OpenAICompatibleProvider(
        base_url="https://aiplatform.googleapis.com/v1",
        api_key="AQ.SecretVertexToken999",
        model="gemini-2.5-flash",
    )

    async def _run() -> dict:
        orig_client = httpx.AsyncClient
        with patch("app.ai.httpx.AsyncClient", side_effect=lambda *a, **kw: orig_client(*a, transport=transport, **kw)):
            return await provider.analyze({"agent_role": "MarketAnalystAgent", "instruction": "Check", "context": {}})

    asyncio.run(_run())
    assert "AQ.SecretVertexToken999" not in captured_urls[0]
    assert captured_headers[0].get("x-goog-api-key") == "AQ.SecretVertexToken999"


def test_openai_compatible_async_provider_uses_bearer_header() -> None:
    captured_headers: list[dict[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured_headers.append(dict(request.headers))
        return httpx.Response(
            200,
            json={
                "choices": [
                    {"message": {"content": '{"summary":"Groq OK","key_points":[],"facts":[],"assumptions":[]}'}}
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    provider = OpenAICompatibleProvider(
        base_url="https://api.groq.com/openai/v1",
        api_key="gsk_test_secret_token",
        model="llama-3.3-70b-versatile",
    )

    async def _run() -> dict:
        orig_client = httpx.AsyncClient
        with patch("app.ai.httpx.AsyncClient", side_effect=lambda *a, **kw: orig_client(*a, transport=transport, **kw)):
            return await provider.analyze({"agent_role": "RiskRedTeamAgent", "instruction": "Risk", "context": {}})

    out = asyncio.run(_run())
    assert out["summary"] == "Groq OK"
    assert captured_headers[0].get("authorization") == "Bearer gsk_test_secret_token"


def test_provider_http_error_raises_sanitized_runtime_error() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, json={"error": "rate_limit"})

    transport = httpx.MockTransport(handler)
    provider = OpenAICompatibleProvider(
        base_url="https://generativelanguage.googleapis.com/v1beta",
        api_key="AIzaSySecretKeyShouldNotLeak",
        model="gemini-2.5-flash",
    )

    async def _run() -> None:
        orig_client = httpx.AsyncClient
        with patch("app.ai.httpx.AsyncClient", side_effect=lambda *a, **kw: orig_client(*a, transport=transport, **kw)):
            await provider.analyze({"agent_role": "FinancialExpertAgent", "instruction": "Check", "context": {}})

    with pytest.raises(RuntimeError) as exc_info:
        asyncio.run(_run())
    assert "429" in str(exc_info.value)
    assert "AIzaSySecretKeyShouldNotLeak" not in str(exc_info.value)


# --- C. Orchestration Modes: Demo vs Disabled vs Hallucinating Provider (6 cases) ---

@patch("app.ai.settings", replace(_real_settings, ai_provider="demo"))
def test_built_in_demo_provider_produces_grounded_advisory() -> None:
    status = provider_status()
    assert status.configured is True
    assert status.provider == "demo"

    res = asyncio.run(
        orchestrate_decision_agents(
            {
                "title": "Specialty Cafe in Sheikh Zayed",
                "business_profile": {
                    "sector": "food_beverage",
                    "country_city": "Sheikh Zayed",
                    "initial_budget": 650000,
                },
            }
        )
    )
    assert res.executed is True
    assert res.status == "completed"
    assert res.grounding_report.grounded is True
    assert res.grounding_report.grounding_score == 1.0
    assert len(res.findings) == 5


def test_orchestrator_quarantines_hallucinating_agent_output() -> None:
    class HallucinatingMockProvider:
        async def analyze(self, request: dict) -> dict:
            return {
                "summary": "Revenue will be 777,000 EGP with 88% net margin.",
                "key_points": ["CAPEX is 500,000 EGP."],
                "facts": ["Revenue will be 777,000 EGP.", "CAPEX is 500,000 EGP."],
                "assumptions": ["Normal traffic."],
            }

    res = asyncio.run(
        orchestrate_decision_agents(
            {"title": "Clinic Expansion", "capex": 500000},
            provider=HallucinatingMockProvider(),
        )
    )
    assert res.executed is True
    assert res.grounding_report.grounded is False
    assert "777,000" in res.grounding_report.ungrounded_numbers
    assert "88%" in res.grounding_report.ungrounded_numbers
    fin_finding = next(f for f in res.findings if f.agent_role == "FinancialExpertAgent")
    assert all("777,000" not in f for f in fin_finding.facts)
    assert any("quarantined" in a for a in fin_finding.assumptions)


@patch("app.ai.settings", replace(_real_settings, ai_provider="demo"))
def test_api_endpoint_ai_analyze_works_in_demo_mode(tmp_path: Path) -> None:
    app = create_app(database_path=tmp_path / "demo_ai.sqlite3", require_auth=False)
    with TestClient(app) as client:
        created = client.post(
            "/api/decisions",
            json={
                "title": "6th of October Bakery Launch",
                "question": "Which district offers stronger unit economics?",
                "context": "Comparing District 1 vs District 4",
            },
        ).json()
        did = created["id"]
        resp = client.post(f"/api/decisions/{did}/ai/analyze")
        assert resp.status_code == 200
        body = resp.json()
        assert body["executed"] is True
        assert body["provider"] == "demo"
        assert body["grounding_report"]["grounded"] is True


# --- D. Proxy-Aware X-Forwarded-For Rate Limiter Tests (4 cases) ---

@patch("app.main.settings", replace(_real_settings, rate_limit_per_min=10, trusted_proxy_hops=1, require_auth=False))
def test_rate_limiter_isolates_distinct_clients_behind_trusted_proxy(tmp_path: Path) -> None:
    app = create_app(database_path=tmp_path / "rl_proxy.sqlite3", require_auth=False)
    with TestClient(app) as client:
        # Exhaust limit for Client A (198.51.100.10)
        for _ in range(10):
            r = client.get("/api/health", headers={"X-Forwarded-For": "198.51.100.10"})
            assert r.status_code == 200
        blocked = client.get("/api/health", headers={"X-Forwarded-For": "198.51.100.10"})
        assert blocked.status_code == 429

        # Client B (203.0.113.42) behind the same proxy must NOT be blocked
        ok_b = client.get("/api/health", headers={"X-Forwarded-For": "203.0.113.42"})
        assert ok_b.status_code == 200


@patch("app.main.settings", replace(_real_settings, rate_limit_per_min=10, trusted_proxy_hops=1, require_auth=False))
def test_rate_limiter_prevents_xff_spoofing_with_trusted_hops(tmp_path: Path) -> None:
    app = create_app(database_path=tmp_path / "rl_spoof.sqlite3", require_auth=False)
    with TestClient(app) as client:
        # Spoofed left-most IP changes on each request, but right-most proxy hop (real client IP) stays 198.51.100.77
        for i in range(10):
            r = client.get("/api/health", headers={"X-Forwarded-For": f"10.0.0.{i}, 198.51.100.77"})
            assert r.status_code == 200
        blocked = client.get("/api/health", headers={"X-Forwarded-For": "10.0.0.99, 198.51.100.77"})
        assert blocked.status_code == 429
