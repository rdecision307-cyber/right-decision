"use client";

import { useState } from "react";
import {
  runMultiAgentAnalysis,
  type AgentFinding,
  type MultiAgentAnalysisResponse,
} from "../lib/decisions";

const ROLE_LABELS: Record<string, { en: string; ar: string; badgeEn: string; badgeAr: string }> = {
  MarketAnalystAgent: {
    en: "Market & Competition Analyst",
    ar: "محلل السوق والمنافسة",
    badgeEn: "Market",
    badgeAr: "السوق",
  },
  FinancialExpertAgent: {
    en: "Financial & Feasibility Advisor",
    ar: "المستشار المالي ودراسة الجدوى",
    badgeEn: "Finance",
    badgeAr: "المالية",
  },
  LocationSpecialistAgent: {
    en: "Location & Site Specialist",
    ar: "خبير المواقع والانتشار الجغرافي",
    badgeEn: "Location",
    badgeAr: "الموقع",
  },
  RiskRedTeamAgent: {
    en: "Risk & Red Team Critic",
    ar: "فريق المخاطر والنقد الصارم",
    badgeEn: "Red Team",
    badgeAr: "المخاطر",
  },
  ExecutiveAdvisorSynthesizer: {
    en: "Executive Advisory Synthesis",
    ar: "الخلاصة التنفيذية لمجلس المستشارين",
    badgeEn: "Executive",
    badgeAr: "الخلاصة",
  },
};


function formatAgentRoleLabel(role: string, arabic: boolean): string {
  const mapAr: Record<string, string> = {
    MarketAnalystAgent: "???? ????? ????? ??????????",
    FinancialExpertAgent: "???? ?????? ??????? ????????",
    LocationSpecialistAgent: "???? ????????? ?????? ??????",
    RiskDetectorAgent: "???? ??? ??????? (Red Team)",
    ExecutiveSynthesizerAgent: "???????? ???????? ???????",
  };
  const mapEn: Record<string, string> = {
    MarketAnalystAgent: "Market & Competitor Analyst",
    FinancialExpertAgent: "Financial & Payroll Expert",
    LocationSpecialistAgent: "Location & Accessibility Specialist",
    RiskDetectorAgent: "Risk & Red-Team Detector",
    ExecutiveSynthesizerAgent: "Executive Synthesizer",
  };
  return arabic ? (mapAr[role] || role) : (mapEn[role] || role);
}

export function BusinessAdvisoryPanel({
  decisionId,
  arabic,
}: {
  decisionId: string;
  arabic: boolean;
}) {
  const [response, setResponse] = useState<MultiAgentAnalysisResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  async function handleRunAdvisory() {
    setRunning(true);
    setError("");
    try {
      const result = await runMultiAgentAnalysis(decisionId);
      setResponse(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : arabic
            ? "تعذر تشغيل مجلس المستشارين."
            : "Could not run multi-agent business advisory."
      );
    } finally {
      setRunning(false);
    }
  }

  const getRoleTitle = (role: string) => {
    const meta = ROLE_LABELS[role];
    if (!meta) return role;
    return arabic ? meta.ar : meta.en;
  };

  const getRoleBadge = (role: string) => {
    const meta = ROLE_LABELS[role];
    if (!meta) return role;
    return arabic ? meta.badgeAr : meta.badgeEn;
  };

  return (
    <section className="panel decision-details-panel" style={{ marginTop: "16px" }} aria-labelledby="advisory-board-heading">
      <div className="panel-heading">
        <div>
          <span className="section-eyebrow">
            {arabic ? "الذكاء الاصطناعي الاستشاري متعدد الوكلاء" : "MULTI-AGENT BUSINESS ADVISORY BOARD"}
          </span>
          <h2 id="advisory-board-heading">
            {arabic ? "مجلس المستشارين المتخصصين للأعمال" : "Specialized Business Advisory Board"}
          </h2>
        </div>
        <button
          type="button"
          className="button button-primary"
          onClick={() => void handleRunAdvisory()}
          disabled={running}
        >
          {running
            ? arabic ? "جارٍ استشارة الخبراء…" : "Consulting Advisors…"
            : arabic ? "تشغيل مجلس المستشارين (4 خبراء)" : "Run Advisory Board (4 Experts)"}
        </button>
      </div>

      <p style={{ marginTop: "8px", fontSize: "0.92rem", opacity: 0.85 }}>
        {arabic
          ? "يحلل 4 وكلاء متخصصين (السوق، المالية، المواقع، والمخاطر) ملف مشروعك وحسابات الجدوى الحتمية لتقديم توصية تنفيذية مع فصل الحقائق المحسوبة عن الافتراضات."
          : "Four specialized AI advisors (Market, Finance, Location, and Risk Red Team) evaluate your business profile and deterministic feasibility metrics while separating verified facts from assumptions."}
      </p>

      {error && <p className="decision-error" role="alert" style={{ marginTop: "10px" }}>{error}</p>}

      {response && (
        <div style={{ marginTop: "16px", borderTop: "1px solid var(--line)", paddingTop: "14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
            <span className="tag">
              {arabic ? "الحالة:" : "Status:"} {arabic && String(response.status).toLowerCase() === "completed" ? "?????" : response.status} · {response.provider}
            </span>
            <span style={{ fontSize: "0.88rem", opacity: 0.85 }}>{response.message}</span>
          </div>

          {response.synthesis && (
            <div style={{ padding: "14px", borderRadius: "8px", border: "1px solid var(--line)", marginBottom: "14px", background: "var(--paper)" }}>
              <strong>{arabic ? "الخلاصة التنفيذية الموحدة:" : "Executive Board Synthesis:"}</strong>
              <p style={{ marginTop: "6px", lineHeight: 1.6 }}>{response.synthesis}</p>
            </div>
          )}

          {response.findings.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
              {response.findings.map((item: AgentFinding) => (
                <article
                  key={formatAgentRoleLabel(item.agent_role, arabic)}
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: "8px",
                    padding: "14px",
                    background: "var(--paper)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <strong>{getRoleTitle(item.agent_role)}</strong>
                    <span className="tag">{getRoleBadge(item.agent_role)}</span>
                  </div>

                  {item.status === "failed" ? (
                    <p className="decision-error">{item.error || (arabic ? "تعذر إكمال تحليل هذا الوكيل." : "Agent failed.")}</p>
                  ) : (
                    <>
                      {item.summary && <p style={{ fontSize: "0.92rem", lineHeight: 1.55 }}>{item.summary}</p>}

                      {item.key_points.length > 0 && (
                        <div style={{ marginTop: "8px" }}>
                          <strong style={{ fontSize: "0.84rem" }}>{arabic ? "أبرز النقاط:" : "Key Points:"}</strong>
                          <ul style={{ marginTop: "4px", paddingInlineStart: "18px", fontSize: "0.88rem" }}>
                            {item.key_points.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.facts.length > 0 && (
                        <div style={{ marginTop: "8px" }}>
                          <strong style={{ fontSize: "0.84rem" }}>{arabic ? "حقائق ومعطيات مستندة:" : "Grounded Facts:"}</strong>
                          <ul style={{ marginTop: "4px", paddingInlineStart: "18px", fontSize: "0.86rem" }}>
                            {item.facts.map((f, idx) => (
                              <li key={idx}>{f}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.assumptions.length > 0 && (
                        <div style={{ marginTop: "8px" }}>
                          <strong style={{ fontSize: "0.84rem" }}>{arabic ? "افتراضات تحتاج تحققاً:" : "Assumptions to Verify:"}</strong>
                          <ul style={{ marginTop: "4px", paddingInlineStart: "18px", fontSize: "0.86rem", opacity: 0.9 }}>
                            {item.assumptions.map((a, idx) => (
                              <li key={idx}>{a}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
