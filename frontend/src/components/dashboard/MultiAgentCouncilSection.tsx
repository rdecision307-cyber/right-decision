"use client";

import type { DashboardSharedProps } from "./types";
export function MultiAgentCouncilSection(props: DashboardSharedProps) {
  const { isAr, cardCls, darkMode, aiResult, aiError, roleTitles: ROLE_TITLES } = props;
  return (<>
        {/* ==================== MULTI-AGENT AI COUNCIL PANEL ==================== */}
        {(aiResult || aiError) && (
          <section className={`rounded-2xl border-2 border-[#7356e8]/60 p-5 shadow-md ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-xs font-black text-[#ff8d54] uppercase tracking-wider">
                  {isAr ? "مجلس المستشارين متعدد الوكلاء (محرك مُؤسَّس على الأدلة)" : "MULTI-AGENT ADVISORY COUNCIL (GROUNDED ENGINE)"}
                </span>
                <h2 className="text-lg font-black">
                  {aiResult?.provider === "deterministic-heuristic-engine"
                    ? isAr
                      ? "تقرير التدقيق الحتمي المنظم (5 محاور تحليلية — بدون AI حي)"
                      : "Structured Deterministic Audit (5 Analytical Lenses — Non-AI)"
                    : isAr
                    ? "تقرير مجلس المستشارين الأذكياء (5 وكلاء AI حي)"
                    : "5-Agent Live AI Advisory Board Report"}
                </h2>
              </div>
              {aiResult && (
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    aiResult.executed && aiResult.status === "completed"
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {aiResult.message}
                </span>
              )}
            </div>

            {aiError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-sm font-bold">
                {aiError}
              </div>
            )}

            {aiResult && (
              <div className="space-y-4">
                {aiResult.synthesis && (
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#0b1026] to-[#1b1642] border border-[#7356e8]/30 text-white shadow">
                    <div className="text-xs font-extrabold text-[#ff8d54] mb-1">
                      🎯 {isAr ? "الخلاصة التنفيذية والقرار الحاسم" : "Executive Decision Synthesis"}
                    </div>
                    <p className="text-sm font-bold leading-relaxed">{aiResult.synthesis}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {aiResult.findings
                    .filter((f) => f.agent_role !== "ExecutiveAdvisorSynthesizer")
                    .map((agent, idx) => {
                      const meta = ROLE_TITLES[agent.agent_role] || {
                        ar: agent.agent_role,
                        en: agent.agent_role,
                        badge: "🤖",
                      };
                      return (
                        <div
                          key={idx}
                          className={`p-4 rounded-xl border transition ${darkMode ? "border-slate-700 bg-slate-800/70 text-slate-100" : "border-slate-200 bg-slate-50 text-slate-900"}`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-black text-sm">
                              {meta.badge} {isAr ? meta.ar : meta.en}
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#1769AA]/15 text-[#1769AA] dark:text-sky-300">
                              {isAr ? (String(agent.status).toLowerCase() === "completed" ? "مكتمل" : "فشل") : agent.status}
                            </span>
                          </div>
                          {agent.summary && (
                            <p className="text-xs leading-relaxed mb-2 opacity-90">{agent.summary}</p>
                          )}
                          {agent.error && (
                            <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-2">
                              {agent.error}
                            </p>
                          )}
                          {agent.ungrounded_numbers && agent.ungrounded_numbers.length > 0 && (
                            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300 mb-2">
                              {isAr ? "أرقام تحتاج مراجعة/تأكيد:" : "Unverified figures:"} {agent.ungrounded_numbers.join(", ")}
                            </p>
                          )}
                          {agent.key_points && agent.key_points.length > 0 && (
                            <ul className={`space-y-1 text-xs font-semibold ${darkMode ? "text-emerald-300" : "text-emerald-700"}`}>
                              {agent.key_points.map((pt, i) => (
                                <li key={i}>• {pt}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </section>
        )}

  </>);
}
