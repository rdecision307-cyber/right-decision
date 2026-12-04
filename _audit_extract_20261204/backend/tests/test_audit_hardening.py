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
