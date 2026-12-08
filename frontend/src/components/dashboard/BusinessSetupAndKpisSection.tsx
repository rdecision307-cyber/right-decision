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
                {isAr ? `?????? ??????? (${SECTORS.length} ?????)` : `Business Sector (${SECTORS.length} Sectors)`}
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
                {isAr ? "?????? ????????" : "Geographic Zone"}
              </label>
              <select
                id="rd-city-filter"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value as "all" | "october" | "zayed")}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              >
                <option value="all">{isAr ? "???? (6 ?????? + ????? ???? - 47)" : "All (October + Zayed - 47)"}</option>
                <option value="october">{isAr ? "????? 6 ?????? ???" : "6th of October City Only"}</option>
                <option value="zayed">{isAr ? "????? ????? ???? ???" : "El Sheikh Zayed Only"}</option>
              </select>
            </div>

            <div>
              <label htmlFor="rd-budget-input" className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "??? ????? ?????? (EGP)" : "Available Capital (EGP)"}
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
                {isAr ? "??????? ???????? (??)" : "Target Area (m?)"}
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
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-5 pt-4 border-t border-slate-200/70">
            <div className="p-3 rounded-xl bg-[#0B2D5C]/5 border border-[#0B2D5C]/15">
              <div className="text-[11px] font-bold opacity-75">
                {isAr ? "إجمالي تكلفة التأسيس" : "Total Startup Cost"}
              </div>
              <div className="text-lg font-black text-[#0B2D5C] dark:text-sky-400">
                {primaryResult.totalStartupCostEgp.toLocaleString()} <span className="text-xs">EGP</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-[11px] font-bold opacity-75">
                {isAr ? "صافي الربح الشهري" : "Net Monthly Profit"}
              </div>
              <div
                className={`text-lg font-black ${
                  primaryResult.netMonthlyProfitEgp >= 0 ? "text-[#16A34A]" : "text-red-600"
                }`}
              >
                {primaryResult.netMonthlyProfitEgp.toLocaleString()} <span className="text-xs">EGP</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20">
              <div className="text-[11px] font-bold opacity-75">
                {isAr ? "العائد السنوي (ROI)" : "Annual ROI"}
              </div>
              <div className="text-lg font-black text-[#1769AA] dark:text-sky-300">
                {primaryResult.annualRoiPercent}%
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div className="text-[11px] font-bold opacity-75">
                {isAr ? "فترة الاسترداد" : "Payback Period"}
              </div>
              <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                {primaryResult.breakEvenMonths
                  ? `${primaryResult.breakEvenMonths} ${isAr ? "شهر" : "mos"}`
                  : isAr
                  ? "غير محقق"
                  : "N/A"}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-500/10 border border-slate-500/20">
              <div className="text-[11px] font-bold opacity-75">
                {isAr ? "تقييم ملاءمة الموقع" : "Location Fit Score"}
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-white">
                {primaryResult.locationFitScore}/100{" "}
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#16A34A] text-white">
                  {primaryResult.verdict}
                </span>
              </div>
            </div>
          </div>
        </section>

  </>);
}
