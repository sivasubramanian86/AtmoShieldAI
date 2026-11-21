"""Unit tests for deterministic inhalation dosage and ICRP lung deposition math."""

import pytest

from backend.app.core.exceptions import InhalationCalculationException
from backend.app.models.domain.family import CohortType, MaskType, WindowSealStatus
from backend.app.services.inhalation_service import (
    ICRP_ALVEOLAR_FRACTION,
    MASK_EFFICIENCIES,
    VENTILATION_RATES,
    calculate_avoided_dose,
    calculate_inhaled_dose,
)


@pytest.mark.unit
def test_ventilation_rates_table() -> None:
    """Verify physiological ventilation rates adhere to pulmonary standards."""
    assert VENTILATION_RATES[CohortType.INFANT] == 0.003
    assert VENTILATION_RATES[CohortType.CHILD] == 0.008
    assert VENTILATION_RATES[CohortType.RESTING_ADULT] == 0.010
    assert VENTILATION_RATES[CohortType.EXERCISING_ADULT] == 0.045
    assert VENTILATION_RATES[CohortType.SENIOR] == 0.009


@pytest.mark.unit
def test_mask_efficiencies_table() -> None:
    """Verify mask filtration values match physical specifications."""
    assert MASK_EFFICIENCIES[MaskType.NONE] == 0.00
    assert MASK_EFFICIENCIES[MaskType.CLOTH] == 0.25
    assert MASK_EFFICIENCIES[MaskType.SURGICAL] == 0.60
    assert MASK_EFFICIENCIES[MaskType.N95_FFP2] == 0.95


@pytest.mark.unit
def test_calculate_inhaled_dose_unmasked_outdoor() -> None:
    """Verify unmasked resting adult outdoor inhalation calculation: Dose = VE * C * t."""
    # 0.010 m3/min * 400 ug/m3 * 60 min * 1.0 * 1.0 = 240.0 ug
    dose = calculate_inhaled_dose(
        cohort=CohortType.RESTING_ADULT,
        pm25_ug_m3=400.0,
        duration_minutes=60,
        mask=MaskType.NONE,
        is_outdoor=True,
    )
    assert dose == 240.0


@pytest.mark.unit
def test_calculate_inhaled_dose_n95_outdoor() -> None:
    """Verify N95 mask blocks 95% of particulate dose."""
    # 240.0 * (1 - 0.95) = 12.0 ug
    dose = calculate_inhaled_dose(
        cohort=CohortType.RESTING_ADULT,
        pm25_ug_m3=400.0,
        duration_minutes=60,
        mask=MaskType.N95_FFP2,
        is_outdoor=True,
    )
    assert dose == 12.0


@pytest.mark.unit
def test_calculate_inhaled_dose_indoor_hepa() -> None:
    """Verify indoor HEPA filtration achieves 85% reduction."""
    # 0.010 * 300 * 120 * (1 - 0.0) * (1 - 0.85) = 54.0 ug
    dose = calculate_inhaled_dose(
        cohort=CohortType.RESTING_ADULT,
        pm25_ug_m3=300.0,
        duration_minutes=120,
        mask=MaskType.NONE,
        window_status=WindowSealStatus.HEPA_FILTERED,
        is_outdoor=False,
    )
    assert dose == 54.0


@pytest.mark.unit
def test_calculate_avoided_dose_and_alveolar() -> None:
    """Verify avoided dose and deep alveolar fraction calculation."""
    avoided, alveolar = calculate_avoided_dose(
        cohort=CohortType.CHILD,
        baseline_pm25=450.0,
        mitigated_pm25=120.0,
        duration_minutes=45,
        baseline_mask=MaskType.NONE,
        mitigated_mask=MaskType.N95_FFP2,
        is_outdoor=True,
    )
    # Baseline: 0.008 * 450 * 45 = 162.0 ug
    # Mitigated: 0.008 * 120 * 45 * 0.05 = 2.16 ug
    # Avoided: 162.0 - 2.16 = 159.84 ug
    assert avoided == 159.84
    assert alveolar == round(159.84 * ICRP_ALVEOLAR_FRACTION, 4)


@pytest.mark.unit
def test_calculate_inhaled_dose_negative_raises() -> None:
    """Verify negative inputs raise InhalationCalculationException."""
    with pytest.raises(InhalationCalculationException):
        calculate_inhaled_dose(CohortType.RESTING_ADULT, pm25_ug_m3=-10.0, duration_minutes=30)
    with pytest.raises(InhalationCalculationException):
        calculate_inhaled_dose(CohortType.RESTING_ADULT, pm25_ug_m3=100.0, duration_minutes=-5)
