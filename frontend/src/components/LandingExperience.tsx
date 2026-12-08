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
import type { LandingStats } from "../lib/landingStats";
import { AgentCouncil } from "./landing/AgentCouncil";
import { finaleTitle, hubMetric, whatIfLead } from "./landing/format";

// The Egypt globe sits at the very end of the page: load three.js for it lazily
// so the first paint (and the static/reduced-motion experience) never pays for it.
const DecisionGlobe = dynamic(() => import("./DecisionGlobe").then((m) => m.DecisionGlobe), {
  ssr: false,
  loading: () => <div aria-hidden="true" style={{ width: "100%", aspectRatio: "1 / 1" }} />,
});

// The What-If explorer reads the real benchmark dataset: keep it out of the first JS payload.
const WhatIfExplorer = dynamic(() => import("./landing/WhatIfExplorer").then((m) => m.WhatIfExplorer), {
  ssr: false,
  loading: () => <div className="rdl-whatif-slot" aria-hidden="true" />,
});

const COPY = {
  en: {
    nav: [
      { label: "Descent", href: "#hero" },
      { label: "Twin", href: "#story-01" },
      { label: "Agents", href: "#story-04" },
      { label: "Egypt", href: "#story-06" },
    ],
    signIn: "Sign in",
    ctaPrimary: "Start Your Decision",
    ch05Eyebrow: "03 — WHAT-IF SIMULATION",
    ch05Title: "Shift your priorities. Watch the ranking recalculate live.",
    bgWord: "EGYPT",
    finaleEyebrow: "04 — SPATIAL INTELLIGENCE · EGYPT",
    finaleLead:
      "Real geographic benchmarks across 6th of October and El Sheikh Zayed—connected to deterministic financial modeling and OpenStreetMap.",
    ctaWorkspace: "Open Workspace",
    footerTag: "Data. Location. Success.",
  },
  ar: {
    nav: [
      { label: "الرحلة", href: "#hero" },
      { label: "التوأم", href: "#story-01" },
      { label: "الوكلاء", href: "#story-04" },
      { label: "مصر", href: "#story-06" },
    ],
    signIn: "تسجيل الدخول",
    ctaPrimary: "ابدأ قرارك الآن",
    ch05Eyebrow: "03 — محاكاة ماذا لو (What-If)",
    ch05Title: "غيّر أولوياتك. وشاهد ترتيب المواقع يتحدث لحظياً.",
    bgWord: "مصر",
    finaleEyebrow: "04 — الذكاء المكاني · مصر",
    finaleLead:
      "مؤشرات جغرافية حقيقية في مدينة 6 أكتوبر والشيخ زايد — مرتبطة بمحرك الجدوى المالية الحتمي وخرائط OpenStreetMap.",
    ctaWorkspace: "فتح مساحة العمل",
    footerTag: "بيانات. موقع. نجاح.",
  },
} as const;

export function LandingExperience({ stats }: { stats: LandingStats }) {
  const [language, setLanguage] = useState<Language>("en");
  useEffect(() => {
    try {
      window.localStorage.setItem("rd-lang", language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const isAr = language === "ar";
  const t = COPY[language];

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

  // Hub figures on the globe are computed from the dataset (see lib/landingStats), per language.
  const hubMetrics = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(stats.hubs).map(([id, fig]) => [id, hubMetric(language, fig, stats.hubRadiusKm)])
      ),
    [stats, language]
  );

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
              src="/right-decision-logo-dark.png"
              alt={isAr ? "القرار الصائب: بيانات. موقع. نجاح." : "RIGHT DECISION — Data. Location. Success."}
              width={415}
              height={463}
              className="cin-brand-img cin-brand-img-dark"
              priority
              unoptimized
            />
            <Image
              src="/right-decision-logo-transparent.png"
              alt=""
              aria-hidden="true"
              width={1599}
              height={1066}
              className="cin-brand-img cin-brand-img-light"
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

      {/* ACT I–II: The Decision Descent (cinematic scene + static fallback) */}
      <DescentExperience language={language} />

      {/* 02 — THE MULTI-AGENT SYSTEM (roles restated from backend/app/ai.py) */}
      <section className="cin-chapter cin-chapter-alt story-chapter" id="story-04">
        <AgentCouncil language={language} />
      </section>

      {/* 03 — WHAT-IF SIMULATION (real benchmark data, platform fit formula) */}
      <section className="cin-chapter story-chapter" id="story-05">
        <div className="cin-wrap">
          <div className="cin-chapter-header chapter-reveal">
            <span className="cin-chapter-eyebrow">{t.ch05Eyebrow}</span>
            <h2 className="cin-chapter-title">{t.ch05Title}</h2>
            <p className="rdl-lead">{whatIfLead(language, stats)}</p>
          </div>
          <div className="chapter-reveal" style={{ marginTop: 40 }}>
            <WhatIfExplorer language={language} />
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
            <h2 className="cin-finale-title">{finaleTitle(language, stats)}</h2>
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
            <DecisionGlobe arabic={isAr} hubMetrics={hubMetrics} />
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
