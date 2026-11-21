"""Integration tests for StorageService SQLite persistence with WAL mode."""

from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from pathlib import Path

import pytest

from backend.app.config import get_settings
from backend.app.models.domain.family import CohortType, FamilyMember, FamilyProfile, HousingType, MaskType
from backend.app.models.domain.impact import InhalationDosageRecord, VerifiedImpactReceipt
from backend.app.services.storage_service import StorageService
from backend.app.services.telemetry_service import TelemetryService


@pytest.fixture
async def memory_storage() -> AsyncGenerator[StorageService, None]:
    """Fixture providing initialized in-memory SQLite storage service."""
    storage = StorageService(db_path=":memory:")
    await storage.initialize()
    yield storage
    await storage.close()


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_save_and_get_family(memory_storage: StorageService) -> None:
    """Verify round-trip family profile persistence."""
    member = FamilyMember(
        id="m_10",
        name="Sunita Sharma",
        cohort=CohortType.SENIOR,
        age=68,
        default_mask=MaskType.N95_FFP2,
    )
    family = FamilyProfile(
        id="fam_99",
        family_name="Sharma",
        city="Faridabad",
        housing_type=HousingType.INDEPENDENT_HOUSE,
        members=[member],
        has_purifier=True,
        purifier_cadr=280.0,
    )

    await memory_storage.save_family(family)
    retrieved = await memory_storage.get_family("fam_99")

    assert retrieved is not None
    assert retrieved.id == "fam_99"
    assert retrieved.family_name == "Sharma"
    assert len(retrieved.members) == 1
    assert retrieved.members[0].cohort == CohortType.SENIOR
    assert retrieved.purifier_cadr == 280.0


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_get_nonexistent_returns_none(memory_storage: StorageService) -> None:
    """Verify querying non-existent entity returns None."""
    assert await memory_storage.get_family("missing_id") is None
    assert await memory_storage.get_receipt("missing_rec") is None
    assert await memory_storage.get_forecast_cache("missing_city", "2026-11-22") is None


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_save_and_get_receipt(memory_storage: StorageService) -> None:
    """Verify cryptographically verified impact receipt storage."""
    record = InhalationDosageRecord(
        member_id="m_1",
        member_name="Aarav",
        cohort=CohortType.RESTING_ADULT,
        baseline_dose_ug=300.0,
        mitigated_dose_ug=50.0,
        dose_avoided_ug=250.0,
        alveolar_avoided_ug=120.0,
    )
    receipt = VerifiedImpactReceipt(
        receipt_id="rec_hash_123",
        timestamp=datetime.now(UTC),
        family_id="fam_99",
        family_name="Sharma",
        city="Faridabad",
        total_pm25_avoided_ug=250.0,
        equivalent_cigarettes_avoided=0.79,
        carbon_avoided_kg=0.0,
        member_records=[record],
        verification_hash="a1b2c3d4e5f67890abcdef1234567890abcdef1234567890abcdef1234567890",
    )

    await memory_storage.save_receipt(receipt)
    retrieved = await memory_storage.get_receipt("rec_hash_123")

    assert retrieved is not None
    assert retrieved.receipt_id == "rec_hash_123"
    assert retrieved.verification_hash == receipt.verification_hash
    assert retrieved.total_pm25_avoided_ug == 250.0


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_forecast_cache(memory_storage: StorageService) -> None:
    """Verify relational caching of diurnal forecasts."""
    telemetry_svc = TelemetryService()
    forecast = telemetry_svc.generate_diurnal_forecast("Mumbai", "2026-11-22")

    await memory_storage.save_forecast_cache("Mumbai", "2026-11-22", forecast)
    cached = await memory_storage.get_forecast_cache("Mumbai", "2026-11-22")

    assert cached is not None
    assert cached.city == "Mumbai"
    assert len(cached.hourly) == 24
    assert cached.average_pm25 == forecast.average_pm25


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_file_path_initialization(tmp_path: Path) -> None:
    """Verify file-based SQLite database initialization and directory creation."""
    db_file = str(tmp_path / "subdir" / "test_atmoshield.db")
    storage = StorageService(db_path=db_file)
    await storage.initialize()

    conn = await storage.get_connection()
    assert conn is not None
    await storage.close()


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_default_settings_initialization(tmp_path: Path) -> None:
    """Verify default initialization without explicit db_path."""
    settings = get_settings()
    settings.database_url = f"sqlite+aiosqlite:///{tmp_path}/default_test.db"
    storage = StorageService()
    await storage.initialize()
    conn = await storage.get_connection()
    assert conn is not None
    await storage.close()


@pytest.mark.integration
@pytest.mark.asyncio
async def test_storage_memory_settings_initialization() -> None:
    """Verify memory URL branch in default settings initialization."""
    settings = get_settings()
    original_url = settings.database_url
    try:
        settings.database_url = "sqlite+aiosqlite:///:memory:"
        storage = StorageService()
        await storage.initialize()
        conn = await storage.get_connection()
        assert conn is not None
        await storage.close()
    finally:
        settings.database_url = original_url
