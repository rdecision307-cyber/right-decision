"use client";

import type { DashboardSharedProps } from "./types";
export function FeasibilityAndPayrollSection(props: DashboardSharedProps) {
  const { isAr, cardCls, inputCls, darkMode, primaryResult, staff, updateStaffRow, addStaffRow, removeStaffRow, extraMonthlyExpensesEgp, setExtraMonthlyExpensesEgp } = props;
  return (<>
        {/* ==================== SECTION 4: FEASIBILITY & EDITABLE PAYROLL ==================== */}
        <section className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-xs font-extrabold text-[#1769AA]">
                {isAr ? "4. الجدوى المالية وجدول الرواتب القابل للتعديل" : "4. Financial Feasibility & Editable Payroll"}
              </span>
              <h2 className="text-lg font-black">
                {isAr
                  ? `تحليل التكاليف والرواتب لـ (${primaryResult.location.nameAr})`
                  : `Cost & Payroll Breakdown for (${primaryResult.location.nameEn})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={addStaffRow}
              style={{ color: "#ffffff" }} className="px-3 py-1.5 rounded-xl bg-[#0B2D5C] !text-white text-xs font-extrabold hover:opacity-90"
            >
              + {isAr ? "إضافة وظيفة" : "Add Role"}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-500/5">
                    <th className="p-2.5 text-start font-extrabold">{isAr ? "المسمى الوظيفي" : "Role"}</th>
                    <th className="p-2.5 text-center font-extrabold">{isAr ? "العدد" : "Count"}</th>
                    <th className="p-2.5 text-center font-extrabold">{isAr ? "الراتب الشهري (EGP)" : "Monthly Salary (EGP)"}</th>
                    <th className="p-2.5 text-center font-extrabold">{isAr ? "الإجمالي" : "Subtotal"}</th>
                    <th className="p-2.5 text-center font-extrabold"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {staff.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="p-2 font-bold">{isAr ? row.titleAr : row.titleEn}</td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          min={0}
                          value={row.count}
                          onChange={(e) => updateStaffRow(idx, "count", Number(e.target.value))}
                          className={`w-16 text-center rounded-lg border py-1 font-bold ${inputCls}`}
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          step={500}
                          min={0}
                          value={row.monthlySalaryEgp}
                          onChange={(e) =>
                            updateStaffRow(idx, "monthlySalaryEgp", Number(e.target.value))
                          }
                          className={`w-28 text-center rounded-lg border py-1 font-bold ${inputCls}`}
                        />
                      </td>
                      <td className="p-2 text-center font-black text-[#1769AA] dark:text-sky-300">
                        {(row.count * row.monthlySalaryEgp).toLocaleString()} EGP
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeStaffRow(idx)}
                          className="text-red-500 hover:underline font-bold"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-xl bg-slate-500/5 border border-slate-200/70 dark:border-slate-700 space-y-2.5 text-xs">
              <div className="flex justify-between font-bold">
                <span>{isAr ? "الإيراد الشهري المتوقع:" : "Expected Monthly Revenue:"}</span>
                <span className="text-[#16A34A] font-black">
                  {primaryResult.expectedMonthlyRevenueEgp.toLocaleString()} EGP
                </span>
              </div>
              <div className="flex justify-between font-bold">
                <span>{isAr ? "تكلفة الخامات والبضاعة (COGS):" : "COGS:"}</span>
                <span>-{primaryResult.cogsEgp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>{isAr ? "إجمالي الرواتب الشهرية:" : "Total Monthly Payroll:"}</span>
                <span className="text-red-500">
                  -{primaryResult.totalMonthlyPayrollEgp.toLocaleString()} EGP
                </span>
              </div>
              <div className="flex justify-between font-bold">
                <span>{isAr ? "الإيجار الشهري:" : "Monthly Rent:"}</span>
                <span>-{primaryResult.monthlyRentEgp.toLocaleString()} EGP</span>
              </div>
              <div className="flex justify-between items-center font-bold">
                <span>{isAr ? "مصاريف تشغيلية إضافية:" : "Extra Monthly OPEX:"}</span>
                <input
                  type="number"
                  step={1000}
                  value={extraMonthlyExpensesEgp}
                  onChange={(e) => setExtraMonthlyExpensesEgp(Number(e.target.value) || 0)}
                  className={`w-24 text-center rounded-lg border py-1 font-bold ${inputCls}`}
                />
              </div>
              <div className="pt-2 border-t border-slate-300 dark:border-slate-700 flex justify-between text-sm font-black">
                <span>{isAr ? "صافي الربح الشهري:" : "Net Monthly Profit:"}</span>
                <span
                  className={
                    primaryResult.netMonthlyProfitEgp >= 0 ? "text-[#16A34A]" : "text-red-600"
                  }
                >
                  {primaryResult.netMonthlyProfitEgp.toLocaleString()} EGP
                </span>
              </div>
            </div>
          </div>
        </section>

  </>);
}
