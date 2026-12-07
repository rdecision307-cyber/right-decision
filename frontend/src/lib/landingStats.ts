/**
 * Landing-page figures derived from the real benchmark dataset.
 *
 * Runs on the server (imported by `app/page.tsx`), so the 47-row dataset never
 * ships in the landing page's client bundle and the numbers are present in the
 * first HTML. Nothing here is typed in by hand: add a location or a sector to
 * `octoberZayedData.ts` and every counter on the landing page follows.
 */

import { DECISION_HUBS, REGION_HUB_ID } from "../components/globeHubs";
import { BENCHMARK_METADATA, LOCATIONS, SECTORS } from "./octoberZayedData";

/** Radius used for the per-hub "benchmark zones nearby" figure. */
export const HUB_RADIUS_KM = 3;

export interface HubFigure {
  /** Benchmark zones counted for this hub (region total for the region hub). */
  zones: number;
  /** "region" = whole dataset, "nearby" = within HUB_RADIUS_KM of the hub's pin. */
  scope: "region" | "nearby";
}

export interface LandingStats {
  zones: number;
  malls: number;
  sectors: number;
  byCity: { october: number; zayed: number };
  benchmark: { asOfDate: string; isEstimate: boolean };
  /** Radius (km) behind each non-region hub's "zones nearby" figure. */
  hubRadiusKm: number;
  hubs: Record<string, HubFigure>;
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getLandingStats(): LandingStats {
  const hubs: Record<string, HubFigure> = {};
  for (const hub of DECISION_HUBS) {
    if (hub.id === REGION_HUB_ID) {
      hubs[hub.id] = { zones: LOCATIONS.length, scope: "region" };
    } else {
      const nearby = LOCATIONS.filter(
        (l) => haversineKm(hub.lat, hub.lon, l.lat, l.lng) <= HUB_RADIUS_KM
      ).length;
      hubs[hub.id] = { zones: nearby, scope: "nearby" };
    }
  }

  return {
    zones: LOCATIONS.length,
    malls: LOCATIONS.filter((l) => l.type === "mall").length,
    sectors: SECTORS.length,
    byCity: {
      october: LOCATIONS.filter((l) => l.city === "october").length,
      zayed: LOCATIONS.filter((l) => l.city === "zayed").length,
    },
    benchmark: {
      asOfDate: BENCHMARK_METADATA.asOfDate,
      isEstimate: BENCHMARK_METADATA.isBenchmarkEstimate,
    },
    hubRadiusKm: HUB_RADIUS_KM,
    hubs,
  };
}
