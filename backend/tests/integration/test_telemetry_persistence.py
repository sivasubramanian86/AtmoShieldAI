"""Full integration test linking TelemetryService with StorageService."""

import pytest

from backend.app.services.storage_service import StorageService
from backend.app.services.telemetry_service import TelemetryService


@pytest.mark.integration
@pytest.mark.asyncio
async def test_telemetry_persistence_lifecycle() -> None:
    """Verify telemetry generation, relational persistence, and clean retrieval."""
    telemetry_svc = TelemetryService()
    storage = StorageService(db_path=":memory:")
    await storage.initialize()

    city = "Gurugram"
    date_str = "2026-11-23"

    # 1. Ingest/synthesize forecast
    forecast = telemetry_svc.generate_diurnal_forecast(city, date_str)
    assert len(forecast.hourly) == 24

    # 2. Persist to storage
    await storage.save_forecast_cache(city, date_str, forecast)

    # 3. Retrieve and assert exact structural equivalence
    retrieved = await storage.get_forecast_cache(city, date_str)
    assert retrieved is not None
    assert retrieved.city == city
    assert retrieved.date == date_str
    assert retrieved.hourly[14].inversion_index == forecast.hourly[14].inversion_index
    assert retrieved.safe_ventilation_windows == forecast.safe_ventilation_windows

    await storage.close()
