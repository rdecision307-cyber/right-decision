"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { ThemeToggle } from "../components/ThemeToggle";

type Language = "en" | "ar";

const copy = {
  en: {
    nav: ["Platform", "Capabilities", "About"],
    signIn: "Sign in",
    eyebrow: "AI BUSINESS DECISION INTELLIGENCE",
    title: <>Make your next<br /><span>business move the right one.</span></>,
    lead: "Built for founders, business owners, and investors. Evaluate startup ideas, analyze markets and competitors, assess locations, and model financial feasibility with transparent AI advisory.",
    start: "Open Business Workspace",
    learn: "Explore capabilities",
    note: "Data. Location. Success. — Specialized advisory for real business decisions.",
    preview: "FEASIBILITY & LOCATION BRIEF",
    previewTitle: "Should we launch a specialty café in 6th of October?",
    previewTag: "BUSINESS STUDY",
    readiness: "Model completeness",
    strong: "Verified inputs",
    signal: "Decision focus",
    high: "Feasibility & ROI",
    options: "CANDIDATE LOCATIONS",
    loc1: "Al-Hosary District",
    loc1Meta: "High foot traffic · Commercial hub",
    loc2: "Sheikh Zayed — Arkan Axis",
    loc2Meta: "Premium segment · Higher rent",
    insight: "Transparent assumptions. Auditable numbers.",
    brands: "BUILT FOR FOUNDERS, OPERATORS & INVESTORS",
    featureEyebrow: "From business idea to execution",
    featureTitle: "Like having a specialized advisory team behind every decision.",
    featureLead: "Separate verified facts from assumptions, stress-test financial projections, and turn strategy into an actionable execution plan.",
    cards: [
      ["01", "Market & Location Intelligence", "Evaluate target customers, nearby competitors, accessibility, and commercial site fit before committing capital."],
      ["02", "Deterministic Financial Modeling", "Calculate initial investment, fixed/variable costs, break-even point, and Best/Base/Worst scenarios without fabricated numbers."],
      ["03", "Multi-Agent Advisory & Red Team", "Specialized AI analysts challenge weak assumptions, uncover operational risks, and build clear execution roadmaps."],
    ],
    closing: "Build your business on solid data, not guesswork.",
    footer: "Data. Location. Success.",
  },
  ar: {
    nav: ["المنصة", "القدرات", "عن المنصة"],
    signIn: "تسجيل الدخول",
    eyebrow: "منصة ذكاء قرارات الأعمال بالذكاء الاصطناعي",
    title: <>اجعل خطوتك التجارية القادمة<br /><span>هي القرار الصائب.</span></>,
    lead: "مصممة لأصحاب المشاريع ورواد الأعمال والمستثمرين. ادرس فكرة مشروعك، حلّل السوق والمنافسين، قيّم المواقع الجغرافية، واحسب الجدوى المالية بشفافية كاملة.",
    start: "افتح مساحة عمل مشروعك",
    learn: "استكشف القدرات",
    note: "بيانات. موقع. نجاح. — فريق استشاري ذكي لقرارات الأعمال الحقيقية.",
    preview: "موجز دراسة الجدوى والموقع",
    previewTitle: "هل نطلق مشروع كافيه متخصص في مدينة 6 أكتوبر؟",
    previewTag: "دراسة مشروع",
    readiness: "اكتمال نموذج الدراسة",
    strong: "مدخلات موثقة",
    signal: "محور التحليل",
    high: "الجدوى والعائد",
    options: "المواقع المرشحة للدراسة",
    loc1: "منطقة الحصري — 6 أكتوبر",
    loc1Meta: "كثافة حركة عالية · مركز تجاري",
    loc2: "الشيخ زايد — محور أركان",
    loc2Meta: "شريحة مرتفعة · إيجار أعلى",
    insight: "افتراضات واضحة. أرقام قابلة للمراجعة.",
    brands: "مصممة لأصحاب المشاريع ورواد الأعمال والمستثمرين",
    featureEyebrow: "من فكرة المشروع إلى خطة التنفيذ",
    featureTitle: "فريق من المستشارين المتخصصين يرافق كل قرار تجاري.",
    featureLead: "افصل الحقائق الموثقة عن الافتراضات، اختبر حساسية الأرقام المالية، وحوّل التوصيات إلى خطة عمل قابلة للمتابعة.",
    cards: [
      ["٠١", "ذكاء السوق والمواقع الجغرافية", "قيّم العملاء المستهدفين والمنافسين القريبين وسهولة الوصول وملاءمة الموقع التجاري قبل استثمار رأس المال."],
      ["٠٢", "تحليل مالي ودراسة جدوى حتمية", "احسب رأس المال التأسيسي والتكاليف ونقطة التعادل وسيناريوهات الربحية دون أي أرقام مختلقة."],
      ["٠٣", "وكلاء استشاريون وفحص نقدي", "وكلاء متخصصون يختبرون الافتراضات ويكتشفون المخاطر التشغيلية ويعدّون خطط تنفيذ واضحة."],
    ],
    closing: "ابنِ مشروعك على بيانات حقيقية، لا على التخمين.",
    footer: "بيانات. موقع. نجاح.",
  },
} as const;

function Brand() {
  return (
    <Link className="brand" href="/" aria-label="RIGHT DECISION home">
      <Image
        className="brand-logo-transparent"
        src="/right-decision-logo-transparent.png"
        alt="RIGHT DECISION — Data. Location. Success."
        width={1599}
        height={1066}
        unoptimized
      />
    </Link>
  );
}

function LanguageSwitch({ language, onChange }: { language: Language; onChange: (language: Language) => void }) {
  return (
    <button
      className="language-switch"
      onClick={() => onChange(language === "en" ? "ar" : "en")}
      aria-label={language === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
    >
      {language === "en" ? "عربي" : "EN"}
      <span className="globe-icon">◎</span>
    </button>
  );
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const t = copy[language];
  return (
    <main className={`site ${language === "ar" ? "rtl" : ""}`} dir={language === "ar" ? "rtl" : "ltr"}>
      <header className="topbar wrap">
        <Brand />
        <nav className="main-nav">
          {t.nav.map((item, i) => (
            <a key={item} href={i === 0 ? "#platform" : i === 1 ? "#how-it-works" : "#about"}>
              {item}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <ThemeToggle arabic={language === "ar"} />
          <LanguageSwitch language={language} onChange={setLanguage} />
          <Link className="sign-in" href="/login">
            {t.signIn}
            <span>↗</span>
          </Link>
        </div>
      </header>

      <section className="hero wrap" id="platform">
        <div className="hero-copy">
          <div className="eyebrow"><i />{t.eyebrow}</div>
          <h1>{t.title}</h1>
          <p className="hero-lead">{t.lead}</p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/login">
              {t.start}
              <span>↗</span>
            </Link>
            <a className="button button-quiet" href="#how-it-works">
              <span className="play-icon">▶</span>
              {t.learn}
            </a>
          </div>
          <div className="hero-note">
            <span className="note-lines">✳</span>
            {t.note}
          </div>
        </div>

        <div className="hero-art" aria-label="Business feasibility workspace preview">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="spark spark-one">✳</div>
          <div className="spark spark-two">✦</div>
          <article className="preview-card">
            <div className="preview-top">
              <span className="preview-kicker">{t.preview}</span>
              <span className="preview-menu">•••</span>
            </div>
            <div className="preview-heading">
              <h2>{t.previewTitle}</h2>
              <span className="tag">{t.previewTag}</span>
            </div>
            <div className="preview-metrics">
              <div className="metric">
                <span>{t.readiness}</span>
                <strong>100<span>%</span></strong>
                <div className="meter"><i style={{ width: "100%" }} /></div>
                <small><b>↗</b> {t.strong}</small>
              </div>
              <div className="metric metric-accent">
                <span>{t.signal}</span>
                <strong className="signal-value">✦</strong>
                <div className="signal-word">{t.high}</div>
                <small className="muted-small">RIGHT DECISION ENGINE</small>
              </div>
            </div>
            <div className="options-title">{t.options}<span>↗</span></div>
            <div className="option-row">
              <span className="option-icon">01</span>
              <span className="option-copy"><b>{t.loc1}</b><small>{t.loc1Meta}</small></span>
              <span className="option-arrow">↗</span>
            </div>
            <div className="option-row">
              <span className="option-icon option-icon-purple">02</span>
              <span className="option-copy"><b>{t.loc2}</b><small>{t.loc2Meta}</small></span>
              <span className="option-arrow">↗</span>
            </div>
          </article>
          <div className="floating-insight">
            <span>✦</span>
            <div>
              <small>RIGHT DECISION</small>
              <b>{t.insight}</b>
            </div>
          </div>
        </div>
        <div className="hero-bottomline">
          <span>{t.brands}</span>
          <span className="bottomline-rule" />
          <span>DATA <i>·</i> LOCATION <i>·</i> SUCCESS</span>
        </div>
      </section>

      <section className="features" id="how-it-works">
        <div className="wrap features-inner">
          <div className="feature-heading">
            <div>
              <div className="eyebrow"><i />{t.featureEyebrow}</div>
              <h2>{t.featureTitle}</h2>
            </div>
            <p>{t.featureLead}</p>
          </div>
          <div className="feature-grid">
            {t.cards.map(([number, title, body], i) => (
              <article className="feature-card" key={number}>
                <span className={`feature-number feature-number-${i}`}>{number}</span>
                <div className="feature-glyph">{["⌕", "◈", "↗"][i]}</div>
                <h3>{title}</h3>
                <p>{body}</p>
                <span className="feature-line" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="closing wrap" id="about">
        <span className="closing-glow" />
        <div>
          <div className="eyebrow"><i />RIGHT DECISION</div>
          <h2>{t.closing}</h2>
        </div>
        <Link className="button button-primary" href="/login">
          {t.start}
          <span>↗</span>
        </Link>
      </section>

      <footer className="footer wrap">
        <Brand />
        <span>{t.footer}</span>
        <span>© 2026 RIGHT DECISION</span>
      </footer>
    </main>
  );
}
