"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { LOCATIONS, SECTORS } from "../../lib/octoberZayedData";
import type { Language } from "../descent/content";
import { runWhatIfSimulation, type WhatIfWeights } from "./whatif-engine";
import "./landing-ui.css";

interface WhatIfExplorerProps {
  language: Language;
}

export function WhatIfExplorer({ language }: WhatIfExplorerProps) {
  const isAr = language === "ar";
  const [sectorId, setSectorId] = useState<string>(SECTORS[0]?.id || "specialty_cafe");
  const [cityFilter, setCityFilter] = useState<"all" | "october" | "zayed">("all");
  const [budgetEgp, setBudgetEgp] = useState<number>(1500000);
  const [weights, setWeights] = useState<WhatIfWeights>({
    location: 40,
    roi: 35,
    resilience: 25,
  });

  const selectedSector = useMemo(
    () => SECTORS.find((s) => s.id === sectorId) || SECTORS[0],
    [sectorId]
  );

  const ranked = useMemo(
    () =>
      runWhatIfSimulation({
        sectorId: selectedSector.id,
        cityFilter,
        budgetEgp,
        areaSqm: selectedSector.recommendedAreaSqm,
        weights,
      }).slice(0, 5),
    [selectedSector, cityFilter, budgetEgp, weights]
  );

  const formatEgp = (val: number) =>
    new Intl.NumberFormat(isAr ? "ar-EG" : "en-US", {
      maximumFractionDigits: 0,
    }).format(val);

  const verdictLabel = (verdict: "GO" | "REVISE" | "HIGH_RISK") => {
    if (verdict === "GO") return isAr ? "موصى به (GO)" : "GO";
    if (verdict === "REVISE") return isAr ? "يحتاج مراجعة" : "REVISE";
    return isAr ? "مخاطرة عالية" : "HIGH RISK";
  };

  return (
    <div className={`rd-whatif-shell ${isAr ? "rtl" : ""}`} dir={isAr ? "rtl" : "ltr"}>
      <div className="rd-whatif-controls">
        <div className="rd-whatif-field">
          <label htmlFor="rd-sector-select">
            {isAr ? "القطاع التجاري" : "Business Sector"}
          </label>
          <select
            id="rd-sector-select"
            value={sectorId}
            onChange={(e) => setSectorId(e.target.value)}
            className="rd-whatif-select"
          >
            {SECTORS.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {isAr ? sec.nameAr : sec.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="rd-whatif-row-2">
          <div className="rd-whatif-field">
            <label>{isAr ? "نطاق المدينة" : "City Scope"}</label>
            <div className="rd-whatif-pills" role="group">
              {(
                [
                  ["all", isAr ? "الكل" : "All"],
                  ["october", isAr ? "6 أكتوبر" : "6th of Oct"],
                  ["zayed", isAr ? "الشيخ زايد" : "El Sheikh Zayed"],
                ] as const
              ).map(([val, text]) => (
                <button
                  key={val}
                  type="button"
                  className={`rd-whatif-pill ${cityFilter === val ? "active" : ""}`}
                  onClick={() => setCityFilter(val)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          <div className="rd-whatif-field">
            <label htmlFor="rd-budget-select">
              {isAr ? "الميزانية التأسيسية (ج.م)" : "Startup Budget (EGP)"}
            </label>
            <select
              id="rd-budget-select"
              value={budgetEgp}
              onChange={(e) => setBudgetEgp(Number(e.target.value))}
              className="rd-whatif-select"
            >
              <option value={800000}>{formatEgp(800000)} {isAr ? "ج.م" : "EGP"}</option>
              <option value={1500000}>{formatEgp(1500000)} {isAr ? "ج.م" : "EGP"}</option>
              <option value={2500000}>{formatEgp(2500000)} {isAr ? "ج.م" : "EGP"}</option>
              <option value={4000000}>{formatEgp(4000000)} {isAr ? "ج.م" : "EGP"}</option>
              <option value={6500000}>{formatEgp(6500000)} {isAr ? "ج.م" : "EGP"}</option>
            </select>
          </div>
        </div>

        <div className="rd-whatif-sliders">
          {(
            [
              ["location", isAr ? "ملاءمة الموقع وكثافة الحركة" : "Location Fit & Foot Traffic"],
              ["roi", isAr ? "العائد المالي وفترة الاسترداد" : "Financial ROI & Payback"],
              ["resilience", isAr ? "مرونة المخاطر والإيجار" : "Risk & Rent Resilience"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="rd-whatif-slider">
              <div className="rd-whatif-slider-head">
                <span>{label}</span>
                <strong>{weights[key]}%</strong>
              </div>
              <input
                type="range"
                min={10}
                max={80}
                value={weights[key]}
                onChange={(e) =>
                  setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                }
              />
            </label>
          ))}
        </div>

        <div className="rd-whatif-footnote">
          <span>
            {isAr
              ? `يتم تقييم ${LOCATIONS.length} موقعاً حقيقياً بمساحة قياسية ${selectedSector.recommendedAreaSqm} م²`
              : `Evaluating ${LOCATIONS.length} real zones at ${selectedSector.recommendedAreaSqm} sqm benchmark`}
          </span>
          <Link href="/dashboard" className="rd-whatif-cta">
            {isAr ? "اختبر في لوحة التحليل الكاملة ←" : "Simulate in Full Workspace →"}
          </Link>
        </div>
      </div>

      <div className="rd-whatif-board">
        {ranked.map((item, idx) => (
          <div
            key={item.location.id}
            className={`rd-whatif-card ${idx === 0 ? "winner" : ""}`}
          >
            <div className="rd-whatif-rank">#{idx + 1}</div>
            <div className="rd-whatif-body">
              <div className="rd-whatif-top">
                <div>
                  <strong>{isAr ? item.location.nameAr : item.location.nameEn}</strong>
                  <small>
                    {item.location.city === "zayed"
                      ? isAr
                        ? "الشيخ زايد"
                        : "El Sheikh Zayed"
                      : isAr
                      ? "6 أكتوبر"
                      : "6th of October"}{" "}
                    · {isAr ? "فئة" : "Tier"} {item.location.tier}
                  </small>
                </div>
                <span className={`rd-whatif-badge verdict-${item.feasibility.verdict.toLowerCase()}`}>
                  {verdictLabel(item.feasibility.verdict)}
                </span>
              </div>

              <div className="rd-whatif-track">
                <div
                  className="rd-whatif-fill"
                  style={{ width: `${Math.min(100, item.compositeScore)}%` }}
                />
              </div>

              <div className="rd-whatif-metrics">
                <span>
                  {isAr ? "صافي شهري:" : "Net/mo:"}{" "}
                  <b>
                    {formatEgp(item.feasibility.netMonthlyProfitEgp)} {isAr ? "ج.م" : "EGP"}
                  </b>
                </span>
                <span>
                  {isAr ? "العائد السنوي:" : "ROI:"} <b>{item.feasibility.annualRoiPercent}%</b>
                </span>
                <span>
                  {isAr ? "الاسترداد:" : "Payback:"}{" "}
                  <b>
                    {item.feasibility.breakEvenMonths
                      ? `${item.feasibility.breakEvenMonths} ${isAr ? "شهر" : "mo"}`
                      : "—"}
                  </b>
                </span>
              </div>
            </div>
            <div className="rd-whatif-score">{item.compositeScore}</div>
          </div>
        ))}
      </div>
    </div>
  );
}