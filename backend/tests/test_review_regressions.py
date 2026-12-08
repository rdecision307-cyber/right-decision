"""Regression tests for the full project review.

Each test pins a defect found during review so it cannot silently return.
"""

import asyncio
import re
from pathlib import Path

from app.ai import (
    OpenAICompatibleProvider,
    orchestrate_decision_agents,
    verify_ai_numeric_grounding,
)
from app.main import _deterministic_verdict

REPO_ROOT = Path(__file__).resolve().parents[2]
CONTEXT = {
    "decision": {"title": "Cafe"},
    "deterministic_feasibility": {
        "total_startup_cost_egp": 1_200_000,
        "net_monthly_profit_egp": 84_000,
        "annual_roi_percent": 22.5,
    },
}


def test_fabricated_numbers_in_summary_are_withheld_not_passed_through():
    out = {"summary": "Profit reaches 987654 EGP monthly.", "key_points": [], "facts": [], "assumptions": []}
    sanitized, ungrounded, _score, _n = verify_ai_numeric_grounding(out, CONTEXT, "en")
    assert "987654" not in sanitized["summary"]
    assert "987654" in " ".join(sanitized["assumptions"])
    assert "987654" in ungrounded


def test_arabic_summary_notice_is_arabic():
    out = {"summary": "الربح 987654 جنيه", "key_points": [], "facts": [], "assumptions": []}
    sanitized, *_ = verify_ai_numeric_grounding(out, CONTEXT, "ar")
    assert re.search(r"[\u0600-\u06FF]", sanitized["summary"])


def test_ungrounded_key_point_is_removed_from_key_points():
    out = {"summary": "ok", "key_points": ["Payback in 7 months", "Keep rent under 20% of revenue"], "facts": [], "assumptions": []}
    sanitized, ungrounded, _s, _n = verify_ai_numeric_grounding(out, CONTEXT, "en")
    assert "Payback in 7 months" not in sanitized["key_points"]
    assert "7" in ungrounded


def test_money_figure_within_1_5_percent_is_no_longer_accepted():
    # 84,500 vs real 84,000 is a 0.6% gap: previously accepted, now must be flagged.
    out = {"summary": "", "key_points": [], "facts": ["Profit is 84500 EGP"], "assumptions": []}
    sanitized, ungrounded, _s, _n = verify_ai_numeric_grounding(out, CONTEXT, "en")
    assert "84500" in ungrounded
    assert sanitized["facts"] == []


def test_rounding_differences_are_still_accepted():
    out = {"summary": "", "key_points": [], "facts": ["Startup is 1,200,000 EGP and profit about 84,000 EGP"], "assumptions": []}
    _s, ungrounded, _sc, _n = verify_ai_numeric_grounding(out, CONTEXT, "en")
    assert ungrounded == []


def test_advisor_missing_from_batch_is_failed_not_completed_empty():
    class BatchProvider(OpenAICompatibleProvider):
        def __init__(self):
            super().__init__(base_url="https://example.invalid/v1", api_key="k", model="m")

    async def fake_invoke(active, payload):
        # Batch response omits FinancialExpertAgent entirely.
        return {
            "MarketAnalystAgent": {"summary": "Market is steady.", "key_points": [], "facts": [], "assumptions": []},
            "LocationSpecialistAgent": {"summary": "Site is good.", "key_points": [], "facts": [], "assumptions": []},
            "RiskRedTeamAgent": {"summary": "Risk is moderate.", "key_points": [], "facts": [], "assumptions": []},
            "ExecutiveAdvisorSynthesizer": {"summary": "Proceed carefully.", "key_points": [], "facts": [], "assumptions": []},
        }

    import app.ai as ai_mod

    original = ai_mod._invoke_provider
    ai_mod._invoke_provider = fake_invoke
    try:
        result = asyncio.run(orchestrate_decision_agents({"title": "x"}, provider=BatchProvider()))
    finally:
        ai_mod._invoke_provider = original

    by_role = {f.agent_role: f for f in result.findings}
    assert by_role["FinancialExpertAgent"].status == "failed"
    assert by_role["MarketAnalystAgent"].status == "completed"
    assert result.status == "partial_failure"


def test_fallback_verdict_matches_frontend_rules():
    # Frontend rules: HIGH_RISK if profit<=0 or gap < -25% of startup;
    # REVISE if gap<0 or breakeven>28; otherwise GO.
    assert _deterministic_verdict(-1, 100, 1000, None) == "HIGH_RISK"
    assert _deterministic_verdict(100, -300, 1000, 5) == "HIGH_RISK"
    assert _deterministic_verdict(100, -100, 1000, 5) == "REVISE"
    assert _deterministic_verdict(100, 100, 1000, 30) == "REVISE"
    assert _deterministic_verdict(100, 100, 1000, 12) == "GO"


def test_source_files_contain_no_corrupted_arabic_placeholders():
    """Guard: Arabic text was once saved as '?' runs, breaking the Arabic UI silently."""
    pattern = re.compile(r"\?{4,}")
    offenders = []
    for base in ("frontend/src", "backend/app"):
        for path in (REPO_ROOT / base).rglob("*"):
            if path.suffix not in {".ts", ".tsx", ".py", ".css", ".md"}:
                continue
            if "__pycache__" in path.parts:
                continue
            text = path.read_text(encoding="utf-8", errors="replace")
            for lineno, line in enumerate(text.splitlines(), 1):
                if pattern.search(line):
                    offenders.append(f"{path.relative_to(REPO_ROOT)}:{lineno}")
    assert offenders == [], f"Corrupted '????' placeholders found: {offenders}"

def test_feasibility_payback_and_roi_include_property_deposit():
    from app.feasibility import FinancialInputs, calculate_feasibility
    report = calculate_feasibility(
        FinancialInputs(
            capex=300_000,
            property_deposit=60_000,
            monthly_rent=20_000,
            monthly_salaries=30_000,
            average_order_value=200,
            variable_cost_per_unit=60,
            expected_monthly_units=500,
        ),
        available_budget=400_000,
    )
    # Total startup = 360,000; monthly net = 500*(200-60) - 50,000 = 20,000 -> payback = 18.0 months
    assert report.total_capex == 360_000
    assert report.payback_months == 18.0
    assert report.annual_roi_percent == 66.67
    assert report.budget_surplus_or_deficit == 40_000


def test_workspace_multi_agent_recomputes_server_side_metrics(tmp_path):
    from fastapi.testclient import TestClient
    from app.main import create_app

    client = TestClient(create_app(database_path=tmp_path / "test.db", require_auth=False))
    res = client.post(
        "/api/workspace/multi-agent",
        json={
            "lang": "en",
            "sectorName": "Specialty Cafe",
            "locationName": "1st District - 6th of October",
            "areaSqm": 80,
            "dealType": "rent",
            "budgetEgp": 500000,
            "initialCapexEgp": 300000,
            "propertyDepositEgp": 60000,
            "totalStartupCostEgp": 999999,
            "expectedMonthlyRevenueEgp": 120000,
            "cogsEgp": 36000,
            "totalMonthlyPayrollEgp": 34000,
            "monthlyRentEgp": 20000,
            "extraMonthlyOpexEgp": 10000,
            "netMonthlyProfitEgp": 999999,
            "breakEvenMonths": 1.0,
            "annualRoiPercent": 999.0,
            "locationFitScore": 82,
            "competitionIndex": 55,
        },
    )
    assert res.status_code == 200
    body = res.json()
    serialized = str(body)
    assert "18.0" in serialized or "20,000" in serialized
    assert "999,999" not in serialized and "999999" not in serialized
