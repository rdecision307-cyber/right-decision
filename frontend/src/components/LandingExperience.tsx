"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { ThemeToggle } from "./ThemeToggle";
import { DescentExperience } from "./descent/DescentExperience";
import type { Language } from "./descent/content";
import { WhatIfExplorer } from "./landing/WhatIfExplorer";
import { LOCATIONS, SECTORS } from "../lib/octoberZayedData";

const DecisionGlobe = dynamic(() => import("./DecisionGlobe").then((m) => m.DecisionGlobe), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ width: "100%", aspectRatio: "1 / 1" }} />,
});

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

export function LandingExperience() {
  const [language, setLanguage] = useState<Language>("en");
  const [activeAgentIdx, setActiveAgentIdx] = useState<number>(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const isAr = language === "ar";

  const stats = useMemo(() => {
    const zonesCount = LOCATIONS.length;
    const mallsCount = LOCATIONS.filter((l) => l.type === "mall").length;
    const sectorsCount = SECTORS.length;
    return { zonesCount, mallsCount, sectorsCount };
  }, []);

  const t = useMemo(
    () =>
      language === "ar"
        ? {
            nav: [
              { label: "الرحلة", href: "#hero" },
              { label: "التوأم", href: "#story-01" },
              { label: "الوكلاء", href: "#story-04" },
              { label: "مصر", href: "#story-06" },
            ],
            signIn: "تسجيل الدخول",
            ctaPrimary: "ابدأ قرارك الآن",
            ch04Eyebrow: "02 — نظام الوكلاء المتعددين",
            ch04Title: "خمسة محللين أذكياء متخصصين. توصية واحدة مسؤولة.",
            ch05Eyebrow: "03 — محاكاة ماذا لو (What-If)",
            ch05Title: "اختر قطاعك وغيّر أولوياتك. وشاهد ترتيب المواقع يتحدث لحظياً.",
            bgWord: "مصر",
            finaleEyebrow: "04 — الذكاء المكاني · مصر",
            finaleTitle: `${stats.zonesCount} منطقة تجارية. ${stats.mallsCount} مولاً. ${stats.sectorsCount} قطاعاً.`,
            finaleLead:
              "مؤشرات جغرافية حقيقية في مدينة 6 أكتوبر والشيخ زايد — مرتبطة بمحرك الجدوى المالية الحتمي وخرائط OpenStreetMap.",
            ctaWorkspace: "فتح مساحة العمل",
            footerTag: "بيانات. موقع. نجاح.",
          }
        : {
            nav: [
              { label: "Descent", href: "#hero" },
              { label: "Twin", href: "#story-01" },
              { label: "Agents", href: "#story-04" },
              { label: "Egypt", href: "#story-06" },
            ],
            signIn: "Sign in",
            ctaPrimary: "Start Your Decision",
            ch04Eyebrow: "02 — THE MULTI-AGENT SYSTEM",
            ch04Title: "Five specialized AI analysts. One accountable verdict.",
            ch05Eyebrow: "03 — WHAT-IF SIMULATION",
            ch05Title: "Pick your sector and shift priorities. Watch real rankings recalculate live.",
            bgWord: "EGYPT",
            finaleEyebrow: "04 — SPATIAL INTELLIGENCE · EGYPT",
            finaleTitle: `${stats.zonesCount} Commercial Zones. ${stats.mallsCount} Malls. ${stats.sectorsCount} Sectors.`,
            finaleLead:
              "Real geographic benchmarks across 6th of October and El Sheikh Zayed — connected to deterministic financial modeling and OpenStreetMap.",
            ctaWorkspace: "Open Workspace",
            footerTag: "Data. Location. Success.",
          },
    [language, stats]
  );

  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    root.lang = language;
    root.dir = isAr ? "rtl" : "ltr";
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
    };
  }, [language, isAr]);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !rootRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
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

  const activeAgent = AGENTS[activeAgentIdx];

  return (
    <div
      ref={rootRef}
      className={`cinematic-site ${isAr ? "rtl" : ""}`}
      dir={isAr ? "rtl" : "ltr"}
    >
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
              <span aria-hidden="true">◈</span>
            </button>
            <Link href="/login" className="cin-signin-btn">
              {t.signIn}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </header>

      <DescentExperience language={language} />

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

      <section className="cin-chapter story-chapter" id="story-05">
        <div className="cin-wrap">
          <div className="cin-chapter-header chapter-reveal">
            <span className="cin-chapter-eyebrow">{t.ch05Eyebrow}</span>
            <h2 className="cin-chapter-title">{t.ch05Title}</h2>
          </div>
          <div className="chapter-reveal">
            <WhatIfExplorer language={language} />
          </div>
        </div>
      </section>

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