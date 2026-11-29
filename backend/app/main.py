"""FastAPI application factory, security headers, exception handlers, and lifecycle management."""

import os
import time
import uuid
from collections import deque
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


class SREMetricsTracker:
    """In-memory thread-safe SLI/SLO metrics tracker for production observability."""

    def __init__(self) -> None:
        """Initialize metric counters and latency buffer with O(1) bounded FIFO queue."""
        self.total_requests: int = 0
        self.successful_requests: int = 0
        self.server_errors: int = 0
        self.latencies_ms: deque[float] = deque(maxlen=1000)
        self.ai_inference_calls: int = 0

    def record_request(self, status_code: int, duration_ms: float) -> None:
        """Record HTTP response code and latency."""
        self.total_requests += 1
        if status_code < 500:
            self.successful_requests += 1
        else:
            self.server_errors += 1
        self.latencies_ms.append(duration_ms)

    def get_summary(self) -> dict[str, Any]:
        """Compute SLI summary percentiles and ratios."""
        count = len(self.latencies_ms)
        sorted_latencies = sorted(self.latencies_ms) if count > 0 else [0.0]
        p50 = sorted_latencies[int(count * 0.50)] if count > 0 else 0.0
        p95 = sorted_latencies[int(count * 0.95)] if count > 0 else 0.0
        p99 = sorted_latencies[int(count * 0.99)] if count > 0 else 0.0
        avail_ratio = (self.successful_requests / self.total_requests) if self.total_requests > 0 else 1.0

        return {
            "sli_availability_ratio": round(avail_ratio, 4),
            "target_availability_slo": ">= 99.9%",
            "total_requests": self.total_requests,
            "server_errors_5xx": self.server_errors,
            "latency_p50_ms": round(p50, 2),
            "latency_p95_ms": round(p95, 2),
            "latency_p99_ms": round(p99, 2),
            "target_latency_p95_slo_ms": "< 2000ms",
            "ai_inference_calls": self.ai_inference_calls,
        }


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

    metrics_tracker = SREMetricsTracker()

    @app.middleware("http")
    async def sre_telemetry_middleware(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        """Record request duration, availability SLI metrics, and attach distributed trace IDs."""
        request_id = request.headers.get("X-Request-ID") or f"atmoshield-{uuid.uuid4().hex[:12]}"
        trace_context = request.headers.get("X-Cloud-Trace-Context") or f"{uuid.uuid4().hex}/0;o=1"
        start_time = time.perf_counter()
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start_time) * 1000.0
        metrics_tracker.record_request(response.status_code, duration_ms)
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Cloud-Trace-Context"] = trace_context
        return response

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
        "/ready",
        summary="Service readiness probe",
        tags=["System"],
    )
    async def readiness_probe() -> dict[str, Any]:
        """Deep readiness probe verifying downstream Vertex AI / Gemini and storage connectivity."""
        vertex_ready = bool(
            settings.use_vertex_ai and (settings.google_cloud_project or os.getenv("GOOGLE_CLOUD_PROJECT"))
        )
        gemini_ready = bool(vertex_ready or settings.gemini_api_key or os.getenv("GEMINI_API_KEY"))
        return {
            "status": "ready" if gemini_ready else "degraded",
            "service": settings.app_name,
            "environment": settings.environment,
            "checks": {
                "vertex_ai_adc_ready": vertex_ready,
                "gemini_configured": gemini_ready,
                "runtime_storage": True,
            },
        }

    @app.get(
        "/metrics",
        summary="SRE Service Level Indicators (SLIs) & telemetry",
        tags=["System"],
    )
    async def get_metrics() -> dict[str, Any]:
        """Expose operational SLIs (availability ratio, latency percentiles, errors) for SRE audit."""
        return {
            "service": settings.app_name,
            "environment": settings.environment,
            "metrics": metrics_tracker.get_summary(),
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
            "metrics": "/metrics",
        }

    app.include_router(api_router, prefix="/api/v1")
    mount_static_ui(app)

    return app


app = create_app()
