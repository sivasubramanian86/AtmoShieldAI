"""Unit and integration tests for FastAPI ASGI endpoints."""

from pathlib import Path

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from backend.app.agents.iaq_physicist_agent import IndoorIAQPhysicistAgent, get_iaq_agent
from backend.app.agents.router import SupervisorRouterAgent, get_router_agent
from backend.app.core.exceptions import AtmoShieldException
from backend.app.main import app, lifespan, mount_static_ui
from backend.app.models.domain.family import FamilyProfile, MaskType
from backend.app.models.domain.iaq import IAQAuditRequest
from backend.app.models.domain.routine import ActivityType, DailyActivity
from backend.app.services.storage_service import StorageService, get_storage_service
from backend.app.services.telemetry_service import TelemetryService, get_telemetry_service


def test_dependency_providers() -> None:
    """Verify FastAPI dependency providers instantiate appropriate service instances."""
    assert isinstance(get_storage_service(), StorageService)
    assert isinstance(get_telemetry_service(), TelemetryService)
    assert isinstance(get_router_agent(), SupervisorRouterAgent)
    assert isinstance(get_iaq_agent(), IndoorIAQPhysicistAgent)


@pytest.mark.asyncio
async def test_health_check(async_client: AsyncClient) -> None:
    """Verify health endpoint returns healthy status and service name."""
    response = await async_client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "AtmoShieldAI"


@pytest.mark.asyncio
async def test_readiness_probe(async_client: AsyncClient) -> None:
    """Verify deep readiness probe checks downstream Gemini and storage readiness."""
    response = await async_client.get("/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("ready", "degraded")
    assert data["service"] == "AtmoShieldAI"
    assert "checks" in data
    assert "gemini_configured" in data["checks"]
    assert "vertex_ai_adc_ready" in data["checks"]
    assert data["checks"]["runtime_storage"] is True


@pytest.mark.asyncio
async def test_root_index(async_client: AsyncClient) -> None:
    """Verify root index returns active status and docs location."""
    response = await async_client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "active"
    assert data["docs"] == "/docs"
    assert data["gui"] == "/gui"
    assert data["metrics"] == "/metrics"


@pytest.mark.asyncio
async def test_sre_metrics_endpoint_and_tracker(async_client: AsyncClient) -> None:
    """Verify SRE SLI metrics endpoint returns availability ratio and latency percentiles."""
    from backend.app.main import SREMetricsTracker

    response = await async_client.get("/metrics")
    assert response.status_code == 200
    assert "X-Request-ID" in response.headers
    assert "X-Cloud-Trace-Context" in response.headers
    data = response.json()
    assert "metrics" in data
    assert data["metrics"]["sli_availability_ratio"] >= 0.0
    assert "latency_p50_ms" in data["metrics"]
    assert data["metrics"]["total_requests"] >= 1

    custom_resp = await async_client.get(
        "/health",
        headers={"X-Request-ID": "custom-id-123", "X-Cloud-Trace-Context": "trace-abc/1;o=1"},
    )
    assert custom_resp.headers["X-Request-ID"] == "custom-id-123"
    assert custom_resp.headers["X-Cloud-Trace-Context"] == "trace-abc/1;o=1"

    # Unit test SREMetricsTracker buffer eviction and edge cases
    tracker = SREMetricsTracker()
    summary_empty = tracker.get_summary()
    assert summary_empty["sli_availability_ratio"] == 1.0

    tracker.record_request(200, 15.0)
    tracker.record_request(500, 350.0)
    for i in range(1005):
        tracker.record_request(200, float(i))
    summary_filled = tracker.get_summary()
    assert summary_filled["server_errors_5xx"] == 1
    assert summary_filled["total_requests"] == 1007
    assert summary_filled["latency_p95_ms"] > 0


@pytest.mark.asyncio
async def test_static_ui_serving(async_client: AsyncClient, tmp_path: Path) -> None:
    """Verify static UI mounting and HTML fallback."""
    resp = await async_client.get("/gui")
    assert resp.status_code in (200, 404)

    custom_app = FastAPI()
    assert not mount_static_ui(custom_app, tmp_path / "non_existent")

    mock_dist = tmp_path / "dist"
    mock_dist.mkdir()
    mock_assets = mock_dist / "assets"
    mock_assets.mkdir()
    (mock_assets / "test.js").write_text("console.log('hi');")
    (mock_dist / "index.html").write_text("<!DOCTYPE html><html><body>Test</body></html>")
    (mock_dist / "favicon.ico").write_text("fake-ico")

    assert mount_static_ui(custom_app, mock_dist)

    transport = ASGITransport(app=custom_app)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        r1 = await test_client.get("/gui")
        assert r1.status_code == 200
        assert "Test" in r1.text

        r2 = await test_client.get("/gui/favicon.ico")
        assert r2.status_code == 200

        r3 = await test_client.get("/gui/deep/route")
        assert r3.status_code == 200

    empty_dist = tmp_path / "empty_dist"
    empty_dist.mkdir()
    empty_app = FastAPI()
    assert mount_static_ui(empty_app, empty_dist)
    transport_empty = ASGITransport(app=empty_app)
    async with AsyncClient(transport=transport_empty, base_url="http://test") as empty_client:
        r4 = await empty_client.get("/gui")
        assert r4.status_code == 404


@pytest.mark.asyncio
async def test_lifespan_lifecycle() -> None:
    """Verify application lifespan manager initializes and closes resources."""
    async with lifespan(app):
        pass


@pytest.mark.asyncio
async def test_atmoshield_exception_handler(async_client: AsyncClient) -> None:
    """Verify domain exception handler converts AtmoShieldException into JSONResponse."""

    @app.get("/test-exception-trigger")
    def trigger_error() -> None:
        """Trigger an intentional AtmoShieldException for handler verification."""
        raise AtmoShieldException("Custom test error message", status_code=418)

    response = await async_client.get("/test-exception-trigger")
    assert response.status_code == 418
    assert response.json() == {"detail": "Custom test error message"}


@pytest.mark.asyncio
async def test_telemetry_endpoints(async_client: AsyncClient) -> None:
    """Verify telemetry forecast and current observation endpoints."""
    # Forecast default
    resp_forecast = await async_client.get("/api/v1/telemetry/forecast")
    assert resp_forecast.status_code == 200
    data_forecast = resp_forecast.json()
    assert data_forecast["city"] == "New Delhi"
    assert len(data_forecast["hourly"]) == 24

    # Forecast with query params
    resp_custom = await async_client.get("/api/v1/telemetry/forecast?city=Mumbai&date=2026-11-21")
    assert resp_custom.status_code == 200
    assert resp_custom.json()["city"] == "Mumbai"

    # Current conditions
    resp_current = await async_client.get("/api/v1/telemetry/current?city=New+Delhi")
    assert resp_current.status_code == 200
    data_current = resp_current.json()
    assert "pm25" in data_current
    assert "aqi" in data_current


@pytest.mark.asyncio
async def test_family_crud_endpoints(
    async_client: AsyncClient,
    sample_family_profile: FamilyProfile,
) -> None:
    """Verify family registration and retrieval endpoints."""
    # 404 on nonexistent profile
    resp_404 = await async_client.get("/api/v1/family/nonexistent_family")
    assert resp_404.status_code == 404
    assert "not found" in resp_404.json()["detail"].lower()

    # Create profile
    resp_create = await async_client.post(
        "/api/v1/family",
        json=sample_family_profile.model_dump(),
    )
    assert resp_create.status_code == 201
    assert resp_create.json()["id"] == sample_family_profile.id

    # Retrieve created profile
    resp_get = await async_client.get(f"/api/v1/family/{sample_family_profile.id}")
    assert resp_get.status_code == 200
    assert resp_get.json()["family_name"] == sample_family_profile.family_name


@pytest.mark.asyncio
async def test_routines_optimize_endpoint(
    async_client: AsyncClient,
    sample_family_profile: FamilyProfile,
) -> None:
    """Verify daily routine schedule optimization endpoint."""
    activity = DailyActivity(
        id="act_walk",
        member_id="mem_1",
        activity_name="Morning Park Jog",
        activity_type=ActivityType.OUTDOOR_EXERCISE,
        scheduled_hour=6,
        duration_minutes=60,
        is_outdoor=True,
        mask_used=MaskType.SURGICAL,
    )

    # 404 when family not registered
    resp_unregistered = await async_client.post(
        "/api/v1/routines/optimize",
        json={"family_id": "unknown_fam", "activities": [activity.model_dump()]},
    )
    assert resp_unregistered.status_code == 404

    # Register family first
    await async_client.post("/api/v1/family", json=sample_family_profile.model_dump())

    # Optimize routine
    resp_opt = await async_client.post(
        "/api/v1/routines/optimize",
        json={"family_id": sample_family_profile.id, "activities": [activity.model_dump()]},
    )
    assert resp_opt.status_code == 200
    data_plan = resp_opt.json()
    assert data_plan["family_id"] == sample_family_profile.id
    assert len(data_plan["activities"]) == 1
    assert data_plan["total_dosage_avoided_ug"] >= 0.0


@pytest.mark.asyncio
async def test_iaq_audit_endpoint(
    async_client: AsyncClient,
    sample_iaq_audit: IAQAuditRequest,
) -> None:
    """Verify indoor air quality audit and purifier recommendation endpoint."""
    payload = {
        "room_name": sample_iaq_audit.room_name,
        "area_sqft": sample_iaq_audit.area_sqft,
        "ceiling_height_ft": sample_iaq_audit.ceiling_height_ft,
        "draft_risk": sample_iaq_audit.draft_risk,
        "budget_inr": sample_iaq_audit.budget_inr,
        "vulnerability_weight": 1.25,
    }
    response = await async_client.post("/api/v1/iaq/audit", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["room_volume_cuft"] > 0
    assert len(data["options"]) > 0
    assert data["recommended_option"]["intervention_type"] in [
        "corsi_rosenthal_box",
        "commercial_hepa",
        "wet_mopping_seal",
        "nasa_plant_cluster",
    ]


@pytest.mark.asyncio
async def test_impact_receipt_endpoints(
    async_client: AsyncClient,
    sample_family_profile: FamilyProfile,
) -> None:
    """Verify cryptographically signed impact receipt issuance and lookup."""
    # 404 on nonexistent receipt
    resp_404 = await async_client.get("/api/v1/impact/receipt/unknown_receipt_id")
    assert resp_404.status_code == 404

    # Register family
    await async_client.post("/api/v1/family", json=sample_family_profile.model_dump())

    # Create plan
    activity = DailyActivity(
        id="act_walk",
        member_id="mem_1",
        activity_name="Morning Park Jog",
        activity_type=ActivityType.OUTDOOR_EXERCISE,
        scheduled_hour=6,
        duration_minutes=60,
        is_outdoor=True,
        mask_used=MaskType.SURGICAL,
    )
    resp_plan = await async_client.post(
        "/api/v1/routines/optimize",
        json={"family_id": sample_family_profile.id, "activities": [activity.model_dump()]},
    )
    plan_data = resp_plan.json()

    # 404 on receipt creation with unknown family
    resp_unknown_fam = await async_client.post(
        "/api/v1/impact/receipt",
        json={"family_id": "unregistered_id", "plan": plan_data},
    )
    assert resp_unknown_fam.status_code == 404

    # Issue receipt
    resp_receipt = await async_client.post(
        "/api/v1/impact/receipt",
        json={"family_id": sample_family_profile.id, "plan": plan_data},
    )
    assert resp_receipt.status_code == 201
    receipt_data = resp_receipt.json()
    assert "receipt_id" in receipt_data
    assert "verification_hash" in receipt_data
    receipt_id = receipt_data["receipt_id"]

    # Retrieve receipt
    resp_get = await async_client.get(f"/api/v1/impact/receipt/{receipt_id}")
    assert resp_get.status_code == 200
    assert resp_get.json()["receipt_id"] == receipt_id


@pytest.mark.asyncio
async def test_workflow_endpoints(
    async_client: AsyncClient,
    sample_family_profile: FamilyProfile,
    sample_iaq_audit: IAQAuditRequest,
) -> None:
    """Verify full workflow execution and intent triage endpoints."""
    # Triage endpoint
    triage_resp = await async_client.post(
        "/api/v1/workflow/triage",
        json={"query": "Can you shift my morning jog schedule?"},
    )
    assert triage_resp.status_code == 200
    assert triage_resp.json()["intent"] == "routine_shift"

    # Full workflow execution
    activity = DailyActivity(
        id="act_school",
        member_id="mem_2",
        activity_name="School Walk",
        activity_type=ActivityType.SCHOOL_RUN,
        scheduled_hour=7,
        duration_minutes=30,
        is_outdoor=True,
        mask_used=MaskType.N95_FFP2,
    )
    workflow_payload = {
        "family": sample_family_profile.model_dump(),
        "activities": [activity.model_dump()],
        "room_audit": sample_iaq_audit.model_dump(),
    }
    wf_resp = await async_client.post("/api/v1/workflow/execute", json=workflow_payload)
    assert wf_resp.status_code == 200
    wf_data = wf_resp.json()
    assert "forecast" in wf_data
    assert "plan" in wf_data
    assert "iaq_recommendation" in wf_data
    assert "receipt" in wf_data
    assert wf_data["receipt"]["family_id"] == sample_family_profile.id
