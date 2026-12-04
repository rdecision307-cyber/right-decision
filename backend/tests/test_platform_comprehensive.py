import asyncio
from dataclasses import replace
from app.config import settings as _real_settings
from unittest.mock import patch
import sqlite3
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app.ai import orchestrate_decision_agents
from app.decisions import (
    DecisionComparison,
    initialize_database,
    score_comparison,
)
from app.location import haversine_km
from app.main import create_app


class PartialFailureMockProvider:
    def analyze(self, request: dict) -> dict:
        if request["agent_role"] == "RiskRedTeamAgent":
            raise RuntimeError("Simulated timeout in RiskRedTeamAgent")
        return {
            "summary": f"{request['agent_role']} completed cleanly.",
            "key_points": ["Key insight"],
            "facts": ["Grounded fact"],
            "assumptions": ["Explicit assumption"],
        }


class PlatformComprehensiveTests(unittest.TestCase):
    def test_full_http_crud_delete_404_and_statuses(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "crud.sqlite3"
            client = TestClient(create_app(db, require_auth=False))

            created = client.post(
                "/api/decisions",
                json={
                    "title": "Select cloud region",
                    "question": "Which region should host our primary database?",
                    "context": "Latency and compliance matter.",
                },
            )
            self.assertEqual(created.status_code, 201)
            did = created.json()["id"]

            for status_val in ("In Progress", "Under Review", "Approved", "Completed", "Cancelled"):
                resp = client.put(f"/api/decisions/{did}/status", json={"status": status_val})
                self.assertEqual(resp.status_code, 200)
                self.assertEqual(resp.json()["status"], status_val)

            deleted = client.delete(f"/api/decisions/{did}")
            self.assertEqual(deleted.status_code, 204)
            self.assertEqual(client.get(f"/api/decisions/{did}").status_code, 404)
            self.assertEqual(client.delete(f"/api/decisions/{did}").status_code, 404)

    def test_tie_handling_and_intelligence_sensitivity_voi_red_team(self):
        tied = DecisionComparison.model_validate({
            "criteria": [{"id": "c1", "name": "Cost", "weight": 50}],
            "alternatives": [
                {"id": "a1", "name": "Alpha", "ratings": {"c1": 4}},
                {"id": "a2", "name": "Beta", "ratings": {"c1": 4}},
            ],
        })
        scored = score_comparison(tied)
        self.assertEqual([r.rank for r in scored.results], [1, 1])
        self.assertFalse(scored.ready_for_recommendation)
        self.assertIsNone(scored.recommended_alternative_id)

        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "intel.sqlite3"
            client = TestClient(create_app(db, require_auth=False))
            did = client.post(
                "/api/decisions",
                json={
                    "title": "Expand office",
                    "question": "Should we open Cairo or Alexandria first?",
                    "context": "",
                },
            ).json()["id"]

            comp = {
                "criteria": [
                    {"id": "cost", "name": "Cost", "weight": 40},
                    {"id": "talent", "name": "Talent", "weight": 40},
                ],
                "alternatives": [
                    {"id": "cairo", "name": "Cairo", "ratings": {"cost": 3, "talent": 5}},
                    {"id": "alex", "name": "Alexandria", "ratings": {"cost": 5}},
                ],
            }
            self.assertEqual(
                client.put(f"/api/decisions/{did}/comparison", json={"comparison": comp}).status_code,
                200,
            )

            report = client.post(f"/api/decisions/{did}/intelligence")
            self.assertEqual(report.status_code, 200)
            data = report.json()
            self.assertFalse(data["ready_for_recommendation"])
            self.assertTrue(len(data["value_of_information"]) == 1)
            voi = data["value_of_information"][0]
            self.assertEqual(voi["alternative_id"], "alex")
            self.assertEqual(voi["min_possible_score"], 3.0)
            self.assertEqual(voi["max_possible_score"], 5.0)
            self.assertEqual(voi["score_swing"], 2.0)
            codes = {c["code"] for c in data["red_team_challenges"]}
            self.assertIn("INCOMPLETE_COVERAGE", codes)
            self.assertIn("NO_RATIONALES", codes)

            sim = client.post(
                f"/api/decisions/{did}/simulate",
                json={"weight_overrides": {"cost": 90, "talent": 10}},
            )
            self.assertEqual(sim.status_code, 200)
            self.assertEqual(sim.json()["applied_weights"]["cost"], 90)

            scen = client.post(
                f"/api/decisions/{did}/scenarios",
                json={"name": "Cost heavy", "weight_overrides": {"cost": 90, "talent": 10}},
            )
            self.assertEqual(scen.status_code, 200)
            self.assertEqual(len(scen.json()["twin"]["scenarios"]), 1)

    @patch("app.location.settings", replace(_real_settings, geo_provider="none"))
    def test_twin_persistence_locations_and_restart_survival(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "persist.sqlite3"
            c1 = TestClient(create_app(db, require_auth=False))
            did = c1.post(
                "/api/decisions",
                json={"title": "Hub choice", "question": "Where should the logistics hub sit?"},
            ).json()["id"]

            twin_payload = {
                "twin": {
                    "objectives": ["Reduce delivery time"],
                    "constraints": [{"id": "k1", "label": "Min rating 3", "kind": "hard"}],
                    "assumptions": [{"id": "a1", "statement": "Fuel stays stable", "confidence": "medium", "status": "unverified", "impact": "High"}],
                    "evidence": [{"id": "e1", "claim": "Port access", "source_title": "Gov report", "source_url": "https://example.org", "source_type": "primary", "reliability": "high"}],
                    "risks": [{"id": "r1", "title": "Permit delay", "severity": "high", "likelihood": "medium", "mitigation": ""}],
                    "locations": [
                        {"id": "l1", "name": "Cairo", "latitude": 30.0444, "longitude": 31.2357},
                        {"id": "l2", "name": "Unmapped Site"},
                    ],
                    "scenarios": [],
                    "outcome": {"expected_outcome": "20% faster", "actual_outcome": "18% faster", "outcome_status": "on_track", "lessons_learned": "Early permits mattered"},
                    "history": [],
                }
            }
            self.assertEqual(c1.put(f"/api/decisions/{did}/twin", json=twin_payload).status_code, 200)

            loc_resp = c1.post(
                f"/api/decisions/{did}/locations/analyze",
                json={"reference_lat": 31.2001, "reference_lon": 29.9187},
            )
            self.assertEqual(loc_resp.status_code, 200)
            loc_data = loc_resp.json()
            self.assertFalse(loc_data["provider_status"]["configured"])
            self.assertEqual(loc_data["geocoded_locations"], 1)
            self.assertEqual(loc_data["missing_coordinates_names"], ["Unmapped Site"])
            expected_km = haversine_km(31.2001, 29.9187, 30.0444, 31.2357)
            self.assertEqual(loc_data["items"][0]["distance_from_reference_km"], expected_km)

            # Simulate app restart with a fresh FastAPI instance pointing at same SQLite file
            c2 = TestClient(create_app(db, require_auth=False))
            reloaded = c2.get(f"/api/decisions/{did}").json()
            self.assertEqual(reloaded["twin"]["outcome"]["outcome_status"], "on_track")
            self.assertEqual(reloaded["twin"]["evidence"][0]["source_title"], "Gov report")
            mem = c2.get("/api/decisions/memory/patterns").json()
            self.assertEqual(mem["decisions_with_outcomes"], 1)

    @patch("app.ai.settings", replace(_real_settings, ai_api_key="", ai_provider="none"))
    def test_ai_honest_unconfigured_and_partial_failure_isolation(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "ai.sqlite3"
            client = TestClient(create_app(db, require_auth=False))
            did = client.post(
                "/api/decisions",
                json={"title": "AI check", "question": "Is AI provider honestly reported?"},
            ).json()["id"]
            resp = client.post(f"/api/decisions/{did}/ai/analyze")
            self.assertEqual(resp.status_code, 200)
            self.assertFalse(resp.json()["executed"])
            self.assertEqual(resp.json()["status"], "not_configured")

        orchestrated = asyncio.run(
            orchestrate_decision_agents(
                {"title": "Test", "question": "Test question"},
                provider=PartialFailureMockProvider(),
            )
        )
        self.assertTrue(orchestrated.executed)
        self.assertEqual(orchestrated.status, "partial_failure")
        roles = {f.agent_role: f.status for f in orchestrated.findings}
        self.assertEqual(roles["RiskRedTeamAgent"], "failed")
        self.assertEqual(roles["MarketAnalystAgent"], "completed")
        self.assertEqual(roles["ExecutiveAdvisorSynthesizer"], "completed")

    def test_auth_and_per_user_isolation(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "auth.sqlite3"
            app = create_app(db, require_auth=True)
            anon = TestClient(app)
            self.assertEqual(anon.get("/api/decisions").status_code, 401)

            client_a = TestClient(app)
            reg_a = client_a.post(
                "/api/auth/register",
                json={"email": "alice@example.com", "name": "Alice", "password": "StrongPassword123"},
            )
            self.assertEqual(reg_a.status_code, 201)
            did = client_a.post(
                "/api/decisions",
                json={"title": "Alice private", "question": "Should Alice keep this private?"},
            ).json()["id"]

            client_b = TestClient(app)
            reg_b = client_b.post(
                "/api/auth/register",
                json={"email": "bob@example.com", "name": "Bob", "password": "StrongPassword123"},
            )
            self.assertEqual(reg_b.status_code, 201)
            self.assertEqual(client_b.get("/api/decisions").json()["items"], [])
            self.assertEqual(client_b.get(f"/api/decisions/{did}").status_code, 404)
            self.assertEqual(client_b.delete(f"/api/decisions/{did}").status_code, 404)

            self.assertEqual(client_a.post("/api/auth/logout").status_code, 204)
            self.assertEqual(client_a.get("/api/auth/me").status_code, 401)

    def test_legacy_7_column_schema_migration_preserves_data(self):
        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "legacy7.sqlite3"
            conn = sqlite3.connect(db)
            with conn:
                conn.execute(
                    "CREATE TABLE decisions ("
                    "id TEXT PRIMARY KEY, title TEXT NOT NULL, question TEXT NOT NULL, "
                    "context TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, "
                    "status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')), "
                    "comparison_json TEXT NOT NULL DEFAULT '{}')"
                )
                conn.execute(
                    "INSERT INTO decisions VALUES ('d1', 'Legacy', 'Does migration keep old data?', 'ctx', "
                    "'2026-01-01T00:00:00+00:00', 'In Progress', '{}')"
                )
            conn.close()
            initialize_database(db)
            client = TestClient(create_app(db, require_auth=False))
            item = client.get("/api/decisions/d1").json()
            self.assertEqual(item["title"], "Legacy")
            self.assertEqual(item["status"], "In Progress")
            upd = client.put("/api/decisions/d1/status", json={"status": "Under Review"})
            self.assertEqual(upd.status_code, 200)
            self.assertEqual(upd.json()["status"], "Under Review")


if __name__ == "__main__":
    unittest.main()

