"""SQLite persistence and validated API models for saved decisions."""

import sqlite3
import json
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Iterator, Literal
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .twin import DecisionTwin, append_history


class DecisionCreate(BaseModel):
    """Fields required to start a decision workflow."""

    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=3, max_length=120)
    question: str = Field(min_length=10, max_length=1000)
    context: str = Field(default="", max_length=2000)


DecisionStatus = Literal[
    "Pending",
    "In Progress",
    "Under Review",
    "Approved",
    "Completed",
    "Cancelled",
]


class DecisionStatusUpdate(BaseModel):
    """A validated status change for a saved decision."""

    status: DecisionStatus


class DecisionUpdate(DecisionCreate):
    """Fields that can be changed on an existing decision."""


class AlternativeInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=1000)
    ratings: dict[str, int] = Field(default_factory=dict)
    rationales: dict[str, str] = Field(default_factory=dict)


CriterionDirection = Literal["higher_is_better", "lower_is_better"]


class CriterionInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)
    weight: int = Field(ge=1, le=100)
    direction: CriterionDirection = "higher_is_better"


class DecisionComparison(BaseModel):
    model_config = ConfigDict(extra="forbid")
    alternatives: list[AlternativeInput] = Field(default_factory=list, max_length=10)
    criteria: list[CriterionInput] = Field(default_factory=list, max_length=12)

    @model_validator(mode="after")
    def validate_references(self):
        alternative_ids = [item.id for item in self.alternatives]
        criterion_ids = [item.id for item in self.criteria]
        if len(set(alternative_ids)) != len(alternative_ids):
            raise ValueError("Alternative IDs must be unique.")
        if len(set(criterion_ids)) != len(criterion_ids):
            raise ValueError("Criterion IDs must be unique.")
        criterion_set = set(criterion_ids)
        for alternative in self.alternatives:
            if set(alternative.ratings) - criterion_set or set(alternative.rationales) - criterion_set:
                raise ValueError("Ratings and rationales must reference existing criteria.")
            if any(value < 1 or value > 5 for value in alternative.ratings.values()):
                raise ValueError("Ratings must be between 1 and 5.")
            if any(len(value) > 1000 for value in alternative.rationales.values()):
                raise ValueError("Rationales must be at most 1000 characters.")
        return self


class ComparisonResult(BaseModel):
    alternative_id: str
    alternative_name: str
    score: float | None
    coverage: float
    complete: bool
    rank: int | None


class DecisionScoring(BaseModel):
    formula: str
    total_weight: int
    results: list[ComparisonResult]
    recommended_alternative_id: str | None
    ready_for_recommendation: bool


class DecisionComparisonUpdate(BaseModel):
    comparison: DecisionComparison


class DecisionRecord(DecisionCreate):
    """A saved decision returned by the API."""
    id: str
    created_at: datetime
    status: DecisionStatus = "Pending"
    comparison: DecisionComparison = Field(default_factory=DecisionComparison)
    twin: DecisionTwin = Field(default_factory=DecisionTwin)
    owner_id: str | None = None


class DecisionList(BaseModel):
    """A collection of saved decisions."""

    items: list[DecisionRecord]


@contextmanager
def _connect(database_path: Path) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(database_path, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        with connection:
            yield connection
    finally:
        connection.close()


_SELECT_COLUMNS = (
    "id, title, question, context, created_at, status, comparison_json, twin_json, owner_id"
)
_STATUS_CHECK_SQL = (
    "CHECK (status IN ('Pending', 'In Progress', 'Under Review', 'Approved', 'Completed', 'Cancelled'))"
)


def initialize_database(database_path: Path) -> None:
    """Create and safely migrate the SQLite schema without losing existing rows."""
    database_path.parent.mkdir(parents=True, exist_ok=True)
    with _connect(database_path) as connection:
        connection.execute(
            f"""
            CREATE TABLE IF NOT EXISTS decisions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                question TEXT NOT NULL,
                context TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending' {_STATUS_CHECK_SQL},
                comparison_json TEXT NOT NULL DEFAULT '{{}}',
                twin_json TEXT NOT NULL DEFAULT '{{}}',
                owner_id TEXT DEFAULT NULL
            )
            """
        )
        columns = {
            row["name"] for row in connection.execute("PRAGMA table_info(decisions)")
        }
        if "status" not in columns:
            connection.execute(
                f"ALTER TABLE decisions ADD COLUMN status TEXT NOT NULL DEFAULT 'Pending' {_STATUS_CHECK_SQL}"
            )
        if "comparison_json" not in columns:
            connection.execute(
                "ALTER TABLE decisions ADD COLUMN comparison_json TEXT NOT NULL DEFAULT '{}'"
            )
        if "twin_json" not in columns:
            connection.execute(
                "ALTER TABLE decisions ADD COLUMN twin_json TEXT NOT NULL DEFAULT '{}'"
            )
        if "owner_id" not in columns:
            connection.execute(
                "ALTER TABLE decisions ADD COLUMN owner_id TEXT DEFAULT NULL"
            )

        schema_row = connection.execute(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'decisions'"
        ).fetchone()
        table_sql = (schema_row["sql"] or "") if schema_row else ""
        if "Under Review" not in table_sql:
            connection.execute(
                f"""
                CREATE TABLE decisions_migrated (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    question TEXT NOT NULL,
                    context TEXT NOT NULL DEFAULT '',
                    created_at TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'Pending' {_STATUS_CHECK_SQL},
                    comparison_json TEXT NOT NULL DEFAULT '{{}}',
                    twin_json TEXT NOT NULL DEFAULT '{{}}',
                    owner_id TEXT DEFAULT NULL
                )
                """
            )
            connection.execute(
                f"""
                INSERT INTO decisions_migrated ({_SELECT_COLUMNS})
                SELECT {_SELECT_COLUMNS} FROM decisions
                """
            )
            connection.execute("DROP TABLE decisions")
            connection.execute("ALTER TABLE decisions_migrated RENAME TO decisions")

        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_decisions_created ON decisions (created_at DESC, id DESC)"
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_decisions_owner ON decisions (owner_id)"
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
            )
            """
        )
        connection.execute(
            "CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id)"
        )


def _record(row: sqlite3.Row) -> DecisionRecord:
    keys = set(row.keys())
    return DecisionRecord(
        id=row["id"],
        title=row["title"],
        question=row["question"],
        context=row["context"],
        created_at=datetime.fromisoformat(row["created_at"]),
        status=row["status"],
        comparison=DecisionComparison.model_validate_json(row["comparison_json"] or "{}") if "comparison_json" in keys else DecisionComparison(),
        twin=DecisionTwin.model_validate_json(row["twin_json"] or "{}") if "twin_json" in keys else DecisionTwin(),
        owner_id=row["owner_id"] if "owner_id" in keys else None,
    )


def create_decision(
    payload: DecisionCreate, database_path: Path, owner_id: str | None = None
) -> DecisionRecord:
    """Insert and return a decision using parameterized SQL."""
    decision_id = str(uuid4())
    created_at = datetime.now(UTC).isoformat()
    initial_twin = append_history(DecisionTwin(), "created", f"Created decision: {payload.title}")
    with _connect(database_path) as connection:
        connection.execute(
            "INSERT INTO decisions (id, title, question, context, created_at, status, twin_json, owner_id) "
            "VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?)",
            (decision_id, payload.title, payload.question, payload.context, created_at, initial_twin.model_dump_json(), owner_id),
        )
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?",
            (decision_id,),
        ).fetchone()
    return _record(row)


def _owner_clause(owner_id: str | None) -> tuple[str, tuple]:
    if owner_id is None:
        owner_id = '__anonymous_isolated__'
        return "", ()
    return " AND owner_id = ?", (owner_id,)


def update_decision(
    decision_id: str,
    payload: DecisionUpdate,
    database_path: Path,
    owner_id: str | None = None,
) -> DecisionRecord | None:
    """Update editable fields and return the saved decision, if it exists."""
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        existing = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
        if existing is None:
            return None
        record = _record(existing)
        updated_twin = append_history(record.twin, "edited", f"Updated details for: {payload.title}")
        connection.execute(
            f"UPDATE decisions SET title = ?, question = ?, context = ?, twin_json = ? WHERE id = ?{clause}",
            (payload.title, payload.question, payload.context, updated_twin.model_dump_json(), decision_id, *extra),
        )
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
    return _record(row)


def update_decision_status(
    decision_id: str,
    status: DecisionStatus,
    database_path: Path,
    owner_id: str | None = None,
) -> DecisionRecord | None:
    """Update the status of a saved decision, or return None if it is missing."""
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        existing = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
        if existing is None:
            return None
        record = _record(existing)
        updated_twin = append_history(record.twin, "status", f"Status changed from {record.status} to {status}")
        connection.execute(
            f"UPDATE decisions SET status = ?, twin_json = ? WHERE id = ?{clause}",
            (status, updated_twin.model_dump_json(), decision_id, *extra),
        )
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
    return _record(row)


def list_decisions(database_path: Path, owner_id: str | None = None) -> list[DecisionRecord]:
    """Read saved decisions from SQLite, newest first."""
    with _connect(database_path) as connection:
        if owner_id is None:
            rows = connection.execute(
                f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE owner_id IS NULL ORDER BY created_at DESC, id DESC"
            ).fetchall()
        else:
            rows = connection.execute(
                f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE owner_id = ? ORDER BY created_at DESC, id DESC",
                (owner_id,),
            ).fetchall()
    return [_record(row) for row in rows]


def get_decision(
    decision_id: str, database_path: Path, owner_id: str | None = None
) -> DecisionRecord | None:
    """Read one saved decision by its identifier."""
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
    return _record(row) if row is not None else None


def delete_decision(
    decision_id: str, database_path: Path, owner_id: str | None = None
) -> bool:
    """Delete one saved decision by its identifier."""
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        result = connection.execute(
            f"DELETE FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        )
    return result.rowcount > 0


def save_comparison(
    decision_id: str,
    comparison: DecisionComparison,
    database_path: Path,
    owner_id: str | None = None,
) -> DecisionRecord | None:
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        existing = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
        if existing is None:
            return None
        record = _record(existing)
        updated_twin = append_history(
            record.twin,
            "comparison",
            f"Updated comparison ({len(comparison.alternatives)} options, {len(comparison.criteria)} criteria)",
        )
        connection.execute(
            f"UPDATE decisions SET comparison_json = ?, twin_json = ? WHERE id = ?{clause}",
            (comparison.model_dump_json(), updated_twin.model_dump_json(), decision_id, *extra),
        )
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
    return _record(row)


def save_twin(
    decision_id: str,
    twin: DecisionTwin,
    database_path: Path,
    owner_id: str | None = None,
    event_summary: str | None = None,
) -> DecisionRecord | None:
    """Persist Decision Twin updates for a saved decision."""
    clause, extra = _owner_clause(owner_id)
    with _connect(database_path) as connection:
        existing = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
        if existing is None:
            return None
        next_twin = append_history(twin, "twin_update", event_summary) if event_summary else twin
        connection.execute(
            f"UPDATE decisions SET twin_json = ? WHERE id = ?{clause}",
            (next_twin.model_dump_json(), decision_id, *extra),
        )
        row = connection.execute(
            f"SELECT {_SELECT_COLUMNS} FROM decisions WHERE id = ?{clause}",
            (decision_id, *extra),
        ).fetchone()
    return _record(row)


def normalize_criterion_rating(criterion: CriterionInput, raw_rating: int) -> int:
    return (6 - raw_rating) if criterion.direction == "lower_is_better" else raw_rating


def score_comparison(comparison: DecisionComparison) -> DecisionScoring:
    total_weight = sum(criterion.weight for criterion in comparison.criteria)
    complete = bool(comparison.alternatives and comparison.criteria) and all(
        criterion.id in alternative.ratings
        for alternative in comparison.alternatives
        for criterion in comparison.criteria
    )
    scored = []
    for alternative in comparison.alternatives:
        entered_weight = sum(c.weight for c in comparison.criteria if c.id in alternative.ratings)
        weighted_points = sum(
            c.weight * normalize_criterion_rating(c, alternative.ratings[c.id])
            for c in comparison.criteria
            if c.id in alternative.ratings
        )
        score = round(weighted_points / entered_weight, 2) if entered_weight else None
        coverage = round(entered_weight / total_weight * 100, 1) if total_weight else 0.0
        scored.append({"alternative_id": alternative.id, "alternative_name": alternative.name, "score": score, "coverage": coverage, "complete": bool(total_weight and entered_weight == total_weight)})
    ranked = sorted((item for item in scored if item["score"] is not None), key=lambda item: (-item["score"], item["alternative_name"].casefold(), item["alternative_id"]))
    ranks: dict[str, int] = {}
    last_score = None
    last_rank = 0
    for index, item in enumerate(ranked):
        if item["score"] != last_score:
            last_rank = index + 1
            last_score = item["score"]
        ranks[item["alternative_id"]] = last_rank
    results = [ComparisonResult(**item, rank=ranks.get(item["alternative_id"])) for item in scored]
    ready = complete and len(comparison.alternatives) >= 2
    top_tied = len([item for item in ranked if item["score"] == ranked[0]["score"]]) > 1 if ranked else False
    winner = ranked[0]["alternative_id"] if ready and ranked and not top_tied else None
    return DecisionScoring(formula="sum(weight × normalized_rating) / sum(weights for rated criteria); 1–5 scale (lower_is_better inverted via 6 - rating)", total_weight=total_weight, results=results, recommended_alternative_id=winner, ready_for_recommendation=ready and not top_tied)
