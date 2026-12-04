"use client";
import { OsmWorkspaceMap, type MapLayerState } from "../OsmWorkspaceMap";
import { LOCATIONS } from "../../lib/octoberZayedData";
import type { DashboardSharedProps } from "./types";
export function MapAndPinComparisonSection(props: DashboardSharedProps) {
  const { isAr, cardCls, inputCls, darkMode, compareMode, setCompareMode, activePinTarget, setActivePinTarget, pinAId, setPinAId, pinBId, setPinBId, searchQuery, setSearchQuery, layers, setLayers, resultA, resultB, distanceAB, filteredSearchLocations, setSelectedLocationId, lang, cityFilter, sectorId, selectedLocationId } = props;
  return (<>
        {/* ==================== SECTION 2 & 3: OPENSTREETMAP + PIN A VS PIN B ==================== */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={`lg:col-span-2 rounded-2xl border p-5 shadow-sm ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-extrabold text-[#1769AA]">
                  {isAr ? "2. خريطة OpenStreetMap التفاعلية" : "2. Interactive OpenStreetMap"}
                </span>
                <h2 className="text-lg font-black">
                  {isAr
                    ? "استكشاف الـ 47 موقعاً والمولات والمنافسين"
                    : "Explore 47 Locations, Malls & Competitors"}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    ["malls", isAr ? "المولات (16)" : "Malls (16)"],
                    ["districts", isAr ? "الأحياء والمحاور" : "Districts"],
                    ["priceTags", isAr ? "أسعار المتر" : "Price Tags"],
                    ["competitors", isAr ? "المنافسون" : "Competitors"],
                    ["units", isAr ? "الوحدات" : "Units"],
                  ] as [keyof MapLayerState, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                      layers[key]
                        ? "bg-[#0B2D5C] !text-white border-[#0B2D5C]"
                        : "opacity-60 border-slate-300"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 p-2.5 rounded-xl bg-slate-500/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareMode(!compareMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    compareMode ? "bg-[#16A34A] text-white" : "bg-slate-200 text-slate-800"
                  }`}
                >
                  {compareMode
                    ? isAr
                      ? "✓ وضع مقارنة موقعين (A vs B) مفعّل"
                      : "✓ Two-Location Compare (A vs B) ON"
                    : isAr
                    ? "تفعيل مقارنة موقعين"
                    : "Enable Compare Mode"}
                </button>
                {compareMode && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActivePinTarget("A")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                        activePinTarget === "A"
                          ? "bg-[#1769AA] text-white"
                          : "bg-white text-slate-700 border"
                      }`}
                    >
                      {isAr ? "تحديد دبوس A" : "Set Pin A"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePinTarget("B")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                        activePinTarget === "B"
                          ? "bg-[#16A34A] text-white"
                          : "bg-white text-slate-700 border"
                      }`}
                    >
                      {isAr ? "تحديد دبوس B" : "Set Pin B"}
                    </button>
                  </div>
                )}
              </div>
              <span className="text-xs font-bold opacity-80">
                {isAr
                  ? `المسافة بين A و B: ${distanceAB} كم`
                  : `Distance A ↔ B: ${distanceAB} km`}
              </span>
            </div>

            <OsmWorkspaceMap
              lang={lang}
              cityFilter={cityFilter}
              sectorId={sectorId}
              selectedLocationId={selectedLocationId}
              pinAId={pinAId}
              pinBId={pinBId}
              compareMode={compareMode}
              activePinTarget={activePinTarget}
              layers={layers}
              onSelectLocation={setSelectedLocationId}
              onSetPin={(pin, locId) => {
                if (pin === "A") setPinAId(locId);
                else setPinBId(locId);
              }}
            />
          </div>

          {/* SECTION 3: SIDE-BY-SIDE PIN A VS PIN B COMPARISON CARD */}
          <div className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between ${cardCls}`}>
            <div>
              <span className="text-xs font-extrabold text-[#16A34A]">
                {isAr ? "3. مقارنة موقعين جنباً إلى جنب" : "3. Side-by-Side Location Comparison"}
              </span>
              <h2 className="text-lg font-black mb-3">
                {isAr ? "دبوس A مقابل دبوس B" : "Pin A vs Pin B"}
              </h2>

              <div className="space-y-2.5 mb-4">
                <div>
                  <label className="text-xs font-extrabold text-[#1769AA]">
                    {isAr ? "الموقع الأول (Pin A)" : "Location A (Pin A)"}
                  </label>
                  <select
                    value={pinAId}
                    onChange={(e) => {
                      setPinAId(e.target.value);
                      setSelectedLocationId(e.target.value);
                    }}
                    className={`w-full mt-1 rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`}
                  >
                    {LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {isAr ? l.nameAr : l.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-extrabold text-[#16A34A]">
                    {isAr ? "الموقع الثاني (Pin B)" : "Location B (Pin B)"}
                  </label>
                  <select
                    value={pinBId}
                    onChange={(e) => {
                      setPinBId(e.target.value);
                      setSelectedLocationId(e.target.value);
                    }}
                    className={`w-full mt-1 rounded-xl border px-3 py-2 text-xs font-bold ${inputCls}`}
                  >
                    {LOCATIONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {isAr ? l.nameAr : l.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700">
                      <th className="py-2 text-start font-extrabold">{isAr ? "المعيار" : "Metric"}</th>
                      <th className="py-2 text-center font-black text-[#1769AA]">Pin A</th>
                      <th className="py-2 text-center font-black text-[#16A34A]">Pin B</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800">
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "إيجار المتر" : "Rent / m²"}</td>
                      <td className="py-2 text-center font-bold">
                        {resultA.location.rentPerSqmEgp.toLocaleString()}
                      </td>
                      <td className="py-2 text-center font-bold">
                        {resultB.location.rentPerSqmEgp.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "الإيراد الشهري" : "Monthly Rev."}</td>
                      <td className="py-2 text-center font-bold">
                        {resultA.expectedMonthlyRevenueEgp.toLocaleString()}
                      </td>
                      <td className="py-2 text-center font-bold">
                        {resultB.expectedMonthlyRevenueEgp.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "صافي الربح" : "Net Profit"}</td>
                      <td className="py-2 text-center font-black text-[#1769AA]">
                        {resultA.netMonthlyProfitEgp.toLocaleString()}
                      </td>
                      <td className="py-2 text-center font-black text-[#16A34A]">
                        {resultB.netMonthlyProfitEgp.toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "العائد السنوي" : "Annual ROI"}</td>
                      <td className="py-2 text-center font-bold">{resultA.annualRoiPercent}%</td>
                      <td className="py-2 text-center font-bold">{resultB.annualRoiPercent}%</td>
                    </tr>
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "الاسترداد" : "Payback"}</td>
                      <td className="py-2 text-center font-bold">
                        {resultA.breakEvenMonths ?? "—"}
                      </td>
                      <td className="py-2 text-center font-bold">
                        {resultB.breakEvenMonths ?? "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 font-bold">{isAr ? "التشبع التنافسي" : "Saturation"}</td>
                      <td className="py-2 text-center font-bold">
                        {resultA.location.competitionIndex}/100
                      </td>
                      <td className="py-2 text-center font-bold">
                        {resultB.location.competitionIndex}/100
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-[#0B2D5C] text-white text-xs font-bold">
              {isAr ? "الأفضل مالياً: " : "Financial Winner: "}
              <span className="text-emerald-300 font-black">
                {resultA.annualRoiPercent >= resultB.annualRoiPercent
                  ? isAr
                    ? resultA.location.nameAr
                    : resultA.location.nameEn
                  : isAr
                  ? resultB.location.nameAr
                  : resultB.location.nameEn}
              </span>
            </div>
          </div>
        </section>

  </>);
}
