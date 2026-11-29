"""Targeted hardening, security header, error boundary, and 100% coverage tests."""

import base64
from collections.abc import AsyncGenerator
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient

from backend.app.agents.chrono_agent import ChronoRoutineAgent
from backend.app.main import create_app, mount_static_ui
from backend.app.models.domain.family import CohortType, FamilyMember, FamilyProfile
from backend.app.models.domain.routine import ActivityType, DailyActivity
from backend.app.models.domain.telemetry import AQILevel
from backend.app.services.gemini_audio import detect_audio_mime, synthesize_live_audio_base64
from backend.app.services.gemini_fallbacks import build_deterministic_fallback
from backend.app.services.gemini_service import GeminiService
from backend.app.services.telemetry_service import TelemetryService


@pytest.mark.unit
def test_deterministic_fallback_all_branches() -> None:
    """Verify every deterministic fallback branch in gemini_fallbacks."""
    assert "resilience copilot" in build_deterministic_fallback("What is AtmoShieldAI?", 2).lower()
    assert "नमस्ते दादाजी" in build_deterministic_fallback("elder walk in 'hi'", 2)
    assert "grandpa ramesh" in build_deterministic_fallback("elder walk in Delhi", 2).lower()
    assert "13:00" in build_deterministic_fallback("optimize routine commute", 2)
    assert "corsi-rosenthal" in build_deterministic_fallback("bedroom purifier iaq", 2).lower()
    assert "snake plants" in build_deterministic_fallback("indoor plant and skin moisturizer", 2).lower()
    assert "guardian sentinel" in build_deterministic_fallback("general weather status", 3).lower()


@pytest.mark.unit
def test_detect_audio_mime_variants() -> None:
    """Verify audio MIME detection for MP3 headers and WAV default."""
    assert detect_audio_mime("SUQzAAAA") == "audio/mp3"
    assert detect_audio_mime("//NIAAAA") == "audio/mp3"
    assert detect_audio_mime("/+NIAAAA") == "audio/mp3"
    assert detect_audio_mime("UklGRg==") == "audio/wav"


@pytest.mark.asyncio
async def test_gemini_api_empty_responses_falls_back() -> None:
    """Verify _call_gemini_api falls back deterministically when candidates return empty text."""
    service = GeminiService()
    service._settings.gemini_api_key = "test-dev-key"
    service._settings.use_vertex_ai = False
    service._settings.environment = "development"

    mock_client = MagicMock()
    mock_resp = MagicMock()
    mock_resp.text = ""
    mock_client.models.generate_content.return_value = mock_resp

    with patch("google.genai.Client", return_value=mock_client):
        res = await service._call_gemini_api("optimize routine", "", 2)
    assert "convective window" in res

    service._settings.gemini_api_key = ""
    service._settings.use_vertex_ai = True


@pytest.mark.asyncio
async def test_gemini_live_audio_partial_pcm_recovery_and_gtts_fallback() -> None:
    """Verify partial PCM chunk recovery on retry 2 and gTTS MP3 fallback + error resilience."""

    class FlakySession:
        """Mock Gemini live session simulating mid-stream transient chunk drops."""

        def __init__(self, fail_after_chunk: bool) -> None:
            self._fail = fail_after_chunk

        async def __aenter__(self) -> "FlakySession":
            return self

        async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
            pass

        async def send(self, input: str, end_of_turn: bool = True) -> None:
            """Simulate sending input to flaky session."""
            pass

        async def receive(self) -> AsyncGenerator[MagicMock, None]:
            """Yield partial audio chunks before simulated disconnection."""
            resp = MagicMock()
            part = MagicMock()
            part.inline_data = MagicMock()
            part.inline_data.data = b"\x00\x01" * 100
            resp.server_content = MagicMock()
            resp.server_content.model_turn = MagicMock()
            resp.server_content.model_turn.parts = [part]
            resp.server_content.turn_complete = False
            yield resp
            if self._fail:
                raise TimeoutError("stream interrupted after partial chunk")

    mock_client = MagicMock()
    mock_client.aio.live.connect.return_value = FlakySession(fail_after_chunk=True)

    with patch("google.genai.Client", return_value=mock_client), patch("asyncio.sleep", AsyncMock()):
        wav_b64 = await synthesize_live_audio_base64(
            text="Walk after 12:30 PM.",
            project="test-proj",
            location="us-central1",
            live_model="gemini-live-2.5-flash-native-audio",
        )
    assert base64.b64decode(wav_b64).startswith(b"RIFF")

    # gTTS fallback success when Live Audio raises before producing chunks
    class FakeGTTS:
        """Mock gTTS speech synthesis client generating synthetic MP3 ID3 header."""

        def __init__(self, text: str, lang: str = "en", tld: str = "co.in") -> None:
            self.text = text
            self.lang = lang
            self.tld = tld

        def write_to_fp(self, fp: object) -> None:
            """Write mock MP3 bytes into destination buffer."""
            fp.write(b"ID3_FAKE_MP3_BYTES")  # type: ignore[attr-defined]

    with (
        patch("google.genai.Client", side_effect=RuntimeError("live down")),
        patch("gtts.gTTS", FakeGTTS),
    ):
        mp3_b64 = await synthesize_live_audio_base64(
            text="Namaste elder.",
            project="test-proj",
            location="us-central1",
            live_model="gemini-live-2.5-flash-native-audio",
            language="hi",
            fallback_tts=True,
        )
    assert mp3_b64.startswith("SUQz")

    # gTTS fallback failure degrades cleanly to empty string
    with (
        patch("google.genai.Client", side_effect=RuntimeError("live down")),
        patch("gtts.gTTS", side_effect=RuntimeError("gtts offline")),
    ):
        empty_audio = await synthesize_live_audio_base64(
            text="Namaste elder.",
            project="test-proj",
            location="us-central1",
            live_model="gemini-live-2.5-flash-native-audio",
            language="ta",
            fallback_tts=True,
        )
    assert empty_audio == ""


@pytest.mark.asyncio
async def test_gemini_hologram_elder_guidance_states() -> None:
    """Verify generate_hologram_elder_guidance across hazard, safe, and warning states."""
    service = GeminiService()
    service.trip_circuit_breaker()

    hazard = await service.generate_hologram_elder_guidance("breathing emergency severe", "New Delhi", language="en")
    assert hazard["visual_state"] == "hazard"
    assert hazard["aura_color"] == "#EF4444"

    safe = await service.generate_hologram_elder_guidance("when is afternoon walk safe?", "New Delhi", language="en")
    assert safe["visual_state"] == "safe"
    assert safe["aura_color"] == "#10B981"

    warn = await service.generate_hologram_elder_guidance("air quality update", "New Delhi", language="en")
    assert warn["visual_state"] == "warning"
    assert warn["aura_color"] == "#F59E0B"
    service.reset_circuit_breaker()


@pytest.mark.asyncio
async def test_chrono_agent_logs_gemini_exception_and_keeps_deterministic_plan() -> None:
    """Verify ChronoRoutineAgent catches Gemini errors gracefully without losing deterministic plan."""
    mock_gemini = MagicMock(spec=GeminiService)
    mock_gemini.generate_response = AsyncMock(side_effect=RuntimeError("Vertex timeout"))
    agent = ChronoRoutineAgent(gemini_service=mock_gemini)

    family = FamilyProfile(
        id="fam_err",
        family_name="Test",
        city="New Delhi",
        members=[FamilyMember(id="m1", name="Ramesh", cohort=CohortType.SENIOR, age=70)],
    )
    activities = [
        DailyActivity(
            id="a1",
            member_id="m1",
            activity_name="Morning Walk",
            activity_type=ActivityType.OUTDOOR_EXERCISE,
            scheduled_hour=6,
            duration_minutes=30,
            is_outdoor=True,
        )
    ]
    forecast = TelemetryService().generate_diurnal_forecast("New Delhi", "2026-11-27")
    plan = await agent.optimize_routine_with_adk_agent(family, activities, forecast)
    assert len(plan.activities) == 1
    assert "Shifted from hour 6:00" in plan.activities[0].rationale


@pytest.mark.asyncio
async def test_telemetry_waqi_public_feed_paths() -> None:
    """Verify WAQI public telemetry feed success and fallback branches."""
    service = TelemetryService()
    service._settings.google_air_quality_api_key = ""

    waqi_ok = httpx.Response(
        status_code=200,
        json={
            "status": "ok",
            "data": {
                "aqi": 280,
                "iaqi": {"pm25": {"v": 210.0}, "pm10": {"v": 310.0}, "t": {"v": 16.5}, "h": {"v": 72.0}},
            },
        },
        request=httpx.Request("GET", "https://api.waqi.info"),
    )
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock, return_value=waqi_ok):
        reading = await service.fetch_current_conditions("New Delhi")
    assert reading.pm25 == 210.0
    assert reading.aqi == 280
    assert reading.aqi_level == AQILevel.VERY_UNHEALTHY

    with patch("httpx.AsyncClient.get", new_callable=AsyncMock, side_effect=httpx.ConnectError("WAQI unreachable")):
        fallback = await service.fetch_current_conditions("New Delhi")
    assert fallback.pm25 > 0.0


@pytest.mark.asyncio
async def test_app_security_headers_validation_500_and_path_traversal(tmp_path: Path) -> None:
    """Verify security headers, 422 validation handler, 500 catch-all handler, and path traversal defense."""
    test_app = create_app()

    @test_app.get("/test-unhandled-500")
    def trigger_unhandled() -> None:
        """Trigger an unhandled runtime error to verify catch-all 500 defense."""
        raise RuntimeError("boom secret detail")

    transport = ASGITransport(app=test_app, raise_app_exceptions=False)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Security headers on normal response
        health_resp = await ac.get("/health")
        assert health_resp.status_code == 200
        assert health_resp.headers["X-Content-Type-Options"] == "nosniff"
        assert health_resp.headers["X-Frame-Options"] == "DENY"
        assert health_resp.headers["Referrer-Policy"] == "strict-origin-when-cross-origin"

        # 422 validation error for out-of-range GPS coordinates
        gps_bad = await ac.get("/api/v1/telemetry/gps?latitude=120.0&longitude=77.0")
        assert gps_bad.status_code == 422
        assert gps_bad.json()["error_code"] == "VALIDATION_ERROR"

        # Valid GPS coordinates
        gps_ok = await ac.get("/api/v1/telemetry/gps?latitude=28.61&longitude=77.20")
        assert gps_ok.status_code == 200
        assert gps_ok.json()["city"] == "New Delhi"

        # 500 sanitized error handler (never leaks "boom secret detail")
        err_resp = await ac.get("/test-unhandled-500")
        assert err_resp.status_code == 500
        assert err_resp.json()["error_code"] == "INTERNAL_ERROR"
        assert "boom" not in err_resp.text

    # Path traversal check on static UI mount
    dist_dir = tmp_path / "dist"
    dist_dir.mkdir()
    (dist_dir / "index.html").write_text("<html>SPA</html>")
    (tmp_path / "secret.txt").write_text("TOP_SECRET")
    spa_app = FastAPI()
    assert mount_static_ui(spa_app, dist_dir)
    async with AsyncClient(transport=ASGITransport(app=spa_app), base_url="http://test") as spa_ac:
        traversal_resp = await spa_ac.get("/gui/..%2Fsecret.txt")
        assert traversal_resp.status_code == 200
        assert "TOP_SECRET" not in traversal_resp.text
        assert "SPA" in traversal_resp.text


@pytest.mark.asyncio
async def test_remaining_backend_branches_for_100_coverage(tmp_path: Path) -> None:
    """Cover /ready probe, chrono short rationale, ledger unknown member, router no-IAQ, logger reuse, audio empty part, storage close, and telemetry cache expiry."""
    from datetime import UTC, datetime, timedelta

    from backend.app.agents.impact_ledger_agent import DeterministicImpactLedgerAgent
    from backend.app.agents.router import SupervisorRouterAgent
    from backend.app.core.logging import get_logger
    from backend.app.models.domain.family import MaskType
    from backend.app.models.domain.routine import OptimizedActivity, RoutineOptimizationPlan
    from backend.app.services.storage_service import StorageService

    # 1. /ready probe (both degraded and ready)
    test_app = create_app()
    async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as ac:
        with patch("backend.app.main.get_settings") as mock_gs:
            mock_settings = MagicMock()
            mock_settings.app_name = "AtmoShieldAI"
            mock_settings.environment = "test"
            mock_settings.cors_origins = ["http://localhost:3000"]
            mock_settings.use_vertex_ai = False
            mock_settings.google_cloud_project = ""
            mock_settings.gemini_api_key = ""
            mock_gs.return_value = mock_settings
            with patch.dict("os.environ", {"GOOGLE_CLOUD_PROJECT": "", "GEMINI_API_KEY": ""}, clear=False):
                ready_resp = await ac.get("/ready")
                assert ready_resp.status_code == 200
                assert ready_resp.json()["status"] in ("ready", "degraded")

    # 2. ChronoRoutineAgent short AI rationale (<= 10 chars) retains deterministic rationale
    mock_gemini = MagicMock(spec=GeminiService)
    mock_gemini.generate_response = AsyncMock(return_value="ok")
    chrono = ChronoRoutineAgent(gemini_service=mock_gemini)
    family = FamilyProfile(
        id="fam_b",
        family_name="Test",
        city="New Delhi",
        members=[FamilyMember(id="m1", name="Ramesh", cohort=CohortType.SENIOR, age=70)],
    )
    activities = [
        DailyActivity(
            id="a1",
            member_id="m1",
            activity_name="Morning Walk",
            activity_type=ActivityType.OUTDOOR_EXERCISE,
            scheduled_hour=6,
            duration_minutes=30,
            is_outdoor=True,
        )
    ]
    forecast = TelemetryService().generate_diurnal_forecast("New Delhi", "2026-11-27")
    plan = await chrono.optimize_routine_with_adk_agent(family, activities, forecast)
    assert "Shifted from hour 6:00" in plan.activities[0].rationale

    # 3. ImpactLedgerAgent ignores activity whose member_id is not in family
    ledger = DeterministicImpactLedgerAgent()
    orphan_plan = RoutineOptimizationPlan(
        family_id="fam_b",
        plan_date="2026-11-27",
        activities=[
            OptimizedActivity(
                id="a_orphan",
                member_id="unknown_member",
                activity_name="Walk",
                activity_type=ActivityType.OUTDOOR_EXERCISE,
                original_hour=6,
                recommended_hour=13,
                duration_minutes=30,
                baseline_pm25=300.0,
                mitigated_pm25=120.0,
                dosage_saved_ug=40.0,
                recommended_mask=MaskType.NONE,
                rationale="Shift",
            )
        ],
        total_dosage_avoided_ug=40.0,
        equivalent_cigarettes_avoided=1.8,
    )
    receipt = ledger.generate_receipt(family, orphan_plan)
    assert receipt.total_pm25_avoided_ug == 40.0

    # 4. SupervisorRouterAgent without room_audit
    router = SupervisorRouterAgent(gemini_service=mock_gemini)
    _, _, iaq_none, _ = await router.execute_full_household_workflow(family, activities, room_audit=None)
    assert iaq_none is None

    # 5. get_logger twice with same name (handlers already present)
    l1 = get_logger("test.duplicate.logger")
    l2 = get_logger("test.duplicate.logger")
    assert l1 is l2

    # 6. gemini_audio part without inline_data + retry attempt 2 succeeding
    class EmptyPartThenSuccessSession:
        def __init__(self, attempt_num: int) -> None:
            self._attempt = attempt_num

        async def __aenter__(self) -> "EmptyPartThenSuccessSession":
            return self

        async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
            pass

        async def send(self, input: str, end_of_turn: bool = True) -> None:
            pass

        async def receive(self) -> AsyncGenerator[MagicMock, None]:
            if self._attempt == 1:
                raise TimeoutError("first attempt fails")
            resp = MagicMock()
            empty_part = MagicMock()
            empty_part.inline_data = None
            good_part = MagicMock()
            good_part.inline_data = MagicMock()
            good_part.inline_data.data = b"\x00\x01" * 50
            resp.server_content = MagicMock()
            resp.server_content.model_turn = MagicMock()
            resp.server_content.model_turn.parts = [empty_part, good_part]
            resp.server_content.turn_complete = True
            yield resp

    attempts = {"count": 0}

    def _connect_side_effect(*args: object, **kwargs: object) -> EmptyPartThenSuccessSession:
        attempts["count"] += 1
        return EmptyPartThenSuccessSession(attempts["count"])

    mock_audio_client = MagicMock()
    mock_audio_client.aio.live.connect.side_effect = _connect_side_effect
    with patch("google.genai.Client", return_value=mock_audio_client), patch("asyncio.sleep", AsyncMock()):
        wav_b64 = await synthesize_live_audio_base64(
            text="Test retry.",
            project="test-proj",
            location="us-central1",
            live_model="gemini-live-2.5-flash-native-audio",
        )
    assert base64.b64decode(wav_b64).startswith(b"RIFF")

    # 7. StorageService.close when connection is None
    storage = StorageService(db_path=str(tmp_path / "unused.db"))
    await storage.close()

    # 8. TelemetryService Google AQI non-200, WAQI non-ok, and expired cache
    t_service = TelemetryService()
    t_service._settings.google_air_quality_api_key = "fake-key"
    google_500 = httpx.Response(status_code=500, request=httpx.Request("POST", "https://airquality.googleapis.com"))
    waqi_err = httpx.Response(
        status_code=200,
        json={"status": "error", "data": "Unknown station"},
        request=httpx.Request("GET", "https://api.waqi.info"),
    )
    waqi_503 = httpx.Response(
        status_code=503,
        request=httpx.Request("GET", "https://api.waqi.info"),
    )
    with (
        patch("httpx.AsyncClient.post", new_callable=AsyncMock, return_value=google_500),
        patch("httpx.AsyncClient.get", new_callable=AsyncMock, return_value=waqi_err),
    ):
        cond = await t_service.fetch_current_conditions("New Delhi")
    assert cond.pm25 > 0.0
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock, return_value=waqi_503):
        cond_503 = await t_service.fetch_current_conditions("New Delhi")
    assert cond_503.pm25 > 0.0
    t_service._settings.google_air_quality_api_key = ""

    # Expired cache entry triggers recomputation
    f1 = t_service.generate_diurnal_forecast("New Delhi", "2026-11-28")
    cache_key = "new delhi_2026-11-28"
    t_service._cache[cache_key] = (datetime.now(UTC) - timedelta(hours=2), f1)
    f2 = t_service.generate_diurnal_forecast("New Delhi", "2026-11-28")
    assert f2.city == "New Delhi"
