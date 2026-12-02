"""FastAPI application entrypoint for RIGHT DECISION."""

from fastapi import FastAPI
from pydantic import BaseModel

from .config import settings


class RootResponse(BaseModel):
    """Basic project information returned by the root endpoint."""

    name: str
    description: str
    version: str
    docs_url: str


class HealthResponse(BaseModel):
    """Service health status payload."""

    status: str


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.title,
        description=settings.description,
        version=settings.version,
        docs_url=settings.docs_url,
        redoc_url=settings.redoc_url,
        openapi_url=settings.openapi_url,
    )

    @application.get(
        "/",
        response_model=RootResponse,
        summary="Project information",
        tags=["General"],
    )
    def read_root() -> RootResponse:
        """Return basic project information and API documentation location."""
        return RootResponse(
            name=settings.title,
            description=settings.description,
            version=settings.version,
            docs_url=settings.docs_url,
        )

    @application.get(
        "/health",
        response_model=HealthResponse,
        summary="Health check",
        tags=["Health"],
    )
    def health_check() -> HealthResponse:
        """Return the current health status of the backend service."""
        return HealthResponse(status="ok")

    return application


app = create_app()
