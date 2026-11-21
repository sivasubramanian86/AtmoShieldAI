"""Application configuration and environment settings."""

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration for AtmoShieldAI services."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Core Application
    app_name: str = Field(default="AtmoShieldAI", description="Project application name")
    environment: str = Field(default="development", description="Runtime environment: development|production|test")
    debug: bool = Field(default=False, description="Debug mode toggle")
    port: int = Field(default=8080, description="ASGI listening port")

    # Security & CORS
    cors_origins: list[str] = Field(
        default=["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000", "http://127.0.0.1:5173"],
        description="Allowed CORS origin domains",
    )
    secret_key: str = Field(
        default="atmoshield-development-insecure-secret-key-change-in-prod-32b",
        description="Application secret key for session signatures",
    )

    # Gemini & Google Cloud
    google_cloud_project: str = Field(default="atmoshield-ai-dev", description="GCP project ID")
    google_cloud_location: str = Field(default="us-central1", description="GCP regional endpoint")
    gemini_api_key: str = Field(default="", description="Gemini API key for direct developer access")
    gemini_pro_model: str = Field(default="gemini-2.5-pro", description="Multimodal deep vision model")
    gemini_flash_model: str = Field(default="gemini-2.5-flash", description="Real-time swarm orchestration model")
    gemini_flash_lite_model: str = Field(default="gemini-2.5-flash-lite", description="Telemetry ingestion model")

    # Air Quality & External APIs
    google_air_quality_api_key: str = Field(default="", description="Google Maps Air Quality API Key")
    default_city: str = Field(default="New Delhi", description="Default operational pilot city")
    telemetry_cache_ttl_seconds: int = Field(default=900, description="Telemetry cache validity (15 min)")

    # Persistence
    database_url: str = Field(default="sqlite+aiosqlite:///./atmoshield.db", description="Local SQLite WAL database")
    firestore_collection_prefix: str = Field(default="atmoshield", description="Prefix for Firestore collections")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings singleton.

    Returns:
        The singleton Settings instance.
    """
    return Settings()
