/**
 * Hub pins shown on the landing-page globe.
 *
 * Plain data (no "use client") so it can be read on the server as well, where
 * the landing page derives each hub's real figures from the benchmark dataset
 * instead of hard-coding them. Hubs carry coordinates and descriptive copy only:
 * every number shown for a hub is computed in `src/lib/landingStats.ts`.
 */

export interface GlobeHub {
  id: string;
  nameEn: string;
  nameAr: string;
  lat: number;
  lon: number;
  signalEn: string;
  signalAr: string;
  accent?: boolean;
}

/** The hub that stands for the whole benchmark region (its figure is the region total). */
export const REGION_HUB_ID = "october_zayed";

export const DECISION_HUBS: GlobeHub[] = [
  {
    id: "october_zayed",
    nameEn: "6th of October & El Sheikh Zayed",
    nameAr: "مدينة 6 أكتوبر والشيخ زايد",
    lat: 30.0131,
    lon: 30.9718,
    signalEn: "Primary Spatial & Feasibility Coverage",
    signalAr: "التغطية الجغرافية ودراسات الجدوى الرئيسية",
    accent: true,
  },
  {
    id: "arkan",
    nameEn: "Arkan Plaza · Sheikh Zayed",
    nameAr: "أركان بلازا · الشيخ زايد",
    lat: 30.0226,
    lon: 31.0074,
    signalEn: "Commercial Hub & Rent/Buy Index",
    signalAr: "مركز تجاري ومؤشر إيجار وشراء",
  },
  {
    id: "hosary",
    nameEn: "Al-Hosary · 6th of October",
    nameAr: "محور الحصري · 6 أكتوبر",
    lat: 29.9729,
    lon: 30.9436,
    signalEn: "High Foot-Traffic Commercial Corridor",
    signalAr: "محور تجاري عالي الكثافة المرورية",
  },
  {
    id: "smart_village",
    nameEn: "Smart Village · Cairo-Alex Axis",
    nameAr: "القرية الذكية · محور مصر الإسكندرية",
    lat: 30.0714,
    lon: 31.0168,
    signalEn: "Enterprise & Tech District Benchmark",
    signalAr: "نطاق الأعمال والتكنولوجيا",
  },
];
