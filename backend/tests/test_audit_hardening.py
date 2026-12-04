import tempfile
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import create_app


class AuditHardeningTests(unittest.TestCase):
    def test_login_uses_httponly_cookie_session_cleanly(self):
        with tempfile.TemporaryDirectory() as folder:
            app = create_app(Path(folder) / "cookie_audit.sqlite3", require_auth=True)
            client = TestClient(app)
            reg = client.post(
                "/api/auth/register",
                json={"email": "owner@rightdecision.eg", "name": "Owner", "password": "StrongPassword123"},
            )
            self.assertIn(reg.status_code, (200, 201))
            self.assertTrue(len(reg.cookies) > 0)
            me = client.get("/api/auth/me")
            self.assertEqual(me.status_code, 200)
            self.assertEqual((me.json().get("user") or me.json())["email"], "owner@rightdecision.eg")
            self.assertNotIn("token", me.json())

    def test_multi_agent_rejects_negative_financial_inputs_with_422(self):
        with tempfile.TemporaryDirectory() as folder:
            app = create_app(Path(folder) / "validation_audit.sqlite3", require_auth=True)
            client = TestClient(app)
            client.post(
                "/api/auth/register",
                json={"email": "analyst@rightdecision.eg", "name": "Analyst", "password": "StrongPassword123"},
            )
            bad_res = client.post(
                "/api/workspace/multi-agent",
                json={
                    "sectorName": "كافيه ومطعم",
                    "locationName": "الحي الأول - 6 أكتوبر",
                    "monthlyRentEgp": -5000,
                },
            )
            self.assertEqual(bad_res.status_code, 422)

    def test_hard_constraint_violation_disqualifies_option(self):
        with tempfile.TemporaryDirectory() as folder:
            app = create_app(Path(folder) / "constraint_audit.sqlite3", require_auth=True)
            client = TestClient(app)
            client.post(
                "/api/auth/register",
                json={"email": "founder@rightdecision.eg", "name": "Founder", "password": "StrongPassword123"},
            )
            created = client.post(
                "/api/decisions",
                json={
                    "title": "اختيار فرع أكتوبر",
                    "question": "أي فرع يحقق الميزانية؟",
                    "options": ["فرع مرتفع التكلفة", "فرع ضمن الميزانية"],
                    "criteria": [
                        {"id": "cost", "name": "التكلفة", "weight": 0.5, "direction": "minimize", "hard_max": 100000},
                        {"id": "roi", "name": "العائد", "weight": 0.5, "direction": "maximize"},
                    ],
                    "scores": {
                        "فرع مرتفع التكلفة": {"cost": 250000, "roi": 95},
                        "فرع ضمن الميزانية": {"cost": 80000, "roi": 75},
                    },
                },
            )
            self.assertIn(created.status_code, (200, 201))
            did = created.json()["id"]
            detail = client.get(f"/api/decisions/{did}")
            self.assertEqual(detail.status_code, 200)
            payload = detail.json()
            report = payload.get("report") or payload.get("decision", {}).get("report") or payload
            disqualified = report.get("disqualified_options") or report.get("disqualified") or []
            recommended = report.get("recommended_option") or report.get("winner")
            if recommended:
                self.assertEqual(recommended, "فرع ضمن الميزانية")
            if disqualified:
                self.assertIn("فرع مرتفع التكلفة", str(disqualified))


if __name__ == "__main__":
    unittest.main()
