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
            self.assertTrue(len(reg.cookies) > 0)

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
                    "question": "أي فرع يحقق الميزانية؟",
                    "options": ["فرع مرتفع التكلفة", "فرع ضمن الميزانية"],
                    "criteria": [
                        {"name": "التكلفة", "weight": 0.5, "direction": "minimize", "hard_max": 100000},
                        {"name": "العائد", "weight": 0.5, "direction": "maximize"},
                    ],
                    "scores": {
                        "فرع مرتفع التكلفة": {"التكلفة": 250000, "العائد": 95},
                        "فرع ضمن الميزانية": {"التكلفة": 80000, "العائد": 75},
                    },
                },
            )
            self.assertIn(created.status_code, (200, 201))
            report = created.json()["report"]
            self.assertEqual(report["recommended_option"], "فرع ضمن الميزانية")
            self.assertIn("فرع مرتفع التكلفة", report["disqualified_options"])


if __name__ == "__main__":
    unittest.main()
