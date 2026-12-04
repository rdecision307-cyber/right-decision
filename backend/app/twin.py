"""Structured Decision Twin models for living, traceable decision state."""

from datetime import UTC, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.feasibility import FinancialInputs


class BusinessProfile(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    business_name: str = Field(default="", max_length=160)
    sector: str = Field(default="", max_length=100)
    stage: Literal["idea", "launching", "operating", "expanding"] = "idea"
    country_city: str = Field(default="", max_length=160)
    currency: str = Field(default="EGP", min_length=2, max_length=10)
    initial_budget: float | None = Field(default=None, ge=0)
    target_audience: str = Field(default="", max_length=300)
    key_challenges: str = Field(default="", max_length=500)


class ConstraintItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    label: str = Field(min_length=1, max_length=200)
    kind: Literal["hard", "soft"] = "hard"
    criterion_id: str | None = Field(default=None, max_length=80)
    min_rating: int | None = Field(default=None, ge=1, le=5)


class AssumptionItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    statement: str = Field(min_length=3, max_length=500)
    confidence: Literal["high", "medium", "low"] = "medium"
    status: Literal["unverified", "verified", "challenged"] = "unverified"
    impact: str = Field(default="", max_length=400)


class EvidenceItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    claim: str = Field(min_length=3, max_length=500)
    source_title: str = Field(min_length=1, max_length=200)
    source_url: str = Field(default="", max_length=500)
    source_type: Literal["primary", "secondary", "internal", "user"] = "user"
    reliability: Literal["high", "medium", "low"] = "medium"
    supports_alternative_id: str | None = Field(default=None, max_length=80)
    conflicts_with: str = Field(default="", max_length=300)
    retrieved_at: str = Field(default="", max_length=64)


class RiskItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=2, max_length=200)
    severity: Literal["high", "medium", "low"] = "medium"
    likelihood: Literal["high", "medium", "low"] = "medium"
    mitigation: str = Field(default="", max_length=500)
    alternative_id: str | None = Field(default=None, max_length=80)


class LocationItem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=160)
    alternative_id: str | None = Field(default=None, max_length=80)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    notes: str = Field(default="", max_length=500)
    accessibility_note: str = Field(default="", max_length=300)


class SavedScenario(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    weight_overrides: dict[str, int] = Field(default_factory=dict)
    notes: str = Field(default="", max_length=500)
    created_at: str = Field(default_factory=lambda: datetime.now(UTC).isoformat(), max_length=64)
    resulting_winner_id: str | None = Field(default=None, max_length=80)
    resulting_scores: dict[str, float | None] = Field(default_factory=dict)


class OutcomeRecord(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    expected_outcome: str = Field(default="", max_length=1000)
    actual_outcome: str = Field(default="", max_length=1000)
    outcome_status: Literal["not_recorded", "on_track", "mixed", "missed"] = "not_recorded"
    review_date: str = Field(default="", max_length=32)
    override_reason: str = Field(default="", max_length=600)
    lessons_learned: str = Field(default="", max_length=1000)
    recorded_at: str = Field(default="", max_length=64)


class HistoryEvent(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    timestamp: str = Field(default_factory=lambda: datetime.now(UTC).isoformat(), max_length=64)
    event_type: str = Field(min_length=1, max_length=60)
    summary: str = Field(min_length=1, max_length=300)


class DecisionTwin(BaseModel):
    """Living digital model of a decision connecting business profile, inputs, evidence, risks, and outcomes."""

    model_config = ConfigDict(extra="forbid")

    business_profile: BusinessProfile = Field(default_factory=BusinessProfile)
    financial_inputs: FinancialInputs = Field(default_factory=FinancialInputs)
    objectives: list[str] = Field(default_factory=list, max_length=10)
    constraints: list[ConstraintItem] = Field(default_factory=list, max_length=15)
    assumptions: list[AssumptionItem] = Field(default_factory=list, max_length=20)
    evidence: list[EvidenceItem] = Field(default_factory=list, max_length=30)
    risks: list[RiskItem] = Field(default_factory=list, max_length=20)
    locations: list[LocationItem] = Field(default_factory=list, max_length=15)
    scenarios: list[SavedScenario] = Field(default_factory=list, max_length=20)
    outcome: OutcomeRecord = Field(default_factory=OutcomeRecord)
    history: list[HistoryEvent] = Field(default_factory=list, max_length=50)


class DecisionTwinUpdate(BaseModel):
    twin: DecisionTwin


def append_history(twin: DecisionTwin, event_type: str, summary: str) -> DecisionTwin:
    """Return a copy of the twin with a new bounded history event."""
    events = [
        HistoryEvent(event_type=event_type, summary=summary[:300]),
        *twin.history,
    ][:50]
    return twin.model_copy(update={"history": events})

