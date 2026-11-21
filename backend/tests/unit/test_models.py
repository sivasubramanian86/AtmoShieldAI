"""Unit tests for domain entities and serialization."""

from datetime import datetime

import pytest

from backend.app.models.domain.family import CohortType, FamilyMember
from backend.app.models.domain.impact import InhalationDosageRecord, VerifiedImpactReceipt
from backend.app.models.domain.telemetry import AQILevel, HourlyTelemetry


@pytest.mark.unit
def test_family_member_creation(sample_family_member: FamilyMember) -> None:
    """Verify family member schema validation."""
    assert sample_family_member.id == "mem_1"
    assert sample_family_member.cohort == CohortType.RESTING_ADULT
    assert sample_family_member.age == 34


@pytest.mark.unit
def test_telemetry_schema_validation() -> None:
    """Verify hourly telemetry serialization."""
    reading = HourlyTelemetry(
        hour=8,
        timestamp=datetime.now(),
        pm25=385.5,
        pm10=450.0,
        aqi=420,
        aqi_level=AQILevel.SEVERE_PLUS,
        temperature_c=14.5,
        humidity_pct=85.0,
        inversion_index=0.88,
    )
    assert reading.hour == 8
    assert reading.aqi_level == AQILevel.SEVERE_PLUS
    assert reading.inversion_index == 0.88


@pytest.mark.unit
def test_impact_receipt_validation() -> None:
    """Verify verified impact receipt generation contract."""
    record = InhalationDosageRecord(
        member_id="m1",
        member_name="Rohan",
        cohort=CohortType.RESTING_ADULT,
        baseline_dose_ug=250.0,
        mitigated_dose_ug=50.0,
        dose_avoided_ug=200.0,
        alveolar_avoided_ug=96.0,
    )
    receipt = VerifiedImpactReceipt(
        receipt_id="rec_99812",
        timestamp=datetime.now(),
        family_id="fam_1",
        family_name="Sharma",
        city="New Delhi",
        total_pm25_avoided_ug=200.0,
        equivalent_cigarettes_avoided=0.63,
        carbon_avoided_kg=1.4,
        member_records=[record],
        verification_hash="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    )
    assert receipt.total_pm25_avoided_ug == 200.0
    assert len(receipt.member_records) == 1
