"""Unit tests for daily routine and optimization models."""

import pytest

from backend.app.models.domain.family import MaskType
from backend.app.models.domain.routine import (
    ActivityType,
    DailyActivity,
    OptimizedActivity,
    RoutineOptimizationPlan,
)


@pytest.mark.unit
def test_daily_activity_validation() -> None:
    """Verify DailyActivity entity instantiation."""
    act = DailyActivity(
        id="act_1",
        member_id="mem_1",
        activity_name="Morning Jog",
        activity_type=ActivityType.OUTDOOR_EXERCISE,
        scheduled_hour=6,
        duration_minutes=45,
        is_outdoor=True,
        mask_used=MaskType.NONE,
    )
    assert act.id == "act_1"
    assert act.scheduled_hour == 6
    assert act.is_outdoor is True


@pytest.mark.unit
def test_optimized_activity_and_plan() -> None:
    """Verify OptimizedActivity and complete RoutineOptimizationPlan."""
    opt_act = OptimizedActivity(
        id="act_1",
        member_id="mem_1",
        activity_name="Morning Jog",
        activity_type=ActivityType.OUTDOOR_EXERCISE,
        original_hour=6,
        recommended_hour=14,
        duration_minutes=45,
        recommended_mask=MaskType.N95_FFP2,
        baseline_pm25=480.0,
        mitigated_pm25=110.0,
        dosage_saved_ug=185.0,
        rationale="Shifted to convective thermal clearance window.",
    )
    plan = RoutineOptimizationPlan(
        family_id="fam_101",
        plan_date="2026-11-22",
        activities=[opt_act],
        total_dosage_avoided_ug=185.0,
        equivalent_cigarettes_avoided=0.58,
    )
    assert plan.family_id == "fam_101"
    assert len(plan.activities) == 1
    assert plan.total_dosage_avoided_ug == 185.0
