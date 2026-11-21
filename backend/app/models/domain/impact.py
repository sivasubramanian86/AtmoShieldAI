"""Verified impact ledger and mathematical receipts."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from backend.app.models.domain.family import CohortType


class InhalationDosageRecord(BaseModel):
    """Breakdown of particulate inhalation for an individual member."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    member_id: str = Field(..., description="Family member ID")
    member_name: str = Field(..., description="Member name")
    cohort: CohortType = Field(..., description="Ventilation cohort")
    baseline_dose_ug: float = Field(ge=0.0, description="Baseline unmitigated PM2.5 inhaled (ug)")
    mitigated_dose_ug: float = Field(ge=0.0, description="Mitigated PM2.5 inhaled with AtmoShield shifts (ug)")
    dose_avoided_ug: float = Field(ge=0.0, description="Micrograms of PM2.5 prevented from inhalation")
    alveolar_avoided_ug: float = Field(
        ge=0.0, description="Deep alveolar-interstitial lung deposition avoided (ICRP model fraction)"
    )


class VerifiedImpactReceipt(BaseModel):
    """Tamper-evident, cryptographically hashed impact certificate."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    receipt_id: str = Field(..., description="Unique deterministic receipt hash or UUID")
    timestamp: datetime = Field(..., description="Generation timestamp")
    family_id: str = Field(..., description="Family identifier")
    family_name: str = Field(..., description="Family name")
    city: str = Field(..., description="Pilot city")
    total_pm25_avoided_ug: float = Field(ge=0.0, description="Total household PM2.5 dosage avoided in ug")
    equivalent_cigarettes_avoided: float = Field(
        ge=0.0, description="Berkeley Earth equivalence (22 ug/m3 24h = 1 cigarette)"
    )
    carbon_avoided_kg: float = Field(default=0.0, ge=0.0, description="Emissions saved via transit mode shifts")
    member_records: list[InhalationDosageRecord] = Field(..., description="Per-member verified dosage ledger")
    verification_hash: str = Field(..., description="SHA-256 cryptographic hash guaranteeing mathematical immutability")
