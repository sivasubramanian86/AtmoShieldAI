"""Air quality telemetry endpoints."""

import math

from fastapi import APIRouter, Depends, Query

from backend.app.core.security import sanitize_user_input
from backend.app.models.domain.telemetry import DiurnalForecast, HourlyTelemetry
from backend.app.services.telemetry_service import TelemetryService, get_telemetry_service

router = APIRouter()

# Meteorological Airshed Reference Coordinates across India
_METRO_COORDINATES: dict[str, tuple[float, float]] = {
    "New Delhi": (28.6139, 77.2090),
    "Gurugram": (28.4595, 77.0266),
    "Noida": (28.5355, 77.3910),
    "Mumbai": (19.0760, 72.8777),
    "Bengaluru": (12.9716, 77.5946),
    "Kolkata": (22.5726, 88.3639),
    "Chennai": (13.0827, 80.2707),
    "Hyderabad": (17.3850, 78.4867),
    "Ahmedabad": (23.0225, 72.5714),
    "Pune": (18.5204, 73.8567),
    "Lucknow": (26.8467, 80.9462),
    "Kanpur": (26.4499, 80.3319),
    "Patna": (25.5941, 85.1376),
    "Jaipur": (26.9124, 75.7873),
    "Chandigarh": (30.7333, 76.7794),
    "Ludhiana": (30.9010, 75.8573),
    "Amritsar": (31.6340, 74.8723),
    "Bhopal": (23.2599, 77.4126),
    "Indore": (22.7196, 75.8577),
    "Surat": (21.1702, 72.8311),
    "Nagpur": (21.1458, 79.0882),
    "Visakhapatnam": (17.6868, 83.2185),
    "Kochi": (9.9312, 76.2673),
    "Coimbatore": (11.0168, 76.9558),
    "Guwahati": (26.1445, 91.7362),
    "Bhubaneswar": (20.2961, 85.8245),
}


def _find_nearest_airshed(lat: float, lon: float) -> str:
    """Find closest metropolitan airshed using Haversine spherical distance.

    Args:
        lat: Latitude in decimal degrees.
        lon: Longitude in decimal degrees.

    Returns:
        Name of nearest city airshed.
    """
    nearest_city = "New Delhi"
    min_dist = float("inf")

    for city_name, (clat, clon) in _METRO_COORDINATES.items():
        # Haversine formula
        dlat = math.radians(clat - lat)
        dlon = math.radians(clon - lon)
        a = (
            math.sin(dlat / 2.0) ** 2
            + math.cos(math.radians(lat)) * math.cos(math.radians(clat)) * math.sin(dlon / 2.0) ** 2
        )
        c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
        dist_km = 6371.0 * c

        if dist_km < min_dist:
            min_dist = dist_km
            nearest_city = city_name

    return nearest_city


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
    clean_city = sanitize_user_input(city, max_chars=100)
    return telemetry.generate_diurnal_forecast(city=clean_city, date_str=date)


@router.get(
    "/gps",
    response_model=DiurnalForecast,
    summary="Resolve GPS coordinates to nearest metropolitan airshed and return diurnal forecast",
)
def get_diurnal_forecast_by_gps(
    latitude: float = Query(..., ge=-90.0, le=90.0, description="GPS Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180.0, le=180.0, description="GPS Longitude (-180 to 180)"),
    telemetry: TelemetryService = Depends(get_telemetry_service),
) -> DiurnalForecast:
    """Resolve GPS coordinates to nearest airshed and generate diurnal forecast.

    Args:
        latitude: Client GPS latitude.
        longitude: Client GPS longitude.
        telemetry: Injected telemetry service.

    Returns:
        DiurnalForecast tailored to closest airshed basin.
    """
    resolved_city = _find_nearest_airshed(latitude, longitude)
    return telemetry.generate_diurnal_forecast(city=resolved_city)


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
    clean_city = sanitize_user_input(city, max_chars=100)
    return await telemetry.fetch_current_conditions(city=clean_city)
