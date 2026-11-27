"""Asynchronous local SQLite WAL storage service with dual-mode cloud readiness."""

import json
from pathlib import Path
from typing import Any

import aiosqlite

from backend.app.config import get_settings
from backend.app.core.logging import get_logger
from backend.app.models.domain.family import FamilyProfile
from backend.app.models.domain.impact import VerifiedImpactReceipt
from backend.app.models.domain.telemetry import DiurnalForecast

_LOGGER = get_logger(__name__)


class StorageService:
    """Provides atomic SQLite persistence with WAL journaling and dual-mode schema."""

    def __init__(self, db_path: str | None = None) -> None:
        """Initialize storage service.

        Args:
            db_path: Path to SQLite database file or memory identifier.
        """
        settings = get_settings()
        if db_path:
            self._db_path = db_path
        elif ":memory:" in settings.database_url:
            self._db_path = ":memory:"
        else:
            # Extract file path from sqlite+aiosqlite:/// URI
            raw_url = settings.database_url.replace("sqlite+aiosqlite:///", "")
            self._db_path = raw_url
        self._connection: aiosqlite.Connection | None = None

    async def get_connection(self) -> aiosqlite.Connection:
        """Return initialized connection instance.

        Returns:
            Active aiosqlite Connection.
        """
        if self._connection is None:
            if self._db_path != ":memory:":
                parent_dir = Path(self._db_path).parent
                if parent_dir and not parent_dir.exists():
                    parent_dir.mkdir(parents=True, exist_ok=True)
            self._connection = await aiosqlite.connect(self._db_path, timeout=30.0)
            await self._connection.execute("PRAGMA journal_mode = WAL;")
            await self._connection.execute("PRAGMA synchronous = NORMAL;")
            await self._connection.execute("PRAGMA busy_timeout = 5000;")
        return self._connection

    async def initialize(self) -> None:
        """Create required relational tables and indexes."""
        conn = await self.get_connection()
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS families (
                id TEXT PRIMARY KEY,
                family_name TEXT NOT NULL,
                city TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS impact_receipts (
                receipt_id TEXT PRIMARY KEY,
                family_id TEXT NOT NULL,
                verification_hash TEXT NOT NULL,
                receipt_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            """
        )
        await conn.execute(
            """
            CREATE TABLE IF NOT EXISTS telemetry_cache (
                cache_key TEXT PRIMARY KEY,
                city TEXT NOT NULL,
                forecast_date TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        await conn.commit()

    async def save_family(self, family: FamilyProfile) -> None:
        """Persist or update a household family profile.

        Args:
            family: FamilyProfile domain entity to save.
        """
        conn = await self.get_connection()
        payload = family.model_dump_json()
        await conn.execute(
            """
            INSERT OR REPLACE INTO families (id, family_name, city, payload_json, created_at)
            VALUES (?, ?, ?, ?, datetime('now'));
            """,
            (family.id, family.family_name, family.city, payload),
        )
        await conn.commit()

    async def get_family(self, family_id: str) -> FamilyProfile | None:
        """Retrieve family profile by unique identifier.

        Args:
            family_id: Identifier of the family.

        Returns:
            FamilyProfile instance if found, otherwise None.
        """
        conn = await self.get_connection()
        async with conn.execute("SELECT payload_json FROM families WHERE id = ?;", (family_id,)) as cursor:
            row = await cursor.fetchone()
            if not row:
                return None
            data: dict[str, Any] = json.loads(row[0])
            return FamilyProfile.model_validate(data)

    async def save_receipt(self, receipt: VerifiedImpactReceipt) -> None:
        """Persist a cryptographically verified impact receipt.

        Args:
            receipt: VerifiedImpactReceipt entity.
        """
        conn = await self.get_connection()
        payload = receipt.model_dump_json()
        await conn.execute(
            """
            INSERT OR REPLACE INTO impact_receipts (receipt_id, family_id, verification_hash, receipt_json, created_at)
            VALUES (?, ?, ?, ?, ?);
            """,
            (receipt.receipt_id, receipt.family_id, receipt.verification_hash, payload, receipt.timestamp.isoformat()),
        )
        await conn.commit()

    async def get_receipt(self, receipt_id: str) -> VerifiedImpactReceipt | None:
        """Retrieve verified impact receipt by receipt ID.

        Args:
            receipt_id: Receipt identifier.

        Returns:
            VerifiedImpactReceipt instance if found, otherwise None.
        """
        conn = await self.get_connection()
        async with conn.execute(
            "SELECT receipt_json FROM impact_receipts WHERE receipt_id = ?;", (receipt_id,)
        ) as cursor:
            row = await cursor.fetchone()
            if not row:
                return None
            data: dict[str, Any] = json.loads(row[0])
            return VerifiedImpactReceipt.model_validate(data)

    async def save_forecast_cache(self, city: str, forecast_date: str, forecast: DiurnalForecast) -> None:
        """Cache a diurnal air quality forecast.

        Args:
            city: City name.
            forecast_date: Date string YYYY-MM-DD.
            forecast: DiurnalForecast instance to cache.
        """
        conn = await self.get_connection()
        cache_key = f"{city.strip().lower()}_{forecast_date}"
        payload = forecast.model_dump_json()
        await conn.execute(
            """
            INSERT OR REPLACE INTO telemetry_cache (cache_key, city, forecast_date, payload_json, updated_at)
            VALUES (?, ?, ?, ?, datetime('now'));
            """,
            (cache_key, city, forecast_date, payload),
        )
        await conn.commit()

    async def get_forecast_cache(self, city: str, forecast_date: str) -> DiurnalForecast | None:
        """Retrieve cached diurnal forecast.

        Args:
            city: City name.
            forecast_date: Date string YYYY-MM-DD.

        Returns:
            DiurnalForecast instance if cached, otherwise None.
        """
        conn = await self.get_connection()
        cache_key = f"{city.strip().lower()}_{forecast_date}"
        async with conn.execute(
            "SELECT payload_json FROM telemetry_cache WHERE cache_key = ?;", (cache_key,)
        ) as cursor:
            row = await cursor.fetchone()
            if not row:
                return None
            data: dict[str, Any] = json.loads(row[0])
            return DiurnalForecast.model_validate(data)

    async def close(self) -> None:
        """Close active database connection."""
        if self._connection is not None:
            await self._connection.close()
            self._connection = None


def get_storage_service() -> StorageService:
    """Return storage service instance.

    Returns:
        StorageService instance.
    """
    return StorageService()
