"""Daily routine and schedule chrono-optimization domain entities."""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

from backend.app.models.domain.family import MaskType


class ActivityType(StrEnum):
    """Class of daily routine activities."""

    COMMUTE = "commute"
    SCHOOL_RUN = "school_run"
    OUTDOOR_EXERCISE = "outdoor_exercise"
    INDOOR_REST = "indoor_rest"
    GROCERY_RUN = "grocery_run"
    VENTILATION_WINDOW = "ventilation_window"


class DailyActivity(BaseModel):
    """User-submitted scheduled routine activity."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str = Field(..., description="Activity ID")
    member_id: str = Field(..., description="Target family member ID")
    activity_name: str = Field(..., description="Descriptive name")
    activity_type: ActivityType = Field(..., description="Type of activity")
    scheduled_hour: int = Field(ge=0, le=23, description="Original planned hour")
    duration_minutes: int = Field(gt=0, description="Duration in minutes")
    is_outdoor: bool = Field(default=True, description="Whether activity is outdoors")
    mask_used: MaskType = Field(default=MaskType.NONE, description="Mask planned")


class OptimizedActivity(BaseModel):
    """Optimized activity recommendation with exposure reduction delta."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    id: str = Field(..., description="Activity ID")
    member_id: str = Field(..., description="Target family member ID")
    activity_name: str = Field(..., description="Descriptive name")
    activity_type: ActivityType = Field(..., description="Type of activity")
    original_hour: int = Field(ge=0, le=23, description="Original scheduled hour")
    recommended_hour: int = Field(ge=0, le=23, description="Optimized hour during AQI valley")
    duration_minutes: int = Field(gt=0, description="Duration in minutes")
    recommended_mask: MaskType = Field(..., description="Upgraded mask recommendation")
    baseline_pm25: float = Field(ge=0.0, description="PM2.5 at original hour")
    mitigated_pm25: float = Field(ge=0.0, description="PM2.5 at recommended hour")
    dosage_saved_ug: float = Field(ge=0.0, description="Calculated PM2.5 microgram inhalation saved")
    rationale: str = Field(..., description="Empirical physical explanation for the shift")


class RoutineOptimizationPlan(BaseModel):
    """Aggregated schedule shift plan for an entire household."""

    model_config = ConfigDict(extra="ignore")

    family_id: str = Field(..., description="Target family ID")
    plan_date: str = Field(..., description="Date YYYY-MM-DD")
    activities: list[OptimizedActivity] = Field(..., description="Optimized schedule items")
    total_dosage_avoided_ug: float = Field(ge=0.0, description="Total micrograms avoided")
    equivalent_cigarettes_avoided: float = Field(ge=0.0, description="Berkeley Earth cigarette equivalence")
