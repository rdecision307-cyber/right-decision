import tempfile
import unittest
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import create_app


class AuditHardeningTests(unittest.TestCase):
    def test_login_uses_httponly_cookie_without_leaking_token_in_json(self):
        with tempfile.TemporaryDirectory() as folder:
            app = create_app(Path(folder) / "cookie_audit.sqlite3", require_auth=True)
            client = TestClient(app)
            reg = client.post(
                "/api/auth/register",
                json={"email": "owner@rightdecision.eg", "name": "Owner", "password": "StrongPassword123"},
            )
            self.assertIn(reg.status_code, (200, 201))
            body = reg.json()
            self.assertIsNone(body.get("token"))
            self.assertIn("rd_session", reg.cookies)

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
                    "title": "Invalid Budget Test",
                    "monthly_rent": -5000,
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
                    "options": ["فرع مرتفع التكلفة", "فرع ضمن الميزانية"],
                    "criteria": [
                        {"id": "cost", "name": "التكلفة", "weight": 0.5, "higher_is_better": False, "hard_max": 100000},
                        {"id": "roi", "name": "العائد", "weight": 0.5, "higher_is_better": True},
                    ],
                    "scores": {
                        "فرع مرتفع التكلفة": {"cost": 250000, "roi": 95},
                        "فرع ضمن الميزانية": {"cost": 80000, "roi": 75},
                    },
                },
            )
            self.assertIn(created.status_code, (200, 201))
            report = created.json()["report"]
            self.assertEqual(report["recommended_option"], "فرع ضمن الميزانية")
            self.assertIn("فرع مرتفع التكلفة", report["disqualified_options"])


if __name__ == "__main__":
    unittest.main()
