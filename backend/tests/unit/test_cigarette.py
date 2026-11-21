"""Unit tests for Berkeley Earth cigarette equivalence math."""

import pytest

from backend.app.core.exceptions import InhalationCalculationException
from backend.app.services.cigarette_service import (
    BERKELEY_EARTH_UG_M3_24H,
    CIGARETTE_INHALED_MASS_UG,
    calculate_cigarettes_from_concentration,
    calculate_cigarettes_from_mass,
)


@pytest.mark.unit
def test_berkeley_earth_constants() -> None:
    """Verify standard epidemiological constants."""
    assert BERKELEY_EARTH_UG_M3_24H == 22.0
    assert CIGARETTE_INHALED_MASS_UG == 316.8


@pytest.mark.unit
def test_calculate_cigarettes_from_concentration_24h() -> None:
    """Verify 24h concentration calculation: 220 ug/m3 = 10 cigarettes."""
    cigs = calculate_cigarettes_from_concentration(pm25_ug_m3=220.0, hours=24.0)
    assert cigs == 10.0


@pytest.mark.unit
def test_calculate_cigarettes_from_concentration_partial_hours() -> None:
    """Verify 6-hour exposure at 44 ug/m3 equals 0.5 cigarettes."""
    cigs = calculate_cigarettes_from_concentration(pm25_ug_m3=44.0, hours=6.0)
    assert cigs == 0.5


@pytest.mark.unit
def test_calculate_cigarettes_from_mass() -> None:
    """Verify inhaled mass avoided conversion."""
    # 633.6 ug / 316.8 ug = 2.0 cigarettes avoided
    cigs = calculate_cigarettes_from_mass(dosage_ug=633.6)
    assert cigs == 2.0


@pytest.mark.unit
def test_cigarette_negative_raises() -> None:
    """Verify negative inputs trigger validation exceptions."""
    with pytest.raises(InhalationCalculationException):
        calculate_cigarettes_from_concentration(pm25_ug_m3=-5.0, hours=10.0)
    with pytest.raises(InhalationCalculationException):
        calculate_cigarettes_from_mass(dosage_ug=-100.0)
