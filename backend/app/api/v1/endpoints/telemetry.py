"""Air quality telemetry endpoints."""

from fastapi import APIRouter, Depends, Query

from backend.app.models.domain.telemetry import DiurnalForecast, HourlyTelemetry
from backend.app.services.telemetry_service import TelemetryService, get_telemetry_service

router = APIRouter()


@router.get(
    "/forecast",
    response_model=DiurnalForecast,
    summary="Retrieve 24-hour diurnal air quality forecast and inversion trajectory",
)
def get_diurnal_forecast(
    city: str = Query(default="New Delhi", description="Target metropolitan area"),
    date: str | None = Query(default=None, description="Date formatted as YYYY-MM-DD"),
    telemetry: TelemetryService = Depends(get_telemetry_service),
) -> DiurnalForecast:
    """Retrieve diurnal forecast with 15-minute cache TTL.

    Args:
        city: Metropolitan city name.
        date: Target date string.
        telemetry: Injected telemetry service.

    Returns:
        DiurnalForecast domain entity.
    """
    return telemetry.generate_diurnal_forecast(city=city, date_str=date)


@router.get(
    "/current",
    response_model=HourlyTelemetry,
    summary="Retrieve real-time current conditions with boundary inversion index",
)
async def get_current_conditions(
    city: str = Query(default="New Delhi", description="Target city name"),
    telemetry: TelemetryService = Depends(get_telemetry_service),
) -> HourlyTelemetry:
    """Retrieve real-time ambient observations.

    Args:
        city: Target city name.
        telemetry: Injected telemetry service.

    Returns:
        Latest HourlyTelemetry instance.
    """
    return await telemetry.fetch_current_conditions(city=city)
