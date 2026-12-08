"use client";

import { useState } from "react";
import {
  analyzeDecisionIntelligence,
  analyzeDecisionLocations,
  runMultiAgentAnalysis,
  saveDecisionScenario,
  saveDecisionTwin,
  simulateDecisionWeights,
  type Decision,
  type DecisionIntelligenceReport,
  type DecisionTwin,
  type LocationComparisonReport,
  type MultiAgentAnalysisResponse,
  type SimulationResult,
} from "../lib/decisions";

type TwinTab = "intelligence" | "simulator" | "evidence" | "ai" | "outcome";

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function DecisionTwinWorkspace({
  decision,
  arabic,
  onDecisionChange,
}: {
  decision: Decision;
  arabic: boolean;
  onDecisionChange: (updated: Decision) => void;
}) {
  const [tab, setTab] = useState<TwinTab>("intelligence");
  const [twin, setTwin] = useState<DecisionTwin>(decision.twin);
  const [syncedTwin, setSyncedTwin] = useState<DecisionTwin>(decision.twin);
  const [dirty, setDirty] = useState(false);

  if (!dirty && syncedTwin !== decision.twin) {
    setSyncedTwin(decision.twin);
    setTwin(decision.twin);
  }
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState<DecisionIntelligenceReport | null>(null);
  const [weightOverrides, setWeightOverrides] = useState<Record<string, number>>(() =>
    Object.fromEntries(decision.comparison.criteria.map((c) => [c.id, c.weight]))
  );
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [scenarioName, setScenarioName] = useState("");
  const [aiResult, setAiResult] = useState<MultiAgentAnalysisResponse | null>(null);
  const [locReport, setLocReport] = useState<LocationComparisonReport | null>(null);
  const [refLat, setRefLat] = useState("");
  const [refLon, setRefLon] = useState("");

  const effectiveWeights = Object.fromEntries(
    decision.comparison.criteria.map((c) => [c.id, weightOverrides[c.id] ?? c.weight])
  );

  const t = (en: string, ar: string) => (arabic ? ar : en);

  async function persistTwin(nextTwin: DecisionTwin, successMsg: string) {
    setBusy(true);
    setNotice("");
    try {
      const updated = await saveDecisionTwin(decision.id, nextTwin);
      setSyncedTwin(updated.twin);
      setTwin(updated.twin);
      setDirty(false);
      onDecisionChange(updated);
      setNotice(successMsg);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Could not save Decision Twin.", "تعذر حفظ التوأم الرقمي للقرار."));
    } finally {
      setBusy(false);
    }
  }

  async function runIntelligence() {
    setBusy(true);
    setNotice("");
    try {
      setReport(await analyzeDecisionIntelligence(decision.id));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Could not run intelligence analysis.", "تعذر تشغيل التحليل."));
    } finally {
      setBusy(false);
    }
  }

  async function runSimulation(overrides: Record<string, number>) {
    setBusy(true);
    setNotice("");
    try {
      setSimResult(await simulateDecisionWeights(decision.id, overrides));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Simulation failed.", "تعذر تشغيل المحاكاة."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveScenario(e: React.FormEvent) {
    e.preventDefault();
    if (!scenarioName.trim()) return;
    setBusy(true);
    setNotice("");
    try {
      const updated = await saveDecisionScenario(decision.id, scenarioName.trim(), effectiveWeights);
      setSyncedTwin(updated.twin);
      setTwin(updated.twin);
      setDirty(false);
      onDecisionChange(updated);
      setScenarioName("");
      setNotice(t("Scenario saved to Decision Twin.", "تم حفظ السيناريو في التوأم الرقمي."));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Could not save scenario.", "تعذر حفظ السيناريو."));
    } finally {
      setBusy(false);
    }
  }

  async function handleRunAi() {
    setBusy(true);
    setNotice("");
    try {
      setAiResult(await runMultiAgentAnalysis(decision.id));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Could not query AI orchestrator.", "تعذر الاتصال بمنسق الذكاء الاصطناعي."));
    } finally {
      setBusy(false);
    }
  }

  async function handleAnalyzeLocations() {
    setBusy(true);
    setNotice("");
    try {
      const lat = refLat.trim() ? Number(refLat) : null;
      const lon = refLon.trim() ? Number(refLon) : null;
      setLocReport(await analyzeDecisionLocations(decision.id, lat, lon));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t("Could not analyze locations.", "تعذر تحليل المواقع."));
    } finally {
      setBusy(false);
    }
  }

  const tabs: [TwinTab, string][] = [
    ["intelligence", t("Intelligence & Red Team", "الذكاء والفحص النقدي")],
    ["simulator", t("What-If Simulator", "محاكي الافتراضات")],
    ["evidence", t("Evidence, Risks & Location", "الأدلة والمخاطر والموقع")],
    ["ai", t("Multi-Agent AI", "الوكلاء المتعددون")],
    ["outcome", t("Outcome & History", "النتائج والسجل")],
  ];

  return (
    <section className="panel decision-twin-panel" aria-labelledby="twin-heading">
      <div className="panel-heading">
        <div>
          <span className="section-eyebrow">{t("DECISION TWIN", "التوأم الرقمي للقرار")}</span>
          <h2 id="twin-heading">{t("Living Decision Model", "النموذج الحي للقرار")}</h2>
        </div>
      </div>

      <div className="twin-tabs" role="tablist">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`twin-tab ${tab === key ? "active" : ""}`}
            onClick={() => {
              setTab(key);
              setNotice("");
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="decision-error" role="status">
          {notice}
        </p>
      )}

      {tab === "intelligence" && (
        <div className="twin-section">
          <p className="twin-lead">
            {t(
              "Run deterministic sensitivity analysis, Value of Information on missing ratings, and automated Red Team challenges on your saved comparison.",
              "شغّل تحليل الحساسية الحتمي، وقيمة المعلومات للتقييمات الناقصة، وتحديات الفريق الأحمر على المقارنة المحفوظة."
            )}
          </p>
          <button type="button" className="button button-primary" disabled={busy} onClick={() => void runIntelligence()}>
            {busy ? t("Analyzing…", "جارٍ التحليل…") : t("Run Intelligence & Red Team", "تشغيل التحليل والفحص النقدي")}
          </button>

          {report && (
            <div className="twin-report">
              <div className="twin-callout">
                <strong>{report.explanation}</strong>
                {report.tie_detected && (
                  <span className="twin-badge warn">{t("Tie detected", "يوجد تعادل")}</span>
                )}
              </div>

              {report.red_team_challenges.length > 0 && (
                <div className="twin-block">
                  <h3>{t("Red Team Challenges", "تحديات الفريق الأحمر")}</h3>
                  <ul className="twin-list">
                    {report.red_team_challenges.map((c) => (
                      <li key={c.code} className={`twin-item severity-${c.severity}`}>
                        <b>{c.title}</b>
                        <p>{c.detail}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {report.sensitivity.length > 0 && (
                <div className="twin-block">
                  <h3>{t("Weight Sensitivity", "حساسية الأوزان")}</h3>
                  <ul className="twin-list">
                    {report.sensitivity.map((s) => (
                      <li key={s.criterion_id} className="twin-item">
                        <b>{s.criterion_name}</b> ({s.weight_share_percent}%) — {s.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {report.value_of_information.length > 0 && (
                <div className="twin-block">
                  <h3>{t("Missing Rating Impact (Score Swing)", "تأثير التقييمات الناقصة (نطاق التغير)")}</h3>
                  <ul className="twin-list">
                    {report.value_of_information.slice(0, 5).map((v) => (
                      <li key={`${v.alternative_id}-${v.criterion_id}`} className="twin-item">
                        <b>{v.alternative_name}</b> · {v.criterion_name}: {t("score range", "نطاق النتيجة")} {v.min_possible_score}–{v.max_possible_score} (Δ {v.score_swing})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "simulator" && (
        <div className="twin-section">
          {decision.comparison.criteria.length === 0 ? (
            <p className="saved-empty">{t("Add criteria in Compare your options above to simulate weight changes.", "أضف معايير في قسم المقارنة أعلاه لتشغيل المحاكاة.")}</p>
          ) : (
            <>
              <div className="sim-sliders">
                {decision.comparison.criteria.map((c) => {
                  const val = weightOverrides[c.id] ?? c.weight;
                  return (
                    <label key={c.id} className="sim-slider-row">
                      <span>{c.name || t("Unnamed criterion", "معيار بلا اسم")}</span>
                      <input
                        type="range"
                        min={1}
                        max={100}
                        value={val}
                        onChange={(e) =>
                          setWeightOverrides((prev) => ({ ...prev, [c.id]: Number(e.target.value) }))
                        }
                      />
                      <strong>{val}</strong>
                    </label>
                  );
                })}
              </div>
              <div className="decision-form-actions">
                <button
                  type="button"
                  className="button button-quiet"
                  onClick={() => {
                    const reset = Object.fromEntries(decision.comparison.criteria.map((c) => [c.id, c.weight]));
                    setWeightOverrides(reset);
                    setSimResult(null);
                  }}
                >
                  {t("Reset weights", "إعادة الأوزان")}
                </button>
                <button
                  type="button"
                  className="button button-primary"
                  disabled={busy}
                  onClick={() => void runSimulation(effectiveWeights)}
                >
                  {busy ? t("Simulating…", "جارٍ المحاكاة…") : t("Simulate rankings", "محاكاة الترتيب")}
                </button>
              </div>

              {simResult && (
                <div className="twin-report">
                  <div className="twin-callout">
                    <strong>
                      {simResult.recommendation_changed
                        ? t("Recommendation flipped under these weights!", "تغيّرت التوصية مع هذه الأوزان!")
                        : t("Recommendation remains stable under these weights.", "بقيت التوصية مستقرة مع هذه الأوزان.")}
                    </strong>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("Option", "البديل")}</th>
                          <th>{t("Baseline", "الأساس")}</th>
                          <th>{t("Simulated", "المحاكى")}</th>
                          <th>{t("Rank", "الترتيب")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {simResult.simulated_results.map((row) => {
                          const base = simResult.baseline_results.find((b) => b.alternative_id === row.alternative_id);
                          return (
                            <tr key={row.alternative_id}>
                              <td>{row.alternative_name}</td>
                              <td>{base?.score ?? "—"}</td>
                              <td>{row.score ?? "—"}</td>
                              <td>{row.rank ?? "—"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <form className="decision-form" onSubmit={handleSaveScenario}>
                <label>
                  {t("Save this scenario", "احفظ هذا السيناريو")}
                  <input
                    value={scenarioName}
                    onChange={(e) => setScenarioName(e.target.value)}
                    placeholder={t("e.g. Budget-first priority", "مثال: أولوية الميزانية")}
                    maxLength={120}
                    required
                  />
                </label>
                <div className="decision-form-actions">
                  <button type="submit" className="button button-primary" disabled={busy}>
                    {t("Save scenario", "حفظ السيناريو")}
                  </button>
                </div>
              </form>

              {twin.scenarios.length > 0 && (
                <div className="twin-block">
                  <h3>{t("Saved Scenarios", "السيناريوهات المحفوظة")}</h3>
                  <ul className="twin-list">
                    {twin.scenarios.map((s) => (
                      <li key={s.id} className="twin-item">
                        <b>{s.name}</b> · <small>{new Date(s.created_at).toLocaleString()}</small>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "evidence" && (
        <div className="twin-section">
          <div className="twin-block">
            <h3>{t("Evidence Graph", "رسم الأدلة")}</h3>
            <button
              type="button"
              className="button button-quiet"
              onClick={() =>
                setTwin((prev) => ({
                  ...prev,
                  evidence: [
                    ...prev.evidence,
                    {
                      id: uid(),
                      claim: "",
                      source_title: "",
                      source_url: "",
                      source_type: "primary",
                      reliability: "medium",
                      supports_alternative_id: null,
                      conflicts_with: "",
                      retrieved_at: new Date().toISOString(),
                    },
                  ],
                }))
              }
            >
              {t("＋ Add evidence", "＋ أضف دليلًا")}
            </button>
            {twin.evidence.map((ev, idx) => (
              <div key={ev.id} className="decision-form">
                <label>
                  {t("Claim", "الادعاء")}
                  <input
                    value={ev.claim}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        evidence: prev.evidence.map((item, i) => (i === idx ? { ...item, claim: e.target.value } : item)),
                      }))
                    }
                  />
                </label>
                <label>
                  {t("Source title", "اسم المصدر")}
                  <input
                    value={ev.source_title}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        evidence: prev.evidence.map((item, i) =>
                          i === idx ? { ...item, source_title: e.target.value } : item
                        ),
                      }))
                    }
                  />
                </label>
                <label>
                  {t("Source URL (optional)", "رابط المصدر (اختياري)")}
                  <input
                    value={ev.source_url}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        evidence: prev.evidence.map((item, i) =>
                          i === idx ? { ...item, source_url: e.target.value } : item
                        ),
                      }))
                    }
                  />
                </label>
                <div className="twin-inline-row">
                  <select
                    value={ev.source_type}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        evidence: prev.evidence.map((item, i) =>
                          i === idx ? { ...item, source_type: e.target.value as typeof ev.source_type } : item
                        ),
                      }))
                    }
                  >
                    <option value="primary">{t("Primary source", "مصدر أولي")}</option>
                    <option value="secondary">{t("Secondary source", "مصدر ثانوي")}</option>
                    <option value="internal">{t("Internal data", "بيانات داخلية")}</option>
                    <option value="user">{t("User observation", "ملاحظة المستخدم")}</option>
                  </select>
                  <select
                    value={ev.supports_alternative_id ?? ""}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        evidence: prev.evidence.map((item, i) =>
                          i === idx ? { ...item, supports_alternative_id: e.target.value || null } : item
                        ),
                      }))
                    }
                  >
                    <option value="">{t("General / unlinked", "عام / غير مرتبط")}</option>
                    {decision.comparison.alternatives.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name || a.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="twin-block">
            <h3>{t("Assumptions", "الافتراضات")}</h3>
            <button
              type="button"
              className="button button-quiet"
              onClick={() =>
                setTwin((prev) => ({
                  ...prev,
                  assumptions: [
                    ...prev.assumptions,
                    { id: uid(), statement: "", confidence: "medium", status: "unverified", impact: "" },
                  ],
                }))
              }
            >
              {t("＋ Add assumption", "＋ أضف افتراضًا")}
            </button>
            {twin.assumptions.map((asmp, idx) => (
              <div key={asmp.id} className="decision-form">
                <label>
                  {t("Assumption statement", "نص الافتراض")}
                  <input
                    value={asmp.statement}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        assumptions: prev.assumptions.map((item, i) =>
                          i === idx ? { ...item, statement: e.target.value } : item
                        ),
                      }))
                    }
                  />
                </label>
                <select
                  value={arabic && String(asmp.status).toLowerCase() === "completed" ? "مكتمل" : asmp.status}
                  onChange={(e) =>
                    setTwin((prev) => ({
                      ...prev,
                      assumptions: prev.assumptions.map((item, i) =>
                        i === idx ? { ...item, status: e.target.value as typeof asmp.status } : item
                      ),
                    }))
                  }
                >
                  <option value="unverified">{t("Unverified", "غير متحقق")}</option>
                  <option value="verified">{t("Verified", "متحقق منه")}</option>
                  <option value="challenged">{t("Challenged", "مشكوك فيه")}</option>
                </select>
              </div>
            ))}
          </div>

          <div className="twin-block">
            <h3>{t("Location Factors", "عوامل الموقع")}</h3>
            <button
              type="button"
              className="button button-quiet"
              onClick={() =>
                setTwin((prev) => ({
                  ...prev,
                  locations: [
                    ...prev.locations,
                    { id: uid(), name: "", alternative_id: null, latitude: null, longitude: null, notes: "", accessibility_note: "" },
                  ],
                }))
              }
            >
              {t("＋ Add location", "＋ أضف موقعًا")}
            </button>
            {twin.locations.map((loc, idx) => (
              <div key={loc.id} className="decision-form">
                <label>
                  {t("Location name", "اسم الموقع")}
                  <input
                    value={loc.name}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        locations: prev.locations.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                      }))
                    }
                  />
                </label>
                <div className="twin-inline-row">
                  <input
                    type="number"
                    step="any"
                    placeholder={t("Latitude (optional)", "خط العرض")}
                    value={loc.latitude ?? ""}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        locations: prev.locations.map((item, i) =>
                          i === idx ? { ...item, latitude: e.target.value ? Number(e.target.value) : null } : item
                        ),
                      }))
                    }
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder={t("Longitude (optional)", "خط الطول")}
                    value={loc.longitude ?? ""}
                    onChange={(e) =>
                      setTwin((prev) => ({
                        ...prev,
                        locations: prev.locations.map((item, i) =>
                          i === idx ? { ...item, longitude: e.target.value ? Number(e.target.value) : null } : item
                        ),
                      }))
                    }
                  />
                </div>
              </div>
            ))}
            {twin.locations.length > 0 && (
              <div className="twin-inline-row">
                <input placeholder={t("Reference lat", "خط عرض المرجع")} value={refLat} onChange={(e) => setRefLat(e.target.value)} />
                <input placeholder={t("Reference lon", "خط طول المرجع")} value={refLon} onChange={(e) => setRefLon(e.target.value)} />
                <button type="button" className="button button-quiet" onClick={() => void handleAnalyzeLocations()}>
                  {t("Analyze distances", "تحليل المسافات")}
                </button>
              </div>
            )}
            {locReport && (
              <div className="twin-callout">
                <p>{locReport.provider_status.note}</p>
                {locReport.items.map((item) => (
                  <p key={item.id}>
                    <b>{item.name}</b>:{" "}
                    {item.distance_from_reference_km !== null && item.distance_from_reference_km !== undefined
                      ? `${item.distance_from_reference_km} km`
                      : item.has_coordinates
                        ? `${item.latitude}, ${item.longitude}`
                        : t("Coordinates not provided", "الإحداثيات غير متوفرة")}
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="decision-form-actions">
            <button
              type="button"
              className="button button-primary"
              disabled={busy}
              onClick={() =>
                void persistTwin(
                  {
                    ...twin,
                    evidence: twin.evidence.filter((e) => e.claim.trim() && e.source_title.trim()),
                    assumptions: twin.assumptions.filter((a) => a.statement.trim()),
                    locations: twin.locations.filter((l) => l.name.trim()),
                  },
                  t("Decision Twin saved.", "تم حفظ التوأم الرقمي.")
                )
              }
            >
              {busy ? t("Saving…", "جارٍ الحفظ…") : t("Save Twin", "حفظ التوأم الرقمي")}
            </button>
          </div>
        </div>
      )}

      {tab === "ai" && (
        <div className="twin-section">
          <p className="twin-lead">
            {t(
              "Multi-agent orchestration runs Research, Financial, Risk, Strategic, Red Team Critic, and Synthesizer agents server-side when an AI provider is configured.",
              "يعمل منسق الوكلاء المتعددين على الخادم عند تهيئة مزود الذكاء الاصطناعي، ويعرض الحالة الصادقة إذا لم يكن مهيئًا."
            )}
          </p>
          <button type="button" className="button button-primary" disabled={busy} onClick={() => void handleRunAi()}>
            {busy ? t("Running agents…", "جارٍ تشغيل الوكلاء…") : t("Check / Run Multi-Agent AI", "فحص / تشغيل الوكلاء")}
          </button>
          {aiResult && (
            <div className="twin-report">
              <div className="twin-callout">
                <strong>{arabic && String(aiResult.status).toLowerCase() === "completed" ? "مكتمل" : aiResult.status}</strong> — {aiResult.message}
              </div>
              {aiResult.findings.map((f) => (
                <article key={f.agent_role} className="twin-item">
                  <b>{f.agent_role}</b> ({arabic && String(f.status).toLowerCase() === "completed" ? "مكتمل" : f.status})
                  {f.summary && <p>{f.summary}</p>}
                  {f.error && <p className="decision-error">{f.error}</p>}
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "outcome" && (
        <div className="twin-section">
          <div className="decision-form">
            <label>
              {t("Expected outcome", "النتيجة المتوقعة")}
              <textarea
                rows={2}
                value={twin.outcome.expected_outcome}
                onChange={(e) =>
                  setTwin((prev) => ({ ...prev, outcome: { ...prev.outcome, expected_outcome: e.target.value } }))
                }
              />
            </label>
            <label>
              {t("Actual outcome", "النتيجة الفعلية")}
              <textarea
                rows={2}
                value={twin.outcome.actual_outcome}
                onChange={(e) =>
                  setTwin((prev) => ({ ...prev, outcome: { ...prev.outcome, actual_outcome: e.target.value } }))
                }
              />
            </label>
            <label>
              {t("Outcome status", "حالة النتيجة")}
              <select
                value={twin.outcome.outcome_status}
                onChange={(e) =>
                  setTwin((prev) => ({
                    ...prev,
                    outcome: { ...prev.outcome, outcome_status: e.target.value as typeof prev.outcome.outcome_status },
                  }))
                }
              >
                <option value="not_recorded">{t("Not recorded", "لم تُسجّل")}</option>
                <option value="on_track">{t("On track / Met expectations", "مطابق للتوقعات")}</option>
                <option value="mixed">{t("Mixed results", "نتائج متباينة")}</option>
                <option value="missed">{t("Missed expectations", "لم يحقق التوقعات")}</option>
              </select>
            </label>
            <label>
              {t("Human override reason (if you chose differently)", "سبب التجاوز البشري (إن وجد)")}
              <input
                value={twin.outcome.override_reason}
                onChange={(e) =>
                  setTwin((prev) => ({ ...prev, outcome: { ...prev.outcome, override_reason: e.target.value } }))
                }
              />
            </label>
            <label>
              {t("Lessons learned", "الدروس المستفادة")}
              <textarea
                rows={2}
                value={twin.outcome.lessons_learned}
                onChange={(e) =>
                  setTwin((prev) => ({ ...prev, outcome: { ...prev.outcome, lessons_learned: e.target.value } }))
                }
              />
            </label>
            <div className="decision-form-actions">
              <button
                type="button"
                className="button button-primary"
                disabled={busy}
                onClick={() =>
                  void persistTwin(
                    {
                      ...twin,
                      outcome: { ...twin.outcome, recorded_at: new Date().toISOString() },
                    },
                    t("Outcome saved to Decision Memory.", "تم حفظ النتيجة في ذاكرة القرارات.")
                  )
                }
              >
                {busy ? t("Saving…", "جارٍ الحفظ…") : t("Save outcome", "حفظ النتيجة")}
              </button>
            </div>
          </div>

          {twin.history.length > 0 && (
            <div className="twin-block">
              <h3>{t("Decision History", "سجل تغيّرات القرار")}</h3>
              <ul className="twin-list">
                {twin.history.map((h, i) => (
                  <li key={`${h.timestamp}-${i}`} className="twin-item">
                    <b>{h.event_type}</b>: {h.summary} <small>({new Date(h.timestamp).toLocaleString()})</small>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
