"""Application entrypoint. Exposes platform probes only — no AI endpoints yet."""

from fastapi import FastAPI

from app.api.router import api_router
from app.settings import get_settings


def create_app() -> FastAPI:
    """Application factory (keeps the app testable and import-side-effect free)."""
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        docs_url="/docs",
        openapi_url="/openapi.json",
    )
    app.include_router(api_router)
    return app


app = create_app()
