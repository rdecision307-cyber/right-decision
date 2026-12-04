from .decisions import normalize_criterion_rating
"""Deterministic Decision Intelligence, Sensitivity, Value-of-Information, and Red Team engine."""

from pydantic import BaseModel, Field

from .decisions import ComparisonResult, DecisionComparison, DecisionRecord, score_comparison
from .twin import DecisionTwin


class AlternativeInsight(BaseModel):
    alternative_id: str
    alternative_name: str
    score: float | None
    coverage: float
    complete: bool
    rank: int | None
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    missing_criteria: list[str] = Field(default_factory=list)
    failed_constraints: list[str] = Field(default_factory=list)
    soft_constraint_warnings: list[str] = Field(default_factory=list)
    evidence_count: int = 0
    risk_count: int = 0


class CriterionSensitivity(BaseModel):
    criterion_id: str
    criterion_name: str
    weight: int
    weight_share_percent: float
    flips_on_double: bool
    flips_on_halve: bool
    note: str


class MissingInfoImpact(BaseModel):
    alternative_id: str
    alternative_name: str
    criterion_id: str
    criterion_name: str
    criterion_weight: int
    min_possible_score: float
    max_possible_score: float
    score_swing: float


class RedTeamChallenge(BaseModel):
    code: str
    severity: str
    title: str
    detail: str


class DecisionIntelligenceReport(BaseModel):
    formula: str
    total_weight: int
    ready_for_recommendation: bool
    recommended_alternative_id: str | None
    tie_detected: bool
    tied_alternative_ids: list[str] = Field(default_factory=list)
    margin_to_runner_up: float | None = None
    explanation: str
    results: list[ComparisonResult] = Field(default_factory=list)
    alternatives: list[AlternativeInsight] = Field(default_factory=list)
    sensitivity: list[CriterionSensitivity] = Field(default_factory=list)
    value_of_information: list[MissingInfoImpact] = Field(default_factory=list)
    red_team_challenges: list[RedTeamChallenge] = Field(default_factory=list)


class SimulationRequest(BaseModel):
    weight_overrides: dict[str, int] = Field(default_factory=dict)


class SimulationResult(BaseModel):
    baseline_winner_id: str | None
    simulated_winner_id: str | None
    recommendation_changed: bool
    baseline_results: list[ComparisonResult]
    simulated_results: list[ComparisonResult]
    applied_weights: dict[str, int]


def _apply_weights(comparison: DecisionComparison, weight_overrides: dict[str, int]) -> DecisionComparison:
    updated_criteria = []
    for criterion in comparison.criteria:
        override = weight_overrides.get(criterion.id)
        if override is not None:
            clamped = max(1, min(100, int(override)))
            updated_criteria.append(criterion.model_copy(update={"weight": clamped}))
        else:
            updated_criteria.append(criterion)
    return comparison.model_copy(update={"criteria": updated_criteria})


def simulate_comparison(
    comparison: DecisionComparison, weight_overrides: dict[str, int]
) -> SimulationResult:
    """Recompute weighted scores under modified criterion weights without mutating saved data."""
    baseline = score_comparison(comparison)
    modified = _apply_weights(comparison, weight_overrides)
    simulated = score_comparison(modified)
    return SimulationResult(
        baseline_winner_id=baseline.recommended_alternative_id,
        simulated_winner_id=simulated.recommended_alternative_id,
        recommendation_changed=baseline.recommended_alternative_id != simulated.recommended_alternative_id,
        baseline_results=baseline.results,
        simulated_results=simulated.results,
        applied_weights={c.id: c.weight for c in modified.criteria},
    )


def analyze_decision(decision: DecisionRecord) -> DecisionIntelligenceReport:
    """Compute explainable weighted scoring, sensitivity, VoI, and Red Team challenges."""
    comparison = decision.comparison
    twin: DecisionTwin = decision.twin
    scoring = score_comparison(comparison)

    ranked = sorted(
        (item for item in scoring.results if item.score is not None),
        key=lambda item: (item.rank or 999, -(item.score or 0.0), item.alternative_name.casefold()),
    )
    top_score = ranked[0].score if ranked else None
    tied_ids = (
        [item.alternative_id for item in ranked if item.score == top_score]
        if top_score is not None
        else []
    )
    tie_detected = len(tied_ids) > 1
    margin: float | None = None
    if len(ranked) >= 2 and ranked[0].score is not None and ranked[1].score is not None:
        margin = round(ranked[0].score - ranked[1].score, 2)

    criteria_by_id = {c.id: c for c in comparison.criteria}
    insights: list[AlternativeInsight] = []
    results_by_id = {r.alternative_id: r for r in scoring.results}

    for alt in comparison.alternatives:
        res = results_by_id[alt.id]
        strengths = [
            criteria_by_id[cid].name
            for cid, rating in sorted(
                alt.ratings.items(),
                key=lambda kv: (
                    -criteria_by_id[kv[0]].weight,
                    -normalize_criterion_rating(criteria_by_id[kv[0]], kv[1]),
                ),
            )
            if cid in criteria_by_id and normalize_criterion_rating(criteria_by_id[cid], rating) >= 4
        ]
        weaknesses = [
            criteria_by_id[cid].name
            for cid, rating in sorted(
                alt.ratings.items(),
                key=lambda kv: (
                    -criteria_by_id[kv[0]].weight,
                    normalize_criterion_rating(criteria_by_id[kv[0]], kv[1]),
                ),
            )
            if cid in criteria_by_id and normalize_criterion_rating(criteria_by_id[cid], rating) <= 2
        ]
        missing = [c.name for c in comparison.criteria if c.id not in alt.ratings]
        failed_constraints = []
        soft_constraint_warnings = []
        for constraint in twin.constraints:
            kind = getattr(constraint, "kind", "hard") or "hard"
            if not constraint.criterion_id or constraint.criterion_id not in criteria_by_id:
                if kind == "hard" and constraint.min_rating is not None:
                    failed_constraints.append(f"{constraint.label} (unlinked criterion)")
                continue
            if constraint.min_rating is not None:
                crit = criteria_by_id[constraint.criterion_id]
                raw_rating = alt.ratings.get(constraint.criterion_id)
                if raw_rating is None:
                    if kind == "hard":
                        failed_constraints.append(f"{constraint.label} (missing rating)")
                    else:
                        soft_constraint_warnings.append(f"{constraint.label} (missing rating)")
                else:
                    eff_rating = normalize_criterion_rating(crit, raw_rating)
                    if eff_rating < constraint.min_rating:
                        if kind == "hard":
                            failed_constraints.append(constraint.label)
                        else:
                            soft_constraint_warnings.append(constraint.label)

        ev_count = sum(1 for e in twin.evidence if e.supports_alternative_id == alt.id)
        rk_count = sum(1 for r in twin.risks if r.alternative_id == alt.id)
        insights.append(
            AlternativeInsight(
                alternative_id=alt.id,
                alternative_name=alt.name,
                score=res.score,
                coverage=res.coverage,
                complete=res.complete,
                rank=res.rank,
                strengths=strengths,
                weaknesses=weaknesses,
                missing_criteria=missing,
                failed_constraints=failed_constraints,
                soft_constraint_warnings=soft_constraint_warnings,
                evidence_count=ev_count,
                risk_count=rk_count,
            )
        )

    # Sensitivity analysis per criterion
    sensitivity: list[CriterionSensitivity] = []
    if scoring.total_weight > 0 and len(comparison.alternatives) >= 2:
        for criterion in comparison.criteria:
            share = round(criterion.weight / scoring.total_weight * 100, 1)
            doubled = simulate_comparison(comparison, {criterion.id: min(100, criterion.weight * 2)})
            halved = simulate_comparison(comparison, {criterion.id: max(1, criterion.weight // 2)})
            flips = doubled.recommendation_changed or halved.recommendation_changed
            if not scoring.ready_for_recommendation:
                note = f"Uncertain: '{criterion.name}' ({share}% weight) cannot be declared stable while ratings are incomplete."
            else:
                note = (
                    f"High sensitivity: changing '{criterion.name}' weight can flip the top option."
                    if flips
                    else f"Stable: '{criterion.name}' accounts for {share}% of total weight."
                )
            sensitivity.append(
                CriterionSensitivity(
                    criterion_id=criterion.id,
                    criterion_name=criterion.name,
                    weight=criterion.weight,
                    weight_share_percent=share,
                    flips_on_double=doubled.recommendation_changed,
                    flips_on_halve=halved.recommendation_changed,
                    note=note,
                )
            )

    # Value of Information: impact of each missing rating (1 vs 5)
    voi_items: list[MissingInfoImpact] = []
    for alt in comparison.alternatives:
        entered_w = sum(c.weight for c in comparison.criteria if c.id in alt.ratings)
        entered_pts = sum(
            c.weight * normalize_criterion_rating(c, alt.ratings[c.id])
            for c in comparison.criteria
            if c.id in alt.ratings
        )
        for criterion in comparison.criteria:
            if criterion.id not in alt.ratings:
                new_w = entered_w + criterion.weight
                min_s = round((entered_pts + criterion.weight * 1) / new_w, 2)
                max_s = round((entered_pts + criterion.weight * 5) / new_w, 2)
                voi_items.append(
                    MissingInfoImpact(
                        alternative_id=alt.id,
                        alternative_name=alt.name,
                        criterion_id=criterion.id,
                        criterion_name=criterion.name,
                        criterion_weight=criterion.weight,
                        min_possible_score=min_s,
                        max_possible_score=max_s,
                        score_swing=round(max_s - min_s, 2),
                    )
                )
    voi_items.sort(key=lambda item: (-item.score_swing, -item.criterion_weight, item.alternative_name))

    # Deterministic Red Team challenges
    challenges: list[RedTeamChallenge] = []
    if len(comparison.alternatives) < 2 or not comparison.criteria:
        challenges.append(
            RedTeamChallenge(
                code="INSUFFICIENT_STRUCTURE",
                severity="high",
                title="Decision structure is incomplete",
                detail="At least two alternatives and one criterion are required before a recommendation can be trusted.",
            )
        )
    if voi_items:
        top_missing = voi_items[0]
        challenges.append(
            RedTeamChallenge(
                code="INCOMPLETE_COVERAGE",
                severity="high",
                title="Missing ratings create score uncertainty",
                detail=(
                    f"{len(voi_items)} rating(s) are missing. Rating '{top_missing.alternative_name}' on "
                    f"'{top_missing.criterion_name}' (weight {top_missing.criterion_weight}) swings its score "
                    f"between {top_missing.min_possible_score} and {top_missing.max_possible_score}."
                ),
            )
        )
    if tie_detected and len(tied_ids) >= 2:
        challenges.append(
            RedTeamChallenge(
                code="TOP_TIE",
                severity="medium",
                title="Top alternatives are tied",
                detail="Multiple alternatives achieved the exact same weighted score. Add a tie-breaking criterion or refine weights.",
            )
        )
    elif margin is not None and margin < 0.25 and scoring.ready_for_recommendation:
        challenges.append(
            RedTeamChallenge(
                code="NARROW_MARGIN",
                severity="medium",
                title="Lead margin is narrow",
                detail=f"The top option leads by only {margin} points on a 1–5 scale. Test weight sensitivity before committing.",
            )
        )
    dominant = [s for s in sensitivity if s.weight_share_percent >= 50.0 and len(sensitivity) > 1]
    for item in dominant:
        challenges.append(
            RedTeamChallenge(
                code="SINGLE_CRITERION_DOMINANCE",
                severity="medium",
                title=f"'{item.criterion_name}' dominates the model ({item.weight_share_percent}%)",
                detail="A single criterion carries half or more of total decision weight, which can mask weaknesses on other dimensions.",
            )
        )

    total_ratings = sum(len(a.ratings) for a in comparison.alternatives)
    total_rationales = sum(1 for a in comparison.alternatives for r in a.rationales.values() if r.strip())
    if total_ratings > 0 and total_rationales == 0:
        challenges.append(
            RedTeamChallenge(
                code="NO_RATIONALES",
                severity="medium",
                title="Ratings lack written justification",
                detail="None of the entered ratings include a rationale, reducing auditability and team alignment.",
            )
        )
    unverified_assumptions = [a for a in twin.assumptions if a.status != "verified"]
    if unverified_assumptions:
        challenges.append(
            RedTeamChallenge(
                code="UNVERIFIED_ASSUMPTIONS",
                severity="medium",
                title=f"{len(unverified_assumptions)} assumption(s) remain unverified",
                detail="Verify or challenge key assumptions in the Decision Twin before finalizing.",
            )
        )
    high_risks = [r for r in twin.risks if r.severity == "high" and not r.mitigation.strip()]
    if high_risks:
        challenges.append(
            RedTeamChallenge(
                code="UNMITIGATED_HIGH_RISKS",
                severity="high",
                title=f"{len(high_risks)} high-severity risk(s) lack mitigation",
                detail="Document concrete mitigations for high-severity risks before approval.",
            )
        )
    if scoring.recommended_alternative_id:
        winner_insight = next(
            (i for i in insights if i.alternative_id == scoring.recommended_alternative_id),
            None,
        )
        if winner_insight and winner_insight.failed_constraints:
            challenges.append(
                RedTeamChallenge(
                    code="CONSTRAINT_VIOLATION",
                    severity="high",
                    title="Leading option violates a defined constraint",
                    detail=f"'{winner_insight.alternative_name}' failed: {', '.join(winner_insight.failed_constraints)}.",
                )
            )
        if winner_insight and winner_insight.evidence_count == 0 and twin.evidence:
            challenges.append(
                RedTeamChallenge(
                    code="NO_EVIDENCE_FOR_WINNER",
                    severity="medium",
                    title="Leading option has no linked evidence",
                    detail=f"Link supporting primary or secondary evidence to '{winner_insight.alternative_name}' in the Evidence Graph.",
                )
            )

    disqualified_ids = {i.alternative_id for i in insights if i.failed_constraints}
    if disqualified_ids:
        eligible_ranked = [
            item for item in ranked
            if item.alternative_id not in disqualified_ids and item.complete
        ]
        if eligible_ranked:
            new_winner = eligible_ranked[0]
            scoring = scoring.model_copy(
                update={
                    "recommended_alternative_id": new_winner.alternative_id,
                    "ready_for_recommendation": True,
                }
            )
            tie_detected = len([x for x in eligible_ranked if x.score == new_winner.score]) > 1
            margin = (
                round((new_winner.score or 0.0) - (eligible_ranked[1].score or 0.0), 2)
                if len(eligible_ranked) >= 2
                else None
            )
        else:
            scoring = scoring.model_copy(
                update={
                    "recommended_alternative_id": None,
                    "ready_for_recommendation": False,
                }
            )

    if scoring.ready_for_recommendation and scoring.recommended_alternative_id:
        winner_name = results_by_id[scoring.recommended_alternative_id].alternative_name
        explanation = (
            f"'{winner_name}' leads with {results_by_id[scoring.recommended_alternative_id].score}/5 "
            f"at 100% criterion coverage"
            + (f" (margin +{margin})." if margin is not None else ".")
        )
    elif tie_detected:
        explanation = "No single recommendation: top alternatives are tied with equal weighted scores."
    else:
        explanation = "No recommendation issued yet: at least two alternatives, one criterion, and complete ratings are required."

    return DecisionIntelligenceReport(
        formula=scoring.formula,
        total_weight=scoring.total_weight,
        ready_for_recommendation=scoring.ready_for_recommendation,
        recommended_alternative_id=scoring.recommended_alternative_id,
        tie_detected=tie_detected,
        tied_alternative_ids=tied_ids,
        margin_to_runner_up=margin,
        explanation=explanation,
        results=scoring.results,
        alternatives=insights,
        sensitivity=sensitivity,
        value_of_information=voi_items,
        red_team_challenges=challenges,
    )
