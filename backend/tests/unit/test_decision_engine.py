"""Unit tests for MCDA indoor air quality decision engine."""

import pytest

from backend.app.models.domain.iaq import IAQAuditRequest, InterventionType
from backend.app.services.decision_engine import (
    DecisionEngine,
    calculate_required_cadr,
    score_intervention,
)


@pytest.mark.unit
def test_calculate_required_cadr() -> None:
    """Verify CADR formula: (Volume * ACH) / 60."""
    # Volume: 1500 cu ft, ACH: 5 -> (1500 * 5) / 60 = 125.0 CFM
    cadr = calculate_required_cadr(volume_cuft=1500.0, ach=5.0)
    assert cadr == 125.0


@pytest.mark.unit
def test_score_intervention_weights() -> None:
    """Verify multi-attribute utility score calculation."""
    score = score_intervention(
        cadr_cfm=300.0,
        cost_inr=3000.0,
        noise_dba=50.0,
        req_cadr=150.0,
        budget_inr=5000.0,
        vulnerability_weight=1.0,
    )
    # cadr_ratio = 2.0 -> 0.45 * 2.0 = 0.90
    # cost_ratio = 3000 / 5000 = 0.60 -> 0.30 * 0.60 = 0.18
    # noise_ratio = 50 / 60 = 0.833 -> 0.15 * 0.833 = 0.125
    # vuln = 0.10 * 1.0 = 0.10
    # Expected: 0.90 - 0.18 - 0.125 + 0.10 = 0.695
    assert score == 0.695


@pytest.mark.unit
def test_decision_engine_evaluate_room(sample_iaq_audit: IAQAuditRequest) -> None:
    """Verify decision engine returns ranked candidates with Corsi-Rosenthal top on modest budget."""
    rec = DecisionEngine.evaluate_room(sample_iaq_audit, vulnerability_weight=1.2)
    assert rec.room_name == "Master Bedroom"
    assert rec.room_volume_cuft == 200.0 * 9.5
    assert len(rec.options) == 4
    # With budget=4000 INR, Corsi-Rosenthal DIY should outperform 11500 INR commercial HEPA
    assert rec.recommended_option.intervention_type == InterventionType.CORSI_ROSENTHAL_BOX
    assert rec.projected_pm25_reduction_pct > 50.0
