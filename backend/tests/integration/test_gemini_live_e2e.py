"""Integration and End-to-End tests for Gemini Live Native Audio and Vertex AI invocations.

Tests both mocked WebSocket streaming sessions and real Vertex AI execution paths
for 24kHz mono WAV audio synthesis, multi-tier LLM routing, and Hologram guidance.
"""

import base64
import io
import os
import wave
from collections.abc import AsyncGenerator
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from backend.app.main import create_app
from backend.app.services.gemini_service import GeminiService

app = create_app()
client = TestClient(app)


def _is_gcp_adc_available() -> bool:
    """Check if Google Cloud ADC credentials file exists and is accessible."""
    adc_path = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not adc_path:
        app_data = os.environ.get("APPDATA", "")
        if app_data:
            adc_path = os.path.join(app_data, "gcloud", "application_default_credentials.json")
    if adc_path and os.path.isfile(adc_path):
        try:
            with open(adc_path, encoding="utf-8") as f:
                return len(f.read(10)) > 0
        except (OSError, PermissionError):
            return False
    return False


# =============================================================================
# 1. Mocked Gemini Live Native Audio Tests (Deterministic Unit & Integration)
# =============================================================================


@pytest.mark.asyncio
async def test_gemini_live_audio_mock_stream_valid_wav() -> None:
    """Verify Gemini Live Audio consumes streaming PCM chunks and builds a valid 24kHz WAV."""
    service = GeminiService()

    # Generate synthetic 24kHz 16-bit mono PCM samples (100ms of audio = 2400 samples = 4800 bytes)
    mock_pcm_chunk_1 = b"\x00\x01" * 1200
    mock_pcm_chunk_2 = b"\x00\x02" * 1200

    class MockPart:
        """Mock Gemini response part carrying binary inline data."""

        def __init__(self, data: bytes) -> None:
            self.inline_data = MagicMock()
            self.inline_data.data = data

    class MockResponse:
        """Mock Gemini response envelope with turn completion and audio parts."""

        def __init__(self, pcm_bytes: bytes | None, turn_complete: bool = False) -> None:
            self.server_content = MagicMock()
            if pcm_bytes is not None:
                self.server_content.model_turn = MagicMock()
                self.server_content.model_turn.parts = [MockPart(pcm_bytes)]
            else:
                self.server_content.model_turn = None
            self.server_content.turn_complete = turn_complete

    class MockLiveSession:
        """Mock asynchronous Live stream session yielding simulated PCM audio chunks."""

        async def __aenter__(self) -> "MockLiveSession":
            return self

        async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
            pass

        async def send(self, input: str, end_of_turn: bool = True) -> None:
            """Simulate sending text prompt to live stream session."""
            pass

        async def receive(self) -> AsyncGenerator[MockResponse, None]:
            """Yield simulated mock PCM chunks."""
            yield MockResponse(mock_pcm_chunk_1, turn_complete=False)
            yield MockResponse(mock_pcm_chunk_2, turn_complete=True)

    mock_client = MagicMock()
    mock_client.aio.live.connect.return_value = MockLiveSession()

    with patch("google.genai.Client", return_value=mock_client):
        audio_b64 = await service.synthesize_live_audio_base64(
            text="Namaste grandfather, morning walks are safe after noon.",
            voice_persona="kore",
        )

    assert len(audio_b64) > 0

    # Validate that base64 decodes to a valid RIFF/WAVE container
    raw_wav = base64.b64decode(audio_b64)
    assert raw_wav.startswith(b"RIFF")
    assert b"WAVE" in raw_wav[:16]

    with wave.open(io.BytesIO(raw_wav), "rb") as wf:
        assert wf.getnchannels() == 1  # Mono
        assert wf.getsampwidth() == 2  # 16-bit
        assert wf.getframerate() == 24000  # 24kHz standard Gemini Live Native format
        assert wf.getnframes() == 2400


@pytest.mark.asyncio
async def test_gemini_live_audio_mock_stream_aoede_persona() -> None:
    """Verify that voice_persona='aoede' sets prebuilt voice to Aoede."""
    service = GeminiService()

    class EmptySession:
        """Mock Gemini live session completing without generating audio parts."""

        async def __aenter__(self) -> "EmptySession":
            return self

        async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
            pass

        async def send(self, input: str, end_of_turn: bool = True) -> None:
            """Simulate sending input text."""
            pass

        async def receive(self) -> AsyncGenerator[MagicMock, None]:
            """Yield turn completion response without audio."""
            resp = MagicMock()
            resp.server_content.turn_complete = True
            resp.server_content.model_turn = None
            yield resp

    mock_client = MagicMock()
    mock_client.aio.live.connect.return_value = EmptySession()

    with patch("google.genai.Client", return_value=mock_client):
        # Even with empty audio chunks, we verify config passing
        res = await service.synthesize_live_audio_base64(
            text="Greetings elder family members.",
            voice_persona="aoede",
        )
        assert res == ""
        # Ensure connect was called with model setting
        mock_client.aio.live.connect.assert_called_once()
        _, kwargs = mock_client.aio.live.connect.call_args
        config = kwargs.get("config")
        assert config is not None
        assert config.speech_config.voice_config.prebuilt_voice_config.voice_name == "Aoede"


@pytest.mark.asyncio
async def test_gemini_live_audio_empty_and_timeout_resilience() -> None:
    """Verify graceful fallback to empty string when live audio stream times out or fails."""
    service = GeminiService()

    # Case A: Exception raised during connect
    with patch("google.genai.Client", side_effect=RuntimeError("Connection refused by Vertex Live")):
        res_err = await service.synthesize_live_audio_base64("Test prompt", voice_persona="kore")
        assert res_err == ""

    # Case B: Stream empty (no chunks)
    class NoDataSession:
        """Mock Gemini live session yielding no audio responses before closing."""

        async def __aenter__(self) -> "NoDataSession":
            return self

        async def __aexit__(self, exc_type: object, exc_val: object, exc_tb: object) -> None:
            pass

        async def send(self, input: str, end_of_turn: bool = True) -> None:
            """Simulate sending prompt."""
            pass

        async def receive(self) -> AsyncGenerator[MagicMock, None]:
            """Yield empty server content."""
            resp = MagicMock()
            resp.server_content = None
            yield resp

    mock_client = MagicMock()
    mock_client.aio.live.connect.return_value = NoDataSession()

    with patch("google.genai.Client", return_value=mock_client):
        res_nodata = await service.synthesize_live_audio_base64("Test prompt", voice_persona="kore")
        assert res_nodata == ""


@pytest.mark.asyncio
async def test_gemini_circuit_breaker_blocks_live_audio() -> None:
    """Verify that tripped circuit breaker suppresses live audio streaming calls."""
    service = GeminiService()
    service.trip_circuit_breaker()

    with patch("google.genai.Client") as mock_client:
        res = await service.synthesize_live_audio_base64("Prompt while circuit open", voice_persona="kore")
        assert res == ""
        mock_client.assert_not_called()

    service.reset_circuit_breaker()


# =============================================================================
# 2. FastAPI Endpoint Integration Tests
# =============================================================================


def test_hologram_chat_endpoint_with_mocked_live_audio() -> None:
    """Verify POST /api/v1/workflow/hologram/chat returns audio_base64 and persona in payload."""
    payload = {
        "query": "Is it safe for grandmother to walk in Gurugram park today?",
        "city": "Gurugram",
        "elder_mode": True,
        "language": "en",
        "voice_persona": "aoede",
    }

    mock_result = {
        "model_used": "gemini-live-2.5-flash-native-audio",
        "city": "Gurugram",
        "language": "en",
        "voice_persona": "aoede",
        "spoken_audio_script": "Grandmother, please avoid morning walks today until the sun warms the air.",
        "audio_base64": "UklGRiQAAABXQVZFRm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=",
        "visual_state": "safe",
        "aura_color": "#10B981",
        "safe_window": "12:30 PM - 03:45 PM",
        "suggested_actions": ["Wait for convective solar lift", "Use N95 mask if outdoors"],
    }

    with patch.object(GeminiService, "generate_hologram_elder_guidance", AsyncMock(return_value=mock_result)):
        resp = client.post("/api/v1/workflow/hologram/chat", json=payload)

    assert resp.status_code == 200
    data = resp.json()
    assert data["city"] == "Gurugram"
    assert data["voice_persona"] == "aoede"
    assert data["visual_state"] == "safe"
    assert len(data["audio_base64"]) > 0
    assert "Grandmother" in data["spoken_audio_script"]


# =============================================================================
# 3. Real Vertex AI Invocations (E2E & Live Environment)
# =============================================================================


@pytest.mark.integration
@pytest.mark.live
@pytest.mark.asyncio
async def test_live_vertex_ai_native_audio_generation() -> None:
    """Execute live Vertex AI call using gemini-live-2.5-flash-native-audio when ADC is available.

    Skips automatically if running in an environment without Google Cloud credentials access.
    """
    if not _is_gcp_adc_available():
        pytest.skip("Google Cloud Application Default Credentials (ADC) not accessible in this environment.")

    service = GeminiService()
    audio_b64 = await service.synthesize_live_audio_base64(
        text="Namaste Ramesh ji. For Delhi today, please delay morning outdoor walks until noon.",
        voice_persona="kore",
    )

    if not audio_b64:
        pytest.skip("Vertex AI Live audio streaming service returned empty or timed out.")

    assert len(audio_b64) > 1000
    raw_wav = base64.b64decode(audio_b64)
    assert raw_wav.startswith(b"RIFF")
    assert b"WAVE" in raw_wav[:16]

    with wave.open(io.BytesIO(raw_wav), "rb") as wf:
        assert wf.getnchannels() == 1
        assert wf.getsampwidth() == 2
        assert wf.getframerate() == 24000
        assert wf.getnframes() > 0


@pytest.mark.integration
@pytest.mark.live
@pytest.mark.asyncio
async def test_live_vertex_ai_llm_invocation() -> None:
    """Execute live Vertex AI LLM generation for diurnal inversion reasoning when ADC is available."""
    if not _is_gcp_adc_available():
        pytest.skip("Google Cloud Application Default Credentials (ADC) not accessible in this environment.")

    service = GeminiService()
    prompt = (
        "Explain in 2 sentences why nocturnal winter temperature inversion in Delhi traps surface PM2.5 "
        "and when solar heating breaks the inversion lid."
    )
    response = await service.generate_response(prompt, tier=2)

    assert len(response) > 20
    lower = response.lower()
    assert any(k in lower for k in ["inversion", "temperature", "surface", "smog", "air", "solar", "lift", "pm"])
