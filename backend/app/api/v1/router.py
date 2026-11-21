"""API v1 router aggregating all modular domain endpoints."""

from fastapi import APIRouter

from backend.app.api.v1.endpoints import (
    family,
    iaq,
    impact,
    routines,
    telemetry,
    workflow,
)

api_router = APIRouter()

api_router.include_router(telemetry.router, prefix="/telemetry", tags=["Telemetry"])
api_router.include_router(family.router, prefix="/family", tags=["Family"])
api_router.include_router(routines.router, prefix="/routines", tags=["Routines"])
api_router.include_router(iaq.router, prefix="/iaq", tags=["IAQ"])
api_router.include_router(impact.router, prefix="/impact", tags=["Impact"])
api_router.include_router(workflow.router, prefix="/workflow", tags=["Workflow"])
