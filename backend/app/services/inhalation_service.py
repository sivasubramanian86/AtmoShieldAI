"""Deterministic inhalation dosage model following ICRP Respiratory Tract standards."""

from backend.app.core.exceptions import InhalationCalculationException
from backend.app.models.domain.family import CohortType, MaskType, WindowSealStatus

# Minute ventilation rates VE (m3/min) based on physiological cohort
VENTILATION_RATES: dict[CohortType, float] = {
    CohortType.INFANT: 0.003,
    CohortType.CHILD: 0.008,
    CohortType.RESTING_ADULT: 0.010,
    CohortType.EXERCISING_ADULT: 0.045,
    CohortType.SENIOR: 0.009,
}

# Personal protective mask particulate filtration efficiency (eta_mask)
MASK_EFFICIENCIES: dict[MaskType, float] = {
    MaskType.NONE: 0.00,
    MaskType.CLOTH: 0.25,
    MaskType.SURGICAL: 0.60,
    MaskType.N95_FFP2: 0.95,
}

# Indoor building barrier efficiency (eta_indoor)
INDOOR_PROTECTION: dict[WindowSealStatus, float] = {
    WindowSealStatus.OPEN_WINDOW: 0.10,
    WindowSealStatus.CLOSED_UNSEALED: 0.40,
    WindowSealStatus.CLOSED_SEALED: 0.60,
    WindowSealStatus.HEPA_FILTERED: 0.85,
}

# ICRP Alveolar-interstitial deep lung deposition fraction for fine particulate PM2.5
ICRP_ALVEOLAR_FRACTION: float = 0.48


def calculate_inhaled_dose(
    cohort: CohortType,
    pm25_ug_m3: float,
    duration_minutes: int,
    mask: MaskType = MaskType.NONE,
    window_status: WindowSealStatus = WindowSealStatus.OPEN_WINDOW,
    is_outdoor: bool = True,
) -> float:
    """Calculate exact micrograms of PM2.5 deposited in respiratory tract.

    Physical Formula:
        Dose = VE * C_PM2.5 * t * (1 - eta_mask) * (1 - eta_indoor)

    Args:
        cohort: Physiological ventilation cohort of the exposed individual.
        pm25_ug_m3: Ambient particulate concentration in micrograms per cubic meter.
        duration_minutes: Duration of continuous exposure in minutes.
        mask: Personal respiratory mask protection grade.
        window_status: Structural room sealing and indoor filtration state.
        is_outdoor: Flag indicating if exposure occurs outside or indoors.

    Returns:
        Total deposited particulate mass in micrograms rounded to four decimal places.

    Raises:
        InhalationCalculationException: If pm25_ug_m3 or duration_minutes is negative.
    """
    if pm25_ug_m3 < 0 or duration_minutes < 0:
        raise InhalationCalculationException("Concentration and duration cannot be negative.")

    ve = VENTILATION_RATES.get(cohort, 0.010)
    eta_mask = MASK_EFFICIENCIES.get(mask, 0.0)
    eta_indoor = 0.0 if is_outdoor else INDOOR_PROTECTION.get(window_status, 0.10)

    # Inhaled particulate mass in micrograms
    dose_ug = ve * pm25_ug_m3 * duration_minutes * (1.0 - eta_mask) * (1.0 - eta_indoor)
    return round(dose_ug, 4)


def calculate_avoided_dose(
    cohort: CohortType,
    baseline_pm25: float,
    mitigated_pm25: float,
    duration_minutes: int,
    baseline_mask: MaskType = MaskType.NONE,
    mitigated_mask: MaskType = MaskType.N95_FFP2,
    baseline_window: WindowSealStatus = WindowSealStatus.OPEN_WINDOW,
    mitigated_window: WindowSealStatus = WindowSealStatus.HEPA_FILTERED,
    is_outdoor: bool = True,
) -> tuple[float, float]:
    """Calculate net micrograms of PM2.5 avoided and deep alveolar fraction avoided.

    Args:
        cohort: Physiological ventilation cohort of the individual.
        baseline_pm25: Unmitigated baseline PM2.5 concentration in ug/m3.
        mitigated_pm25: Lower PM2.5 concentration achieved via schedule shifting.
        duration_minutes: Exposure duration in minutes.
        baseline_mask: Mask type under unmitigated baseline conditions.
        mitigated_mask: Upgraded mask type under recommendation.
        baseline_window: Room sealing state under baseline conditions.
        mitigated_window: Room sealing state under recommendation.
        is_outdoor: Flag indicating if activity is outdoors.

    Returns:
        Tuple of (avoided_dose_ug, alveolar_avoided_ug).
    """
    baseline_dose = calculate_inhaled_dose(
        cohort=cohort,
        pm25_ug_m3=baseline_pm25,
        duration_minutes=duration_minutes,
        mask=baseline_mask,
        window_status=baseline_window,
        is_outdoor=is_outdoor,
    )
    mitigated_dose = calculate_inhaled_dose(
        cohort=cohort,
        pm25_ug_m3=mitigated_pm25,
        duration_minutes=duration_minutes,
        mask=mitigated_mask,
        window_status=mitigated_window,
        is_outdoor=is_outdoor,
    )
    avoided_dose = max(0.0, round(baseline_dose - mitigated_dose, 4))
    alveolar_avoided = round(avoided_dose * ICRP_ALVEOLAR_FRACTION, 4)
    return avoided_dose, alveolar_avoided
