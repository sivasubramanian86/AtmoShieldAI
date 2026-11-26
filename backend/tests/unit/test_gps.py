"""Unit tests for GPS location resolution and nearest airshed detection."""

import pytest
from fastapi.testclient import TestClient

from backend.app.api.v1.endpoints.telemetry import _find_nearest_airshed
from backend.app.main import create_app

app = create_app()
client = TestClient(app)


@pytest.mark.unit
def test_find_nearest_airshed_coordinates() -> None:
    """Verify spherical Haversine accurately matches metro centroids."""
    # Near Connaught Place, New Delhi
    assert _find_nearest_airshed(28.6289, 77.2065) == "New Delhi"
    # Near Cyber City, Gurugram
    assert _find_nearest_airshed(28.4900, 77.0800) == "Gurugram"
    # Near Bandra, Mumbai
    assert _find_nearest_airshed(19.0596, 72.8295) == "Mumbai"
    # Near Whitefield, Bengaluru
    assert _find_nearest_airshed(12.9698, 77.7500) == "Bengaluru"
    # Near Park Street, Kolkata
    assert _find_nearest_airshed(22.5500, 88.3500) == "Kolkata"
    # Near T. Nagar, Chennai
    assert _find_nearest_airshed(13.0418, 80.2341) == "Chennai"


@pytest.mark.unit
def test_get_diurnal_forecast_by_gps_endpoint() -> None:
    """Verify /api/v1/telemetry/gps resolves coordinates and returns diurnal forecast."""
    # Delhi coordinates
    resp = client.get("/api/v1/telemetry/gps?latitude=28.6139&longitude=77.2090")
    assert resp.status_code == 200
    data = resp.json()
    assert data["city"] == "New Delhi"
    assert len(data["hourly"]) == 24
    assert "safe_ventilation_windows" in data
    assert "inversion_index" in data["hourly"][0]

    # Mumbai coordinates
    resp_mumbai = client.get("/api/v1/telemetry/gps?latitude=19.0760&longitude=72.8777")
    assert resp_mumbai.status_code == 200
    assert resp_mumbai.json()["city"] == "Mumbai"


@pytest.mark.unit
def test_get_diurnal_forecast_by_gps_missing_params() -> None:
    """Verify validation error when latitude or longitude is omitted."""
    resp = client.get("/api/v1/telemetry/gps")
    assert resp.status_code == 422
