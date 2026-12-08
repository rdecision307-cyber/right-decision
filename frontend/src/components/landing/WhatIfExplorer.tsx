"use client";

/**
 * What-If explorer on the landing page.
 *
 * Everything shown is computed, nothing is typed in:
 *   - the locations and sectors are the platform's benchmark dataset;
 *   - the ranking uses the platform's own location-fit formula with adjustable
 *     weights (defaults = the platform's weights, so untouched it reproduces the
 *     platform's scores exactly);
 *   - the money figures for the top pick come from `calculateFeasibility`.
 *
 * Loaded lazily (see LandingExperience) so the dataset stays out of the first
 * JS payload.
 */

import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { Language } from "../descent/content";
import {
  BENCHMARK_METADATA,
  LOCATIONS,
  SECTORS,
  calculateFeasibility,
  type CommercialLocation,
} from "../../lib/octoberZayedData";
import {
  PLATFORM_EMPHASIS,
  PLATFORM_WEIGHTS,
  emphasisShares,
  rankLocations,
  weightsFromEmphasis,
  type FitWeights,
} from "./whatif-engine";
import "./landing-ui.css";

type City = "all" | CommercialLocation["city"];
type Factor = keyof FitWeights;

const TOP_ROWS = 8;

/** Fill percentage for a range input, exposed to CSS as --p. */
const fill = (value: number, min: number, max: number): CSSProperties =>
  ({ "--p": `${max > min ? ((value - min) / (max - min)) * 100 : 0}%` }) as CSSProperties;

const COPY = {
  en: {
    sector: "Business sector",
    area: "Area",
    areas: { all: "Both cities", october: "6th of October", zayed: "Sheikh Zayed" } as Record<City, string>,
    matters: "What matters most",
    factors: { footfall: "Foot traffic", accessibility: "Accessibility", lowCompetition: "Low competition" } as Record<Factor, string>,
    share: (n: number) => `${n}% of the weighting`,
    reset: "Platform default",
    hint: (w: string) => `Starting point is the platform’s own weighting (${w}), shown here as shares of the total.`,
    budget: "Startup budget",
    egp: "EGP",
    topPick: "Top pick",
    fit: "Fit score",
    same: (name: string) => `Same as the platform default: ${name}`,
    changed: (name: string) => `Different from the platform default (${name})`,
    kpiNote: (area: number) =>
      `Figures come from the platform’s feasibility model, using this sector’s default area (${area} m²), default staffing and a rental deal.`,
    kpi: { startup: "Startup cost", revenue: "Monthly revenue", profit: "Net monthly profit", breakeven: "Break-even" },
    months: (n: number) => `${n} months`,
    notReached: "Not reached",
    verdict: { GO: "Go", REVISE: "Revise", HIGH_RISK: "High risk" } as Record<string, string>,
    ranking: "Ranking",
    moved: (n: number) => (n > 0 ? `Up ${n} from the platform ranking` : n < 0 ? `Down ${-n} from the platform ranking` : "Same position as the platform ranking"),
    types: { mall: "Mall", district: "District", corridor: "Corridor" } as Record<string, string>,
    cities: { october: "6th of October", zayed: "Sheikh Zayed" } as Record<string, string>,
    tier: "Tier",
    notice: (date: string) =>
      `Location scores are internal benchmark estimates for comparing scenarios (as of ${date}). They are not live point-of-sale data.`,
    live: (name: string, changed: boolean) => `Top pick: ${name}. ${changed ? "Different from the platform default." : "Same as the platform default."}`,
  },
  ar: {
    sector: "قطاع النشاط",
    area: "المنطقة",
    areas: { all: "المدينتان", october: "6 أكتوبر", zayed: "الشيخ زايد" } as Record<City, string>,
    matters: "ما الأهم بالنسبة لك",
    factors: { footfall: "حركة المشاة", accessibility: "سهولة الوصول", lowCompetition: "قلة المنافسة" } as Record<Factor, string>,
    share: (n: number) => `${n}% من الوزن`,
    reset: "الوضع الافتراضي للمنصة",
    hint: (w: string) => `نقطة البداية هي وزن المنصة نفسه (${w})، معروضًا هنا كنسب من الإجمالي.`,
    budget: "ميزانية التأسيس",
    egp: "ج.م",
    topPick: "الاختيار الأول",
    fit: "درجة الملاءمة",
    same: (name: string) => `نفس اختيار المنصة الافتراضي: ${name}`,
    changed: (name: string) => `يختلف عن اختيار المنصة الافتراضي (${name})`,
    kpiNote: (area: number) =>
      `الأرقام من نموذج الجدوى في المنصة، بالمساحة المحددة (${area} م²) وتوظيفه الافتراضي وبصيغة إيجار.`,
    kpi: { startup: "تكلفة التأسيس", revenue: "الإيراد الشهري", profit: "صافي الربح الشهري", breakeven: "نقطة التعادل" },
    months: (n: number) => `${n} شهرًا`,
    notReached: "لا تتحقق",
    verdict: { GO: "مناسب للتنفيذ", REVISE: "يحتاج مراجعة", HIGH_RISK: "مخاطرة عالية" } as Record<string, string>,
    ranking: "الترتيب",
    moved: (n: number) => (n > 0 ? `صعد ${n} عن ترتيب المنصة` : n < 0 ? `نزل ${-n} عن ترتيب المنصة` : "نفس موضعه في ترتيب المنصة"),
    types: { mall: "مول", district: "حي", corridor: "محور" } as Record<string, string>,
    cities: { october: "6 أكتوبر", zayed: "الشيخ زايد" } as Record<string, string>,
    tier: "الفئة",
    notice: (date: string) =>
      `درجات المواقع تقديرات مرجعية داخلية لمقارنة السيناريوهات (حتى \u2066${date}\u2069). وهي ليست بيانات نقاط بيع حيّة.`,
    live: (name: string, changed: boolean) => `الاختيار الأول: ${name}. ${changed ? "يختلف عن الاختيار الافتراضي للمنصة." : "نفس الاختيار الافتراضي للمنصة."}`,
  },
} as const;


const STEP = 5_000;
const roundUp = (n: number) => Math.ceil(n / STEP) * STEP;
const roundDown = (n: number) => Math.floor(n / STEP) * STEP;

/** Slider range and default for the budget, derived from the startup cost of every candidate location. */
function computeBudgetRange(pool: readonly CommercialLocation[], sectorId: string, areaSqm: number) {
  const sector = SECTORS.find((s) => s.id === sectorId) ?? SECTORS[0];
  const costs = pool
    .map(
      (l) =>
        calculateFeasibility({
          sectorId,
          locationId: l.id,
          budgetEgp: 0,
          areaSqm,
          dealType: "rent",
          customStaff: sector.defaultStaff,
          extraMonthlyExpensesEgp: 0,
        }).totalStartupCostEgp
    )
    .sort((a, b) => a - b);
  const median = costs[Math.floor(costs.length / 2)];
  const min = roundDown(costs[0] * 0.7);
  const max = roundUp(costs[costs.length - 1] * 1.4);
  return { min, max, fallback: Math.min(max, Math.max(min, roundUp(median * 1.1))) };
}

export function WhatIfExplorer({ language }: { language: Language }) {
  const isAr = language === "ar";
  const t = COPY[language];
  const nf = useMemo(
    () => new Intl.NumberFormat(isAr ? "ar-EG-u-nu-latn" : "en-US", { maximumFractionDigits: 0 }),
    [isAr]
  );

  const [sectorId, setSectorId] = useState(SECTORS[0].id);
  const [areaSqm, setAreaSqm] = useState(8);
  const [city, setCity] = useState<City>("all");
  const [emphasis, setEmphasis] = useState<FitWeights>({ ...PLATFORM_EMPHASIS });
  const [budgetOverride, setBudgetOverride] = useState<number | null>(null);

  const sector = SECTORS.find((s) => s.id === sectorId) ?? SECTORS[0];
  const pool = useMemo(() => (city === "all" ? LOCATIONS : LOCATIONS.filter((l) => l.city === city)), [city]);

  const weights = useMemo(() => weightsFromEmphasis(emphasis), [emphasis]);
  const shares = useMemo(() => emphasisShares(emphasis), [emphasis]);
  const ranked = useMemo(() => rankLocations(pool, sectorId, weights), [pool, sectorId, weights]);
  const atDefault =
    emphasis.footfall === PLATFORM_EMPHASIS.footfall &&
    emphasis.accessibility === PLATFORM_EMPHASIS.accessibility &&
    emphasis.lowCompetition === PLATFORM_EMPHASIS.lowCompetition;

  const top = ranked[0];
  const platformTop = ranked.find((r) => r.platformRank === 1) ?? top;
  const changed = top.location.id !== platformTop.location.id;

  const feasibilityFor = (locationId: string, budgetEgp: number) =>
    calculateFeasibility({
      sectorId,
      locationId,
      budgetEgp,
      areaSqm,
      dealType: "rent",
      customStaff: sector.defaultStaff,
      extraMonthlyExpensesEgp: 0,
    });

  // The budget slider's range and default come from the data: startup cost across the candidate pool.
  const budgetRange = useMemo(() => computeBudgetRange(pool, sectorId, areaSqm), [pool, sectorId, areaSqm]);

  const budget = Math.min(budgetRange.max, Math.max(budgetRange.min, budgetOverride ?? budgetRange.fallback));
  const fz = feasibilityFor(top.location.id, budget);

  const name = (l: CommercialLocation) => (isAr ? l.nameAr : l.nameEn);
  const money = (n: number) => `${nf.format(n)} ${t.egp}`;
  const setFactor = (key: Factor, value: number) => setEmphasis((prev) => ({ ...prev, [key]: value }));
  const rows = ranked.slice(0, TOP_ROWS);
  const verdictClass = fz.verdict === "GO" ? "is-go" : fz.verdict === "REVISE" ? "is-revise" : "is-risk";

  return (
    <div className="rdl-whatif">
      <div className="rdl-controls">
        <div className="rdl-field">
          <label htmlFor="rdl-sector">{t.sector}</label>
          <select
            id="rdl-sector"
            value={sectorId}
            onChange={(e) => {
              setSectorId(e.target.value);
              setBudgetOverride(null);
            }}
          >
            {SECTORS.map((s) => (
              <option key={s.id} value={s.id}>
                {isAr ? s.nameAr : s.nameEn}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="rdl-field rdl-segment">
          <legend>{t.area}</legend>
          <div role="radiogroup" aria-label={t.area}>
            {(["all", "october", "zayed"] as City[]).map((c) => (
              <label key={c} className={city === c ? "is-on" : ""}>
                <input
                  type="radio"
                  name="rdl-city"
                  value={c}
                  checked={city === c}
                  onChange={() => {
                    setCity(c);
                    setBudgetOverride(null);
                  }}
                />
                {t.areas[c]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rdl-field rdl-weights">
          <legend>{t.matters}</legend>
          {(["footfall", "accessibility", "lowCompetition"] as Factor[]).map((key) => (
            <div className="rdl-slider" key={key}>
              <div className="rdl-slider-head">
                <label htmlFor={`rdl-w-${key}`}>{t.factors[key]}</label>
                <strong>{shares[key]}%</strong>
              </div>
              <input
                id={`rdl-w-${key}`}
                type="range"
                min={0}
                max={100}
                step={5}
                value={emphasis[key]}
                style={fill(emphasis[key], 0, 100)}
                aria-valuetext={t.share(shares[key])}
                onChange={(e) => setFactor(key, Number(e.target.value))}
              />
            </div>
          ))}
          <p className="rdl-hint">
            {t.hint(
              [PLATFORM_WEIGHTS.footfall, PLATFORM_WEIGHTS.accessibility, PLATFORM_WEIGHTS.lowCompetition].join(" · ")
            )}
          </p>
          <button type="button" className="rdl-reset" onClick={() => setEmphasis({ ...PLATFORM_EMPHASIS })} disabled={atDefault}>
            {t.reset}
          </button>
        </fieldset>

        <div className="rdl-field">
          <div className="rdl-slider-head">
            <label htmlFor="rdl-budget">{t.budget}</label>
            <strong>{money(budget)}</strong>
          </div>
          <input
            id="rdl-budget"
            type="range"
            min={budgetRange.min}
            max={budgetRange.max}
            step={STEP}
            value={budget}
            style={fill(budget, budgetRange.min, budgetRange.max)}
            aria-valuetext={money(budget)}
            onChange={(e) => setBudgetOverride(Number(e.target.value))}
          />
          <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid var(--line)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px", gap: "8px" }}>
              <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--muted)" }}>
                {t.sector === "قطاع النشاط" ? "المساحة المطلوبة (م²)" : "Required Area (m²)"}
              </span>
              <span style={{ fontSize: "15px", fontWeight: 800, color: "var(--ink)", direction: "ltr" }}>
                {areaSqm} {t.sector === "قطاع النشاط" ? "م²" : "m²"}
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={400}
              step={2}
              value={areaSqm}
              onChange={(e) => setAreaSqm(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#16A34A", cursor: "pointer" }}
            />
          </div>
        </div>
      </div>

      <div className="rdl-board">
        <p className="rdl-sr" aria-live="polite">
          {t.live(name(top.location), changed)}
        </p>

        <div className="rdl-top">
          <div className="rdl-top-head">
            <span className="rdl-chip-label">{t.topPick}</span>
            <span className={`rdl-pill ${changed ? "is-changed" : "is-same"}`}>
              {changed ? t.changed(name(platformTop.location)) : t.same(name(platformTop.location))}
            </span>
          </div>
          <h3>{name(top.location)}</h3>
          <p className="rdl-meta">
            {t.cities[top.location.city]} · {t.types[top.location.type]} · {t.tier} {top.location.tier}
          </p>
          <div className="rdl-fit">
            <span>{t.fit}</span>
            <strong>{top.score}</strong>
          </div>

          <dl className="rdl-kpis">
            <div>
              <dt>{t.kpi.startup}</dt>
              <dd>{money(fz.totalStartupCostEgp)}</dd>
            </div>
            <div>
              <dt>{t.kpi.revenue}</dt>
              <dd>{money(fz.expectedMonthlyRevenueEgp)}</dd>
            </div>
            <div>
              <dt>{t.kpi.profit}</dt>
              <dd>{money(fz.netMonthlyProfitEgp)}</dd>
            </div>
            <div>
              <dt>{t.kpi.breakeven}</dt>
              <dd>{fz.breakEvenMonths === null ? t.notReached : t.months(fz.breakEvenMonths)}</dd>
            </div>
          </dl>
          <p className={`rdl-verdict ${verdictClass}`}>{t.verdict[fz.verdict]}</p>
          <p className="rdl-kpi-note">{t.kpiNote(areaSqm)}</p>
        </div>

        <ol className="rdl-rank" aria-label={t.ranking}>
          {rows.map((r) => (
            <li key={r.location.id} className={r.rank === 1 ? "is-first" : ""}>
              <span className="rdl-rank-n">{r.rank}</span>
              <div className="rdl-rank-info">
                <strong>{name(r.location)}</strong>
                <div className="rdl-bar" aria-hidden="true">
                  <i style={{ inlineSize: `${r.score}%` }} />
                </div>
              </div>
              <span className="rdl-rank-score">{r.score}</span>
              <span
                className={`rdl-move ${r.movement > 0 ? "is-up" : r.movement < 0 ? "is-down" : ""}`}
                title={t.moved(r.movement)}
              >
                <span aria-hidden="true">{r.movement > 0 ? `▲${r.movement}` : r.movement < 0 ? `▼${-r.movement}` : "–"}</span>
                <span className="rdl-sr">{t.moved(r.movement)}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <p className="rdl-notice">{t.notice(BENCHMARK_METADATA.asOfDate)}</p>
    </div>
  );
}
