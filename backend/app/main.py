"""FastAPI application factory, security headers, exception handlers, and lifecycle management."""

from collections.abc import AsyncGenerator, Awaitable, Callable
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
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
    target_dist = (dist_path or (Path(__file__).resolve().parent.parent.parent / "frontend" / "dist")).resolve()

    if target_dist.is_dir():
        assets_dir = target_dist / "assets"
        if assets_dir.is_dir():
            app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

        @app.get("/gui", include_in_schema=False)
        @app.get("/gui/{full_path:path}", include_in_schema=False)
        async def serve_gui(full_path: str = "") -> Response:
            """Serve React SPA client with path traversal defense."""
            if full_path:
                subpath = (target_dist / full_path).resolve()
                if subpath.is_relative_to(target_dist) and subpath.is_file():
                    return FileResponse(str(subpath))
            index_file = target_dist / "index.html"
            if index_file.is_file():
                return FileResponse(str(index_file))
            return Response(content="UI index missing", status_code=404)

        return True
    return False


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Manage startup and shutdown application events."""
    _ = app
    logger.info("Initializing AtmoShieldAI SQLite storage layer")
    storage = StorageService()
    await storage.initialize()
    yield
    logger.info("Closing AtmoShieldAI SQLite storage layer")
    await storage.close()


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application instance."""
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
        allow_origin_regex=settings.cors_origin_regex,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    )

    @app.middleware("http")
    async def security_headers_middleware(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        """Attach OWASP and Google SAIF security response headers."""
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(self), microphone=(self)"
        response.headers["X-XSS-Protection"] = "0"
        return response

    @app.exception_handler(AtmoShieldException)
    async def atmoshield_exception_handler(
        request: Request,
        exc: AtmoShieldException,
    ) -> JSONResponse:
        """Handle domain exceptions with typed HTTP responses."""
        logger.warning(f"Domain exception on {request.url.path}: {exc.message}")
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        """Handle Pydantic validation failures cleanly without leaking internals."""
        logger.warning(f"Validation error on {request.url.path}: {len(exc.errors())} field errors")
        return JSONResponse(
            status_code=422,
            content={"detail": exc.errors(), "error_code": "VALIDATION_ERROR"},
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(
        request: Request,
        exc: Exception,
    ) -> JSONResponse:
        """Catch-all 500 handler preventing stack trace disclosure in production."""
        logger.exception(f"Unhandled server error on {request.url.path}: {exc}")
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error. Please retry.", "error_code": "INTERNAL_ERROR"},
        )

    @app.get(
        "/health",
        summary="Service health check",
        tags=["System"],
    )
    async def health_check() -> dict[str, Any]:
        """Health check endpoint for container orchestrators and load balancers."""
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
        """Root status index."""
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
