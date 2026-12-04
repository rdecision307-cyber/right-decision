import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app.ai import provider_status
from app.decisions import (
    DecisionComparison,
    DecisionCreate,
    create_decision,
    get_decision,
    initialize_database,
    list_decisions,
    save_comparison,
    score_comparison,
)
from app.main import create_app


class DecisionIntelligenceTests(unittest.TestCase):
    def test_weighted_scoring_and_missing_data(self):
        comparison = DecisionComparison.model_validate({
            "criteria": [
                {"id": "cost", "name": "Cost", "weight": 3},
                {"id": "quality", "name": "Quality", "weight": 1},
            ],
            "alternatives": [
                {"id": "a", "name": "A", "ratings": {"cost": 5, "quality": 1}},
                {"id": "b", "name": "B", "ratings": {"cost": 4}},
            ],
        })
        scored = score_comparison(comparison)
        self.assertEqual([row.score for row in scored.results], [4.0, 4.0])
        self.assertEqual([row.coverage for row in scored.results], [100, 75])
        self.assertFalse(scored.ready_for_recommendation)
        self.assertIsNone(scored.recommended_alternative_id)

    def test_migration_preserves_existing_records_and_comparison_crud(self):
        with tempfile.TemporaryDirectory() as folder:
            database = Path(folder) / "legacy.sqlite3"
            connection = sqlite3.connect(database)
            with connection:
                connection.execute("CREATE TABLE decisions (id TEXT PRIMARY KEY, title TEXT NOT NULL, question TEXT NOT NULL, context TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL)")
                connection.execute("INSERT INTO decisions VALUES ('legacy', 'Old decision', 'Which option should we select?', 'Existing context', '2026-01-01T00:00:00+00:00')")
            connection.close()
            initialize_database(database)
            old = get_decision("legacy", database)
            self.assertEqual(old.title, "Old decision")
            self.assertEqual(old.status, "Pending")
            self.assertEqual(old.comparison.alternatives, [])
            comparison = DecisionComparison.model_validate({
                "criteria": [{"id": "cost", "name": "Cost", "weight": 2}],
                "alternatives": [
                    {"id": "a", "name": "A", "ratings": {"cost": 5}},
                    {"id": "b", "name": "B", "ratings": {"cost": 3}},
                ],
            })
            saved = save_comparison("legacy", comparison, database)
            self.assertEqual(saved.comparison, comparison)
            self.assertEqual(list_decisions(database)[0].title, "Old decision")
            scored = score_comparison(get_decision("legacy", database).comparison)
            self.assertEqual(scored.recommended_alternative_id, "a")
            self.assertTrue(scored.ready_for_recommendation)
            self.assertIsNone(save_comparison("missing", comparison, database))

    def test_existing_create_list_detail_routes_remain_in_api_schema(self):
        with tempfile.TemporaryDirectory() as folder:
            application = create_app(Path(folder) / "api.sqlite3")
            paths = application.openapi()["paths"]
            self.assertIn("/api/decisions", paths)
            self.assertIn("/api/decisions/{decision_id}", paths)
            self.assertIn("/api/decisions/{decision_id}/status", paths)
            self.assertIn("/api/decisions/{decision_id}/comparison", paths)
            self.assertIn("/api/decisions/{decision_id}/comparison/score", paths)

    def test_ai_status_never_exposes_key(self):
        with patch("app.ai.settings") as configured:
            configured.ai_provider = "openai-compatible"
            configured.ai_api_key = "secret-test-value"
            configured.ai_model = "model"
            configured.ai_base_url = "https://provider.invalid"
            status = provider_status()
        self.assertTrue(status.configured)
        self.assertNotIn("secret-test-value", str(status.__dict__))

    def test_new_decision_creation_still_works(self):
        with tempfile.TemporaryDirectory() as folder:
            database = Path(folder) / "decisions.sqlite3"
            initialize_database(database)
            created = create_decision(DecisionCreate(title="Choose a path", question="Which path should our team take?"), database)
            self.assertEqual(get_decision(created.id, database).title, "Choose a path")


if __name__ == "__main__":
    unittest.main()
