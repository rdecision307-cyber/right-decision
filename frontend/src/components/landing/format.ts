/**
 * Small, dependency-free formatting helpers shared by the landing sections.
 * Arabic counted nouns follow the real grammar (1 / 2 / 3-10 / 11+) instead of
 * a single hard-coded plural, so a changing dataset never produces broken text.
 */

import type { LandingStats } from "../../lib/landingStats";

type ArForms = { one: string; two: string; few: string; many: string };

function arCount(n: number, f: ArForms): string {
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  // Non-breaking space: a number must never be stranded from the noun it counts at a line end.
  if (n >= 3 && n <= 10) return `${n}\u00A0${f.few}`;
  return `${n}\u00A0${f.many}`;
}

const ZONES: ArForms = { one: "منطقة تجارية واحدة", two: "منطقتان تجاريتان", few: "مناطق تجارية", many: "منطقة تجارية" };
const MALLS: ArForms = { one: "مول واحد", two: "مولان", few: "مولات", many: "مولًا" };
const SECTORS: ArForms = { one: "قطاع واحد", two: "قطاعان", few: "قطاعات", many: "قطاعًا" };
const SITES: ArForms = { one: "موقع واحد", two: "موقعان", few: "مواقع", many: "موقعًا" };

export function finaleTitle(lang: "en" | "ar", s: LandingStats): string {
  if (lang === "ar") {
    return `${arCount(s.zones, ZONES)}. ${arCount(s.malls, MALLS)}. ${arCount(s.sectors, SECTORS)}.`;
  }
  const w = (n: number, one: string, many: string) => `${n}\u00A0${n === 1 ? one : many}`;
  return `${w(s.zones, "Commercial Zone", "Commercial Zones")}. ${w(s.malls, "Mall", "Malls")}. ${w(s.sectors, "Sector", "Sectors")}.`;
}

/** Text for the globe's hub card, e.g. "47 ZONES" or "17 ZONES ≤ 3 KM". */
export function hubMetric(
  lang: "en" | "ar",
  fig: { zones: number; scope: "region" | "nearby" },
  radiusKm: number
): string {
  if (lang === "ar") {
    const n = arCount(fig.zones, SITES);
    return fig.scope === "region" ? n : `${n} ضمن ${radiusKm} كم`;
  }
  const base = `${fig.zones} ${fig.zones === 1 ? "ZONE" : "ZONES"}`;
  return fig.scope === "region" ? base : `${base} · ≤ ${radiusKm} KM`;
}

export function whatIfLead(lang: "en" | "ar", s: LandingStats): string {
  if (lang === "ar") {
    return `بيانات مرجعية حقيقية: ${arCount(s.zones, SITES)} في ${arCount(s.sectors, SECTORS)}. نقطة البداية هي معادلة ملاءمة الموقع في المنصة نفسها. حرّك الأوزان فيُعاد حساب الترتيب من البيانات ذاتها.`;
  }
  return `Real benchmark data: ${s.zones} zones across ${s.sectors} sectors. The starting weights are the platform’s own location-fit formula. Move them and the ranking is recomputed from the same data.`;
}
