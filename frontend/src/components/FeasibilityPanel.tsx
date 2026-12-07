/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
"use client";

import { useEffect, useState } from "react";
import {
  getSavedDecision,
  runFinancialFeasibility,
  type Decision,
  type FeasibilityReport,
  type FinancialInputs,
} from "../lib/decisions";

function fmt(value: number | null | undefined, currency?: string): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const formatted = value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return currency ? `${formatted} ${currency}` : formatted;
}

export function FeasibilityPanel({
  decision,
  arabic,
  onDecisionChange,
}: {
  decision: Decision;
  arabic: boolean;
  onDecisionChange: (updated: Decision) => void;
}) {
  const existing = decision.twin?.financial_inputs;
  const currency = decision.twin?.business_profile?.currency || "EGP";

  const [capex, setCapex] = useState(String(existing?.capex ?? 0));
  const [rent, setRent] = useState(String(existing?.monthly_rent ?? 0));
  const [salaries, setSalaries] = useState(String(existing?.monthly_salaries ?? 0));
  const [utilities, setUtilities] = useState(String(existing?.monthly_utilities ?? 0));
  const [marketing, setMarketing] = useState(String(existing?.monthly_marketing ?? 0));
  const [otherFixed, setOtherFixed] = useState(String(existing?.other_fixed_costs ?? 0));
  const [aov, setAov] = useState(String(existing?.average_order_value ?? 0));
  const [varCost, setVarCost] = useState(String(existing?.variable_cost_per_unit ?? 0));
  const [monthlyUnits, setMonthlyUnits] = useState(String(existing?.expected_monthly_units ?? 0));

  const [report, setReport] = useState<FeasibilityReport | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const f = decision.twin?.financial_inputs;
    if (!f) return;
    setCapex(String(f.capex ?? 0));
    setRent(String(f.monthly_rent ?? 0));
    setSalaries(String(f.monthly_salaries ?? 0));
    setUtilities(String(f.monthly_utilities ?? 0));
    setMarketing(String(f.monthly_marketing ?? 0));
    setOtherFixed(String(f.other_fixed_costs ?? 0));
    setAov(String(f.average_order_value ?? 0));
    setVarCost(String(f.variable_cost_per_unit ?? 0));
    setMonthlyUnits(String(f.expected_monthly_units ?? 0));
  }, [decision.id]);

  function applyPreset(tier: "micro" | "small" | "large") {
    if (tier === "micro") {
      setCapex("35000"); setRent("4500"); setSalaries("6500"); setUtilities("1500"); setMarketing("1000"); setOtherFixed("1000"); setAov("45"); setVarCost("16"); setMonthlyUnits("1100");
    } else if (tier === "small") {
      setCapex("120000"); setRent("14000"); setSalaries("18000"); setUtilities("3500"); setMarketing("3000"); setOtherFixed("2500"); setAov("95"); setVarCost("38"); setMonthlyUnits("1300");
    } else {
      setCapex("950000"); setRent("65000"); setSalaries("85000"); setUtilities("15000"); setMarketing("15000"); setOtherFixed("10000"); setAov("280"); setVarCost("95"); setMonthlyUnits("1650");
    }
  }

  async function handleCalculate(event: React.FormEvent) {
    event.preventDefault();
    setCalculating(true);
    setError("");
    try {
      const payload: FinancialInputs = {
        capex: Math.max(0, Number(capex) || 0),
        monthly_rent: Math.max(0, Number(rent) || 0),
        monthly_salaries: Math.max(0, Number(salaries) || 0),
        monthly_utilities: Math.max(0, Number(utilities) || 0),
        monthly_marketing: Math.max(0, Number(marketing) || 0),
        other_fixed_costs: Math.max(0, Number(otherFixed) || 0),
        average_order_value: Math.max(0, Number(aov) || 0),
        variable_cost_per_unit: Math.max(0, Number(varCost) || 0),
        expected_monthly_units: Math.max(0, Number(monthlyUnits) || 0),
      };

      const result = await runFinancialFeasibility(decision.id, payload);
      setReport(result);
      const refreshed = await getSavedDecision(decision.id);
      onDecisionChange(refreshed);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : arabic
            ? "تعذر حساب دراسة الجدوى المالية."
            : "Could not compute financial feasibility."
      );
    } finally {
      setCalculating(false);
    }
  }

  const verdictLabel = (verdict: FeasibilityReport["verdict"]) => {
    if (verdict === "viable") return arabic ? "مجدي مالياً (Viable)" : "Financially Viable";
    if (verdict === "marginal") return arabic ? "هامش ربح محدود / يحتاج تحسين" : "Marginal / Needs Optimization";
    return arabic ? "غير مجدي بالمعطيات الحالية" : "Not Viable Under Current Inputs";
  };

  return (
    <section className="panel decision-details-panel" style={{ marginTop: "16px" }} aria-labelledby="feasibility-heading">
      <div className="panel-heading">
        <div>
          <span className="section-eyebrow">
            {arabic ? "محرك الجدوى المالية الحتمي" : "DETERMINISTIC FINANCIAL FEASIBILITY ENGINE"}
          </span>
          <h2 id="feasibility-heading">
            {arabic ? "دراسة الجدوى المالية ونقطة التعادل" : "Financial Feasibility & Break-Even Model"}
          </h2>
        </div>
        <span className="tag">{currency}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", margin: "10px 0 14px" }}>
        <button type="button" className="button button-quiet" onClick={() => applyPreset("micro")}>
          {arabic ? "? ????? ????? ???? ???? (35,000 ?.?)" : "? Micro Preset (35,000 EGP)"}
        </button>
        <button type="button" className="button button-quiet" onClick={() => applyPreset("small")}>
          {arabic ? "?? ????? ????? ???? (120,000 ?.?)" : "?? Small Shop Preset (120,000 EGP)"}
        </button>
        <button type="button" className="button button-quiet" onClick={() => applyPreset("large")}>
          {arabic ? "?? ????? ??????? ???? (950,000 ?.?)" : "?? Large Venture Preset (950,000 EGP)"}
        </button>
      </div>

      <form className="decision-form" onSubmit={(e) => void handleCalculate(e)} style={{ marginTop: "14px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
          <label>
            {arabic ? `رأس المال التأسيسي (${currency})` : `Initial CAPEX (${currency})`}
            <input type="number" min="0" step="any" value={capex} onChange={(e) => setCapex(e.target.value)} />
          </label>
          <label>
            {arabic ? `الإيجار الشهري (${currency})` : `Monthly Rent (${currency})`}
            <input type="number" min="0" step="any" value={rent} onChange={(e) => setRent(e.target.value)} />
          </label>
          <label>
            {arabic ? `الرواتب الشهرية (${currency})` : `Monthly Payroll (${currency})`}
            <input type="number" min="0" step="any" value={salaries} onChange={(e) => setSalaries(e.target.value)} />
          </label>
          <label>
            {arabic ? `المرافق والتشغيل (${currency})` : `Utilities & Ops (${currency})`}
            <input type="number" min="0" step="any" value={utilities} onChange={(e) => setUtilities(e.target.value)} />
          </label>
          <label>
            {arabic ? `التسويق الشهري (${currency})` : `Monthly Marketing (${currency})`}
            <input type="number" min="0" step="any" value={marketing} onChange={(e) => setMarketing(e.target.value)} />
          </label>
          <label>
            {arabic ? `مصروفات ثابتة أخرى (${currency})` : `Other Fixed Costs (${currency})`}
            <input type="number" min="0" step="any" value={otherFixed} onChange={(e) => setOtherFixed(e.target.value)} />
          </label>
          <label>
            {arabic ? `متوسط سعر البيع للوحدة/الطلب (${currency})` : `Avg. Selling Price / Order (${currency})`}
            <input type="number" min="0" step="any" value={aov} onChange={(e) => setAov(e.target.value)} />
          </label>
          <label>
            {arabic ? `التكلفة المتغيرة للوحدة (${currency})` : `Variable Cost / Unit (${currency})`}
            <input type="number" min="0" step="any" value={varCost} onChange={(e) => setVarCost(e.target.value)} />
          </label>
          <label>
            {arabic ? "المبيعات الشهرية المتوقعة (وحدة/طلب)" : "Expected Monthly Volume (Units/Orders)"}
            <input type="number" min="0" step="any" value={monthlyUnits} onChange={(e) => setMonthlyUnits(e.target.value)} />
          </label>
        </div>

        {error && <p className="decision-error" role="alert">{error}</p>}

        <div className="decision-form-actions">
          <button type="submit" className="button button-primary" disabled={calculating}>
            {calculating
              ? arabic ? "جارٍ الحساب المالي…" : "Calculating…"
              : arabic ? "احسب دراسة الجدوى والسيناريوهات" : "Calculate Feasibility & Scenarios"}
          </button>
        </div>
      </form>

      {report && (
        <div style={{ marginTop: "20px", borderTop: "1px solid var(--line)", paddingTop: "16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
            <strong>{arabic ? "نتيجة التقييم المالي الحتمي:" : "Deterministic Financial Verdict:"}</strong>
            <span className="tag">{verdictLabel(report.verdict)}</span>
          </div>

          <div className="stat-grid">
            <article className="stat-card">
              <div className="stat-title">{arabic ? "نقطة التعادل الشهرية" : "Monthly Break-Even"}</div>
              <div className="stat-value" style={{ fontSize: "1.35rem" }}>
                {report.break_even_units !== null ? `${fmt(report.break_even_units)} ${arabic ? "وحدة" : "units"}` : "—"}
              </div>
              <div className="stat-foot">
                {report.break_even_revenue !== null ? fmt(report.break_even_revenue, report.currency) : (arabic ? "هامش المساهمة غير موجب" : "Non-positive contribution margin")}
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-title">{arabic ? "صافي الربح الشهري (الأساسي)" : "Base Monthly Net Profit"}</div>
              <div className="stat-value" style={{ fontSize: "1.35rem" }}>
                {fmt(report.base_monthly_net_profit, report.currency)}
              </div>
              <div className="stat-foot">
                {arabic ? "المصروفات الثابتة:" : "Fixed costs:"} {fmt(report.total_monthly_fixed_costs, report.currency)}
              </div>
            </article>

            <article className="stat-card">
              <div className="stat-title">{arabic ? "العائد السنوي وفترة الاسترداد" : "Annual ROI & Payback"}</div>
              <div className="stat-value" style={{ fontSize: "1.35rem" }}>
                {report.annual_roi_percent !== null ? `${report.annual_roi_percent}%` : "—"}
              </div>
              <div className="stat-foot">
                {report.payback_months !== null
                  ? arabic ? `الاسترداد خلال ${report.payback_months} شهر` : `Payback in ${report.payback_months} mos`
                  : arabic ? "لا يحقق استرداداً موجباً" : "No positive payback"}
              </div>
            </article>
          </div>

          {report.budget_surplus_or_deficit !== null && (
            <p style={{ marginTop: "12px", fontSize: "0.92rem" }}>
              <strong>{arabic ? "مقارنة رأس المال بالميزانية المتاحة:" : "Budget vs. CAPEX Check:"}</strong>{" "}
              {report.budget_surplus_or_deficit >= 0
                ? arabic
                  ? `فائض ميزانية قدره ${fmt(report.budget_surplus_or_deficit, report.currency)}`
                  : `Budget surplus of ${fmt(report.budget_surplus_or_deficit, report.currency)}`
                : arabic
                  ? `عجز تمويلي قدره ${fmt(Math.abs(report.budget_surplus_or_deficit), report.currency)}`
                  : `Funding deficit of ${fmt(Math.abs(report.budget_surplus_or_deficit), report.currency)}`}
            </p>
          )}

          {report.warnings.length > 0 && (
            <ul style={{ marginTop: "10px", paddingInlineStart: "20px", color: "var(--accent, #b45309)" }}>
              {report.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}

          <div style={{ overflowX: "auto", marginTop: "16px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--line)", textAlign: arabic ? "right" : "left" }}>
                  <th style={{ padding: "8px" }}>{arabic ? "السيناريو" : "Scenario"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "الوحدات الشهرية" : "Monthly Units"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "الإيراد الشهري" : "Monthly Revenue"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "صافي الربح الشهري" : "Monthly Net Profit"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "صافي الربح السنوي" : "Annual Net Profit"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "الهامش %" : "Margin %"}</th>
                  <th style={{ padding: "8px" }}>{arabic ? "الاسترداد (شهر)" : "Payback (Mos)"}</th>
                </tr>
              </thead>
              <tbody>
                {report.scenarios.map((sc) => (
                  <tr key={sc.scenario} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "8px", fontWeight: sc.volume_multiplier === 1 ? 700 : 400 }}>{sc.scenario}</td>
                    <td style={{ padding: "8px" }}>{fmt(sc.monthly_units)}</td>
                    <td style={{ padding: "8px" }}>{fmt(sc.monthly_revenue, report.currency)}</td>
                    <td style={{ padding: "8px" }}>{fmt(sc.monthly_net_profit, report.currency)}</td>
                    <td style={{ padding: "8px" }}>{fmt(sc.annual_net_profit, report.currency)}</td>
                    <td style={{ padding: "8px" }}>{sc.net_margin_percent}%</td>
                    <td style={{ padding: "8px" }}>{sc.payback_months !== null ? sc.payback_months : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
