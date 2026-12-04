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

def test_unauthenticated_mode_isolates_owned_records(tmp_path) -> None:
    from fastapi.testclient import TestClient
    from app.main import create_app

    db_path = tmp_path / "unauth_iso.sqlite3"
    authed_app = create_app(database_path=db_path, require_auth=True)
    with TestClient(authed_app) as client:
        reg = client.post(
            "/api/auth/register",
            json={"email": "owner@example.com", "password": "StrongPassword123!", "name": "Owner"},
        )
        assert reg.status_code == 201
        created = client.post(
            "/api/decisions",
            json={
                "title": "Private Decision",
                "question": "Should we approve this private expansion plan?",
                "context": "Confidential board review",
            },
        )
        assert created.status_code == 201
        private_id = created.json()["id"]

    open_app = create_app(database_path=db_path, require_auth=False)
    with TestClient(open_app) as anon_client:
        listing = anon_client.get("/api/decisions")
        assert listing.status_code == 200
        items = listing.json().get("items", [])
        assert all(item["id"] != private_id for item in items)
        direct = anon_client.get(f"/api/decisions/{private_id}")
        assert direct.status_code == 404


def test_soft_constraint_warning_exposed_in_intelligence_api(tmp_path) -> None:
    from fastapi.testclient import TestClient
    from app.main import create_app

    app = create_app(database_path=tmp_path / "soft_warn.sqlite3", require_auth=False)
    with TestClient(app) as client:
        created = client.post(
            "/api/decisions",
            json={"title": "Soft Warning Test", "question": "Which option should we pick?", "context": "Check soft warning"},
        ).json()
        did = created["id"]
        comp_resp = client.put(
            f"/api/decisions/{did}/comparison",
            json={
                "comparison": {
                    "alternatives": [
                        {"id": "a1", "name": "Option A", "description": "", "ratings": {"c1": 2}, "rationales": {}},
                        {"id": "a2", "name": "Option B", "description": "", "ratings": {"c1": 5}, "rationales": {}},
                    ],
                    "criteria": [
                        {"id": "c1", "name": "Quality", "description": "", "weight": 10, "direction": "higher_is_better"}
                    ],
                }
            },
        )
        assert comp_resp.status_code == 200
        comp_data = comp_resp.json()["comparison"]
        crit_id = comp_data["criteria"][0]["id"]
        alt_low_id = comp_data["alternatives"][0]["id"]

        twin = comp_resp.json()["twin"]
        twin["constraints"] = [
            {
                "id": "k1",
                "label": "Preferred Quality",
                "description": "Minimum preferred quality score",
                "rule": "quality >= 4",
                "kind": "soft",
                "criterion_id": crit_id,
                "min_rating": 4,
                "note": "Prefer >= 4",
            }
        ]
        twin_resp = client.put(f"/api/decisions/{did}/twin", json={"twin": twin})
        assert twin_resp.status_code == 200

        intel = client.post(f"/api/decisions/{did}/intelligence")
        assert intel.status_code == 200
        insights = {item["alternative_id"]: item for item in intel.json()["alternatives"]}
        assert any("Preferred Quality" in w for w in insights[alt_low_id]["soft_constraint_warnings"])
