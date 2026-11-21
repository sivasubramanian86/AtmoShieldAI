"""Family demographic and health domain entities."""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class CohortType(StrEnum):
    """Respiratory minute ventilation cohorts following pulmonary standards."""

    INFANT = "infant"  # 0.003 m^3/min
    CHILD = "child"  # 0.008 m^3/min
    RESTING_ADULT = "resting_adult"  # 0.010 m^3/min
    EXERCISING_ADULT = "exercising_adult"  # 0.045 m^3/min
    SENIOR = "senior"  # 0.009 m^3/min


class VulnerabilityCondition(StrEnum):
    """Clinical respiratory and cardiovascular sensitivities."""

    NONE = "none"
    ASTHMA = "asthma"
    COPD = "copd"
    CARDIOVASCULAR = "cardiovascular"
    PREGNANCY = "pregnancy"
    ALLERGIES = "allergies"


class MaskType(StrEnum):
    """Personal protective mask types with physical particulate efficiencies."""

    NONE = "none"  # 0.00
    CLOTH = "cloth"  # 0.25
    SURGICAL = "surgical"  # 0.60
    N95_FFP2 = "n95_ffp2"  # 0.95


class HousingType(StrEnum):
    """Residential building envelope types."""

    APARTMENT = "apartment"
    INDEPENDENT_HOUSE = "independent_house"
    SLUM_SETTLEMENT = "slum_settlement"
    VILLA = "villa"


class WindowSealStatus(StrEnum):
    """Room air exchange and sealing conditions."""

    OPEN_WINDOW = "open_window"  # 0.10 protection
    CLOSED_UNSEALED = "closed_unsealed"  # 0.40 protection
    CLOSED_SEALED = "closed_sealed"  # 0.60 protection
    HEPA_FILTERED = "hepa_filtered"  # 0.85 protection


class FamilyMember(BaseModel):
    """Individual household member profile."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str = Field(..., description="Unique member identifier")
    name: str = Field(..., description="Full or display name")
    cohort: CohortType = Field(default=CohortType.RESTING_ADULT, description="Minute ventilation cohort")
    age: int = Field(ge=0, le=120, description="Age in years")
    conditions: list[VulnerabilityCondition] = Field(default_factory=list, description="Clinical conditions")
    default_mask: MaskType = Field(default=MaskType.SURGICAL, description="Mask typically worn")


class FamilyProfile(BaseModel):
    """Household profile entity representing a family unit."""

    model_config = ConfigDict(extra="ignore")

    id: str = Field(..., description="Unique household identifier")
    family_name: str = Field(..., description="Family surname or moniker")
    city: str = Field(default="New Delhi", description="Operational city")
    neighborhood: str = Field(default="Connaught Place", description="Local area or neighborhood")
    housing_type: HousingType = Field(default=HousingType.APARTMENT, description="Housing typology")
    members: list[FamilyMember] = Field(default_factory=list, description="Family members list")
    has_purifier: bool = Field(default=False, description="Presence of indoor air purifier")
    purifier_cadr: float | None = Field(default=None, description="Purifier CADR rating in CFM")
