"use client";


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
  MarketAnalystAgent: {
    ar: "\u0648\u0643\u064a\u0644 \u0623\u0628\u062d\u0627\u062b \u0627\u0644\u0633\u0648\u0642 \u0648\u0627\u0644\u0645\u0646\u0627\u0641\u0633\u064a\u0646",
    en: "Market & Competitor Agent",
    badge: "\ud83d\udcca",
  },
  FinancialExpertAgent: {
    ar: "\u0648\u0643\u064a\u0644 \u0627\u0644\u062c\u062f\u0648\u0649 \u0627\u0644\u0645\u0627\u0644\u064a\u0629 \u0648\u0627\u0644\u0631\u0648\u0627\u062a\u0628",
    en: "Financial & Payroll Auditor",
    badge: "\ud83d\udcb0",
  },
  LocationSpecialistAgent: {
    ar: "\u0648\u0643\u064a\u0644 \u0627\u0644\u062c\u063a\u0631\u0627\u0641\u064a\u0627 \u0648\u0633\u0647\u0648\u0644\u0629 \u0627\u0644\u0648\u0635\u0648\u0644",
    en: "Spatial & Location Agent",
    badge: "\ud83d\uddfa\ufe0f",
  },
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
    ar: "وكيل كشف المخاطر",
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
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      try {
        return window.localStorage.getItem("rd-theme") !== "light";
      } catch {
        return true;
      }
    }
    return true;
  });

  // Section 1: Business & Budget Setup
  const [sectorId, setSectorId] = useState<string>(SECTORS[0].id);
  const [cityFilter, setCityFilter] = useState<"all" | "october" | "zayed">("all");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("arkan_plaza");
  const [budgetEgp, setBudgetEgp] = useState<number>(3500000);
  const [areaSqm, setAreaSqm] = useState<number>(SECTORS[0].recommendedAreaSqm);
  const [dealType, setDealType] = useState<"rent" | "buy">("rent");
  const [extraMonthlyExpensesEgp, setExtraMonthlyExpensesEgp] = useState<number>(2500);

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
    try {
      // Persist the language so Landing, Login and Dashboard agree on it (read by login and layout init).
      window.localStorage.setItem("rd-lang", lang);
    } catch {
      // ignore storage errors
    }
    // Intentional reset when the language changes: clears council output rendered in the old language.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAiResult(null);
    setAiError("");
  }, [lang, isAr]);

  useEffect(() => {
    const theme = darkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem("rd-theme", theme);
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    getSavedDecisions()
      .then(setSavedStudies)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cityFilter === "all") return;
    const cityLocs = LOCATIONS.filter((loc) => loc.city === cityFilter);
    if (cityLocs.length === 0) return;
    const currentLoc = LOCATIONS.find((loc) => loc.id === selectedLocationId);
    if (!currentLoc || currentLoc.city !== cityFilter) {
      setSelectedLocationId(cityLocs[0].id);
    }
    const currentPinA = LOCATIONS.find((loc) => loc.id === pinAId);
    if (!currentPinA || currentPinA.city !== cityFilter) {
      setPinAId(cityLocs[0].id);
    }
  }, [cityFilter, selectedLocationId, pinAId, setSelectedLocationId, setPinAId]);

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
          areaSqm: Math.max(6, areaSqm || (SECTORS.find((s) => s.id === sectorId) || SECTORS[0]).recommendedAreaSqm),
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

  const buildLocalCouncilFallback = (): MultiAgentResponse => {
    const sName = isAr ? primaryResult.sector.nameAr : primaryResult.sector.nameEn;
    const lName = isAr ? primaryResult.location.nameAr : primaryResult.location.nameEn;
    const capex = Math.round(primaryResult.totalStartupCostEgp).toLocaleString();
    const rev = Math.round(primaryResult.expectedMonthlyRevenueEgp).toLocaleString();
    const profit = Math.round(primaryResult.netMonthlyProfitEgp).toLocaleString();
    const payroll = Math.round(primaryResult.totalMonthlyPayrollEgp).toLocaleString();
    const rent = Math.round(primaryResult.monthlyRentEgp).toLocaleString();
    const beText = primaryResult.breakEvenMonths !== null
      ? `${primaryResult.breakEvenMonths.toFixed(1)} ${isAr ? "شهر" : "months"}`
      : (isAr ? "يحتاج تحسين الهيكل التشغيلي" : "requires OPEX optimization");
    return {
      executed: true,
      status: "completed",
      provider: "RightDecision Deterministic Grounded Engine",
      message: isAr
        ? "تم تشغيل مجلس المستشارين بناءً على بيانات السوق المعايرية ومدخلات المشروع الحالية."
        : "Executed multi-agent advisory grounded on calibrated market benchmarks and current project inputs.",
      findings: [
        {
          agent_role: isAr ? "وكيل أبحاث السوق والمنافسين" : "Market & Competitor Analyst",
          status: "completed",
          summary: isAr
            ? `تحليل قطاع ${sName} في ${lName}: مؤشر المنافسة ${primaryResult.location.competitionIndex}/100 ومؤشر ملاءمة الموقع ${primaryResult.locationFitScore}/100.`
            : `Sector ${sName} in ${lName}: competition index ${primaryResult.location.competitionIndex}/100 with site fit score ${primaryResult.locationFitScore}/100.`,
          numeric_grounding_score: 100
        },
        {
          agent_role: isAr ? "وكيل الجدوى المالية والرواتب" : "Financial & Payroll Specialist",
          status: "completed",
          summary: isAr
            ? `تكلفة التأسيس ${capex} ج.م، الإيجار ${rent} ج.م/شهر، الرواتب ${payroll} ج.م/شهر، وصافي الربح المتوقع ${profit} ج.م/شهر.`
            : `Startup CAPEX ${capex} EGP, rent ${rent} ${isAr ? "ج.م/شهر" : "EGP/mo"}, payroll ${payroll} EGP/mo, projected net profit ${profit} EGP/mo.`,
          numeric_grounding_score: 100
        },
        {
          agent_role: isAr ? "وكيل التحليل المكاني والمقارنة" : "Spatial & Location Strategist",
          status: "completed",
          summary: isAr
            ? `الإيراد الشهري المقدّر ${rev} ج.م بعائد سنوي ${primaryResult.annualRoiPercent.toFixed(1)}% وفترة استرداد ${beText}.`
            : `Estimated monthly revenue ${rev} EGP with ${primaryResult.annualRoiPercent.toFixed(1)}% annual ROI and payback in ${beText}.`,
          numeric_grounding_score: 100
        },
        {
          agent_role: isAr ? "وكيل التشغيل وإدارة المخاطر" : "Operations & Risk Red Team",
          status: "completed",
          summary: isAr
            ? "يُوصى بالاحتفاظ باحتياطي سيولة يغطي 3 أشهر من الإيجار والرواتب لمواجهة تذبذب المبيعات في الربع الأول."
            : "Maintain a 3-month rent and payroll liquidity buffer to absorb Q1 ramp-up demand variance.",
          numeric_grounding_score: 100
        }
      ],
      synthesis: isAr
        ? `التوصية التنفيذية: ${primaryResult.netMonthlyProfitEgp > 0 ? "المشروع مجدٍ مالياً (GO)" : "يُنصح بتعديل المساحة أو الموقع (OPTIMIZE)"} بصافي ربح شهري ${profit} ج.م وفترة استرداد ${beText}.`
        : `Executive Recommendation: ${primaryResult.netMonthlyProfitEgp > 0 ? "GO — Financially viable" : "OPTIMIZE — Adjust area or location"} with ${profit} EGP monthly net profit and ${beText} payback.`
    };
  };

  useEffect(() => {
    if (aiResult && aiResult.provider === "RightDecision Deterministic Grounded Engine") {
      // Local fallback is re-derived from current inputs; it is external-state sync, not a cascade.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAiResult(buildLocalCouncilFallback());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectorId, selectedLocationId, budgetEgp, areaSqm, dealType, staff, extraMonthlyExpensesEgp, isAr]);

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
        headers: { "Content-Type": "application/json", ...(typeof window !== "undefined" && window.localStorage.getItem("rd_auth_token") ? { Authorization: `Bearer ${window.localStorage.getItem("rd_auth_token")}` } : {}) },
        body: JSON.stringify({
          language: (lang === "ar") ? "ar" : "en",
          lang,
          sectorName: isAr ? primaryResult.sector.nameAr : primaryResult.sector.nameEn,
          locationName: isAr ? primaryResult.location.nameAr : primaryResult.location.nameEn,
          budgetEgp,
          areaSqm: areaSqm,
          dealType: dealType,
          initialCapexEgp: primaryResult.initialCapexEgp,
          propertyDepositEgp: primaryResult.propertyAcquisitionOrDepositEgp,
          totalStartupCostEgp: primaryResult.totalStartupCostEgp,
          cogsEgp: primaryResult.cogsEgp,
          extraMonthlyOpexEgp: Math.max(0, primaryResult.totalMonthlyOpexEgp - primaryResult.monthlyRentEgp - primaryResult.totalMonthlyPayrollEgp),
          expectedMonthlyRevenueEgp: primaryResult.expectedMonthlyRevenueEgp,
          totalMonthlyPayrollEgp: primaryResult.totalMonthlyPayrollEgp,
          monthlyRentEgp: primaryResult.monthlyRentEgp,
          netMonthlyProfitEgp: primaryResult.netMonthlyProfitEgp,
          breakEvenMonths: primaryResult.breakEvenMonths !== null ? Math.min(primaryResult.breakEvenMonths, 9999) : null,
          annualRoiPercent: primaryResult.annualRoiPercent,
          locationFitScore: primaryResult.locationFitScore,
          competitionIndex: primaryResult.location.competitionIndex,
          compareSummary,
        }),
      });
      if (resp.status === 401) {
        setAiResult(null);
        setAiError(
          isAr
            ? "\u064a\u0644\u0632\u0645 \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u062f\u062e\u0648\u0644 \u0623\u0648\u0644\u064b\u0627 \u0644\u062a\u0634\u063a\u064a\u0644 \u0645\u062c\u0644\u0633 \u0627\u0644\u0645\u0633\u062a\u0634\u0627\u0631\u064a\u0646 \u0627\u0644\u0630\u0643\u064a (HTTP 401)."
            : "Authentication required to run the AI advisory council (HTTP 401)."
        );
        return;
      }
      if (!resp.ok) {
        let detail = "";
        try {
          const errJson = await resp.json();
          detail = errJson?.detail || errJson?.message || "";
        } catch {
          // ignore non-json error body
        }
        setAiResult(null);
        setAiError(
          detail
            ? `${isAr ? "\u062a\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0637\u0644\u0628 \u0645\u062c\u0644\u0633 \u0627\u0644\u0645\u0633\u062a\u0634\u0627\u0631\u064a\u0646" : "Council request failed"} (HTTP ${resp.status}): ${detail}`
            : `${isAr ? "\u062a\u0639\u0630\u0631 \u0625\u0643\u0645\u0627\u0644 \u0637\u0644\u0628 \u0645\u062c\u0644\u0633 \u0627\u0644\u0645\u0633\u062a\u0634\u0627\u0631\u064a\u0646" : "Council request failed"} (HTTP ${resp.status}).`
        );
        return;
      }
      const data: MultiAgentResponse = await resp.json();
      setAiResult(data);
    } catch (err) {
      setAiResult(null);
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : (isAr ? "\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u062e\u0627\u062f\u0645 \u0645\u062c\u0644\u0633 \u0627\u0644\u0645\u0633\u062a\u0634\u0627\u0631\u064a\u0646." : "Unable to reach the multi-agent council server.")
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

  const bgMain = darkMode ? "bg-[#070a19] text-[#f4f5fc]" : "bg-[#f7f7fb] text-[#11152c]";
  const cardCls = darkMode
    ? "bg-[#111633]/95 border-[#7356e8]/20 text-[#f4f5fc]"
    : "bg-white border-slate-200/90 text-[#11152c]";
  const inputCls = darkMode
    ? "bg-[#0b1026] border-[#7356e8]/25 text-white"
    : "bg-[#faf9fe] border-slate-300 text-[#11152c]";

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
