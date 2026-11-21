"""FastAPI application factory and lifecycle management."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.app.api.v1.router import api_router
from backend.app.config import get_settings
from backend.app.core.exceptions import AtmoShieldException
from backend.app.core.logging import get_logger
from backend.app.services.storage_service import StorageService

logger = get_logger(__name__)


def mount_static_ui(app: FastAPI, dist_path: Path | None = None) -> bool:
    """Mount compiled frontend SPA if dist directory exists.

    Args:
        app: FastAPI application.
        dist_path: Optional custom path to dist directory.

    Returns:
        True if static UI was mounted, False otherwise.
    """
    target_dist = dist_path or (Path(__file__).resolve().parent.parent.parent / "frontend" / "dist")

    if target_dist.is_dir():
        assets_dir = target_dist / "assets"
        if assets_dir.is_dir():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/gui", include_in_schema=False)
        @app.get("/gui/{full_path:path}", include_in_schema=False)
        async def serve_gui(full_path: str = "") -> Response:
            """Serve React SPA client."""
            subpath = target_dist / full_path
            if full_path and subpath.is_file():
                return FileResponse(str(subpath))
            index_file = target_dist / "index.html"
            if index_file.is_file():
                return FileResponse(str(index_file))
            return Response(content="UI index missing", status_code=404)

        return True
    return False


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage startup and shutdown application events.

    Args:
        app: FastAPI application instance.

    Yields:
        None while application is running.
    """
    logger.info("Initializing AtmoShieldAI SQLite storage layer")
    storage = StorageService()
    await storage.initialize()
    yield
    logger.info("Closing AtmoShieldAI SQLite storage layer")
    await storage.close()


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance.

    Returns:
        Configured FastAPI application.
    """
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        description=(
            "Urban Air Quality Resilience Swarm & Deterministic Exposure Shield. "
            "Combines physical aerosol microgram tracking, diurnal boundary layer chrono-optimization, "
            "and multi-agent advisory."
        ),
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(AtmoShieldException)
    async def atmoshield_exception_handler(
        request: Request,
        exc: AtmoShieldException,
    ) -> JSONResponse:
        """Handle domain exceptions with typed HTTP responses.

        Args:
            request: Active HTTP request.
            exc: Domain exception instance.

        Returns:
            JSON error response with status code and detail.
        """
        logger.warning(f"Domain exception on {request.url.path}: {exc.message}")
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message},
        )

    @app.get(
        "/health",
        summary="Service health check",
        tags=["System"],
    )
    async def health_check() -> dict[str, Any]:
        """Health check endpoint for container orchestrators and load balancers.

        Returns:
            Service status dictionary.
        """
        return {
            "status": "healthy",
            "service": settings.app_name,
            "environment": settings.environment,
        }

    @app.get(
        "/",
        summary="Root index status",
        tags=["System"],
    )
    async def root_index() -> dict[str, str]:
        """Root status index.

        Returns:
            Status summary and documentation URL.
        """
        return {
            "status": "active",
            "service": settings.app_name,
            "docs": "/docs",
            "gui": "/gui",
        }

    app.include_router(api_router, prefix="/api/v1")
    mount_static_ui(app)

    return app


app = create_app()
