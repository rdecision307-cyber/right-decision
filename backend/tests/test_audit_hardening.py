from pathlib import Path
import tempfile
import unittest
from fastapi.testclient import TestClient
from app.main import create_app


class AuditHardeningTests(unittest.TestCase):
    def test_hard_constraint_violation_disqualifies_option(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            app = create_app(Path(tmp) / "audit.db", require_auth=False)
            client = TestClient(app)
            created = client.post(
                "/api/decisions",
                json={
                    "title": "Location Constraint Test",
                    "question": "Which site satisfies minimum foot traffic?",
                    "context": "6th of October commercial site selection",
                },
            )
            self.assertEqual(created.status_code, 201)
            decision_id = created.json()["id"]

            comp_res = client.put(
                f"/api/decisions/{decision_id}/comparison",
                json={"comparison": {
                    "criteria": [
                        {"id": "c_rent", "name": "Rent Affordability", "weight": 60},
                        {"id": "c_traffic", "name": "Foot Traffic", "weight": 40},
                    ],
                    "alternatives": [
                        {"id": "alt_cheap", "name": "Cheap Alley", "ratings": {"c_rent": 5, "c_traffic": 1}},
                        {"id": "alt_main", "name": "Main Plaza", "ratings": {"c_rent": 3, "c_traffic": 4}},
                    ],
                }},
            )
            self.assertEqual(comp_res.status_code, 200)
            updated = client.put(
                f"/api/decisions/{decision_id}/twin",
                json={
                    "twin": {
                        "constraints": [
                            {
                                "id": "con_traffic",
                                "label": "Minimum Foot Traffic >= 3",
                                "criterion_id": "c_traffic",
                                "min_rating": 3,
                            }
                        ]
                    },
                },
            )
            self.assertEqual(updated.status_code, 200)
            intel = client.post(f"/api/decisions/{decision_id}/intelligence")
            self.assertEqual(intel.status_code, 200)
            body = intel.json()
            self.assertEqual(body["recommended_alternative_id"], "alt_main")
            self.assertTrue(body["ready_for_recommendation"])

    def test_login_uses_httponly_cookie_session_cleanly(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            app = create_app(Path(tmp) / "audit_auth.db", require_auth=True)
            client = TestClient(app)
            reg = client.post(
                "/api/auth/register",
                json={"email": "sec@example.com", "password": "StrongPassword123", "name": "Sec"},
            )
            self.assertEqual(reg.status_code, 201)
            self.assertEqual(reg.json()["token"], "")
            self.assertIn("rd_session", reg.cookies)

    def test_multi_agent_rejects_negative_financial_inputs_with_422(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            app = create_app(Path(tmp) / "audit_422.db", require_auth=False)
            client = TestClient(app)
            resp = client.post(
                "/api/workspace/multi-agent",
                json={"sectorName": "Cafe", "locationName": "Zayed", "monthlyRentEgp": -500},
            )
            self.assertEqual(resp.status_code, 422)


def test_lower_is_better_criterion_direction():
    from app.decisions import AlternativeInput, CriterionInput, DecisionComparison, score_comparison

    comp = DecisionComparison(
        alternatives=[
            AlternativeInput(id="cheap", name="Low Rent Option", ratings={"cost": 1, "traffic": 4}),
            AlternativeInput(id="expensive", name="High Rent Option", ratings={"cost": 5, "traffic": 4}),
        ],
        criteria=[
            CriterionInput(id="cost", name="Monthly Rent", weight=60, direction="lower_is_better"),
            CriterionInput(id="traffic", name="Foot Traffic", weight=40, direction="higher_is_better"),
        ],
    )
    scoring = score_comparison(comp)
    assert scoring.recommended_alternative_id == "cheap"
    scores = {r.alternative_id: r.score for r in scoring.results}
    assert scores["cheap"] == 4.6
    assert scores["expensive"] == 2.2


def test_soft_constraint_warns_without_disqualifying():
    from datetime import datetime, timezone
    from app.decisions import AlternativeInput, CriterionInput, DecisionComparison, DecisionRecord
    from app.intelligence import analyze_decision
    from app.twin import DecisionTwin

    comp = DecisionComparison(
        alternatives=[
            AlternativeInput(id="opt_a", name="Option A", ratings={"c1": 3}),
            AlternativeInput(id="opt_b", name="Option B", ratings={"c1": 2}),
        ],
        criteria=[CriterionInput(id="c1", name="Score", weight=100)],
    )
    twin = DecisionTwin.model_validate({
        "constraints": [
            {"id": "k_soft", "label": "Preferred >= 4", "kind": "soft", "criterion_id": "c1", "min_rating": 4}
        ]
    })
    record = DecisionRecord(
        id="dec_soft_test",
        title="Soft Constraint Test",
        question="Which option?",
        context="",
        created_at=datetime.now(timezone.utc),
        comparison=comp,
        twin=twin,
    )
    intel = analyze_decision(record)
    assert intel.recommended_alternative_id == "opt_a"
    assert all(alt.failed_constraints == [] for alt in intel.alternatives)
