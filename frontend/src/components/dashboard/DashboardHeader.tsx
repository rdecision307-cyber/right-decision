"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DashboardSharedProps } from "./types";
export function DashboardHeader(props: DashboardSharedProps) {
  const router = useRouter();
  const { isAr, lang, setLang, darkMode, setDarkMode, savingStudy, handleSaveToDatabase } = props;
  return (<>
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

  </>);
}
