"""Integration tests for TelemetryService and diurnal atmospheric inversion physics."""

from unittest.mock import AsyncMock, patch

import httpx
import pytest

from backend.app.core.exceptions import TelemetryException
from backend.app.models.domain.telemetry import AQILevel
from backend.app.services.telemetry_service import (
    TelemetryService,
    compute_aqi_category,
    simulate_diurnal_inversion,
)


@pytest.mark.integration
def test_compute_aqi_category_breakpoints() -> None:
    """Verify Indian National AQI calculations across all categorical tiers."""
    assert compute_aqi_category(15.0)[1] == AQILevel.GOOD
    assert compute_aqi_category(45.0)[1] == AQILevel.MODERATE
    assert compute_aqi_category(75.0)[1] == AQILevel.UNHEALTHY_SENSITIVE
    assert compute_aqi_category(110.0)[1] == AQILevel.UNHEALTHY
    assert compute_aqi_category(180.0)[1] == AQILevel.VERY_UNHEALTHY
    assert compute_aqi_category(300.0)[1] == AQILevel.HAZARDOUS
    assert compute_aqi_category(450.0)[1] == AQILevel.SEVERE_PLUS


@pytest.mark.integration
def test_simulate_diurnal_inversion_curve() -> None:
    """Verify diurnal boundary curve: nocturnal peak vs afternoon convective trough."""
    # Pre-dawn inversion trapping peak (04:00 - 06:00)
    dawn_inversion = simulate_diurnal_inversion(5)
    # Mid-afternoon solar convective clearance (13:00 - 15:00)
    afternoon_inversion = simulate_diurnal_inversion(14)

    assert dawn_inversion >= 0.85
    assert afternoon_inversion <= 0.30
    assert dawn_inversion > afternoon_inversion


@pytest.mark.integration
def test_telemetry_service_synthetic_generation() -> None:
    """Verify 24-hour diurnal trajectory synthesis for severe winter smog."""
    service = TelemetryService()
    forecast = service.generate_diurnal_forecast("New Delhi", "2026-11-22")

    assert forecast.city == "New Delhi"
    assert forecast.date == "2026-11-22"
    assert len(forecast.hourly) == 24
    assert len(forecast.safe_ventilation_windows) >= 1
    assert forecast.average_pm25 > 100.0
    assert len(forecast.peak_smog_hours) > 0


@pytest.mark.integration
def test_telemetry_caching_and_ttl() -> None:
    """Verify in-memory 15-minute caching mechanism."""
    service = TelemetryService()
    service.clear_cache()

    forecast_1 = service.generate_diurnal_forecast("Noida", "2026-11-22")
    forecast_2 = service.generate_diurnal_forecast("Noida", "2026-11-22")

    # Should return identical cached object
    assert forecast_1 is forecast_2


@pytest.mark.integration
def test_telemetry_blank_city_raises() -> None:
    """Verify blank city input raises TelemetryException."""
    service = TelemetryService()
    with pytest.raises(TelemetryException):
        service.generate_diurnal_forecast("  ")


@pytest.mark.integration
@pytest.mark.asyncio
async def test_fetch_current_conditions_fallback() -> None:
    """Verify current conditions endpoint returns valid reading under fallback."""
    service = TelemetryService()
    reading = await service.fetch_current_conditions("Delhi")

    assert reading.hour >= 0
    assert reading.pm25 > 0.0
    assert reading.aqi > 0


@pytest.mark.integration
@pytest.mark.asyncio
async def test_fetch_current_conditions_with_api_mock() -> None:
    """Verify current conditions parsing with mocked Google Air Quality API response."""
    service = TelemetryService()
    service._settings.google_air_quality_api_key = "test_mock_api_key"

    mock_resp = httpx.Response(
        status_code=200,
        json={"indexes": [{"aqi": 410, "category": "Severe"}]},
        request=httpx.Request("POST", "https://mock.api"),
    )

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_resp
        reading = await service.fetch_current_conditions("New Delhi")

        assert reading.aqi == 410
        assert reading.pm25 == round(410 * 0.75, 1)
        assert reading.aqi_level in (AQILevel.HAZARDOUS, AQILevel.SEVERE_PLUS)


@pytest.mark.integration
@pytest.mark.asyncio
async def test_fetch_current_conditions_api_exception_fallback() -> None:
    """Verify network error during API lookup falls back cleanly to deterministic model."""
    service = TelemetryService()
    service._settings.google_air_quality_api_key = "test_mock_api_key"

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.side_effect = httpx.ConnectError("Connection refused")
        reading = await service.fetch_current_conditions("New Delhi")

        assert reading.pm25 > 0.0
        assert reading.aqi > 0
