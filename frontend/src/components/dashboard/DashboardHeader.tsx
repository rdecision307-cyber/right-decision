"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DashboardSharedProps } from "./types";

export function DashboardHeader(props: DashboardSharedProps) {
  const router = useRouter();
  const { isAr, setLang, darkMode, setDarkMode } = props;
  return (
    <header className="sticky top-0 z-40 bg-[#0b1026]/95 backdrop-blur-md text-white shadow-lg border-b border-[#7356e8]/25">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="h-11 px-2.5 rounded-xl bg-white border border-white/20 flex items-center justify-center shadow-sm shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/right-decision-logo-transparent.png"
              alt="Right Decision Logo"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black text-base sm:text-lg tracking-tight">
                {isAr ? "القرار الصائب | RIGHT DECISION" : "RIGHT DECISION | القرار الصائب"}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#7356e8]/25 text-[#c7b8ff] border border-[#7356e8]/40">
                47 {isAr ? "موقعاً" : "Locations"}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#ff8d54]/35 bg-[#ff8d54]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#ffb38a]">
                {isAr ? "مؤشرات السوق: 2026-Q4 + OSM" : "Market Index: 2026-Q4 + OSM"}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Data. Location. Success. —{" "}
              {isAr
                ? "مساحة عمل ذكاء القرارات والجدوى الحتمية (6 أكتوبر والشيخ زايد)"
                : "Decision Intelligence & Deterministic Feasibility Workspace"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(isAr ? "en" : "ar")}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            {isAr ? "EN (LTR)" : "عربي (RTL)"}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition cursor-pointer"
          >
            {darkMode ? (isAr ? "☀️ نهاري" : "☀️ Light") : isAr ? "🌙 ليلي" : "🌙 Dark"}
          </button>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-lg bg-[#7356e8] hover:bg-[#8665f2] text-xs font-bold text-white transition"
          >
            {isAr ? "الرئيسية" : "Home"}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
              router.push("/login");
            }}
            className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition cursor-pointer"
          >
            {isAr ? "تسجيل الخروج" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
