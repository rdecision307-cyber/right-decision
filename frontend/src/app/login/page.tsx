"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ThemeToggle } from "../../components/ThemeToggle";
import { loginAccount, registerAccount } from "../../lib/decisions";

export default function LoginPage() {
  const [lang, setLang] = useState<"en" | "ar">("ar");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("rd-lang");
      if (saved === "en" || saved === "ar") setLang(saved);
    } catch {}
  }, []);
  const isAr = lang === "ar";
  const toggleLang = () => {
    const next = isAr ? "en" : "ar";
    setLang(next);
    try { window.localStorage.setItem("rd-lang", next); } catch {}
  };
  const router = useRouter();
  const [arabic, setArabic] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const name = String(form.get("name") ?? "").trim();

    setBusy(true);
    setMessage("");
    try {
      if (mode === "register") {
        await registerAccount(email, name, password);
      } else {
        await loginAccount(email, password);
      }
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : arabic
            ? "تعذر تسجيل الدخول. تأكد من تشغيل خادم الـ Backend."
            : "Could not sign in. Make sure the backend server is running."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={`auth-page ${arabic ? "rtl" : ""}`} dir={arabic ? "rtl" : "ltr"}>
      <div className="auth-top">
        <Link href="/" className="brand">
          <img src="/right-decision-icon-white-background.png" alt="RIGHT DECISION" style={{ width: 40, height: 40, borderRadius: 10, objectFit: "contain", background: "#ffffff", padding: 3, boxShadow: "0 2px 8px rgba(11,45,92,0.12)" }} />
          <span className="brand-name">RIGHT <b>DECISION</b><small>DATA. LOCATION. SUCCESS.</small></span>
        </Link>
        <div className="auth-top-actions">
          <ThemeToggle arabic={arabic} />
          <button
            className="language-switch"
            onClick={() => setArabic(!arabic)}
            aria-label={arabic ? "Switch to English" : "التبديل إلى العربية"}
          >
            {arabic ? "EN" : "عربي"}<span className="globe-icon">◎</span>
          </button>
        </div>
      </div>

      <div className="auth-layout">
        <section className="auth-story">
          <div className="eyebrow"><i />{arabic ? "منصة استشارات وقرارات الأعمال" : "BUSINESS DECISION INTELLIGENCE"}</div>
          <h1>
            {arabic ? (
              <>ادرس مشروعك بوضوح.<br /><span>واتخذ القرار الصائب.</span></>
            ) : (
              <>{isAr ? "قيّم مشروعك التجاري." : "Evaluate your business."}<br /><span>{isAr ? "واتخذ القرار الصائب." : "Make the right call."}</span></>
            )}
          </h1>
          <p>
            {arabic
              ? "مساحة عمل متكاملة لأصحاب المشاريع ورواد الأعمال لتحليل السوق، تقييم المواقع، وحساب الجدوى المالية المدعومة بالذكاء الاصطناعي."
              : "A dedicated workspace for founders and business owners to analyze markets, evaluate locations, and model financial feasibility."}
          </p>
          <div className="story-lines">
            <span>01 <i>{arabic ? "دراسة الجدوى" : "Feasibility Study"}</i></span>
            <span>02 <i>{arabic ? "ذكاء المواقع" : "Location Intelligence"}</i></span>
            <span>03 <i>{arabic ? "فريق استشاري ذكي" : "AI Advisory"}</i></span>
          </div>
        </section>

        <section className="auth-card">
          <div className="auth-card-top">
            <span className="auth-orb">✳</span>
            <span className="tag">{arabic ? "مساحة أعمالك" : "YOUR BUSINESS WORKSPACE"}</span>
          </div>
          <h2>
            {mode === "login"
              ? arabic ? "مرحبًا بعودتك" : "{isAr ? "مرحباً بعودتك" : "Welcome back"}"
              : arabic ? "إنشاء حساب رائد أعمال" : "Create your business account"}
          </h2>
          <p>
            {mode === "login"
              ? arabic ? "سجّل الدخول للوصول إلى مشاريعك ودراساتك." : "{isAr ? "سجّل الدخول للوصول إلى مشاريعك ودراسات الجدوى." : "Sign in to access your projects and feasibility studies."}"
              : arabic ? "أنشئ مساحة عمل خاصة ومعزولة لمشاريعك التجارية." : "Create a private workspace isolated to your business projects."}
          </p>

          <form onSubmit={(e) => void submit(e)}>
            {mode === "register" && (
              <>
                <label htmlFor="name">{arabic ? "الاسم الكامل" : "Full name"}</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder={arabic ? "أدخل اسمك الكامل" : "Enter your full name"}
                  required
                  minLength={2}
                />
              </>
            )}
            <label htmlFor="email">{arabic ? "البريد الإلكتروني" : "{isAr ? "البريد الإلكتروني للعمل" : "Business email"}"}</label>
            <input id="email" name="email" type="email" placeholder="founder@business.com" required />
            <label htmlFor="password">{arabic ? "كلمة المرور" : "Password"}</label>
            <input id="password" name="password" type="password" placeholder="••••••••••" required minLength={8} />
            <div className="form-options">
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setMessage("");
                }}
              >
                {mode === "login"
                  ? arabic ? "إنشاء حساب جديد" : "{isAr ? "إنشاء حساب جديد" : "Create a new account"}"
                  : arabic ? "لديك حساب بالفعل؟ تسجيل الدخول" : "Already have an account? Sign in"}
              </button>
            </div>
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy
                ? arabic ? "جارٍ المتابعة…" : "Continuing…"
                : mode === "login"
                  ? arabic ? "تسجيل الدخول" : "Sign in"
                  : arabic ? "إنشاء الحساب" : "Create account"}
              <span>↗</span>
            </button>
          </form>

          {message && <div className="form-message" role="alert">{message}</div>}

          <div className="auth-divider"><span>{arabic ? "أو" : "Or"}</span></div>
          <Link className="auth-secondary" href="/dashboard">
            {arabic ? "الدخول السريع لمساحة العمل المحلية" : "Continue in local workspace"}<span>↗</span>
          </Link>
          <small className="preview-note">
            {arabic
              ? "يتم حفظ الحسابات والمشاريع بأمان في قاعدة بيانات SQLite المحلية."
              : "Accounts and projects are persisted securely in local SQLite."}
          </small>
        </section>
      </div>

      <footer className="auth-footer">
        <span>© 2026 RIGHT DECISION</span>
        <span>{arabic ? "بيانات. موقع. نجاح." : "DATA. LOCATION. SUCCESS."}</span>
      </footer>
    </main>
  );
}
