"use client";
import { COMMERCIAL_UNITS, COMPETITORS, LOCATIONS } from "../../lib/octoberZayedData";
import type { DashboardSharedProps } from "./types";
export function MarketIntelligenceDirectoriesSection(props: DashboardSharedProps) {
  const { isAr, cardCls, darkMode, cityFilter, topLocations, selectedLocationId, setSelectedLocationId, setPinAId, setPinBId, savedStudies, searchQuery, setSearchQuery, inputCls, filteredSearchLocations, setAreaSqm, setDealType } = props;
  return (<>
        {/* ==================== SECTIONS 5, 6, 7, 8: TOP LOCATIONS, MARKET PRICES, COMPETITORS & UNITS ==================== */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Section 5: Top Recommended Locations */}
          <div className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <span className="text-xs font-extrabold text-[#16A34A]">
              {isAr ? "5. أفضل المواقع المرشحة لنشاطك" : "5. Top Ranked Locations for Your Sector"}
            </span>
            <h2 className="text-lg font-black mb-3">
              {isAr ? "أعلى المواقع عائداً وملاءمة" : "Highest ROI & Fit Score Locations"}
            </h2>
            <div className="space-y-2.5">
              {topLocations.map((item, idx) => (
                <div
                  key={item.location.id}
                  onClick={() => setSelectedLocationId(item.location.id)}
                  className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-700 hover:border-[#1769AA] cursor-pointer flex items-center justify-between gap-2 transition"
                >
                  <div>
                    <div className="font-black text-sm">
                      #{idx + 1} {isAr ? item.location.nameAr : item.location.nameEn}
                    </div>
                    <div className="text-xs opacity-75">
                      {isAr ? item.location.notesAr : item.location.notesEn}
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <div className="text-xs font-black text-[#16A34A]">
                      ROI: {item.annualRoiPercent}%
                    </div>
                    <div className="text-[11px] font-bold opacity-80">
                      Fit: {item.locationFitScore}/100
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: Market Research & SqM Prices Directory */}
          <div className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-extrabold text-[#1769AA]">
                  {isAr ? "6. أبحاث السوق وأسعار المتر (47 موقع)" : "6. Market Research & m² Price Directory"}
                </span>
                <h2 className="text-lg font-black">
                  {isAr ? "دليل الإيجار والشراء في أكتوبر وزايد" : "October & Zayed Rent/Buy Index"}
                </h2>
              </div>
              <input
                type="text"
                placeholder={isAr ? "ابحث عن حي أو مول..." : "Search district or mall..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${inputCls}`}
              />
            </div>

            <div className="max-h-[340px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#0B2D5C] text-white">
                  <tr>
                    <th className="p-2 text-start">{isAr ? "الموقع" : "Location"}</th>
                    <th className="p-2 text-center">{isAr ? "التصنيف" : "Tier"}</th>
                    <th className="p-2 text-center">{isAr ? "إيجار/م²" : "Rent/m²"}</th>
                    <th className="p-2 text-center">{isAr ? "شراء/م²" : "Buy/m²"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {filteredSearchLocations.map((loc) => (
                    <tr
                      key={loc.id}
                      onClick={() => setSelectedLocationId(loc.id)}
                      className="hover:bg-[#1769AA]/10 cursor-pointer"
                    >
                      <td className="p-2 font-bold">{isAr ? loc.nameAr : loc.nameEn}</td>
                      <td className="p-2 text-center font-black">{loc.tier}</td>
                      <td className="p-2 text-center font-bold text-[#1769AA] dark:text-sky-300">
                        {loc.rentPerSqmEgp.toLocaleString()}
                      </td>
                      <td className="p-2 text-center font-bold text-[#16A34A]">
                        {loc.buyPerSqmEgp.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 7: Competitors Directory */}
          <div className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <span className="text-xs font-extrabold text-red-500">
              {isAr ? "7. خريطة المنافسين الرئيسيين" : "7. Key Competitors Intelligence"}
            </span>
            <h2 className="text-lg font-black mb-3">
              {isAr ? "المنافسون المرصودون في المنطقة" : "Tracked Competitors in Target Zone"}
            </h2>
            <div className="space-y-2.5">
              {COMPETITORS.map((comp) => (
                <div
                  key={comp.id}
                  className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-black text-sm">
                      {isAr ? comp.nameAr : comp.nameEn}
                    </div>
                    <div className="text-xs opacity-75">
                      {isAr ? comp.strengthAr : comp.strengthEn}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 font-black text-xs">
                    {comp.priceTier}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Section 8: Available Commercial Units */}
          <div className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <span className="text-xs font-extrabold text-[#16A34A]">
              {isAr ? "8. الوحدات التجارية المتاحة (إيجار / تمليك)" : "8. Available Commercial Units"}
            </span>
            <h2 className="text-lg font-black mb-3">
              {isAr ? "فرص عقارية تجارية جاهزة للتعاقد" : "Ready-to-Lease & Purchase Commercial Units"}
            </h2>
            <div className="space-y-2.5">
              {COMMERCIAL_UNITS.map((unit) => (
                <div
                  key={unit.id}
                  onClick={() => {
                    setSelectedLocationId(unit.locationId);
                    setAreaSqm(unit.areaSqm);
                    setDealType(unit.dealType);
                  }}
                  className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-700 hover:border-[#16A34A] cursor-pointer flex items-center justify-between gap-2 transition"
                >
                  <div>
                    <div className="font-black text-sm">
                      {isAr ? unit.titleAr : unit.titleEn}
                    </div>
                    <div className="text-xs opacity-75">
                      {isAr ? unit.finishingAr : unit.finishingEn}
                    </div>
                  </div>
                  <div className="text-end shrink-0">
                    <span
                      className={`text-[11px] font-black px-2 py-0.5 rounded-full text-white ${
                        unit.dealType === "rent" ? "bg-[#1769AA]" : "bg-[#16A34A]"
                      }`}
                    >
                      {unit.dealType === "rent"
                        ? isAr
                          ? "إيجار"
                          : "Rent"
                        : isAr
                        ? "تمليك"
                        : "Buy"}
                    </span>
                    <div className="text-xs font-black mt-1">
                      {unit.dealType === "rent"
                        ? `${unit.monthlyRentEgp?.toLocaleString()} ${isAr ? "ج.م/شهر" : "EGP/mo"}`
                        : `${((unit.totalPriceEgp || 0) / 1000000).toFixed(2)}${isAr ? " مليون ج.م" : "M EGP"}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Saved Studies Strip */}
        {savedStudies.length > 0 && (
          <section className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <h3 className="text-sm font-black mb-2">
              {isAr ? "الدراسات المحفوظة في قاعدة البيانات:" : "Saved Workspace Studies:"}
            </h3>
            <div className="flex flex-wrap gap-2">
              {savedStudies.slice(0, 6).map((st) => (
                <span
                  key={st.id}
                  className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#0B2D5C]/10 border border-[#0B2D5C]/20"
                >
                  📁 {st.title}
                </span>
              ))}
            </div>
          </section>
        )}
  </>);
}
