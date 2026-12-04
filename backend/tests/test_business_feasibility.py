"""Comprehensive verification tests for RIGHT DECISION Business Decision Intelligence."""

import unittest
from fastapi.testclient import TestClient
from pathlib import Path
import tempfile

from app.feasibility import FinancialInputs, calculate_feasibility
from app.main import create_app


class BusinessFeasibilityVerificationTests(unittest.TestCase):
    def test_deterministic_feasibility_and_api_roundtrip(self):
        inputs = FinancialInputs(
            capex=240000,
            monthly_rent=25000,
            monthly_salaries=35000,
            monthly_utilities=5000,
            monthly_marketing=5000,
            other_fixed_costs=0,
            average_order_value=200,
            variable_cost_per_unit=100,
            expected_monthly_units=900,
        )
        report = calculate_feasibility(inputs, currency="EGP", available_budget=300000)
        self.assertEqual(report.total_monthly_fixed_costs, 70000.0)
        self.assertEqual(report.unit_contribution_margin, 100.0)
        self.assertEqual(report.break_even_units, 700.0)
        self.assertEqual(report.base_monthly_net_profit, 20000.0)
        self.assertEqual(report.payback_months, 12.0)
        self.assertEqual(report.annual_roi_percent, 100.0)
        self.assertEqual(report.budget_surplus_or_deficit, 60000.0)
        self.assertEqual(report.verdict, "viable")
        self.assertEqual(len(report.scenarios), 3)

        with tempfile.TemporaryDirectory() as folder:
            db = Path(folder) / "feasibility.sqlite3"
            client = TestClient(create_app(db, require_auth=False))
            created = client.post(
                "/api/decisions",
                json={"title": "6th of October Specialty Bakery", "question": "Should we open near Mall of Arabia?"},
            ).json()
            did = created["id"]

            api_res = client.post(f"/api/decisions/{did}/feasibility", json=inputs.model_dump())
            self.assertEqual(api_res.status_code, 200)
            body = api_res.json()
            self.assertEqual(body["break_even_units"], 700.0)
            self.assertEqual(body["verdict"], "viable")

            saved = client.get(f"/api/decisions/{did}").json()
            self.assertEqual(saved["twin"]["financial_inputs"]["capex"], 240000.0)


if __name__ == "__main__":
    unittest.main()
