export type DecisionStatus =
  | "Pending"
  | "In Progress"
  | "Under Review"
  | "Approved"
  | "Completed"
  | "Cancelled";

export type Alternative = {
  id: string;
  name: string;
  description: string;
  ratings: Record<string, number>;
  rationales: Record<string, string>;
};
export type CriterionDirection = "higher_is_better" | "lower_is_better";
export type Criterion = { id: string; name: string; description: string; weight: number; direction?: CriterionDirection };
export type DecisionComparison = { alternatives: Alternative[]; criteria: Criterion[] };
export type ComparisonResult = {
  alternative_id: string;
  alternative_name: string;
  score: number | null;
  coverage: number;
  complete: boolean;
  rank: number | null;
};
export type DecisionScoring = {
  formula: string;
  total_weight: number;
  ready_for_recommendation: boolean;
  recommended_alternative_id: string | null;
  results: ComparisonResult[];
};

export type ConstraintItem = {
  id: string;
  label: string;
  kind: "hard" | "soft";
  criterion_id?: string | null;
  min_rating?: number | null;
};

export type AssumptionItem = {
  id: string;
  statement: string;
  confidence: "high" | "medium" | "low";
  status: "unverified" | "verified" | "challenged";
  impact: string;
};

export type EvidenceItem = {
  id: string;
  claim: string;
  source_title: string;
  source_url: string;
  source_type: "primary" | "secondary" | "internal" | "user";
  reliability: "high" | "medium" | "low";
  supports_alternative_id?: string | null;
  conflicts_with: string;
  retrieved_at: string;
};

export type RiskItem = {
  id: string;
  title: string;
  severity: "high" | "medium" | "low";
  likelihood: "high" | "medium" | "low";
  mitigation: string;
  alternative_id?: string | null;
};

export type LocationItem = {
  id: string;
  name: string;
  alternative_id?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  notes: string;
  accessibility_note: string;
};

export type SavedScenario = {
  id: string;
  name: string;
  weight_overrides: Record<string, number>;
  notes: string;
  created_at: string;
  resulting_winner_id?: string | null;
  resulting_scores: Record<string, number | null>;
};

export type OutcomeRecord = {
  expected_outcome: string;
  actual_outcome: string;
  outcome_status: "not_recorded" | "on_track" | "mixed" | "missed";
  review_date: string;
  override_reason: string;
  lessons_learned: string;
  recorded_at: string;
};

export type HistoryEvent = {
  timestamp: string;
  event_type: string;
  summary: string;
};

export type BusinessStage = "idea" | "launching" | "operating" | "expanding";

export type BusinessProfile = {
  business_name: string;
  sector: string;
  stage: BusinessStage;
  country_city: string;
  currency: string;
  initial_budget: number | null;
  target_audience: string;
  key_challenges: string;
};
export type FinancialInputs = {
  capex: number;
  monthly_rent: number;
  monthly_salaries: number;
  monthly_utilities: number;
  monthly_marketing: number;
  other_fixed_costs: number;
  average_order_value: number;
  variable_cost_per_unit: number;
  expected_monthly_units: number;
};

export type FinancialScenarioResult = {
  scenario: string;
  volume_multiplier: number;
  monthly_units: number;
  monthly_revenue: number;
  monthly_variable_costs: number;
  monthly_fixed_costs: number;
  monthly_net_profit: number;
  annual_net_profit: number;
  net_margin_percent: number;
  payback_months: number | null;
};

export type FeasibilityReport = {
  currency: string;
  total_capex: number;
  total_monthly_fixed_costs: number;
  average_order_value: number;
  variable_cost_per_unit: number;
  unit_contribution_margin: number;
  contribution_margin_ratio_percent: number;
  break_even_units: number | null;
  break_even_revenue: number | null;
  base_monthly_revenue: number;
  base_monthly_net_profit: number;
  base_annual_net_profit: number;
  annual_roi_percent: number | null;
  payback_months: number | null;
  available_budget: number | null;
  budget_surplus_or_deficit: number | null;
  verdict: "viable" | "marginal" | "not_viable";
  warnings: string[];
  scenarios: FinancialScenarioResult[];
};
export type DecisionTwin = {
  financial_inputs?: FinancialInputs;
  business_profile?: BusinessProfile;
  objectives: string[];
  constraints: ConstraintItem[];
  assumptions: AssumptionItem[];
  evidence: EvidenceItem[];
  risks: RiskItem[];
  locations: LocationItem[];
  scenarios: SavedScenario[];
  outcome: OutcomeRecord;
  history: HistoryEvent[];
};

export type Decision = {
  id: string;
  title: string;
  question: string;
  context: string;
  created_at: string;
  status: DecisionStatus;
  comparison: DecisionComparison;
  twin: DecisionTwin;
  owner_id?: string | null;
};

export type NewDecision = Pick<Decision, "title" | "question" | "context">;

export type AlternativeInsight = {
  alternative_id: string;
  alternative_name: string;
  score: number | null;
  coverage: number;
  complete: boolean;
  rank: number | null;
  strengths: string[];
  weaknesses: string[];
  missing_criteria: string[];
  failed_constraints: string[];
  evidence_count: number;
  risk_count: number;
};

export type CriterionSensitivity = {
  criterion_id: string;
  criterion_name: string;
  weight: number;
  weight_share_percent: number;
  flips_on_double: boolean;
  flips_on_halve: boolean;
  note: string;
};

export type MissingInfoImpact = {
  alternative_id: string;
  alternative_name: string;
  criterion_id: string;
  criterion_name: string;
  criterion_weight: number;
  min_possible_score: number;
  max_possible_score: number;
  score_swing: number;
};

export type RedTeamChallenge = {
  code: string;
  severity: string;
  title: string;
  detail: string;
};

export type DecisionIntelligenceReport = {
  formula: string;
  total_weight: number;
  ready_for_recommendation: boolean;
  recommended_alternative_id: string | null;
  tie_detected: boolean;
  tied_alternative_ids: string[];
  margin_to_runner_up: number | null;
  explanation: string;
  results: ComparisonResult[];
  alternatives: AlternativeInsight[];
  sensitivity: CriterionSensitivity[];
  value_of_information: MissingInfoImpact[];
  red_team_challenges: RedTeamChallenge[];
};

export type SimulationResult = {
  baseline_winner_id: string | null;
  simulated_winner_id: string | null;
  recommendation_changed: boolean;
  baseline_results: ComparisonResult[];
  simulated_results: ComparisonResult[];
  applied_weights: Record<string, number>;
};

export type LocationComparisonReport = {
  provider_status: { provider: string; configured: boolean; note: string };
  total_locations: number;
  geocoded_locations: number;
  items: {
    id: string;
    name: string;
    alternative_id?: string | null;
    has_coordinates: boolean;
    latitude?: number | null;
    longitude?: number | null;
    distance_from_reference_km?: number | null;
    notes: string;
    accessibility_note: string;
  }[];
  missing_coordinates_names: string[];
};

export type ProviderStatus = {
  provider: string;
  configured: boolean;
  model_configured: boolean;
  base_url_configured: boolean;
};

export type AgentFinding = {
  agent_role: string;
  status: "completed" | "failed";
  summary: string;
  key_points: string[];
  facts: string[];
  assumptions: string[];
  error: string;
};

export type MultiAgentAnalysisResponse = {
  executed: boolean;
  status: "not_configured" | "completed" | "partial_failure" | "failed";
  provider: string;
  message: string;
  findings: AgentFinding[];
  synthesis: string;
};

export type DecisionMemorySummary = {
  total_decisions: number;
  decisions_with_outcomes: number;
  outcome_breakdown: Record<string, number>;
  recent_lessons: string[];
};

export type UserPublic = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    const savedToken = typeof window !== "undefined" ? window.localStorage.getItem("rd_auth_token") : null;
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(savedToken ? { Authorization: `Bearer ${savedToken}` } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error("Could not reach the API. Make sure the backend is running.");
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { detail?: string | { msg?: string }[] }
      | null;
    const detail = Array.isArray(body?.detail)
      ? body.detail.map((item) => item.msg).filter(Boolean).join(" ")
      : body?.detail;
    throw new Error(detail || `The API request failed (${response.status}).`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function getSavedDecisions(): Promise<Decision[]> {
  const response = await apiRequest<{ items: Decision[] }>("/api/decisions");
  return response.items;
}

export function getSavedDecision(id: string): Promise<Decision> {
  return apiRequest<Decision>(`/api/decisions/${encodeURIComponent(id)}`);
}

export function updateSavedDecision(id: string, decision: NewDecision): Promise<Decision> {
  return apiRequest<Decision>("/api/decisions/" + encodeURIComponent(id), {
    method: "PUT",
    body: JSON.stringify(decision),
  });
}

export function updateSavedDecisionStatus(id: string, status: DecisionStatus): Promise<Decision> {
  return apiRequest<Decision>(`/api/decisions/${encodeURIComponent(id)}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export function createSavedDecision(decision: NewDecision): Promise<Decision> {
  return apiRequest<Decision>("/api/decisions", {
    method: "POST",
    body: JSON.stringify(decision),
  });
}

export function deleteSavedDecision(id: string): Promise<void> {
  return apiRequest<void>(`/api/decisions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function saveDecisionComparison(id: string, comparison: DecisionComparison): Promise<Decision> {
  return apiRequest<Decision>(`/api/decisions/${encodeURIComponent(id)}/comparison`, {
    method: "PUT",
    body: JSON.stringify({ comparison }),
  });
}

export function scoreDecisionComparison(id: string): Promise<DecisionScoring> {
  return apiRequest<DecisionScoring>(`/api/decisions/${encodeURIComponent(id)}/comparison/score`, {
    method: "POST",
  });
}

export function saveDecisionTwin(id: string, twin: DecisionTwin): Promise<Decision> {
  return apiRequest<Decision>(`/api/decisions/${encodeURIComponent(id)}/twin`, {
    method: "PUT",
    body: JSON.stringify({ twin }),
  });
}

export function analyzeDecisionIntelligence(id: string): Promise<DecisionIntelligenceReport> {
  return apiRequest<DecisionIntelligenceReport>(`/api/decisions/${encodeURIComponent(id)}/intelligence`, {
    method: "POST",
  });
}

export function simulateDecisionWeights(
  id: string,
  weightOverrides: Record<string, number>
): Promise<SimulationResult> {
  return apiRequest<SimulationResult>(`/api/decisions/${encodeURIComponent(id)}/simulate`, {
    method: "POST",
    body: JSON.stringify({ weight_overrides: weightOverrides }),
  });
}

export function saveDecisionScenario(
  id: string,
  name: string,
  weightOverrides: Record<string, number>,
  notes = ""
): Promise<Decision> {
  return apiRequest<Decision>(`/api/decisions/${encodeURIComponent(id)}/scenarios`, {
    method: "POST",
    body: JSON.stringify({ name, weight_overrides: weightOverrides, notes }),
  });
}

export function analyzeDecisionLocations(
  id: string,
  referenceLat?: number | null,
  referenceLon?: number | null
): Promise<LocationComparisonReport> {
  return apiRequest<LocationComparisonReport>(`/api/decisions/${encodeURIComponent(id)}/locations/analyze`, {
    method: "POST",
    body: JSON.stringify({
      reference_lat: referenceLat ?? null,
      reference_lon: referenceLon ?? null,
    }),
  });
}

export function runMultiAgentAnalysis(id: string): Promise<MultiAgentAnalysisResponse> {
  return apiRequest<MultiAgentAnalysisResponse>(`/api/decisions/${encodeURIComponent(id)}/ai/analyze`, {
    method: "POST",
  });
}

export function getAiStatus(): Promise<ProviderStatus> {
  return apiRequest<ProviderStatus>("/api/ai/status");
}

export function getDecisionMemory(): Promise<DecisionMemorySummary> {
  return apiRequest<DecisionMemorySummary>("/api/decisions/memory/patterns");
}

export function registerAccount(
  email: string,
  name: string,
  password: string
): Promise<{ user: UserPublic; token: string }> {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, name, password }),
  });
}

export async function loginAccount(
  email: string,
  password: string
): Promise<{ user: UserPublic; token: string }> {
  const res = await apiRequest<{ user: UserPublic; token: string }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (typeof window !== "undefined" && res?.token) {
    window.localStorage.setItem("rd_auth_token", res.token);
  }
  return res;
}

export async function logoutAccount(): Promise<void> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem("rd_auth_token");
  }
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export function getCurrentUser(): Promise<UserPublic> {
  return apiRequest<UserPublic>("/api/auth/me");
}

export function saveBusinessProfile(
  decision: Decision,
  profile: BusinessProfile
): Promise<Decision> {
  const updatedTwin: DecisionTwin = {
    ...decision.twin,
    business_profile: profile,
  };
  return saveDecisionTwin(decision.id, updatedTwin);
}

export function runFinancialFeasibility(
  id: string,
  inputs: FinancialInputs
): Promise<FeasibilityReport> {
  return apiRequest<FeasibilityReport>(`/api/decisions/${encodeURIComponent(id)}/feasibility`, {
    method: "POST",
    body: JSON.stringify(inputs),
  });
}
