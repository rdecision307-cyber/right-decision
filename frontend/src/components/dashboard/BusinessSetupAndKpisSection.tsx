"use client";
import { LOCATIONS, SECTORS } from "../../lib/octoberZayedData";
import type { DashboardSharedProps } from "./types";
export function BusinessSetupAndKpisSection(props: DashboardSharedProps) {
  const { isAr, cardCls, inputCls, sectorId, handleSectorChange, cityFilter, setCityFilter, selectedLocationId, setSelectedLocationId, budgetEgp, setBudgetEgp, areaSqm, setAreaSqm, dealType, setDealType, extraMonthlyExpensesEgp, setExtraMonthlyExpensesEgp, primaryResult, runMultiAgentCouncil, aiLoading, handleSaveToDatabase, savingStudy, saveBanner } = props;
  return (<>
        {/* ==================== SECTION 1: BUSINESS SETUP & KPI SUMMARY ==================== */}
        <section className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#7356e8] dark:text-[#a995ff]">
                {isAr ? "1. إعداد النشاط التجاري والميزانية" : "1. Business & Budget Configuration"}
              </span>
              <h1 className="text-xl font-black mt-0.5">
                {isAr
                  ? "حدد نشاطك التجاري وميزانيتك بالجنيه المصري"
                  : "Configure Your Business Sector & Capital in EGP"}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={runMultiAgentCouncil}
                disabled={aiLoading}
                style={{ color: "#ffffff" }} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7356e8] via-[#8665f2] to-[#ff8d54] hover:opacity-95 !text-white text-sm font-extrabold shadow-md flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>🤖</span>
                {aiLoading
                  ? isAr
                    ? "جاري استشارة الـ 5 وكلاء..."
                    : "Consulting 5 AI Agents..."
                  : isAr
                  ? "تشغيل مجلس الـ Multi-Agent AI"
                  : "Run 5-Agent AI Council"}
              </button>
              <button
                onClick={handleSaveToDatabase}
                disabled={savingStudy}
                style={{ color: "#ffffff" }} className="px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-emerald-600 !text-white text-sm font-extrabold shadow transition"
              >
                {savingStudy
                  ? isAr
                    ? "جاري الحفظ..."
                    : "Saving..."
                  : isAr
                  ? "💾 حفظ الدراسة"
                  : "💾 Save Study"}
              </button>
            </div>
          </div>

          {saveBanner && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              {saveBanner}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label htmlFor="rd-sector-select" className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? `القطاع التجاري (${SECTORS.length} أنشطة)` : `Business Sector (${SECTORS.length} Sectors)`}
              </label>
              <select
                id="rd-sector-select"
                value={sectorId}
                onChange={(e) => handleSectorChange(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              >
                {SECTORS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.icon} {isAr ? s.nameAr : s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rd-city-filter" className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "النطاق الجغرافي" : "Geographic Zone"}
              </label>
              <select
                id="rd-city-filter"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value as "all" | "october" | "zayed")}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              >
                <option value="all">{isAr ? "الكل (6 أكتوبر + الشيخ زايد - 47)" : "All (October + Zayed - 47)"}</option>
                <option value="october">{isAr ? "مدينة 6 أكتوبر فقط" : "6th of October City Only"}</option>
                <option value="zayed">{isAr ? "مدينة الشيخ زايد فقط" : "El Sheikh Zayed Only"}</option>
              </select>
            </div>

            <div>
              <label htmlFor="rd-budget-input" className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "رأس المال المتاح (EGP)" : "Available Capital (EGP)"}
              </label>
              <input
                id="rd-budget-input"
                type="number"
                min={0}
                step={100000}
                value={budgetEgp}
                onChange={(e) => setBudgetEgp(Math.max(0, Number(e.target.value) || 0))}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              />
            </div>

            <div>
              <label htmlFor="rd-area-input" className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "المساحة المطلوبة (م²)" : "Target Area (m²)"}
              </label>
              <input
                id="rd-area-input"
                type="number"
                min={5}
                value={areaSqm}
                onChange={(e) => setAreaSqm(Math.max(5, Number(e.target.value) || 25))}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "نظام التعاقد" : "Acquisition Model"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDealType("rent")}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                    dealType === "rent"
                      ? "bg-[#0B2D5C] !text-white border-[#0B2D5C]"
                      : "border-slate-300 opacity-75"
                  }`}
                >
                  {isAr ? "إيجار شهري" : "Monthly Rent"}
                </button>
                <button
                  type="button"
                  onClick={() => setDealType("buy")}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition ${
                    dealType === "buy"
                      ? "bg-[#16A34A] text-white border-[#16A34A]"
                      : "border-slate-300 opacity-75"
                  }`}
                >
                  {isAr ? "تمليك / شراء" : "Purchase"}
                </button>
              </div>
            </div>
          </div>

          {/* Instant Deterministic KPI Cards */}
          {(() => {
            const isUnfunded = budgetEgp <= 0 || primaryResult.budgetGapEgp < 0;
            const gapAmount = Math.max(0, -primaryResult.budgetGapEgp);
            return (
              <>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5 pt-4 border-t border-slate-300 dark:border-slate-700">
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? "\u0625\u062c\u0645\u0627\u0644\u064a \u062a\u0643\u0644\u0641\u0629 \u0627\u0644\u062a\u0623\u0633\u064a\u0633" : "Total Startup Cost"}
                    </div>
                    <div className="text-lg font-black text-[#0B2D5C] dark:text-sky-300">
                      {primaryResult.totalStartupCostEgp.toLocaleString()} <span className="text-xs">EGP</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? "\u0635\u0627\u0641\u064a \u0627\u0644\u0631\u0628\u062d \u0627\u0644\u0634\u0647\u0631\u064a (\u062a\u0634\u063a\u064a\u0644\u064a)" : "Operating Monthly Net"}
                    </div>
                    <div
                      className={`text-lg font-black ${
                        primaryResult.netMonthlyProfitEgp >= 0 ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"
                      }`}
                    >
                      {isUnfunded ? (
                        <span className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                          {isAr ? "\u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062a\u0645\u0648\u064a\u0644" : "Needs Funding"}
                        </span>
                      ) : (
                        <>
                          {primaryResult.netMonthlyProfitEgp.toLocaleString()} <span className="text-xs">EGP</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-800">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? "\u0627\u0644\u0639\u0627\u0626\u062f \u0627\u0644\u0633\u0646\u0648\u064a (ROI)" : "Annual ROI"}
                    </div>
                    <div className="text-lg font-black text-[#1769AA] dark:text-sky-300">
                      {isUnfunded
                        ? isAr
                          ? "\u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062a\u0645\u0648\u064a\u0644"
                          : "Funding Dependent"
                        : `${primaryResult.annualRoiPercent}%`}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? "\u0641\u062a\u0631\u0629 \u0627\u0644\u0627\u0633\u062a\u0631\u062f\u0627\u062f" : "Payback Period"}
                    </div>
                    <div className="text-lg font-black text-amber-900 dark:text-amber-300">
                      {isUnfunded
                        ? isAr
                          ? "\u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062a\u0645\u0648\u064a\u0644"
                          : "Funding Dependent"
                        : primaryResult.breakEvenMonths
                        ? `${primaryResult.breakEvenMonths} ${isAr ? "\u0634\u0647\u0631" : "mos"}`
                        : isAr
                        ? "\u063a\u064a\u0631 \u0645\u062d\u0642\u0642"
                        : "N/A"}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? "\u062a\u0642\u064a\u064a\u0645 \u0645\u0644\u0627\u0621\u0645\u0629 \u0627\u0644\u0645\u0648\u0642\u0639" : "Location Fit Score"}
                    </div>
                    <div className="text-lg font-black text-[#0B2D5C] dark:text-white flex items-center gap-2 flex-wrap">
                      <span>{primaryResult.locationFitScore}/100</span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full text-white ${
                          primaryResult.verdict === "GO"
                            ? "bg-emerald-700"
                            : primaryResult.verdict === "REVISE"
                            ? "bg-amber-700"
                            : "bg-red-700"
                        }`}
                      >
                        {primaryResult.verdict}
                      </span>
                    </div>
                  </div>
                </div>

                {isUnfunded && (
                  <div className="mt-3 rounded-xl border-2 border-amber-500 bg-amber-100 dark:bg-amber-950/90 px-4 py-3 text-xs font-extrabold text-amber-950 dark:text-amber-100">
                    {isAr
                      ? `\u062a\u0646\u0628\u064a\u0647 \u062a\u0645\u0648\u064a\u0644\u064a: \u0631\u0623\u0633 \u0627\u0644\u0645\u0627\u0644 \u0627\u0644\u062d\u0627\u0644\u064a (${budgetEgp.toLocaleString()} EGP) \u0644\u0627 \u064a\u063a\u0637\u064a \u062a\u0643\u0644\u0641\u0629 \u0627\u0644\u062a\u0623\u0633\u064a\u0633 \u2014 \u064a\u0648\u062c\u062f \u0639\u062c\u0632 \u062a\u0645\u0648\u064a\u0644\u064a ${gapAmount.toLocaleString()} EGP \u0648\u0627\u0644\u0639\u0627\u0626\u062f/\u0627\u0644\u0627\u0633\u062a\u0631\u062f\u0627\u062f \u0645\u0634\u0631\u0648\u0637 \u0628\u062a\u0648\u0641\u064a\u0631 \u0627\u0644\u062a\u0645\u0648\u064a\u0644.`
                      : `Funding warning: Current capital (${budgetEgp.toLocaleString()} EGP) does not cover startup cost ? funding gap is ${gapAmount.toLocaleString()} EGP, and ROI/payback depend on securing funding.`}
                  </div>
                )}
              </>
            );
          })()}
        </section>

  </>);
}
