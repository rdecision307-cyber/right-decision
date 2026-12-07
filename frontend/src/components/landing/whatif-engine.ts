/**
 * Landing-page What-If engine.
 *
 * Pure functions, no data imports (the dataset is passed in), so this file is
 * trivially testable and never drags the benchmark data into a bundle by itself.
 *
 * It generalises the platform's own `locationFitScore` (see `calculateFeasibility`
 * in `src/lib/octoberZayedData.ts`):
 *
 *   fit = clamp(40, 99, round( 0.4 * footfall
 *                            + 0.3 * accessibility
 *                            + 0.2 * (100 - competition)
 *                            + (10 if the sector is ideal for the location) ))
 *
 * With `PLATFORM_WEIGHTS` the result is identical to the platform's number
 * (verified for every sector x location pair). Moving a weight changes the
 * relative emphasis; the overall scale is kept at the platform's 0.9 so scores
 * stay comparable.
 *
 * NOTE: the platform's weights are inlined in `calculateFeasibility`, so they are
 * mirrored here. Parity was verified for every sector x location pair; if the
 * platform formula ever changes, update PLATFORM_WEIGHTS (and the constants
 * above) to match.
 */

import type { CommercialLocation } from "../../lib/octoberZayedData";

export interface FitWeights {
  footfall: number;
  accessibility: number;
  lowCompetition: number;
}

export const PLATFORM_WEIGHTS: Readonly<FitWeights> = {
  footfall: 0.4,
  accessibility: 0.3,
  lowCompetition: 0.2,
};

export const IDEAL_SECTOR_BONUS = 10;
export const FIT_MIN = 40;
export const FIT_MAX = 99;

const PLATFORM_TOTAL =
  PLATFORM_WEIGHTS.footfall + PLATFORM_WEIGHTS.accessibility + PLATFORM_WEIGHTS.lowCompetition;

/** Slider positions (0-100 each) that reproduce the platform weighting exactly. */
export const PLATFORM_EMPHASIS: Readonly<FitWeights> = {
  footfall: PLATFORM_WEIGHTS.footfall * 100,
  accessibility: PLATFORM_WEIGHTS.accessibility * 100,
  lowCompetition: PLATFORM_WEIGHTS.lowCompetition * 100,
};

/**
 * Turn raw slider positions into weights whose total equals the platform's total
 * (0.9). If every slider is at zero there is no preference to express, so the
 * platform weighting is returned.
 */
export function weightsFromEmphasis(emphasis: FitWeights): FitWeights {
  const sum = emphasis.footfall + emphasis.accessibility + emphasis.lowCompetition;
  if (sum <= 0) return { ...PLATFORM_WEIGHTS };
  const k = PLATFORM_TOTAL / sum;
  // Snap to the platform's literal weights when the sliders sit (within float noise)
  // at the platform position. Several locations score exactly x.5, where a 1e-16
  // error from 40/90*0.9 would flip Math.round and break parity with the platform.
  const snap = (value: number, reference: number) => (Math.abs(value - reference) < 1e-9 ? reference : value);
  return {
    footfall: snap(emphasis.footfall * k, PLATFORM_WEIGHTS.footfall),
    accessibility: snap(emphasis.accessibility * k, PLATFORM_WEIGHTS.accessibility),
    lowCompetition: snap(emphasis.lowCompetition * k, PLATFORM_WEIGHTS.lowCompetition),
  };
}

/** Each factor's share of the total emphasis, as whole percentages that sum to 100. */
export function emphasisShares(emphasis: FitWeights): FitWeights {
  const sum = emphasis.footfall + emphasis.accessibility + emphasis.lowCompetition;
  if (sum <= 0) return emphasisShares(PLATFORM_EMPHASIS);
  const raw = [
    (emphasis.footfall / sum) * 100,
    (emphasis.accessibility / sum) * 100,
    (emphasis.lowCompetition / sum) * 100,
  ];
  const floor = raw.map(Math.floor);
  let rest = 100 - floor.reduce((a, b) => a + b, 0);
  // Largest-remainder rounding so the three shares always add up to exactly 100.
  const order = raw.map((v, i) => ({ i, frac: v - floor[i] })).sort((a, b) => b.frac - a.frac);
  for (const { i } of order) {
    if (rest <= 0) break;
    floor[i] += 1;
    rest -= 1;
  }
  return { footfall: floor[0], accessibility: floor[1], lowCompetition: floor[2] };
}

export function rawFit(loc: CommercialLocation, sectorId: string, w: FitWeights): number {
  const bonus = loc.idealSectors.includes(sectorId) ? IDEAL_SECTOR_BONUS : 0;
  return (
    w.footfall * loc.footfallScore +
    w.accessibility * loc.accessibilityScore +
    w.lowCompetition * (100 - loc.competitionIndex) +
    bonus
  );
}

/** The score as the platform would display it (rounded and clamped). */
export function fitScore(loc: CommercialLocation, sectorId: string, w: FitWeights): number {
  return Math.min(FIT_MAX, Math.max(FIT_MIN, Math.round(rawFit(loc, sectorId, w))));
}

export interface RankedLocation {
  location: CommercialLocation;
  /** Displayed score (platform rounding and clamping). */
  score: number;
  /** 1-based position under the current weights. */
  rank: number;
  /** 1-based position under the platform weights. */
  platformRank: number;
  /** platformRank - rank: positive = moved up, negative = moved down. */
  movement: number;
}

/**
 * Rank locations for a sector. Ordering uses the unrounded score so close
 * calls are not decided by rounding; ties fall back to footfall, then id, so the
 * order is fully deterministic.
 */
export function rankLocations(
  locations: readonly CommercialLocation[],
  sectorId: string,
  weights: FitWeights
): RankedLocation[] {
  const order = (w: FitWeights) =>
    locations
      .map((location) => ({ location, raw: rawFit(location, sectorId, w) }))
      .sort(
        (a, b) =>
          b.raw - a.raw ||
          b.location.footfallScore - a.location.footfallScore ||
          a.location.id.localeCompare(b.location.id)
      );

  const platformPos = new Map<string, number>();
  order(PLATFORM_WEIGHTS).forEach((row, i) => platformPos.set(row.location.id, i + 1));

  return order(weights).map((row, i) => {
    const platformRank = platformPos.get(row.location.id) ?? i + 1;
    return {
      location: row.location,
      score: fitScore(row.location, sectorId, weights),
      rank: i + 1,
      platformRank,
      movement: platformRank - (i + 1),
    };
  });
}
