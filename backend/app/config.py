"""Application metadata and configuration settings."""

from dataclasses import dataclass


@dataclass(frozen=True)
class AppSettings:
    """Static metadata for the RIGHT DECISION backend service."""

    title: str = "RIGHT DECISION API"
    description: str = "Backend API foundation for RIGHT DECISION."
    version: str = "0.1.0"
    docs_url: str = "/docs"
    redoc_url: str = "/redoc"
    openapi_url: str = "/openapi.json"


settings = AppSettings()
