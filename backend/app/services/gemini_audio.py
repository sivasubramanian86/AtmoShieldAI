"""Gemini Live Native Audio (24kHz PCM WAV) and resilient TTS synthesis."""

import asyncio
import base64
import io
import re
import wave

from backend.app.core.logging import get_logger

_LOGGER = get_logger(__name__)


def detect_audio_mime(audio_b64: str) -> str:
    """Detect audio MIME type from base64 payload header.

    Args:
        audio_b64: Base64-encoded audio data.

    Returns:
        MIME type ('audio/mp3' or 'audio/wav').
    """
    if audio_b64.startswith("SUQz") or audio_b64.startswith("//NI") or audio_b64.startswith("/+NI"):
        return "audio/mp3"
    return "audio/wav"


def _synthesize_gtts_mp3(clean_text: str, language: str) -> str:
    """Synthesize resilient MP3 fallback audio using gTTS.

    Args:
        clean_text: Sanitized spoken text.
        language: ISO language code.

    Returns:
        Base64-encoded MP3 string.
    """
    from gtts import gTTS  # type: ignore[import-untyped]

    gtts_lang = "hi" if language.startswith("hi") else ("ta" if language.startswith("ta") else "en")
    tld = "co.in" if gtts_lang == "en" else "com"
    tts = gTTS(clean_text[:400], lang=gtts_lang, tld=tld)
    mp3_buf = io.BytesIO()
    tts.write_to_fp(mp3_buf)
    mp3_buf.seek(0)
    _LOGGER.info("Synthesized fallback audio via Indian English gTTS (audio/mp3).")
    return base64.b64encode(mp3_buf.read()).decode("utf-8")


async def synthesize_live_audio_base64(
    text: str,
    project: str,
    location: str,
    live_model: str,
    voice_persona: str = "kore",
    language: str = "en",
    fallback_tts: bool = False,
) -> str:
    """Synthesize real PCM audio waveform (24kHz WAV base64) via Gemini Live Native Audio.

    Falls back gracefully to gTTS MP3 audio if WebSocket live stream is unavailable.

    Args:
        text: Script text to synthesize.
        project: GCP project ID.
        location: GCP region for Vertex AI.
        live_model: Gemini Live model identifier.
        voice_persona: Voice character persona ('kore' or 'aoede').
        language: Target ISO language code.
        fallback_tts: Whether to synthesize gTTS audio when Gemini Live is unavailable.

    Returns:
        Base64-encoded audio string (WAV or MP3), or empty string if offline and fallback disabled.
    """
    clean_text = re.sub(r"[^\w\s.,!?'\"-]", "", text).strip()
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(vertexai=True, project=project, location=location)
        vname = "Aoede" if voice_persona.lower() == "aoede" else "Kore"
        config = types.LiveConnectConfig(
            response_modalities=[types.Modality.AUDIO],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=vname))
            ),
        )
        prompt = (
            f"Speak the following script in a warm, compassionate, conversational female voice ({vname}), "
            "like a thoughtful guide speaking directly to one family. Use natural Indian English intonation, "
            "gentle pauses, and light emphasis on practical actions. Sound reassuring and engaging, not like a news announcer. "
            "Output ONLY the spoken voiceover verbatim matching this text. Do not add sound effects or background noise:\n\n"
            + clean_text[:600]
        )

        pcm_chunks: list[bytes] = []

        async def _attempt_connect_and_stream() -> list[bytes]:
            async with client.aio.live.connect(model=live_model, config=config) as session:
                await session.send(input=prompt, end_of_turn=True)
                async for response in session.receive():
                    if response.server_content and response.server_content.model_turn:
                        parts = response.server_content.model_turn.parts or []
                        for part in parts:
                            if hasattr(part, "inline_data") and part.inline_data and part.inline_data.data:
                                pcm_chunks.append(part.inline_data.data)
                    if response.server_content and response.server_content.turn_complete:
                        break
            return pcm_chunks

        chunks: list[bytes] = []
        attempt = 0
        while attempt < 2:
            attempt += 1
            try:
                chunks = await asyncio.wait_for(_attempt_connect_and_stream(), timeout=25.0)
                attempt = 2
            except Exception as stream_err:
                err_repr = str(stream_err) or type(stream_err).__name__
                _LOGGER.info("Vertex AI Live audio stream attempt %d failed (%s); retrying.", attempt, err_repr)
                if attempt == 2:
                    if pcm_chunks:
                        chunks = pcm_chunks
                    else:
                        raise stream_err
                else:
                    await asyncio.sleep(0.4)

        if chunks:
            wav_buf = io.BytesIO()
            with wave.open(wav_buf, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(24000)
                wf.writeframes(b"".join(chunks))
            return base64.b64encode(wav_buf.getvalue()).decode("utf-8")
    except Exception as exc:
        _LOGGER.warning(
            "Gemini Live Native Audio generation unavailable (%s: %s); falling back to client synthesis.",
            type(exc).__name__,
            exc,
        )

    if fallback_tts and clean_text:
        try:
            return await asyncio.to_thread(_synthesize_gtts_mp3, clean_text, language)
        except Exception as tts_err:
            _LOGGER.warning("gTTS fallback audio synthesis also failed: %s", tts_err)

    return ""
