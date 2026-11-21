"""Air quality telemetry and diurnal forecast domain entities."""

from datetime import datetime
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field


class AQILevel(StrEnum):
    """Categorical Air Quality Index classification."""

    GOOD = "good"  # 0-50
    MODERATE = "moderate"  # 51-100
    UNHEALTHY_SENSITIVE = "unhealthy_sensitive"  # 101-150
    UNHEALTHY = "unhealthy"  # 151-200
    VERY_UNHEALTHY = "very_unhealthy"  # 201-300
    HAZARDOUS = "hazardous"  # 301-400
    SEVERE_PLUS = "severe_plus"  # 401+


class HourlyTelemetry(BaseModel):
    """Single hour air quality observation and inversion model data."""

    model_config = ConfigDict(frozen=True, extra="forbid")

    hour: int = Field(ge=0, le=23, description="Hour of the day (0-23)")
    timestamp: datetime = Field(..., description="Timestamp of reading")
    pm25: float = Field(ge=0.0, description="PM2.5 concentration in ug/m3")
    pm10: float = Field(ge=0.0, description="PM10 concentration in ug/m3")
    aqi: int = Field(ge=0, description="Computed AQI value")
    aqi_level: AQILevel = Field(..., description="Categorical AQI tier")
    temperature_c: float = Field(description="Ambient temperature in Celsius")
    humidity_pct: float = Field(ge=0.0, le=100.0, description="Relative humidity percentage")
    inversion_index: float = Field(
        ge=0.0,
        le=1.0,
        description="Atmospheric thermal inversion trapping intensity (0=clear convection, 1=severe boundary trap)",
    )


class DiurnalForecast(BaseModel):
    """24-hour diurnal air quality trajectory and window recommendations."""

    model_config = ConfigDict(extra="ignore")

    city: str = Field(..., description="City name")
    date: str = Field(..., description="Date string YYYY-MM-DD")
    hourly: list[HourlyTelemetry] = Field(..., description="24 hourly telemetry points")
    safe_ventilation_windows: list[tuple[int, int]] = Field(
        default_factory=list, description="Pairs of (start_hour, end_hour) with convective clearance"
    )
    peak_smog_hours: list[int] = Field(
        default_factory=list, description="Hours with severe ground-level pollutant accumulation"
    )
    average_pm25: float = Field(ge=0.0, description="24-hour mean PM2.5 in ug/m3")
