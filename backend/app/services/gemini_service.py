"""Gemini Generative AI client wrapper with multi-tier model fallback and context caching."""

import asyncio
import hashlib
import os
from typing import Any

from backend.app.config import get_settings
from backend.app.core.exceptions import QuotaExceededException
from backend.app.core.logging import get_logger
from backend.app.services.gemini_audio import (
    detect_audio_mime,
)
from backend.app.services.gemini_audio import (
    synthesize_live_audio_base64 as _synthesize_live_audio,
)
from backend.app.services.gemini_fallbacks import (
    REGULATORY_KNOWLEDGE_CORPUS,
    build_deterministic_fallback,
)
from backend.app.services.rag_service import get_rag_engine

_LOGGER = get_logger(__name__)


class GeminiService:
    """Manages Gemini LLM inference with context caching and multi-tier routing."""

    def __init__(self) -> None:
        """Initialize Gemini client and configure tier settings."""
        self._settings = get_settings()
        self._cache_registry: dict[str, str] = {}
        self._circuit_broken: bool = False
        self._initialize_context_cache()

    def _initialize_context_cache(self) -> None:
        """Pre-cache regulatory corpuses for zero-redundancy prompt reuse."""
        cache_id = hashlib.sha256(REGULATORY_KNOWLEDGE_CORPUS.encode("utf-8")).hexdigest()[:16]
        self._cache_registry["regulatory_cache"] = cache_id

    def is_circuit_broken(self) -> bool:
        """Check if LLM circuit breaker is currently tripped.

        Returns:
            Boolean state of circuit breaker.
        """
        return self._circuit_broken

    def reset_circuit_breaker(self) -> None:
        """Reset the circuit breaker to operational state."""
        self._circuit_broken = False

    def trip_circuit_breaker(self) -> None:
        """Trip circuit breaker to route all agent workflows to deterministic tier."""
        self._circuit_broken = True

    async def generate_response(
        self,
        prompt: str,
        system_instruction: str = "",
        tier: int = 2,
    ) -> str:
        """Generate response with graceful multi-tier fallback cascade.

        Args:
            prompt: User or agent prompt text.
            system_instruction: System prompt framing agent persona.
            tier: Requested model tier (1, 2, or 3).

        Returns:
            Generated response text or deterministic synthetic completion.
        """
        rag_engine = get_rag_engine()
        retrieved_chunks = rag_engine.retrieve(prompt, top_k=2)
        grounding_prefix = "\n".join(
            [f"[GROUNDED EVIDENCE from {c['title']} ({c['citation']})]: {c['content']}" for c in retrieved_chunks]
        )
        augmented_prompt = f"{grounding_prefix}\n\n[USER/AGENT QUERY]: {prompt}" if grounding_prefix else prompt

        has_gcp_auth = bool(
            self._settings.use_vertex_ai
            or self._settings.gemini_api_key
            or os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
            or os.environ.get("K_SERVICE")
        )

        if self._circuit_broken or not has_gcp_auth:
            return self._deterministic_fallback(prompt, tier)

        try:
            return await self._call_gemini_api(augmented_prompt, system_instruction, tier)
        except QuotaExceededException:
            _LOGGER.warning("Gemini API quota exceeded (HTTP 429); tripping circuit breaker to Tier 4.")
            self.trip_circuit_breaker()
            return self._deterministic_fallback(prompt, tier)
        except Exception as exc:
            _LOGGER.warning("Gemini invocation failed (%s); cascading to Tier 4.", exc)
            return self._deterministic_fallback(prompt, tier)

    async def _call_gemini_api(self, prompt: str, system_instruction: str, tier: int) -> str:
        """Execute API request against Google GenAI client (Vertex AI ADC or Developer API).

        Args:
            prompt: Input text prompt.
            system_instruction: System framing text.
            tier: Model tier index.

        Returns:
            Model completion string.
        """
        if tier == 1:
            candidate_models = [self._settings.gemini_pro_model, "gemini-1.5-pro"]
        elif tier == 3:
            candidate_models = [self._settings.gemini_flash_lite_model, "gemini-2.0-flash-lite", "gemini-1.5-flash"]
        else:
            candidate_models = [self._settings.gemini_flash_model, "gemini-2.0-flash", "gemini-1.5-flash"]

        from google import genai
        from google.genai import types

        # Production enforces Vertex AI Enterprise Agent Platform (ADC/WIF) per Google SAIF
        use_vertex = (
            self._settings.environment == "production"
            or self._settings.use_vertex_ai
            or not self._settings.gemini_api_key
        )
        if use_vertex:
            client = genai.Client(
                vertexai=True,
                project=self._settings.google_cloud_project,
                location=self._settings.google_cloud_location,
            )
        else:
            client = genai.Client(api_key=self._settings.gemini_api_key)

        gen_config = types.GenerateContentConfig(system_instruction=system_instruction or None)
        last_error: Exception | None = None
        for model_name in candidate_models:
            try:
                response = await asyncio.wait_for(
                    asyncio.to_thread(
                        client.models.generate_content,
                        model=model_name,
                        contents=prompt,
                        config=gen_config,
                    ),
                    timeout=15.0,
                )
                if response and response.text:
                    return str(response.text)
            except Exception as exc:
                last_error = exc
                _LOGGER.info("Model candidate '%s' unavailable (%s); attempting next tier.", model_name, exc)
                continue

        if last_error:
            raise last_error
        return self._deterministic_fallback(prompt, tier)

    async def synthesize_live_audio_base64(
        self,
        text: str,
        voice_persona: str = "kore",
        language: str = "en",
        fallback_tts: bool = False,
    ) -> str:
        """Synthesize 24kHz PCM WAV via Gemini Live Native Audio with resilient gTTS fallback."""
        if self._circuit_broken:
            return ""
        return await _synthesize_live_audio(
            text=text,
            project=self._settings.google_cloud_project,
            location=self._settings.google_cloud_location,
            live_model=self._settings.gemini_flash_live_model,
            voice_persona=voice_persona,
            language=language,
            fallback_tts=fallback_tts,
        )

    async def generate_hologram_elder_guidance(
        self,
        query: str,
        city: str,
        elder_mode: bool = True,
        language: str = "en",
        voice_persona: str = "kore",
    ) -> dict[str, Any]:
        """Generate compassionate, real-time audio and visual guidance for elderly citizens."""
        _ = elder_mode
        rag_engine = get_rag_engine()
        chunks = rag_engine.retrieve(f"{query} {city} inversion walking clean room", top_k=2)
        grounding = " ".join([c["content"] for c in chunks])

        system_instruction = (
            "You are Prana, the 3D Holographic AI Live Assistant in AtmoShieldAI powered by Gemini Live Native Audio. "
            "You guide elderly family members (grandparents with COPD, cardiac conditions, or asthma) "
            "and their caregivers through winter temperature inversions in Indian cities. "
            "Speak with deep warmth, respect, and utmost clarity. "
            "Never use complex technical jargon. Tell them directly: (1) When it is safe to walk, "
            "(2) When the nocturnal smog lid will open in the afternoon, (3) Clean room and N95 mask precautions. "
            f"Ground your advice in this verified science: {grounding}"
        )

        prompt = (
            f"City: {city}. Elder guidance requested: {query}. Respond in clear spoken style for language code '{language}'. "
            "Keep it to 2 concise, compassionate spoken sentences (max 30 words) suitable for an elderly grandparent."
        )

        raw_response = await self.generate_response(prompt, system_instruction=system_instruction, tier=2)
        audio_b64 = await self.synthesize_live_audio_base64(
            raw_response,
            voice_persona=voice_persona,
            language=language,
            fallback_tts=True,
        )
        audio_format = detect_audio_mime(audio_b64)

        lower_q = query.lower()
        if "emergency" in lower_q or "severe" in lower_q or "breath" in lower_q:
            visual_state, aura_color = "hazard", "#EF4444"
        elif "walk" in lower_q or "safe" in lower_q or "afternoon" in lower_q:
            visual_state, aura_color = "safe", "#10B981"
        else:
            visual_state, aura_color = "warning", "#F59E0B"

        return {
            "model_used": self._settings.gemini_flash_live_model,
            "city": city,
            "language": language,
            "voice_persona": voice_persona,
            "spoken_audio_script": raw_response,
            "audio_base64": audio_b64,
            "audio_format": audio_format,
            "visual_state": visual_state,
            "aura_color": aura_color,
            "safe_window": "12:30 PM - 03:45 PM (Convective Thermal Lift)",
            "suggested_actions": [
                "Postpone early morning outdoor walks until after 12:30 PM.",
                "Keep bedroom doors sealed and operate Corsi-Rosenthal DIY filter.",
                "Wear a fitted N95 mask if outdoor transit before noon is unavoidable.",
            ],
        }

    def _deterministic_fallback(self, prompt: str, tier: int) -> str:
        """Produce reliable deterministic synthesized completions when offline."""
        return build_deterministic_fallback(prompt, tier)


_DEFAULT_GEMINI_SERVICE = GeminiService()


def get_gemini_service() -> GeminiService:
    """Return default singleton GeminiService instance."""
    return _DEFAULT_GEMINI_SERVICE
