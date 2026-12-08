"""Deterministic Financial Feasibility Engine — zero LLM fabrication, pure auditable math."""

from pydantic import BaseModel, ConfigDict, Field


class FinancialInputs(BaseModel):
    model_config = ConfigDict(extra="forbid")

    capex: float = Field(default=0.0, ge=0)
    property_deposit: float = Field(default=0.0, ge=0)
    monthly_rent: float = Field(default=0.0, ge=0)
    monthly_salaries: float = Field(default=0.0, ge=0)
    monthly_utilities: float = Field(default=0.0, ge=0)
    monthly_marketing: float = Field(default=0.0, ge=0)
    other_fixed_costs: float = Field(default=0.0, ge=0)
    average_order_value: float = Field(default=0.0, ge=0)
    variable_cost_per_unit: float = Field(default=0.0, ge=0)
    expected_monthly_units: float = Field(default=0.0, ge=0)


class FinancialScenarioResult(BaseModel):
    scenario: str
    volume_multiplier: float
    monthly_units: float
    monthly_revenue: float
    monthly_variable_costs: float
    monthly_fixed_costs: float
    monthly_net_profit: float
    annual_net_profit: float
    net_margin_percent: float
    payback_months: float | None


class FeasibilityReport(BaseModel):
    currency: str
    total_capex: float
    total_monthly_fixed_costs: float
    average_order_value: float
    variable_cost_per_unit: float
    unit_contribution_margin: float
    contribution_margin_ratio_percent: float
    break_even_units: float | None
    break_even_revenue: float | None
    base_monthly_revenue: float
    base_monthly_net_profit: float
    base_annual_net_profit: float
    annual_roi_percent: float | None
    payback_months: float | None
    available_budget: float | None
    budget_surplus_or_deficit: float | None
    verdict: str
    warnings: list[str]
    scenarios: list[FinancialScenarioResult]


def calculate_feasibility(
    inputs: FinancialInputs,
    currency: str = "EGP",
    available_budget: float | None = None,
) -> FeasibilityReport:
    """Compute deterministic feasibility metrics and Best/Base/Worst scenarios."""
    total_fixed = round(
        inputs.monthly_rent
        + inputs.monthly_salaries
        + inputs.monthly_utilities
        + inputs.monthly_marketing
        + inputs.other_fixed_costs,
        2,
    )
    total_capex = round(inputs.capex + inputs.property_deposit, 2)
    aov = round(inputs.average_order_value, 2)
    var_cost = round(inputs.variable_cost_per_unit, 2)
    unit_margin = round(aov - var_cost, 2)

    cm_ratio = round((unit_margin / aov) * 100, 2) if aov > 0 else 0.0

    warnings: list[str] = []
    if aov <= 0:
        warnings.append("Average order value must be greater than zero to compute revenue and break-even.")
    if aov > 0 and unit_margin <= 0:
        warnings.append("Unit variable cost is equal to or higher than selling price; unit contribution margin is negative or zero.")
    if inputs.expected_monthly_units <= 0:
        warnings.append("Expected monthly sales volume is zero.")

    if unit_margin > 0:
        be_units = round(total_fixed / unit_margin, 2)
        be_revenue = round(be_units * aov, 2)
    else:
        be_units = None
        be_revenue = None

    scenario_specs = [
        ("Worst Case (-25%)", 0.75),
        ("Base Case (100%)", 1.00),
        ("Best Case (+25%)", 1.25),
    ]

    scenarios: list[FinancialScenarioResult] = []
    base_scenario: FinancialScenarioResult | None = None

    for label, mult in scenario_specs:
        units = round(inputs.expected_monthly_units * mult, 2)
        rev = round(units * aov, 2)
        var_total = round(units * var_cost, 2)
        net_monthly = round(rev - var_total - total_fixed, 2)
        net_annual = round(net_monthly * 12, 2)
        margin_pct = round((net_monthly / rev) * 100, 2) if rev > 0 else 0.0
        payback = round(total_capex / net_monthly, 1) if (net_monthly > 0 and total_capex > 0) else (0.0 if (net_monthly > 0 and total_capex == 0) else None)

        item = FinancialScenarioResult(
            scenario=label,
            volume_multiplier=mult,
            monthly_units=units,
            monthly_revenue=rev,
            monthly_variable_costs=var_total,
            monthly_fixed_costs=total_fixed,
            monthly_net_profit=net_monthly,
            annual_net_profit=net_annual,
            net_margin_percent=margin_pct,
            payback_months=payback,
        )
        scenarios.append(item)
        if mult == 1.00:
            base_scenario = item

    assert base_scenario is not None
    base_rev = base_scenario.monthly_revenue
    base_net = base_scenario.monthly_net_profit
    base_annual = base_scenario.annual_net_profit
    base_payback = base_scenario.payback_months

    annual_roi = round((base_annual / total_capex) * 100, 2) if total_capex > 0 else None

    budget_diff: float | None = None
    if available_budget is not None:
        budget_diff = round(available_budget - total_capex, 2)
        if budget_diff < 0:
            warnings.append(
                f"Initial CAPEX ({total_capex:,.2f} {currency}) exceeds available budget ({available_budget:,.2f} {currency}) by {abs(budget_diff):,.2f} {currency}."
            )

    if base_net <= 0 or unit_margin <= 0:
        verdict = "not_viable"
    elif (base_payback is not None and base_payback <= 24) and (budget_diff is None or budget_diff >= 0):
        verdict = "viable"
    else:
        verdict = "marginal"

    return FeasibilityReport(
        currency=currency,
        total_capex=total_capex,
        total_monthly_fixed_costs=total_fixed,
        average_order_value=aov,
        variable_cost_per_unit=var_cost,
        unit_contribution_margin=unit_margin,
        contribution_margin_ratio_percent=cm_ratio,
        break_even_units=be_units,
        break_even_revenue=be_revenue,
        base_monthly_revenue=base_rev,
        base_monthly_net_profit=base_net,
        base_annual_net_profit=base_annual,
        annual_roi_percent=annual_roi,
        payback_months=base_payback,
        available_budget=available_budget,
        budget_surplus_or_deficit=budget_diff,
        verdict=verdict,
        warnings=warnings,
        scenarios=scenarios,
    )
