import os
from pathlib import Path as _EnvPath

def _load_local_dotenv() -> None:
    env_file = _EnvPath(__file__).resolve().parent.parent / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text(encoding="utf-8-sig").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

_load_local_dotenv()

"""Application metadata and configuration settings."""

import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class AppSettings:
    """Static metadata for the RIGHT DECISION backend service."""

    title: str = "RIGHT DECISION API"
    description: str = "Backend API foundation for RIGHT DECISION."
    version: str = "0.1.0"
    docs_url: str = "/docs"
    redoc_url: str = "/redoc"
    openapi_url: str = "/openapi.json"
    database_path: Path = field(
        default_factory=lambda: Path(
            os.environ.get(
                "RIGHT_DECISION_DB_PATH",
                str(Path(__file__).resolve().parents[1] / "data" / "decisions.sqlite3"),
            )
        )
    )
    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: tuple(
            origin.strip()
            for origin in os.environ.get(
                "RIGHT_DECISION_CORS_ORIGINS",
                "http://localhost:3000,http://127.0.0.1:3000",
            ).split(",")
            if origin.strip()
        )
    )
    cookie_samesite: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_COOKIE_SAMESITE", "lax").lower())
    ai_provider: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_AI_PROVIDER", "none"))
    ai_model: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_AI_MODEL", ""))
    ai_base_url: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_AI_BASE_URL", ""))
    ai_api_key: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_AI_API_KEY", ""))
    require_auth: bool = field(
        default_factory=lambda: os.environ.get("RIGHT_DECISION_REQUIRE_AUTH", "true").strip().lower()
        in {"1", "true", "yes", "on"}
    )
    trusted_proxy_hops: int = field(
        default_factory=lambda: max(0, int(os.environ.get("RIGHT_DECISION_TRUSTED_PROXY_HOPS", "1")))
    )
    rate_limit_per_min: int = field(
        default_factory=lambda: max(10, int(os.environ.get("RIGHT_DECISION_RATE_LIMIT_PER_MIN", "120")))
    )
    geo_provider: str = field(default_factory=lambda: os.environ.get("RIGHT_DECISION_GEO_PROVIDER", "none"))
    geo_user_agent: str = field(
        default_factory=lambda: os.environ.get("RIGHT_DECISION_GEO_USER_AGENT", "right-decision-app/0.1")
    )


settings = AppSettings()
