import {
  LOCATIONS,
  SECTORS,
  calculateFeasibility,
  type CommercialLocation,
  type FeasibilityResult,
} from "../../lib/octoberZayedData";

export interface WhatIfWeights {
  location: number;
  roi: number;
  resilience: number;
}

export interface RankedLocationResult {
  location: CommercialLocation;
  feasibility: FeasibilityResult;
  locationScore: number;
  roiScore: number;
  resilienceScore: number;
  compositeScore: number;
}

export function runWhatIfSimulation(params: {
  sectorId: string;
  cityFilter: "all" | "october" | "zayed";
  budgetEgp: number;
  areaSqm: number;
  weights: WhatIfWeights;
}): RankedLocationResult[] {
  const sector = SECTORS.find((s) => s.id === params.sectorId) || SECTORS[0];
  const totalWeight = Math.max(
    1,
    params.weights.location + params.weights.roi + params.weights.resilience
  );

  const filtered = LOCATIONS.filter(
    (loc) => params.cityFilter === "all" || loc.city === params.cityFilter
  );

  return filtered
    .map((location) => {
      const feasibility = calculateFeasibility({
        sectorId: sector.id,
        locationId: location.id,
        areaSqm: params.areaSqm,
        budgetEgp: params.budgetEgp,
        dealType: "rent",
        customStaff: sector.defaultStaff.map((s) => ({ ...s })),
        extraMonthlyExpensesEgp: 0,
      });

      const roiScore = Math.min(
        100,
        Math.max(0, Math.round(((feasibility.annualRoiPercent + 20) / 100) * 100))
      );

      const rentRatio =
        feasibility.expectedMonthlyRevenueEgp > 0
          ? feasibility.monthlyRentEgp / feasibility.expectedMonthlyRevenueEgp
          : 1;
      const rentHealth = Math.max(0, Math.min(100, Math.round((1 - rentRatio * 2.2) * 100)));
      const bufferHealth = feasibility.budgetGapEgp >= 0 ? 90 : 45;
      const resilienceScore = Math.round(
        (100 - location.competitionIndex) * 0.4 + rentHealth * 0.35 + bufferHealth * 0.25
      );

      const compositeScore = Number(
        (
          (feasibility.locationFitScore * params.weights.location +
            roiScore * params.weights.roi +
            resilienceScore * params.weights.resilience) /
          totalWeight
        ).toFixed(1)
      );

      return {
        location,
        feasibility,
        locationScore: feasibility.locationFitScore,
        roiScore,
        resilienceScore,
        compositeScore,
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore);
}