"""Environmental sentinel forecaster agent."""

from backend.app.models.domain.telemetry import DiurnalForecast
from backend.app.services.telemetry_service import TelemetryService


class SentinelForecasterAgent:
    """Monitors diurnal atmospheric boundaries and detects clean ventilation valleys."""

    def __init__(self, telemetry_service: TelemetryService | None = None) -> None:
        """Initialize Sentinel agent.

        Args:
            telemetry_service: Injected TelemetryService instance or default singleton.
        """
        self._telemetry_service = telemetry_service or TelemetryService()

    def get_forecast(self, city: str, date_str: str | None = None) -> DiurnalForecast:
        """Retrieve 24-hour diurnal air quality and thermal inversion trajectory.

        Args:
            city: Target metropolitan area.
            date_str: Target date string.

        Returns:
            DiurnalForecast instance with identified windows.
        """
        return self._telemetry_service.generate_diurnal_forecast(city, date_str)

    def is_severe_smog_alert(self, forecast: DiurnalForecast) -> bool:
        """Check if forecast exhibits categorical CPCB severe air pollution.

        Args:
            forecast: DiurnalForecast instance.

        Returns:
            True if 24h mean PM2.5 >= 250 ug/m3 or any hourly peak >= 350 ug/m3.
        """
        if forecast.average_pm25 >= 250.0:
            return True
        return any(reading.pm25 >= 350.0 for reading in forecast.hourly)
