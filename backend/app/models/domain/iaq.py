"""Indoor air quality (IAQ) and DIY intervention domain entities."""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class InterventionType(StrEnum):
    """Types of indoor air quality interventions."""

    CORSI_ROSENTHAL_BOX = "corsi_rosenthal_box"
    COMMERCIAL_HEPA = "commercial_hepa"
    WET_MOPPING_SEAL = "wet_mopping_seal"
    NASA_PLANT_CLUSTER = "nasa_plant_cluster"


class IAQAuditRequest(BaseModel):
    """Request payload for room audit and intervention sizing."""

    model_config = ConfigDict(extra="ignore")

    room_name: str = Field(default="Living Room", description="Name or designation of the room")
    area_sqft: float = Field(gt=0.0, description="Room floor area in square feet")
    ceiling_height_ft: float = Field(default=9.0, gt=0.0, description="Ceiling height in feet")
    draft_risk: str = Field(default="moderate", description="Visual or perceived draftiness: low|moderate|high")
    budget_inr: float = Field(default=3000.0, ge=0.0, description="Available budget in Indian Rupees")
    current_pm25: float | None = Field(default=None, description="Indoor or local PM2.5 reading")


class IAQInterventionOption(BaseModel):
    """Ranked mitigation alternative evaluated by the MCDA Decision Engine."""

    model_config = ConfigDict(extra="ignore")

    intervention_type: InterventionType = Field(..., description="Category of intervention")
    title: str = Field(..., description="Human-readable title")
    estimated_cadr_cfm: float = Field(ge=0.0, description="Clean Air Delivery Rate in CFM")
    cost_inr: float = Field(ge=0.0, description="Total estimated capital cost in INR")
    noise_dba: float = Field(ge=0.0, description="Acoustic operational noise in dBA")
    mcda_score: float = Field(description="Multi-attribute utility score")
    materials_bom: list[str] = Field(default_factory=list, description="Bill of materials")
    assembly_steps: list[str] = Field(default_factory=list, description="Step-by-step instructions")


class IAQRecommendation(BaseModel):
    """Complete synthesized room IAQ prescription."""

    model_config = ConfigDict(extra="ignore")

    room_name: str = Field(..., description="Target room")
    room_volume_cuft: float = Field(gt=0.0, description="Calculated room volume in cubic feet")
    baseline_estimated_pm25: float = Field(ge=0.0, description="Pre-intervention PM2.5 in ug/m3")
    projected_pm25_reduction_pct: float = Field(ge=0.0, le=100.0, description="Projected reduction %")
    options: list[IAQInterventionOption] = Field(..., description="Ranked Pareto options")
    recommended_option: IAQInterventionOption = Field(..., description="Top MCDA-ranked alternative")
