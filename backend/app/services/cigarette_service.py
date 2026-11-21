"""Berkeley Earth cigarette equivalence deterministic models."""

from backend.app.core.exceptions import InhalationCalculationException

# Berkeley Earth constant: 22 ug/m3 PM2.5 24-hour mean exposure = 1 cigarette
BERKELEY_EARTH_UG_M3_24H: float = 22.0

# 24h adult resting inhalation volume: 0.010 m3/min * 1440 min = 14.4 m3
# Inhaled PM2.5 mass per cigarette: 22.0 ug/m3 * 14.4 m3 = 316.8 ug
CIGARETTE_INHALED_MASS_UG: float = 316.8


def calculate_cigarettes_from_concentration(pm25_ug_m3: float, hours: float = 24.0) -> float:
    """Calculate equivalent cigarettes smoked based on ambient PM2.5 concentration.

    Mathematical Formula:
        Cigarettes = (PM2.5 / 22.0) * (hours / 24.0)

    Args:
        pm25_ug_m3: Ambient PM2.5 concentration in micrograms per cubic meter.
        hours: Exposure window duration in hours.

    Returns:
        Estimated cigarette equivalence rounded to two decimal places.

    Raises:
        InhalationCalculationException: If concentration or hours is negative.
    """
    if pm25_ug_m3 < 0.0 or hours < 0.0:
        raise InhalationCalculationException("PM2.5 concentration and hours must be non-negative.")

    cigarettes = (pm25_ug_m3 / BERKELEY_EARTH_UG_M3_24H) * (hours / 24.0)
    return round(cigarettes, 2)


def calculate_cigarettes_from_mass(dosage_ug: float) -> float:
    """Calculate equivalent cigarettes from total inhaled particulate mass avoided.

    Mathematical Formula:
        Cigarettes = Inhaled Mass (ug) / 316.8 ug

    Args:
        dosage_ug: Cumulative inhaled particulate mass in micrograms.

    Returns:
        Cigarette equivalence rounded to two decimal places.

    Raises:
        InhalationCalculationException: If dosage is negative.
    """
    if dosage_ug < 0.0:
        raise InhalationCalculationException("Dosage must be non-negative.")

    cigarettes = dosage_ug / CIGARETTE_INHALED_MASS_UG
    return round(cigarettes, 2)
