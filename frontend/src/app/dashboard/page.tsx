"use client";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { type MapLayerState } from "../../components/OsmWorkspaceMap";
import { DashboardHeader } from "../../components/dashboard/DashboardHeader";
import { BusinessSetupAndKpisSection } from "../../components/dashboard/BusinessSetupAndKpisSection";
import { MultiAgentCouncilSection } from "../../components/dashboard/MultiAgentCouncilSection";
import { MapAndPinComparisonSection } from "../../components/dashboard/MapAndPinComparisonSection";
import { FeasibilityAndPayrollSection } from "../../components/dashboard/FeasibilityAndPayrollSection";
import { MarketIntelligenceDirectoriesSection } from "../../components/dashboard/MarketIntelligenceDirectoriesSection";
import type { DashboardSharedProps, MultiAgentResponse } from "../../components/dashboard/types";
import {
  LOCATIONS,
  SECTORS,
  calculateFeasibility,
  getDistanceKm,
  type StaffRole,
} from "../../lib/octoberZayedData";
import { createSavedDecision, getSavedDecisions, saveDecisionTwin, type Decision } from "../../lib/decisions";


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

  const sharedProps: DashboardSharedProps = {
    lang,
    setLang,
    darkMode,
    setDarkMode,
    isAr,
    cardCls,
    inputCls,
    sectorId,
    handleSectorChange,
    cityFilter,
    setCityFilter,
    selectedLocationId,
    setSelectedLocationId,
    budgetEgp,
    setBudgetEgp,
    areaSqm,
    setAreaSqm,
    dealType,
    setDealType,
    extraMonthlyExpensesEgp,
    setExtraMonthlyExpensesEgp,
    staff,
    updateStaffRow,
    addStaffRow,
    removeStaffRow,
    compareMode,
    setCompareMode,
    activePinTarget,
    setActivePinTarget,
    pinAId,
    setPinAId,
    pinBId,
    setPinBId,
    searchQuery,
    setSearchQuery,
    layers,
    setLayers,
    aiLoading,
    aiResult,
    aiError,
    runMultiAgentCouncil,
    savingStudy,
    saveBanner,
    savedStudies,
    handleSaveToDatabase,
    primaryResult,
    resultA,
    resultB,
    distanceAB,
    topLocations,
    filteredSearchLocations,
    roleTitles: ROLE_TITLES,
  };

  return (
    <div className={`min-h-screen ${bgMain} transition-colors`}>
      <DashboardHeader {...sharedProps} />
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <BusinessSetupAndKpisSection {...sharedProps} />
        <MultiAgentCouncilSection {...sharedProps} />
        <MapAndPinComparisonSection {...sharedProps} />
        <FeasibilityAndPayrollSection {...sharedProps} />
        <MarketIntelligenceDirectoriesSection {...sharedProps} />
      </main>
    </div>
  );
}
