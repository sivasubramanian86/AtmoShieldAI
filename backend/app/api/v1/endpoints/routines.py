"""Daily routine chrono-optimization endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from backend.app.agents.chrono_agent import ChronoRoutineAgent
from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.routine import DailyActivity, RoutineOptimizationPlan
from backend.app.services.storage_service import StorageService, get_storage_service
from backend.app.services.telemetry_service import TelemetryService, get_telemetry_service

router = APIRouter()
_chrono = ChronoRoutineAgent()


class RoutineOptimizationRequest(BaseModel):
    """Payload for submitting household activities for schedule chrono-shifting."""

    model_config = ConfigDict(extra="ignore")

    family_id: str = Field(..., description="Target family identifier")
    activities: list[DailyActivity] = Field(..., description="Scheduled routine tasks")


@router.post(
    "/optimize",
    response_model=RoutineOptimizationPlan,
    summary="Chrono-optimize household routines into diurnal clean-air valleys",
)
async def optimize_routines(
    request: RoutineOptimizationRequest,
    storage: StorageService = Depends(get_storage_service),
    telemetry: TelemetryService = Depends(get_telemetry_service),
) -> RoutineOptimizationPlan:
    """Shift high-exposure outdoor tasks to convective clearance hours.

    Args:
        request: Optimization request payload with family ID and activities.
        storage: Injected storage service.
        telemetry: Injected telemetry service.

    Returns:
        Complete RoutineOptimizationPlan with dosage avoided.

    Raises:
        HTTPException: If the specified family ID is not registered (404).
    """
    family = await storage.get_family(request.family_id)
    if not family:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Family profile '{request.family_id}' not found. Please register first.",
        )

    clean_activities = [
        act.model_copy(update={"activity_name": sanitize_user_input(act.activity_name, max_chars=160)})
        for act in request.activities
    ]
    forecast = telemetry.generate_diurnal_forecast(family.city)
    plan = await _chrono.optimize_routine_with_adk_agent(
        family=family,
        activities=clean_activities,
        forecast=forecast,
    )
    return plan
