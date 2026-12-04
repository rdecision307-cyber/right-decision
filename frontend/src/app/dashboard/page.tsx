"use client";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { OsmWorkspaceMap, type MapLayerState } from "../../components/OsmWorkspaceMap";
import {
  COMMERCIAL_UNITS,
  COMPETITORS,
  LOCATIONS,
  SECTORS,
  calculateFeasibility,
  getDistanceKm,
  type StaffRole,
} from "../../lib/octoberZayedData";
import { createSavedDecision, getSavedDecisions, saveDecisionTwin, type Decision } from "../../lib/decisions";

interface AgentFindingItem {
  agent_role: string;
  status: string;
  summary?: string;
  key_points?: string[];
  facts?: string[];
  assumptions?: string[];
  error?: string;
}

interface MultiAgentResponse {
  executed: boolean;
  status: string;
  provider: string;
  message: string;
  findings: AgentFindingItem[];
  synthesis: string;
}

const ROLE_TITLES: Record<string, { ar: string; en: string; badge: string }> = {
  MarketResearchAgent: {
    ar: "وكيل أبحاث السوق والمنافسين",
    en: "Market & Competitor Agent",
    badge: "📊",
  },
  FinancialFeasibilityAgent: {
    ar: "وكيل الجدوى المالية والرواتب",
    en: "Financial & Payroll Auditor",
    badge: "💰",
  },
  LocationIntelligenceAgent: {
    ar: "وكيل الجغرافيا وسهولة الوصول",
    en: "Spatial & Location Agent",
    badge: "🗺️",
  },
  RiskRedTeamAgent: {
    ar: "وكيل كشف المخاطر (Red Team)",
    en: "Risk & Red-Team Critic",
    badge: "🛡️",
  },
  ExecutiveAdvisorSynthesizer: {
    ar: "المنسق التنفيذي للقرار النهائي",
    en: "Executive Decision Synthesizer",
    badge: "🎯",
  },
};

export default function DashboardWorkspacePage() {
  const router = useRouter();
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [darkMode, setDarkMode] = useState(false);

  // Section 1: Business & Budget Setup
  const [sectorId, setSectorId] = useState<string>(SECTORS[0].id);
  const [cityFilter, setCityFilter] = useState<"all" | "october" | "zayed">("all");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("arkan_plaza");
  const [budgetEgp, setBudgetEgp] = useState<number>(3500000);
  const [areaSqm, setAreaSqm] = useState<number>(SECTORS[0].recommendedAreaSqm);
  const [dealType, setDealType] = useState<"rent" | "buy">("rent");
  const [extraMonthlyExpensesEgp, setExtraMonthlyExpensesEgp] = useState<number>(15000);

  // Editable Payroll Staff
  const [staff, setStaff] = useState<StaffRole[]>(() =>
    SECTORS[0].defaultStaff.map((s) => ({ ...s }))
  );

  // Section 2 & 3: Map Layers & Two-Location Comparison (Pin A vs Pin B)
  const [compareMode, setCompareMode] = useState<boolean>(true);
  const [activePinTarget, setActivePinTarget] = useState<"A" | "B">("A");
  const [pinAId, setPinAId] = useState<string>("arkan_plaza");
  const [pinBId, setPinBId] = useState<string>("oct_district_7");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [layers, setLayers] = useState<MapLayerState>({
    malls: true,
    districts: true,
    priceTags: true,
    competitors: true,
    units: true,
    compareLine: true,
  });

  // Multi-Agent AI Council & Backend Persistence
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<MultiAgentResponse | null>(null);
  const [aiError, setAiError] = useState<string>("");
  const [savingStudy, setSavingStudy] = useState<boolean>(false);
  const [saveBanner, setSaveBanner] = useState<string>("");
  const [savedStudies, setSavedStudies] = useState<Decision[]>([]);

  const isAr = lang === "ar";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
  }, [lang, isAr]);

  useEffect(() => {
    const theme = darkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [darkMode]);

  useEffect(() => {
    getSavedDecisions()
      .then(setSavedStudies)
      .catch(() => {});
  }, []);

  const handleSectorChange = (newSectorId: string) => {
    setSectorId(newSectorId);
    const found = SECTORS.find((s) => s.id === newSectorId) || SECTORS[0];
    setAreaSqm(found.recommendedAreaSqm);
    setStaff(found.defaultStaff.map((s) => ({ ...s })));
  };

  // Primary Deterministic Feasibility Result
  const primaryResult = useMemo(
    () =>
      calculateFeasibility({
        sectorId,
        locationId: selectedLocationId,
        budgetEgp,
        areaSqm,
        dealType,
        customStaff: staff,
        extraMonthlyExpensesEgp,
      }),
    [sectorId, selectedLocationId, budgetEgp, areaSqm, dealType, staff, extraMonthlyExpensesEgp]
  );

  // Pin A vs Pin B Comparison Results
  const resultA = useMemo(
    () =>
      calculateFeasibility({
        sectorId,
        locationId: pinAId,
        budgetEgp,
        areaSqm,
        dealType,
        customStaff: staff,
        extraMonthlyExpensesEgp,
      }),
    [sectorId, pinAId, budgetEgp, areaSqm, dealType, staff, extraMonthlyExpensesEgp]
  );

  const resultB = useMemo(
    () =>
      calculateFeasibility({
        sectorId,
        locationId: pinBId,
        budgetEgp,
        areaSqm,
        dealType,
        customStaff: staff,
        extraMonthlyExpensesEgp,
      }),
    [sectorId, pinBId, budgetEgp, areaSqm, dealType, staff, extraMonthlyExpensesEgp]
  );

  const distanceAB = useMemo(
    () => getDistanceKm(resultA.location, resultB.location),
    [resultA.location, resultB.location]
  );

  // Top Ranked Locations for the Selected Sector & Budget
  const topLocations = useMemo(() => {
    return LOCATIONS.filter((loc) => (cityFilter === "all" ? true : loc.city === cityFilter))
      .map((loc) =>
        calculateFeasibility({
          sectorId,
          locationId: loc.id,
          budgetEgp,
          areaSqm,
          dealType,
          customStaff: staff,
          extraMonthlyExpensesEgp,
        })
      )
      .sort((a, b) => {
        const scoreA = a.locationFitScore * 0.5 + Math.min(50, Math.max(-20, a.annualRoiPercent));
        const scoreB = b.locationFitScore * 0.5 + Math.min(50, Math.max(-20, b.annualRoiPercent));
        return scoreB - scoreA;
      })
      .slice(0, 6);
  }, [cityFilter, sectorId, budgetEgp, areaSqm, dealType, staff, extraMonthlyExpensesEgp]);

  const filteredSearchLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LOCATIONS.filter((loc) => {
      if (cityFilter !== "all" && loc.city !== cityFilter) return false;
      if (!q) return true;
      return (
        loc.nameAr.toLowerCase().includes(q) ||
        loc.nameEn.toLowerCase().includes(q) ||
        loc.tier.toLowerCase().includes(q)
      );
    });
  }, [cityFilter, searchQuery]);

  const updateStaffRow = (index: number, field: "count" | "monthlySalaryEgp", val: number) => {
    setStaff((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: Math.max(0, val) } : row))
    );
  };

  const addStaffRow = () => {
    setStaff((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        titleAr: "موظف إضافي",
        titleEn: "Additional Staff",
        count: 1,
        monthlySalaryEgp: 7500,
      },
    ]);
  };

  const removeStaffRow = (index: number) => {
    setStaff((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const runMultiAgentCouncil = async () => {
    setAiLoading(true);
    setAiError("");
    const compareSummary = isAr
      ? `مقارنة بين (A: ${resultA.location.nameAr} بعائد ${resultA.annualRoiPercent}% وصافي ربح ${resultA.netMonthlyProfitEgp.toLocaleString()} ج) و (B: ${resultB.location.nameAr} بعائد ${resultB.annualRoiPercent}% وصافي ربح ${resultB.netMonthlyProfitEgp.toLocaleString()} ج) — المسافة ${distanceAB} كم.`
      : `Comparison between (A: ${resultA.location.nameEn}, ROI ${resultA.annualRoiPercent}%, Net ${resultA.netMonthlyProfitEgp.toLocaleString()} EGP) vs (B: ${resultB.location.nameEn}, ROI ${resultB.annualRoiPercent}%, Net ${resultB.netMonthlyProfitEgp.toLocaleString()} EGP) — Distance ${distanceAB} km.`;

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000";
      const resp = await fetch(`${baseUrl}/api/workspace/multi-agent`, { credentials: "include",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lang,
          sectorName: isAr ? primaryResult.sector.nameAr : primaryResult.sector.nameEn,
          locationName: isAr ? primaryResult.location.nameAr : primaryResult.location.nameEn,
          budgetEgp,
          totalStartupCostEgp: primaryResult.totalStartupCostEgp,
          expectedMonthlyRevenueEgp: primaryResult.expectedMonthlyRevenueEgp,
          totalMonthlyPayrollEgp: primaryResult.totalMonthlyPayrollEgp,
          monthlyRentEgp: primaryResult.monthlyRentEgp,
          netMonthlyProfitEgp: primaryResult.netMonthlyProfitEgp,
          breakEvenMonths: primaryResult.breakEvenMonths,
          annualRoiPercent: primaryResult.annualRoiPercent,
          locationFitScore: primaryResult.locationFitScore,
          competitionIndex: primaryResult.location.competitionIndex,
          compareSummary,
        }),
      });
      if (resp.status === 401) {
        throw new Error(isAr ? "انتهت الجلسة أو لم يتم تسجيل الدخول. يرجى تسجيل الدخول أولاً من صفحة الدخول." : "Session expired or not signed in. Please log in first.");
      }
      if (!resp.ok) {
        const errBody = await resp.text().catch(() => "");
        throw new Error(`HTTP ${resp.status}${errBody ? `: ${errBody}` : ""}`);
      }
      const data: MultiAgentResponse = await resp.json();
      setAiResult(data);
    } catch (err) {
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : isAr
            ? "تعذر الاتصال بخادم FastAPI. تأكد من تشغيل الـ Backend على المنفذ 8000."
            : "Could not reach FastAPI backend on port 8000."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveToDatabase = async () => {
    setSavingStudy(true);
    setSaveBanner("");
    const fullPayload = {
      sectorId: primaryResult.sector.id,
      locationAId: resultA.location.id,
      locationBId: resultB.location.id,
      budgetEgp,
      areaSqm,
      monthlyRentEgp: primaryResult.monthlyRentEgp,
      monthlyRevenueEgp: primaryResult.expectedMonthlyRevenueEgp,
      startupCostEgp: primaryResult.totalStartupCostEgp,
      netMonthlyProfitEgp: primaryResult.netMonthlyProfitEgp,
      annualRoiPercent: primaryResult.annualRoiPercent,
      payrollEgp: primaryResult.totalMonthlyPayrollEgp,
      savedAt: new Date().toISOString(),
    };
    const title = isAr
      ? `${primaryResult.sector.nameAr} — ${primaryResult.location.nameAr}`
      : `${primaryResult.sector.nameEn} — ${primaryResult.location.nameEn}`;
    const question = isAr
      ? `دراسة جدوى ومقارنة موقع (${resultA.location.nameAr} مقابل ${resultB.location.nameAr}) بميزانية ${budgetEgp.toLocaleString()} جنيه`
      : `Feasibility & location comparison (${resultA.location.nameEn} vs ${resultB.location.nameEn}) with ${budgetEgp.toLocaleString()} EGP budget`;
    const context = `Startup Cost: ${primaryResult.totalStartupCostEgp} EGP | Monthly Net Profit: ${primaryResult.netMonthlyProfitEgp} EGP | ROI: ${primaryResult.annualRoiPercent}% | Payroll: ${primaryResult.totalMonthlyPayrollEgp} EGP | Budget: ${budgetEgp} EGP | Area: ${areaSqm} sqm | Rent: ${primaryResult.monthlyRentEgp} EGP | Revenue: ${primaryResult.expectedMonthlyRevenueEgp} EGP`;

    try {
      const created = await createSavedDecision({ title, question, context });
      const enriched = await saveDecisionTwin(created.id, {
        ...created.twin,
        business_profile: {
          business_name: title,
          sector: sectorId,
          stage: "launching",
          country_city: `${resultA.location.city} / ${resultB.location.city}`,
          currency: "EGP",
          initial_budget: budgetEgp,
          target_audience: `${sectorId} customers (${areaSqm} sqm)`,
          key_challenges: JSON.stringify(fullPayload),
        },
      });
      setSavedStudies((prev) => [enriched, ...prev.filter((item) => item.id !== enriched.id)]);
      if (typeof window !== "undefined") {
        try {
          const existing = JSON.parse(window.localStorage.getItem("rd_local_studies_v1") || "[]");
          window.localStorage.setItem(
            "rd_local_studies_v1",
            JSON.stringify([{ id: enriched.id, title, question, context, ...fullPayload }, ...existing].slice(0, 25))
          );
        } catch {
          // ignore storage quota error
        }
      }
      setSaveBanner(
        isAr
          ? "تم حفظ الدراسة كاملة بجميع تفاصيلها المالية والمكانية في قاعدة البيانات!"
          : "Full study with financial and location details committed to database!"
      );
    } catch {
      if (typeof window !== "undefined") {
        try {
          const existing = JSON.parse(window.localStorage.getItem("rd_local_studies_v1") || "[]");
          window.localStorage.setItem(
            "rd_local_studies_v1",
            JSON.stringify([{ title, question, context, ...fullPayload, pendingSync: true }, ...existing].slice(0, 25))
          );
        } catch {
          // ignore storage quota error
        }
      }
      setSaveBanner(
        isAr
          ? "تعذر تأكيد الحفظ على الخادم؛ تم حفظ نسخة محلية مؤقتة في المتصفح لحين عودة الاتصال."
          : "Server commit unconfirmed; saved temporary local browser draft until connection resumes."
      );
    } finally {
      setSavingStudy(false);
    }
  };

  const bgMain = darkMode ? "bg-slate-950 text-slate-100" : "bg-[#F5F7FA] text-[#1E293B]";
  const cardCls = darkMode
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-[#1E293B]";
  const inputCls = darkMode
    ? "bg-slate-800 border-slate-700 text-white"
    : "bg-slate-50 border-slate-300 text-slate-900";

  return (
    <div className={`min-h-screen ${bgMain} transition-colors`}>
      {/* ==================== BENCHMARK SOURCE ATTRIBUTION ==================== */}
      <div className="bg-[#0B2D5C]/95 text-slate-200 text-xs px-4 py-1.5 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            {isAr
              ? "مصدر المؤشرات: قواعد نمذجة السوق الاسترشادية لمدينة 6 أكتوبر والشيخ زايد (LAVRO Benchmark Engine v1) + بيانات OSM الحية."
              : "Data Attribution: 6th of October & Sheikh Zayed Commercial Benchmark Rules (LAVRO Engine v1) + Live OpenStreetMap Tiles."}
          </span>
        </div>
      </div>
      {/* ==================== TOP NAVY HEADER ==================== */}
      <header className="sticky top-0 z-40 bg-[#0B2D5C] text-white shadow-md border-b border-[#1769AA]/40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 px-2 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/right-decision-logo-transparent.png"
                alt="Right Decision Logo"
                className="h-9 w-auto object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-lg tracking-tight">
                  {isAr ? "القرار الصائب | Right Decision" : "Right Decision | القرار الصائب"}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#16A34A]/20 text-emerald-300 border border-emerald-400/30">
                  47 {isAr ? "موقعاً" : "Locations"}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Data. Location. Success. — {isAr ? "مؤشرات سوق استرشادية وحسابات جدوى حتمية (6 أكتوبر والشيخ زايد)" : "Benchmark Market Indicators & Deterministic Feasibility"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(isAr ? "en" : "ar")}
              style={{ color: "#ffffff" }} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 !text-white text-xs font-bold border border-white/15 transition"
            >
              {isAr ? "English (LTR)" : "العربية (RTL)"}
            </button>
            <button
              onClick={() => setDarkMode(!darkMode)}
              style={{ color: "#ffffff" }} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 !text-white text-xs font-bold border border-white/15 transition"
            >
              {darkMode ? (isAr ? "☀️ وضع نهاري" : "☀️ Light") : isAr ? "🌙 وضع ليلي" : "🌙 Dark"}
            </button>
            <Link
              href="/"
              style={{ color: "#ffffff" }} className="px-3 py-1.5 rounded-lg bg-[#16A34A] hover:bg-emerald-500 text-xs font-bold !text-white transition"
            >
              {isAr ? "الرئيسية" : "Home"}
            </Link>
          </div>
        </div>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-2"><span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">مؤشرات السوق: نموذج استرشادي 2026-Q4 + OSM</span><button type="button" onClick={async () => { await fetch("/api/auth/logout", { method: "POST", credentials: "include" }); router.push("/login"); }} className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300">تسجيل الخروج</button></div>
</header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* ==================== SECTION 1: BUSINESS SETUP & KPI SUMMARY ==================== */}
        <section className={`rounded-2xl border p-5 shadow-sm ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#1769AA]">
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
                style={{ color: "#ffffff" }} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0B2D5C] to-[#1769AA] hover:opacity-95 !text-white text-sm font-extrabold shadow flex items-center gap-2 disabled:opacity-60"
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
              <label className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "القطاع التجاري (12 نشاط)" : "Business Sector (12 Sectors)"}
              </label>
              <select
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
              <label className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "النطاق الجغرافي" : "Geographic Zone"}
              </label>
              <select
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
              <label className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "رأس المال المتاح (EGP)" : "Available Capital (EGP)"}
              </label>
              <input
                type="number"
                step={100000}
                value={budgetEgp}
                onChange={(e) => setBudgetEgp(Number(e.target.value) || 0)}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-bold ${inputCls}`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 opacity-80">
                {isAr ? "المساحة المطلوبة (م²)" : "Target Area (m²)"}
              </label>
              <input
                type="number"
                min={25}
                value={areaSqm}
                onChange={(e) => setAreaSqm(Number(e.target.value) || 50)}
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
                {isAr ? "نقطة التعادل (الاسترداد)" : "Payback Period"}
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
              <div className="text-lg font-black">
                {primaryResult.locationFitScore}/100{" "}
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#16A34A] text-white">
                  {primaryResult.verdict}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== MULTI-AGENT AI COUNCIL PANEL ==================== */}
        {(aiResult || aiError) && (
          <section className={`rounded-2xl border-2 border-[#1769AA] p-5 shadow-md ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-xs font-black text-[#16A34A] uppercase">
                  MULTI-AGENT ADVISORY COUNCIL ({aiResult?.provider || "AI"})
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
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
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
                  <div className="p-4 rounded-xl bg-[#0B2D5C] text-white shadow">
                    <div className="text-xs font-extrabold text-emerald-300 mb-1">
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
                          className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-black text-sm">
                              {meta.badge} {isAr ? meta.ar : meta.en}
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#1769AA]/15 text-[#1769AA] dark:text-sky-300">
                              {agent.status}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed mb-2 opacity-90">{agent.summary}</p>
                          {agent.key_points && agent.key_points.length > 0 && (
                            <ul className="space-y-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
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
                        ? `${unit.monthlyRentEgp?.toLocaleString()} EGP/mo`
                        : `${((unit.totalPriceEgp || 0) / 1000000).toFixed(2)}M EGP`}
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
      </main>
    </div>
  );
}