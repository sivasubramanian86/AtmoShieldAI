"""Unit tests for Gemini AI Service with Agentic RAG grounding and fallback cascade."""

import pytest

from backend.app.services.gemini_service import GeminiService


@pytest.mark.asyncio
async def test_gemini_service_initialization() -> None:
    """Verify GeminiService initialization and circuit breaker state."""
    service = GeminiService()
    assert not service.is_circuit_broken()
    service.trip_circuit_breaker()
    assert service.is_circuit_broken()
    service.reset_circuit_breaker()
    assert not service.is_circuit_broken()


@pytest.mark.asyncio
async def test_gemini_deterministic_fallback_with_rag_grounding() -> None:
    """Verify deterministic fallback completions when offline or circuit broken."""
    service = GeminiService()
    service.trip_circuit_breaker()
    # Offline fallback for routine
    routine_res = await service.generate_response("optimize morning outdoor routine for runner", tier=2)
    assert "inversion layer" in routine_res.lower()
    assert "13:00" in routine_res

    # Offline fallback for IAQ
    iaq_res = await service.generate_response("recommend bedroom air purifier and Corsi Rosenthal box", tier=2)
    assert "corsi-rosenthal" in iaq_res.lower()
    assert "merv-13" in iaq_res.lower()

    # Generic sentinel fallback
    general_res = await service.generate_response("general atmospheric risk", tier=3)
    assert "atmoshieldai" in general_res.lower()
    service.reset_circuit_breaker()


@pytest.mark.asyncio
async def test_live_audio_stream_retry_exhaustion(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify synthesize_live_audio_base64 handles empty stream retry exhaustion cleanly."""
    from types import SimpleNamespace

    from google import genai

    from backend.app.services.gemini_audio import synthesize_live_audio_base64

    class _FailingLive:
        def connect(self, **_kwargs: object) -> object:
            raise RuntimeError("stream closed")

    monkeypatch.setattr(
        genai,
        "Client",
        lambda **_kwargs: SimpleNamespace(aio=SimpleNamespace(live=_FailingLive())),
    )
    audio = await synthesize_live_audio_base64(
        text="Safe afternoon walk at 1 PM.",
        project="demo",
        location="us-central1",
        live_model="gemini-live-2.5-flash",
        fallback_tts=False,
    )
    assert audio == ""


@pytest.mark.asyncio
async def test_generate_text_async_model_exception_exhaustion(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify generate_response cascades to deterministic fallback when all candidate models fail."""
    from types import SimpleNamespace

    from google import genai

    service = GeminiService()

    class _FailingModels:
        def generate_content(self, **_kwargs: object) -> object:
            raise RuntimeError("Candidate model overloaded")

    mock_client = SimpleNamespace(models=_FailingModels())
    monkeypatch.setattr(genai, "Client", lambda **_kwargs: mock_client)
    monkeypatch.setattr(service._settings, "use_vertex_ai", True)

    res = await service.generate_response("optimize morning outdoor routine for runner", tier=2)
    assert "inversion layer" in res.lower()


@pytest.mark.asyncio
async def test_generate_text_async_model_exception_exhaustion(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify generate_response cascades to deterministic fallback when all candidate models fail."""
    from types import SimpleNamespace
    from google import genai

    service = GeminiService()

    class _FailingModels:
        def generate_content(self, **_kwargs: object) -> object:
            raise RuntimeError("Candidate model overloaded")

    mock_client = SimpleNamespace(models=_FailingModels())
    monkeypatch.setattr(genai, "Client", lambda **_kwargs: mock_client)
    monkeypatch.setattr(service._settings, "use_vertex_ai", True)

    res = await service.generate_response("optimize morning outdoor routine for runner", tier=2)
    assert "inversion layer" in res.lower()



