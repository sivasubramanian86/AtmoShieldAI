"""Pytest fixtures and configuration."""

from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from backend.app.main import app
from backend.app.models.domain.family import (
    CohortType,
    FamilyMember,
    FamilyProfile,
    HousingType,
    MaskType,
    VulnerabilityCondition,
)
from backend.app.models.domain.iaq import IAQAuditRequest
from backend.app.services.storage_service import StorageService, get_storage_service


@pytest.fixture
def sample_family_member() -> FamilyMember:
    """Fixture providing a sample adult family member."""
    return FamilyMember(
        id="mem_1",
        name="Aarav Sharma",
        cohort=CohortType.RESTING_ADULT,
        age=34,
        conditions=[VulnerabilityCondition.NONE],
        default_mask=MaskType.SURGICAL,
    )


@pytest.fixture
def sample_child_member() -> FamilyMember:
    """Fixture providing a pediatric family member."""
    return FamilyMember(
        id="mem_2",
        name="Ananya Sharma",
        cohort=CohortType.CHILD,
        age=7,
        conditions=[VulnerabilityCondition.ASTHMA],
        default_mask=MaskType.N95_FFP2,
    )


@pytest.fixture
def sample_family_profile(sample_family_member: FamilyMember, sample_child_member: FamilyMember) -> FamilyProfile:
    """Fixture providing a multi-generational family profile."""
    return FamilyProfile(
        id="fam_101",
        family_name="Sharma Household",
        city="New Delhi",
        neighborhood="Rohini Sector 14",
        housing_type=HousingType.APARTMENT,
        members=[sample_family_member, sample_child_member],
        has_purifier=False,
    )


@pytest.fixture
def sample_iaq_audit() -> IAQAuditRequest:
    """Fixture providing a sample room IAQ audit request."""
    return IAQAuditRequest(
        room_name="Master Bedroom",
        area_sqft=200.0,
        ceiling_height_ft=9.5,
        draft_risk="moderate",
        budget_inr=4000.0,
        current_pm25=420.0,
    )


@pytest.fixture
async def test_storage(tmp_path: Path) -> AsyncGenerator[StorageService, None]:
    """Fixture providing initialized temporary SQLite database storage."""
    db_file = tmp_path / "test_api.db"
    storage = StorageService(str(db_file))
    await storage.initialize()
    yield storage
    await storage.close()


@pytest.fixture
async def async_client(test_storage: StorageService) -> AsyncGenerator[AsyncClient, None]:
    """Fixture providing test HTTP client with isolated database storage."""
    app.dependency_overrides[get_storage_service] = lambda: test_storage
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        yield client
    app.dependency_overrides.clear()

