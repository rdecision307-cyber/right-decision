"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DecisionGlobe } from "./DecisionGlobe";
import { ThemeToggle } from "./ThemeToggle";

type Language = "en" | "ar";

const AGENTS = [
  {
    id: "MarketResearchAgent",
    code: "01",
    badge: "📊",
    nameEn: "Market & Competitor Agent",
    nameAr: "وكيل أبحاث السوق والمنافسين",
    roleEn: "Evaluates demand density, competitor saturation, and pricing corridors.",
    roleAr: "يقيّم كثافة الطلب وتشبع المنافسين ونطاقات التسعير.",
    groundingEn: "Separates verified market benchmarks from unverified demand assumptions.",
    groundingAr: "يفصل مؤشرات السوق الموثقة عن افتراضات الطلب غير المؤكدة.",
  },
  {
    id: "FinancialFeasibilityAgent",
    code: "02",
    badge: "💰",
    nameEn: "Financial & Payroll Auditor",
    nameAr: "وكيل الجدوى المالية والرواتب",
    roleEn: "Audits CapEx, rent-to-revenue ratios, payroll load, and break-even timelines.",
    roleAr: "يدقّق رأس المال التأسيسي ونسبة الإيجار للإيرادات والرواتب ونقطة التعادل.",
    groundingEn: "Enforces deterministic math — zero fabricated financial projections.",
    groundingAr: "يلتزم بالحسابات الحتمية — دون أي أرقام مالية مختلقة.",
  },
  {
    id: "LocationIntelligenceAgent",
    code: "03",
    badge: "🗺️",
    nameEn: "Spatial & Location Agent",
    nameAr: "وكيل الجغرافيا وسهولة الوصول",
    roleEn: "Scores foot-traffic hubs, accessibility, commercial fit, and Pin A vs Pin B.",
    roleAr: "يقيّم محاور الحركة وسهولة الوصول وملاءمة الموقع ومقارنة A مقابل B.",
    groundingEn: "Cross-references OpenStreetMap geometry with commercial zone tiers.",
    groundingAr: "يربط إحداثيات OpenStreetMap بتصنيفات المناطق التجارية.",
  },
  {
    id: "RiskRedTeamAgent",
    code: "04",
    badge: "🛡️",
    nameEn: "Risk & Red-Team Critic",
    nameAr: "وكيل كشف المخاطر (Red Team)",
    roleEn: "Challenges fragile assumptions, capital deficits, and operational bottlenecks.",
    roleAr: "يتحدى الافتراضات الهشة وعجز السيولة ونقاط الاختناق التشغيلية.",
    groundingEn: "Flags severity/likelihood pairs and requires concrete mitigations.",
    groundingAr: "يرصد شدة المخاطر واحتماليتها ويطلب خطط تخفيف واضحة.",
  },
  {
    id: "ExecutiveAdvisorSynthesizer",
    code: "05",
    badge: "🎯",
    nameEn: "Executive Decision Synthesizer",
    nameAr: "المنسق التنفيذي للقرار النهائي",
    roleEn: "Synthesizes all four specialist lenses into a single accountable recommendation.",
    roleAr: "يدمج تقارير الوكلاء الأربعة في توصية تنفيذية موحدة وقابلة للمساءلة.",
    groundingEn: "Produces auditable rationale linked directly to decision twin evidence.",
    groundingAr: "يقدّم مبررات قابلة للمراجعة مرتبطة مباشرة بأدلة التوأم الرقمي.",
  },
] as const;

const TWIN_STAGES = [
  {
    id: "objectives",
    step: "01",
    en: "Objectives & Constraints",
    ar: "الأهداف والقيود",
    descEn: "Lock hard capital limits, target ROI thresholds, and operational boundaries before scoring.",
    descAr: "تحديد سقف رأس المال وعوائد الاستثمار المستهدفة والقيود التشغيلية قبل التقييم.",
  },
  {
    id: "assumptions",
    step: "02",
    en: "Assumptions Ledger",
    ar: "سجل الافتراضات",
    descEn: "Every forecast rests on explicit assumptions tagged as Verified, Unverified, or Challenged.",
    descAr: "كل توقع يرتكز على افتراضات صريحة مصنفة إلى: موثقة أو غير موثقة أو محل تحدٍ.",
  },
  {
    id: "redteam",
    step: "03",
    en: "Red-Team Stress Test",
    ar: "الفحص النقدي (Red Team)",
    descEn: "Adversarial checks expose blind spots, hidden fixed costs, and single-point dependencies.",
    descAr: "اختبارات نقدية تكشف النقاط العمياء والتكاليف المخفية والاعتماد المفرط على فرضية واحدة.",
  },
  {
    id: "simulation",
    step: "04",
    en: "Sensitivity & Scenarios",
    ar: "المحاكاة والسيناريوهات",
    descEn: "Compare Best, Base, and Worst cases alongside dynamic criteria weight overrides.",
    descAr: "مقارنة أفضل وأسوأ وأرجح السيناريوهات مع تعديل أوزان المعايير لحظياً.",
  },
  {
    id: "outcome",
    step: "05",
    en: "Outcome & Memory",
    ar: "النتائج والذاكرة المؤسسية",
    descEn: "Record real-world outcomes against expectations so every future decision gets smarter.",
    descAr: "توثيق النتائج الفعلية مقارنة بالتوقعات لتتراكم الخبرة في كل قرار مستقبلي.",
  },
] as const;

const COPY = {
  en: {
    nav: [
      { label: "Portal", href: "#hero" },
      { label: "Twin", href: "#story-01" },
      { label: "Agents", href: "#story-04" },
      { label: "Egypt", href: "#story-06" },
    ],
    signIn: "Sign in",
    splitLeft: "Every Decision",
    splitRight: "Shapes Your Future.",
    portalKicker: "DATA · LOCATION · SUCCESS",
    portalLead: "Transform complex information into confident, intelligent decisions.",
    ctaPrimary: "Start Your Decision",
    ctaSecondary: "Explore the Intelligence",
    act2Left: "Clarity",
    act2Right: "In Action.",
    act2Eyebrow: "01 — THE DECISION TWIN",
    act2Lead:
      "Replace fragmented spreadsheets with a living digital twin that separates verified facts from assumptions.",
    ch04Eyebrow: "02 — THE MULTI-AGENT SYSTEM",
    ch04Title: "Five specialized AI analysts. One accountable verdict.",
    ch05Eyebrow: "03 — WHAT-IF SIMULATION",
    ch05Title: "Shift your priorities. Watch the ranking recalculate live.",
    simWeights: {
      location: "Location Fit & Foot Traffic",
      roi: "Financial ROI & Payback",
      resilience: "Risk & Rent Resilience",
    },
    bgWord: "EGYPT",
    finaleEyebrow: "04 — SPATIAL INTELLIGENCE · EGYPT",
    finaleTitle: "47 Commercial Zones. 16 Malls. 12 Sectors.",
    finaleLead:
      "Real geographic benchmarks across 6th of October and El Sheikh Zayed—connected to deterministic financial modeling and OpenStreetMap.",
    ctaWorkspace: "Open Workspace",
    footerTag: "Data. Location. Success.",
  },
  ar: {
    nav: [
      { label: "البوابة", href: "#hero" },
      { label: "التوأم", href: "#story-01" },
      { label: "الوكلاء", href: "#story-04" },
      { label: "مصر", href: "#story-06" },
    ],
    signIn: "تسجيل الدخول",
    splitLeft: "كل قرار",
    splitRight: "يصنع مستقبلك.",
    portalKicker: "بيانات · موقع · نجاح",
    portalLead: "حوّل البيانات المعقدة إلى قرارات ذكية واثقة.",
    ctaPrimary: "ابدأ قرارك الآن",
    ctaSecondary: "استكشف منظومة الذكاء",
    act2Left: "وضوح",
    act2Right: "في التنفيذ.",
    act2Eyebrow: "01 — التوأم الرقمي للقرار",
    act2Lead:
      "استبدل الجداول المتفرقة بتوأم رقمي حيّ يفصل الحقائق الموثقة عن الافتراضات.",
    ch04Eyebrow: "02 — نظام الوكلاء المتعددين",
    ch04Title: "خمسة محللين أذكياء متخصصين. توصية واحدة مسؤولة.",
    ch05Eyebrow: "03 — محاكاة ماذا لو (What-If)",
    ch05Title: "غيّر أولوياتك. وشاهد ترتيب المواقع يتحدث لحظياً.",
    simWeights: {
      location: "ملاءمة الموقع وكثافة الحركة",
      roi: "العائد المالي وفترة الاسترداد",
      resilience: "مرونة المخاطر والإيجار",
    },
    bgWord: "مصر",
    finaleEyebrow: "04 — الذكاء المكاني · مصر",
    finaleTitle: "47 منطقة تجارية. 16 مول. 12 قطاعاً.",
    finaleLead:
      "مؤشرات جغرافية حقيقية في مدينة 6 أكتوبر والشيخ زايد — مرتبطة بمحرك الجدوى المالية الحتمي وخرائط OpenStreetMap.",
    ctaWorkspace: "فتح مساحة العمل",
    footerTag: "بيانات. موقع. نجاح.",
  },
} as const;

const SIM_OPTIONS = [
  {
    id: "arkan",
    nameEn: "Sheikh Zayed — Arkan Plaza",
    nameAr: "الشيخ زايد — أركان بلازا",
    location: 94,
    roi: 78,
    resilience: 72,
  },
  {
    id: "hosary",
    nameEn: "6th of October — Al-Hosary Hub",
    nameAr: "6 أكتوبر — محور الحصري",
    location: 88,
    roi: 91,
    resilience: 84,
  },
  {
    id: "district7",
    nameEn: "6th of October — 7th District",
    nameAr: "6 أكتوبر — الحي السابع",
    location: 76,
    roi: 86,
    resilience: 93,
  },
];

export function LandingExperience() {
  const [language, setLanguage] = useState<Language>("en");
  const [activeTwinIdx, setActiveTwinIdx] = useState<number>(0);
  const [activeAgentIdx, setActiveAgentIdx] = useState<number>(0);
  const [weights, setWeights] = useState({ location: 40, roi: 35, resilience: 25 });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const isAr = language === "ar";
  const t = COPY[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isAr ? "rtl" : "ltr";
  }, [language, isAr]);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !rootRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      // Act I: Pinned Aperture Portal Zoom (matching reference video 00:01 - 00:04)
      const portalTl = gsap.timeline({
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "+=110%",
          scrub: 1,
          pin: true,
          anticipatePin: 1,
        },
      });

      portalTl
        .to(".cin-portal-frame", { scale: 2.35, borderRadius: "24px", ease: "power2.inOut" }, 0)
        .to(".cin-split-left", { xPercent: isAr ? 35 : -35, opacity: 0.15, ease: "power2.out" }, 0)
        .to(".cin-split-right", { xPercent: isAr ? -35 : 35, opacity: 0.15, ease: "power2.out" }, 0);

      // Act II: Scrubbed Decision Twin Core (matching reference video 00:05 - 00:09)
      gsap.fromTo(
        ".cin-twin-core",
        { scale: 0.78, y: 45, opacity: 0.5 },
        {
          scale: 1,
          y: 0,
          opacity: 1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: "#story-01",
            start: "top 80%",
            end: "top 20%",
            scrub: 0.8,
          },
        }
      );

      // Reveal chapters
      gsap.utils.toArray<HTMLElement>(".story-chapter").forEach((section) => {
        const items = section.querySelectorAll(".chapter-reveal");
        if (!items.length) return;
        gsap.from(items, {
          y: 30,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: section,
            start: "top 78%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => ctx.revert();
  }, [isAr]);

  const rankedSim = useMemo(() => {
    const total = Math.max(1, weights.location + weights.roi + weights.resilience);
    return SIM_OPTIONS.map((opt) => {
      const score =
        (opt.location * weights.location +
          opt.roi * weights.roi +
          opt.resilience * weights.resilience) /
        total;
      return { ...opt, score: Number(score.toFixed(1)) };
    }).sort((a, b) => b.score - a.score);
  }, [weights]);

  const activeTwin = TWIN_STAGES[activeTwinIdx];
  const activeAgent = AGENTS[activeAgentIdx];

  return (
    <div
      ref={rootRef}
      className={`cinematic-site ${isAr ? "rtl" : ""}`}
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Top Navigation */}
      <header className="cin-header">
        <div className="cin-wrap cin-header-inner">
          <Link className="cin-brand" href="/" aria-label="RIGHT DECISION home">
            <Image
              src="/right-decision-logo-transparent.png"
              alt="RIGHT DECISION — Data. Location. Success."
              width={1599}
              height={1066}
              className="cin-brand-img"
              unoptimized
            />
          </Link>

          <nav className="cin-nav" aria-label={isAr ? "التنقل الرئيسي" : "Primary navigation"}>
            {t.nav.map((item) => (
              <a key={item.href} href={item.href} className="cin-nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="cin-actions">
            <ThemeToggle arabic={isAr} />
            <button
              type="button"
              className="cin-lang-btn"
              onClick={() => setLanguage(isAr ? "en" : "ar")}
              aria-label={isAr ? "Switch to English" : "التبديل إلى العربية"}
            >
              {isAr ? "EN" : "عربي"}
              <span aria-hidden="true">◎</span>
            </button>
            <Link href="/login" className="cin-signin-btn">
              {t.signIn}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ACT I: Pinned Aperture Portal Hero */}
      <section className="cin-portal-hero" id="hero">
        <div className="cin-portal-stage">
          <h1 className="cin-split-word cin-split-left">{t.splitLeft}</h1>

          <div className="cin-portal-frame">
            <div className="cin-portal-horizon" aria-hidden="true" />
            <div className="cin-portal-ring" aria-hidden="true" />
            <div className="cin-portal-inner">
              <span className="cin-portal-kicker">{t.portalKicker}</span>
              <p className="cin-portal-lead">{t.portalLead}</p>
            </div>
          </div>

          <h1 className="cin-split-word cin-split-right">
            <span>{t.splitRight}</span>
          </h1>
        </div>

        <div className="cin-portal-dock">
          <Link href="/login" className="cin-btn cin-btn-primary">
            {t.ctaPrimary}
            <span aria-hidden="true">↗</span>
          </Link>
          <a href="#story-01" className="cin-btn cin-btn-secondary">
            {t.ctaSecondary}
          </a>
        </div>
      </section>

      {/* ACT II: Light Editorial Canvas — Decision Twin Core */}
      <section className="cin-editorial-light story-chapter" id="story-01">
        <div className="cin-wrap">
          <div className="cin-editorial-split">
            <div className="cin-editorial-word">{t.act2Left}</div>
            <div className="cin-twin-core">
              <span className="cin-chapter-eyebrow">{t.act2Eyebrow}</span>
              <p className="cin-twin-core-lead">{t.act2Lead}</p>
              <div className="cin-twin-rail" role="tablist" aria-label={t.act2Eyebrow}>
                {TWIN_STAGES.map((stage, idx) => (
                  <button
                    key={stage.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeTwinIdx}
                    className={`cin-twin-step ${idx === activeTwinIdx ? "active" : ""}`}
                    onClick={() => setActiveTwinIdx(idx)}
                  >
                    <span className="cin-twin-num">{stage.step}</span>
                    <span>{isAr ? stage.ar : stage.en}</span>
                  </button>
                ))}
              </div>
              <div className="cin-twin-detail" role="tabpanel">
                <div className="cin-twin-badge">TWIN STAGE {activeTwin.step}</div>
                <h3>{isAr ? activeTwin.ar : activeTwin.en}</h3>
                <p>{isAr ? activeTwin.descAr : activeTwin.descEn}</p>
              </div>
            </div>
            <div className="cin-editorial-word cin-editorial-word-accent">{t.act2Right}</div>
          </div>
        </div>
      </section>

      {/* 02 — THE MULTI-AGENT SYSTEM (Asymmetric Split + Index Counter) */}
      <section className="cin-chapter cin-chapter-alt story-chapter" id="story-04">
        <div className="cin-wrap">
          <div className="cin-chapter-header chapter-reveal">
            <span className="cin-chapter-eyebrow">{t.ch04Eyebrow}</span>
            <h2 className="cin-chapter-title">{t.ch04Title}</h2>
          </div>

          <div className="cin-agents-layout chapter-reveal">
            <div className="cin-agent-list" role="tablist" aria-label={t.ch04Eyebrow}>
              {AGENTS.map((agent, idx) => (
                <button
                  key={agent.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeAgentIdx}
                  className={`cin-agent-btn ${idx === activeAgentIdx ? "active" : ""}`}
                  onClick={() => setActiveAgentIdx(idx)}
                >
                  <span className="cin-agent-badge" aria-hidden="true">{agent.badge}</span>
                  <span className="cin-agent-meta">
                    <small>{agent.code} · {agent.id}</small>
                    <strong>{isAr ? agent.nameAr : agent.nameEn}</strong>
                  </span>
                </button>
              ))}
            </div>

            <div className="cin-agent-inspector" role="tabpanel">
              <div className="cin-agent-inspector-top">
                <span className="cin-agent-icon">{activeAgent.badge}</span>
                <span className="cin-agent-id">
                  {activeAgent.code} / 0{AGENTS.length}
                </span>
              </div>
              <h3>{isAr ? activeAgent.nameAr : activeAgent.nameEn}</h3>
              <p className="cin-agent-role">{isAr ? activeAgent.roleAr : activeAgent.roleEn}</p>
              <div className="cin-agent-grounding">
                <span>{isAr ? "انضباط التوثيق" : "NUMERIC GROUNDING"}</span>
                <p>{isAr ? activeAgent.groundingAr : activeAgent.groundingEn}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03 — WHAT-IF SIMULATION */}
      <section className="cin-chapter story-chapter" id="story-05">
        <div className="cin-wrap cin-asymmetric">
          <div className="cin-chapter-copy chapter-reveal">
            <span className="cin-chapter-eyebrow">{t.ch05Eyebrow}</span>
            <h2 className="cin-chapter-title">{t.ch05Title}</h2>

            <div className="cin-sim-sliders">
              {(
                [
                  ["location", t.simWeights.location],
                  ["roi", t.simWeights.roi],
                  ["resilience", t.simWeights.resilience],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="cin-sim-slider">
                  <div className="cin-sim-slider-head">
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
          </div>

          <div className="cin-sim-board chapter-reveal">
            {rankedSim.map((opt, idx) => (
              <div key={opt.id} className={`cin-sim-row ${idx === 0 ? "winner" : ""}`}>
                <div className="cin-sim-rank">#{idx + 1}</div>
                <div className="cin-sim-info">
                  <strong>{isAr ? opt.nameAr : opt.nameEn}</strong>
                  <div className="cin-sim-bar-track">
                    <div className="cin-sim-bar-fill" style={{ width: `${opt.score}%` }} />
                  </div>
                </div>
                <div className="cin-sim-score">{opt.score}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ACT III: Dark Spatial Finale — Giant Background Wordmark + 3D Egypt Globe */}
      <section className="cin-finale-dark story-chapter" id="story-06">
        <div className="cin-finale-bg-word" aria-hidden="true">
          {t.bgWord}
        </div>
        <div className="cin-wrap cin-finale-grid">
          <div className="cin-finale-copy chapter-reveal">
            <span className="cin-chapter-eyebrow">{t.finaleEyebrow}</span>
            <h2 className="cin-finale-title">{t.finaleTitle}</h2>
            <p className="cin-finale-lead">{t.finaleLead}</p>
            <div className="cin-closing-ctas">
              <Link href="/login" className="cin-btn cin-btn-primary">
                {t.ctaPrimary}
                <span aria-hidden="true">↗</span>
              </Link>
              <Link href="/dashboard" className="cin-btn cin-btn-secondary">
                {t.ctaWorkspace}
              </Link>
            </div>
          </div>

          <div className="cin-finale-globe chapter-reveal">
            <DecisionGlobe arabic={isAr} />
          </div>
        </div>
      </section>

      <footer className="cin-footer">
        <div className="cin-wrap cin-footer-inner">
          <div className="cin-footer-brand">
            <strong>RIGHT DECISION</strong>
            <span>{t.footerTag}</span>
          </div>
          <span className="cin-footer-copy">© 2026 RIGHT DECISION</span>
        </div>
      </footer>
    </div>
  );
}
