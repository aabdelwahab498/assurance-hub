"""Root API router. Module routers are mounted here in later volumes."""

from fastapi import APIRouter

from app.settings import get_settings

api_router = APIRouter()


@api_router.get("/health/live", tags=["platform"])
def liveness() -> dict[str, str]:
    """Liveness probe."""
    return {"status": "ok"}


@api_router.get("/health/ready", tags=["platform"])
def readiness() -> dict[str, str]:
    """Readiness probe. No downstream dependencies are wired in Volume 1."""
    settings = get_settings()
    return {"status": "ok", "environment": settings.environment, "version": settings.version}
